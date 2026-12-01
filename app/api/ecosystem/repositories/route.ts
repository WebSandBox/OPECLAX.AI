import { NextResponse } from "next/server";
import { ecosystemRepositories } from "@/lib/ecosystem-repositories";

export const runtime = "nodejs";
export const revalidate = 900;

type GithubRepo = {
  default_branch?: string;
  updated_at?: string;
  archived?: boolean;
  html_url?: string;
};
type GithubCommit = {
  sha?: string;
  html_url?: string;
  commit?: {
    message?: string;
    author?: { date?: string; name?: string };
  };
};
type GithubRun = {
  name?: string;
  status?: string;
  conclusion?: string | null;
  html_url?: string;
  updated_at?: string;
};

async function githubJson<T>(url: string): Promise<{ data: T | null; error: string | null }> {
  try {
    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28"
      },
      next: { revalidate: 900 }
    });
    if (!response.ok) {
      const remaining = response.headers.get("x-ratelimit-remaining");
      return { data: null, error: response.status === 403 && remaining === "0" ? "rate_limited" : `http_${response.status}` };
    }
    return { data: await response.json() as T, error: null };
  } catch {
    return { data: null, error: "network_error" };
  }
}

export async function GET() {
  const repositories = await Promise.all(ecosystemRepositories.map(async (item) => {
    const base = `https://api.github.com/repos/${item.owner}/${item.name}`;
    const repositoryResult = await githubJson<GithubRepo>(base);
    if (!repositoryResult.data) {
      return {
        owner: item.owner, name: item.name, url: item.url,
        error: repositoryResult.error, defaultBranch: null, updatedAt: null,
        commit: null, workflow: null
      };
    }

    const defaultBranch = repositoryResult.data.default_branch ?? "main";
    const [commitResult, workflowResult] = await Promise.all([
      githubJson<GithubCommit[]>(`${base}/commits?sha=${encodeURIComponent(defaultBranch)}&per_page=1`),
      githubJson<{ workflow_runs?: GithubRun[] }>(`${base}/actions/runs?per_page=1`)
    ]);
    const latestCommit = commitResult.data?.[0];
    const latestWorkflow = workflowResult.data?.workflow_runs?.[0];

    return {
      owner: item.owner,
      name: item.name,
      url: item.url,
      defaultBranch,
      updatedAt: repositoryResult.data.updated_at ?? null,
      archived: repositoryResult.data.archived ?? false,
      commit: latestCommit ? {
        sha: latestCommit.sha ?? "",
        url: latestCommit.html_url ?? item.url,
        message: (latestCommit.commit?.message ?? "").split("\n")[0].slice(0, 180),
        committedAt: latestCommit.commit?.author?.date ?? null,
        author: latestCommit.commit?.author?.name ?? null
      } : null,
      workflow: latestWorkflow ? {
        name: latestWorkflow.name ?? "GitHub Actions",
        status: latestWorkflow.status ?? "unknown",
        conclusion: latestWorkflow.conclusion ?? null,
        url: latestWorkflow.html_url ?? item.url,
        updatedAt: latestWorkflow.updated_at ?? null
      } : null,
      metadataError: commitResult.error || workflowResult.error || null
    };
  }));

  const response = NextResponse.json({
    source: "GitHub REST API",
    access: "read-only",
    fetchedAt: new Date().toISOString(),
    cacheTtlSeconds: 900,
    repositories
  });
  response.headers.set("Cache-Control", "public, max-age=0, s-maxage=900, stale-while-revalidate=3600");
  return response;
}
