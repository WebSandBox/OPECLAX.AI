import Image from "next/image";
import Link from "next/link";

const colors = [
  ["Cobalt", "#2B5BFF", "Primary action, data lines and platform energy."],
  ["Electric violet", "#8A2BE2", "API layers, automation and creative emphasis."],
  ["Mint signal", "#65BB8A", "Ready state, cursor motif and positive system feedback."],
  ["Ink", "#0A0A0C", "The open surface for code, docs and precise contrast."]
];

const voice = [
  ["Say", "Read the contract before you ship.", "Direct, useful, specific."],
  ["Say", "Keys once. Signals always.", "Short, memorable, operational."],
  ["Avoid", "The future of everything.", "Generic claims without a product boundary."],
  ["Avoid", "Enterprise-grade magic.", "Unverifiable language and inflated readiness." ]
];

export default function BrandPage() {
  return <main className="shell brand-page">
    <section className="brand-hero">
      <div><div className="eyebrow"><span className="status-pulse" /> OPECLAX.AI / BRAND SYSTEM 01</div><h1>Open infrastructure<br /><em>with a clear signal.</em></h1><p>Brand guidelines for OPECLAX.AI — an open developer portal and API platform. The system is precise enough for code and warm enough for collaboration.</p></div>
      <div className="brand-hero-mark"><Image src="/brand/okk-mark.svg" alt="OPECLAX.AI mark" width={160} height={160} unoptimized /><span>MARK / 01</span></div>
    </section>

    <section className="brand-section brand-logo-section" id="logo">
      <div className="brand-section-head"><div><div className="eyebrow">01 / LOGO SYSTEM</div><h2>One mark.<br /><em>Many surfaces.</em></h2></div><p>The open container represents a repository. The mint spark is intelligence operating inside it. The mark should stay simple enough for a favicon and distinct enough for a developer portal.</p></div>
      <div className="brand-lockup-stage"><Image src="/brand/okk-lockup-light.svg" alt="OPECLAX.AI horizontal lockup" width={520} height={160} unoptimized /><span>PRIMARY HORIZONTAL LOCKUP / DARK SURFACE</span></div>
      <div className="brand-logo-grid"><article><Image src="/brand/okk-mark.svg" alt="OPECLAX.AI mark" width={160} height={160} unoptimized /><strong>Mark</strong><small>Use for app icon, favicon, avatar and compact navigation.</small></article><article><Image src="/brand/okk-lockup.svg" alt="OPECLAX.AI lockup" width={520} height={160} unoptimized /><strong>Lockup</strong><small>Use when the identity needs a name and descriptor together.</small></article><article><Image src="/brand/okk-monochrome.svg" alt="OPECLAX.AI monochrome lockup" width={520} height={160} unoptimized /><strong>Monochrome</strong><small>Use for print, legal documents and one-color partner contexts.</small></article></div>
      <div className="brand-rules"><div><span>SAFE AREA</span><strong>Keep one spark-width of clear space around the mark.</strong></div><div><span>MINIMUM</span><strong>Mark: 20 px. Lockup: 132 px wide on screen.</strong></div><div><span>NEVER</span><strong>Do not rotate, stretch, outline or add effects to the mark.</strong></div></div>
    </section>

    <section className="brand-section" id="color">
      <div className="brand-section-head"><div><div className="eyebrow">02 / COLOR SYSTEM</div><h2>Signals over<br /><em>decoration.</em></h2></div><p>Cobalt carries the platform. Violet adds an API layer. Mint confirms that a system is ready. Ink gives every signal room to be read.</p></div>
      <div className="brand-color-grid">{colors.map(([name, hex, usage]) => <article className={`brand-swatch swatch-${name.toLowerCase().replace(" ", "-")}`} key={name}><div className="swatch-block"/><div className="swatch-meta"><strong>{name}</strong><span>{hex}</span></div><p>{usage}</p></article>)}</div>
    </section>

    <section className="brand-section" id="type">
      <div className="brand-section-head"><div><div className="eyebrow">03 / TYPOGRAPHY</div><h2>Editorial weight.<br /><em>Terminal precision.</em></h2></div><p>Manrope keeps product language open and readable. JetBrains Mono turns routes, versions and implementation detail into a visible system layer.</p></div>
      <div className="type-specimen"><div className="type-display"><small>DISPLAY / MANROPE 800</small><strong>Read the<br /><em>contract.</em></strong></div><div className="type-body"><small>BODY / MANROPE 500</small><p>Use sentence case. Keep one idea per line. Prefer a concrete verb over a broad promise.</p></div><div className="type-code"><small>CODE / JETBRAINS MONO 500</small><code>POST /api/v1/echo</code><code>scope: echo:write</code></div></div>
    </section>

    <section className="brand-section" id="voice">
      <div className="brand-section-head"><div><div className="eyebrow">04 / VOICE</div><h2>Precise. Open.<br /><em>Capable.</em></h2></div><p>OPECLAX.AI speaks like a good maintainer: it names the surface, states the boundary and invites the next useful contribution.</p></div>
      <div className="brand-voice-grid">{voice.map(([mode, line, note], index) => <article className={mode === "Avoid" ? "voice-avoid" : ""} key={`${mode}-${index}`}><span>{mode.toUpperCase()} / {String(index + 1).padStart(2, "0")}</span><strong>{line}</strong><small>{note}</small></article>)}</div>
    </section>

    <section className="brand-section" id="ui">
      <div className="brand-section-head"><div><div className="eyebrow">05 / PRODUCT APPLICATION</div><h2>Make the interface<br /><em>feel reviewable.</em></h2></div><p>Use dark surfaces, 1px dividers, status dots and mono metadata. UI should feel like a readable control surface, not an ornamental dashboard.</p></div>
      <div className="brand-ui-demo"><div className="demo-bar"><span>OPECLAX.AI / API KEY</span><span className="demo-live"><b /> ACTIVE</span></div><div className="demo-content"><div className="demo-line"><small>KEY ID</small><code>okk_key_4b7e••••••••</code><span>REDACTED</span></div><div className="demo-line"><small>SCOPES</small><code>echo:write · docs:read</code><span>2 SCOPES</span></div><div className="demo-line"><small>EXPIRES</small><code>2026-12-31</code><span>90 DAYS</span></div></div><div className="demo-footer"><span>RAW KEY SHOWN ONCE</span><Link href="/dashboard">Open dashboard →</Link></div></div>
      <div className="brand-do-dont"><div><span>DO</span><p>Use one clear action, one status, one next step.</p></div><div><span>DON’T</span><p>Hide important security states behind decorative motion or vague copy.</p></div></div>
    </section>

    <section className="brand-final"><div className="eyebrow">OPECLAX.AI / BRAND SYSTEM</div><h2>Build in the open.<br /><em>Keep the signal.</em></h2><p>For the editable assets, start with the SVG system in <code>/public/brand</code>.</p><Link className="button primary" href="/">Back to the platform ↗</Link></section>
  </main>;
}
