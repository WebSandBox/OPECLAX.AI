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

type GithubResult<T> = {
  data: T | null;
  error: string | null;
  errorMessage: string | null;
  rateLimitRemaining: string | null;
  rateLimitReset: string | null;
};

async function githubJson<T>(url: string, useReadToken = false): Promise<GithubResult<T>> {
  try {
    const token = process.env.GITHUB_READ_TOKEN;
    const response = await fetch(url, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "OPECLAX-AI-Ecosystem-Registry",
        ...(useReadToken && token ? { Authorization: `Bearer ${token}` } : {})
      },
      next: { revalidate: 900 }
    });
    const rateLimitRemaining = response.headers.get("x-ratelimit-remaining");
    const rateLimitReset = response.headers.get("x-ratelimit-reset");
    if (!response.ok) {
      let message = "";
      try {
        const body = await response.json() as { message?: string };
        message = body.message?.slice(0, 240) ?? "";
      } catch {
        message = response.statusText;
      }
      const error = response.status === 403 && rateLimitRemaining === "0"
        ? "rate_limited"
        : response.status === 403 && /forbids access via a personal access tokens? \\(classic\\)/i.test(message)
          ? "organization_policy_denied"
          : response.status === 403
            ? "forbidden"
          : response.status === 404
            ? "not_found"
            : `http_${response.status}`;
      return {
        data: null,
        error,
        errorMessage: message || null,
        rateLimitRemaining,
        rateLimitReset
      };
    }
    return {
      data: await response.json() as T,
      error: null,
      errorMessage: null,
      rateLimitRemaining,
      rateLimitReset
    };
  } catch (cause) {
    return {
      data: null,
      error: "network_error",
      errorMessage: cause instanceof Error ? cause.message.slice(0, 240) : "Unknown network error",
      rateLimitRemaining: null,
      rateLimitReset: null
    };
  }
}

export async function GET() {
  const repositories = await Promise.all(ecosystemRepositories.map(async (item) => {
    const base = `https://api.github.com/repos/${item.owner}/${item.name}`;
    const useReadToken = "access" in item && item.access === "private";
    const repositoryResult = await githubJson<GithubRepo>(base, useReadToken);
    if (!repositoryResult.data) {
      return {
        owner: item.owner,
        name: item.name,
        url: item.url,
        error: repositoryResult.error,
        errorMessage: repositoryResult.errorMessage,
        rateLimitRemaining: repositoryResult.rateLimitRemaining,
        rateLimitReset: repositoryResult.rateLimitReset,
        defaultBranch: null,
        updatedAt: null,
        commit: null,
        workflow: null
      };
    }

    const defaultBranch = repositoryResult.data.default_branch ?? "main";
    const [commitResult, workflowResult] = await Promise.all([
      githubJson<GithubCommit[]>(`${base}/commits?sha=${encodeURIComponent(defaultBranch)}&per_page=1`, useReadToken),
      githubJson<{ workflow_runs?: GithubRun[] }>(`${base}/actions/runs?per_page=1`, useReadToken)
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
      metadataError: commitResult.error,
      metadataErrorMessage: commitResult.errorMessage,
      workflowError: workflowResult.error,
      workflowErrorMessage: workflowResult.errorMessage,
      rateLimitRemaining: repositoryResult.rateLimitRemaining,
      rateLimitReset: repositoryResult.rateLimitReset
    };
  }));

  const successfulRepositories = repositories.filter((item) => !item.error && Boolean(item.defaultBranch && item.updatedAt && item.commit?.sha)).length;
  const failedRepositories = repositories.length - successfulRepositories;
  const response = NextResponse.json({
    source: "GitHub REST API",
    access: "read-only",
    authentication: process.env.GITHUB_READ_TOKEN ? "read-only-token" : "unauthenticated",
    authenticationPolicy: "token-only-for-explicitly-private-repositories; public-repositories-unauthenticated",
    fetchedAt: new Date().toISOString(),
    cacheTtlSeconds: 900,
    summary: {
      total: repositories.length,
      successful: successfulRepositories,
      failed: failedRepositories
    },
    repositories
  });
  response.headers.set("Cache-Control", "public, max-age=0, s-maxage=900, stale-while-revalidate=3600");
  return response;
}
