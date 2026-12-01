import Link from "next/link";

const modules = [
  { number: "01", title: "Documentation", description: "Versioned guides, API references and OpenAPI contracts.", href: "/docs", tag: "LEARN" },
  { number: "02", title: "Developer dashboard", description: "Manage API credentials, account access and usage.", href: "/dashboard", tag: "CONTROL" },
  { number: "03", title: "API playground", description: "Explore endpoints and test authenticated requests.", href: "/playground", tag: "BUILD" },
  { number: "04", title: "Platform status", description: "Inspect service health and platform readiness.", href: "/api/health", tag: "STATUS" },
  { number: "05", title: "Interactive terminal", description: "Explore the restricted browser command simulator.", href: "/terminal", tag: "TOOLS" },
  { number: "06", title: "Support center", description: "Find product documentation and platform resources.", href: "/support", tag: "HELP" },
  { number: "07", title: "Platform roadmap", description: "Follow delivery milestones and implementation gates.", href: "/platform", tag: "ROADMAP" },
  { number: "08", title: "21st Labs integrations", description: "Connect MCP and discover Agent Elements resources.", href: "/integrations/21st-labs", tag: "INTEGRATIONS" },
  { number: "09", title: "ReplitLM code model", description: "Generate code with the self-hosted Replit code-v1-3b model.", href: "/integrations/replitlm", tag: "AI MODEL" },
  { number: "10", title: "GitHub code space", description: "Browse the OPECLAX.AI source, review open issues and contribute to the platform.", href: "https://github.com/zskbot/OPECLAX.AI", tag: "SOURCE", external: true },
  { number: "11", title: "Floating Dock", description: "Navigate the workspace with responsive React, Tailwind and Motion interactions.", href: "/floating-dock", tag: "INTERACTIVE UI" },
  { number: "12", title: "Motion Lab", description: "Explore 31 motion studies with live previews, multiple perspectives and implementation notes.", href: "/motion-lab", tag: "MOTION DESIGN" },
  { number: "13", title: "Domain Manager", description: "Inspect domains, DNS delegation, SSL/TLS posture and Worker routing.", href: "/domains", tag: "INFRASTRUCTURE" },
  { number: "14", title: "Ecosystem repositories", description: "Explore connected OPECLAX, OKK, OCodeJS and Velclaw projects with clear ownership and integration status.", href: "/ecosystem", tag: "ECOSYSTEM" }
];

const principles = [
  ["01", "Open by design", "Build in the open, document decisions and make the platform easier to inspect."],
  ["02", "Useful documentation", "Turn complex APIs and workflows into clear, searchable developer knowledge."],
  ["03", "Community-powered", "Welcome contributors, educators and builders across languages and experience levels."]
];

export default function Home() {
  return <main className="shell home-shell">

    <section className="home-hero">
      <div className="home-hero-copy">
        <div className="eyebrow"><span className="status-pulse" /> OPEN DEVELOPER INFRASTRUCTURE / 0.4</div>
        <h1>Build the web.<br /><em>Make it better.</em></h1>
        <p className="home-lead">A focused workspace for API documentation, developer tools and open collaboration — designed to help ideas move from first request to reliable release.</p>
        <div className="actions home-actions">
          <Link className="button primary" href="/docs">Explore documentation <span>↗</span></Link>
          <Link className="button" href="/community">Meet the community <span>→</span></Link>
        </div>
        <div className="home-proof"><span>OPEN SOURCE</span><i /> <span>API FIRST</span><i /> <span>BUILT FOR DEVELOPERS</span></div>
      </div>
      <aside className="hero-console" aria-label="Platform workflow overview">
        <div className="hero-console-head"><span>OPECLAX.AI / WORKSPACE</span><span className="console-live">● PLATFORM OVERVIEW</span></div>
        <div className="console-intro"><small>YOUR WORKFLOW</small><strong>From docs<br />to deployment.</strong><p>One clear path through your developer stack.</p></div>
        <div className="console-flow">
          <div><b>01</b><span><strong>Discover</strong><small>Guides · API reference</small></span><i>↗</i></div>
          <div><b>02</b><span><strong>Build</strong><small>Keys · Playground · Tools</small></span><i>↗</i></div>
          <div><b>03</b><span><strong>Collaborate</strong><small>Community · Support</small></span><i>↗</i></div>
        </div>
        <div className="console-foot"><span>DESIGNED FOR OPEN WORK</span><span>OPECLAX_0.4</span></div>
      </aside>
    </section>

    <section className="home-section home-modules">
      <div className="section-heading-row">
        <div><div className="eyebrow">THE PLATFORM</div><h2>Everything you need<br />to move forward.</h2></div>
        <p>Connected tools, clear documentation and a practical developer experience — without hiding the details.</p>
      </div>
      <div className="home-module-grid">{modules.map(item => ("external" in item && item.external) ? <a className="home-module" href={item.href} key={item.number} target="_blank" rel="noreferrer">
        <div className="home-module-top"><span>{item.number} / {item.tag}</span><i>↗</i></div>
        <h3>{item.title}</h3><p>{item.description}</p><span className="module-open">EXPLORE MODULE <b>→</b></span>
      </a> : <Link className="home-module" href={item.href} key={item.number}>
        <div className="home-module-top"><span>{item.number} / {item.tag}</span><i>↗</i></div>
        <h3>{item.title}</h3><p>{item.description}</p><span className="module-open">EXPLORE MODULE <b>→</b></span>
      </Link>)}</div>
    </section>

    <section className="home-section home-principles">
      <div className="section-heading-row">
        <div><div className="eyebrow">OUR APPROACH</div><h2>Better tools.<br />A more open web.</h2></div>
        <p>Inspired by the collaborative spirit of projects like MDN Web Docs, OPECLAX.AI aims to make technical knowledge accessible and developer workflows easier to understand.</p>
      </div>
      <div className="principle-grid">{principles.map(([number,title,description])=><article className="principle" key={number}><small>{number} / PRINCIPLE</small><h3>{title}</h3><p>{description}</p></article>)}</div>
      <div className="community-banner"><div><div className="eyebrow">OPEN COLLABORATION</div><h3>Good technology grows<br />when people build together.</h3><p>Share knowledge, improve documentation, contribute code and help welcome the next generation of builders.</p></div><Link className="button primary" href="/community">Explore the community ↗</Link></div>
    </section>

    <section className="home-bottom-cta"><div><div className="eyebrow">START BUILDING</div><h2>Clarity at every step.</h2><p>Start with the docs, explore the tools, and help shape an open developer ecosystem.</p></div><div className="actions"><Link className="button primary" href="/docs">Read the docs ↗</Link><Link className="button" href="/dashboard">Open dashboard</Link></div></section>
    <footer className="home-footer"><span>OPECLAX.AI · OPEN DEVELOPER PLATFORM</span><div><Link href="/community">Community</Link><Link href="/support">Support</Link><a href="https://github.com/zskbot/OPECLAX.AI" target="_blank" rel="noreferrer">GitHub ↗</a></div><span>BUILT FOR THE OPEN WEB</span></footer>
  </main>;
}
