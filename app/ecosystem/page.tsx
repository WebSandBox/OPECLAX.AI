import Link from "next/link";
import { ecosystemRepositories } from "@/lib/ecosystem-repositories";
import EcosystemLiveStatus from "@/components/ecosystem-live-status";

export const metadata = {
  title: "Ecosystem Repositories · OPECLAX.AI",
  description: "A governed directory of connected OPECLAX, OKK, OCodeJS and Velclaw repositories."
};

const groups = ["Core", "Developer tools", "AI & agents", "Planning", "Infrastructure"] as const;

export default function EcosystemPage() {
  return <main className="shell">
    <section className="page-head">
      <div className="eyebrow">ECOSYSTEM / REPOSITORY REGISTRY</div>
      <h1>One ecosystem.<br /><em>Clear ownership.</em></h1>
      <p>Discover connected repositories across OPECLAX, OKK, OCodeJS and Velclaw. Each project keeps its own source of truth, release lifecycle and security boundary.</p>
      <div className="docs-page-meta"><span>{ecosystemRepositories.length} REPOSITORIES</span><span>{groups.length} DOMAINS</span><span>PREVIEW-FIRST</span></div>
      <div className="actions"><Link className="button" href="/platform">Platform roadmap ↗</Link><Link className="button" href="/docs">Developer docs ↗</Link></div>
    </section>
    <EcosystemLiveStatus />
    {groups.map(group => {
      const items = ecosystemRepositories.filter(item => item.group === group);
      if (!items.length) return null;
      return <section className="section" key={group}>
        <div className="section-title"><div><div className="eyebrow">REPOSITORY GROUP</div><h2>{group}</h2></div><p>{items.length.toString().padStart(2, "0")} PROJECTS</p></div>
        <div className="module-grid">
          {items.map(item => <article className="module" key={item.url}>
            <div className="home-module-top"><span>{item.owner.toUpperCase()} / {item.name.toUpperCase()}</span><span>{item.status.toUpperCase()}</span></div>
            <h3>{item.role}</h3><p>{item.note}</p>
            <a className="module-open" href={item.url} target="_blank" rel="noreferrer">OPEN REPOSITORY <b>↗</b></a>
          </article>)}
        </div>
      </section>;
    })}
    <section className="section">
      <div className="eyebrow">INTEGRATION CONTRACT</div>
      <h2>Connect repositories without merging their boundaries.</h2>
      <ol>
        <li>Keep implementation and data ownership in each canonical repository.</li>
        <li>Use read-only registry metadata and documented APIs as the first integration layer.</li>
        <li>Require capability checks, least-privilege credentials and audit evidence before enabling writes.</li>
        <li>Do not copy secrets, privileged runtime code or unverified deployment claims into this portal.</li>
        <li>Preview and CI verification precede Production promotion, DNS changes or repository merges.</li>
      </ol>
    </section>
    <footer><span>OPECLAX.AI · ECOSYSTEM REGISTRY</span><span>METADATA DIRECTORY / V1</span></footer>
  </main>;
}
