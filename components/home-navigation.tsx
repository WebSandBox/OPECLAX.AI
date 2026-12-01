"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

const explore = [
  { label: "Home", href: "/", icon: "⌂" },
  { label: "Documentation", href: "/docs", icon: "▤" },
  { label: "API Reference", href: "/docs/openapi-contract", icon: "</>" },
  { label: "Developer Tools", href: "/tools", icon: "⌘" },
  { label: "Domain Manager", href: "/domains", icon: "◎" },
  { label: "Ecosystem Repositories", href: "/ecosystem", icon: "⌘" }
];
const community = [
  { label: "Community", href: "/community" },
  { label: "Support", href: "/support" },
  { label: "GitHub", href: "https://github.com/WebSandBox/OPECLAX.AI", external: true }
];

export default function HomeNavigation() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = triggerRef.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const getFocusable = () => {
      const root = dialogRef.current;
      if (!root) return [];
      return Array.from(root.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'))
        .filter(element => element.getAttribute("aria-hidden") !== "true");
    };
    getFocusable()[0]?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); setOpen(false); return; }
      if (event.key !== "Tab") return;
      const focusable = getFocusable();
      if (!focusable.length) { event.preventDefault(); dialogRef.current?.focus(); return; }
      const first = focusable[0], last = focusable[focusable.length - 1], active = document.activeElement;
      if (event.shiftKey && (active === first || !dialogRef.current?.contains(active))) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && (active === last || !dialogRef.current?.contains(active))) { event.preventDefault(); first.focus(); }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [open]);

  const active = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");

  return (
    <div className="shell home-shell">
      <header className="topbar home-topbar">
        <Link className="wordmark" href="/" aria-label="OPECLAX.AI home">OPECLAX.AI<span> / OPEN DEVELOPER PLATFORM</span></Link>
        <nav className="home-desktop-nav" aria-label="Main navigation">
          <Link href="/docs">Docs</Link>
          <Link href="/domains" aria-current={active("/domains") ? "page" : undefined}>Domains</Link>
          <Link href="/community">Community</Link>
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/support">Support</Link>
          <a href="https://github.com/WebSandBox/OPECLAX.AI" target="_blank" rel="noreferrer">GitHub ↗</a>
        </nav>
        <Link className="topbar-cta home-desktop-cta" href="/dashboard">Open console <span>↗</span></Link>
        <button ref={triggerRef} className="home-menu-trigger" type="button" aria-label="Open navigation menu" aria-expanded={open} aria-controls="okk-mobile-menu" onClick={() => setOpen(true)}>
          <span></span><span></span><span></span>
        </button>
        {open && <div className="home-menu-layer">
          <button className="home-menu-backdrop" type="button" aria-label="Close navigation menu" onClick={() => setOpen(false)} />
          <section ref={dialogRef} className="home-menu-sheet" id="okk-mobile-menu" role="dialog" aria-modal="true" aria-label="Navigation menu" tabIndex={-1}>
            <div className="home-menu-head">
              <Link className="wordmark" href="/" onClick={() => setOpen(false)}>OPECLAX.AI</Link>
              <button className="home-menu-close" type="button" aria-label="Close menu" onClick={() => setOpen(false)}>×</button>
            </div>
            <div className="home-menu-content">
              <div className="home-menu-group">
                <h2>KHÁM PHÁ</h2>
                {explore.map(item => <Link key={item.href} className={`home-menu-link${active(item.href) ? " is-active" : ""}`} href={item.href} aria-current={active(item.href) ? "page" : undefined} onClick={() => setOpen(false)}>
                  <span className="home-menu-icon">{item.icon}</span><span>{item.label}</span>
                </Link>)}
              </div>
              <div className="home-menu-group home-menu-secondary">
                <h2>CỘNG ĐỒNG &amp; HỖ TRỢ</h2>
                {community.map(item => item.external
                  ? <a key={item.href} className="home-menu-link" href={item.href} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}><span>{item.label}</span><span className="home-menu-out">↗</span></a>
                  : <Link key={item.href} className={`home-menu-link${active(item.href) ? " is-active" : ""}`} href={item.href} onClick={() => setOpen(false)}><span>{item.label}</span></Link>)}
              </div>
            </div>
            <div className="home-menu-footer">
              <Link className={`home-menu-dashboard${active("/dashboard") ? " is-active" : ""}`} href="/dashboard" onClick={() => setOpen(false)}>Dashboard <span>→</span></Link>
              <Link className="home-menu-console" href="/dashboard" onClick={() => setOpen(false)}>Open console <span>↗</span></Link>
            </div>
          </section>
        </div>}
      </header>
    </div>
  );
}
