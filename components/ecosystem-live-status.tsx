"use client";

import { useCallback, useEffect, useState } from "react";

type RepositoryLive = {
  owner: string;
  name: string;
  url: string;
  error?: string | null;
  errorMessage?: string | null;
  rateLimitRemaining?: string | null;
  defaultBranch: string | null;
  updatedAt: string | null;
  archived?: boolean;
  commit: null | { sha: string; url: string; message: string; committedAt: string | null; author: string | null };
  workflow: null | { name: string; status: string; conclusion: string | null; url: string; updatedAt: string | null };
  metadataError?: string | null;
  metadataErrorMessage?: string | null;
  workflowError?: string | null;
};
type RegistryResponse = { fetchedAt: string; access: "read-only"; authentication?: string; summary?: { total: number; successful: number; failed: number }; repositories: RepositoryLive[] };

function formatDate(value: string | null) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}
function workflowLabel(item: RepositoryLive) {
  if (item.error === "rate_limited" || item.metadataError === "rate_limited") return "RATE LIMITED";
  if (item.error === "forbidden" || item.metadataError === "forbidden") return "FORBIDDEN";
  if (item.error) return "UNAVAILABLE";
  if (!item.workflow) return "NO RUN FOUND";
  if (item.workflow.status !== "completed") return item.workflow.status.replaceAll("_", " ").toUpperCase();
  return (item.workflow.conclusion ?? "UNKNOWN").replaceAll("_", " ").toUpperCase();
}
function workflowClass(item: RepositoryLive) {
  if (item.workflow?.conclusion === "success") return "is-success";
  if (item.workflow?.conclusion === "failure" || item.workflow?.conclusion === "cancelled") return "is-failure";
  if (item.workflow && item.workflow.status !== "completed") return "is-running";
  return "is-neutral";
}

export default function EcosystemLiveStatus() {
  const [data, setData] = useState<RegistryResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ecosystem/repositories", { headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error(`GitHub registry request failed (HTTP ${response.status})`);
      const payload = await response.json() as RegistryResponse;
      setData(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load repository metadata");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  return <section className="section ecosystem-live" aria-labelledby="ecosystem-live-title">
    <div className="section-title">
      <div><div className="eyebrow">LIVE / GITHUB READ-ONLY</div><h2 id="ecosystem-live-title">Repository activity</h2></div>
      <button className="button" type="button" onClick={() => void load(true)} disabled={refreshing || loading}>{refreshing ? "Refreshing…" : "Refresh metadata ↻"}</button>
    </div>
    <p className="ecosystem-live-intro">Public GitHub metadata only. No repository writes, workflow dispatches, issue edits or secret access.</p>
    {loading && <p className="ecosystem-live-message">Loading GitHub repository metadata…</p>}
    {error && <p className="ecosystem-live-message is-error" role="alert">{error}</p>}
    {data && <>
      <div className="ecosystem-live-meta"><span>{data.repositories.length} REPOSITORIES</span><span>READ-ONLY ACCESS · {data.authentication === "read-only-token" ? "TOKEN AUTH" : "ANONYMOUS"}</span><span>{data.summary?.successful ?? 0}/{data.summary?.total ?? data.repositories.length} METADATA OK</span><span>UPDATED {formatDate(data.fetchedAt)}</span></div>
      <div className="ecosystem-live-list">
        {data.repositories.map(item => <article className="ecosystem-live-row" key={item.url}>
          <div className="ecosystem-live-repo"><a href={item.url} target="_blank" rel="noreferrer">{item.owner}/{item.name} ↗</a><small>{item.archived ? "ARCHIVED" : "PUBLIC REPOSITORY"}</small></div>
          <div className="ecosystem-live-field"><small>DEFAULT BRANCH</small><strong>{item.defaultBranch ?? "—"}</strong></div>
          <div className="ecosystem-live-field ecosystem-live-commit"><small>LATEST COMMIT</small>{item.commit ? <><a href={item.commit.url} target="_blank" rel="noreferrer" title={item.commit.message}>{item.commit.sha.slice(0, 7)} · {item.commit.message || "Commit"}</a><span>{formatDate(item.commit.committedAt)}{item.commit.author ? ` · ${item.commit.author}` : ""}</span></> : <strong title={item.errorMessage ?? item.metadataErrorMessage ?? undefined}>{item.error ?? item.metadataError ?? "Unavailable"}{item.errorMessage ? ` · ${item.errorMessage}` : item.metadataErrorMessage ? ` · ${item.metadataErrorMessage}` : ""}</strong>}</div>
          <div className="ecosystem-live-field"><small>CI / ACTIONS</small>{item.workflow ? <a className={`ecosystem-live-state ${workflowClass(item)}`} href={item.workflow.url} target="_blank" rel="noreferrer">{workflowLabel(item)}</a> : <strong className="ecosystem-live-state is-neutral">{workflowLabel(item)}</strong>}</div>
          <div className="ecosystem-live-field"><small>REPOSITORY UPDATED</small><strong>{formatDate(item.updatedAt)}</strong></div>
        </article>)}
      </div>
      <p className="ecosystem-live-footnote">Metadata is cached for up to 15 minutes. “No run found” means GitHub did not return a workflow run; it is not a CI pass.</p>
    </>}
  </section>;
}
