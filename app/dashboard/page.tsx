"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type KeyItem = { id: string; name: string; prefix: string; scopes?: string[]; createdAt: string; revokedAt: string | null };
type User = { id: string; email: string; name: string | null; role: string };
type Usage = { totalRequests: number; activeKeys: number; last30Days: { requests: number; successRate: number; averageLatencyMs: number } };

export default function Dashboard() {
  const [user,setUser] = useState<User|null>(null); const [keys,setKeys] = useState<KeyItem[]>([]);
  const [usage,setUsage] = useState<Usage|null>(null); const [email,setEmail] = useState(""); const [password,setPassword] = useState("");
  const [name,setName] = useState(""); const [keyName,setKeyName] = useState("My application"); const [keyScopes,setKeyScopes] = useState<string[]>(["echo:write"]);
  const [newKey,setNewKey] = useState(""); const [message,setMessage] = useState("Loading account…");
  const [mode,setMode] = useState<"login"|"register">("login"); const [previewMode,setPreviewMode] = useState(false); const [ready,setReady] = useState(false);

  async function load() {
    const r=await fetch("/api/auth/me"); const j=await r.json();
    if(!r.ok || !j.user){setUser(null);setMessage("Sign in to manage your developer account.");return;}
    setUser(j.user);setMessage("");
    const [k,u]=await Promise.all([fetch("/api/keys"),fetch("/api/usage")]);
    const kj=await k.json();const uj=await u.json();if(k.ok)setKeys(kj.keys);if(u.ok)setUsage(uj);
  }
  useEffect(()=>{ if(window.location.hostname.endsWith(".workers.dev")){setPreviewMode(true);setMessage("Public Preview demo · sample data only · no account required.");setReady(true);return;} void load().finally(()=>setReady(true)); },[]);
  async function submitAuth(e:React.FormEvent) {
    e.preventDefault();setMessage("Working…");
    const r=await fetch("/api/auth/"+mode,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email,password,name})});
    const j=await r.json();if(!r.ok){setMessage(j.error?.message??"Authentication failed");return;}setPassword("");setMessage("Signed in.");await load();
  }
  async function createKey(e:React.FormEvent) {
    e.preventDefault();const r=await fetch("/api/keys",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:keyName,scopes:keyScopes})});const j=await r.json();
    if(!r.ok){setMessage(j.error?.message??"Could not create key");return;}setNewKey(j.apiKey);setKeys([j.key,...keys]);setMessage("Copy this key now. It will not be shown again.");
  }
  async function revoke(id:string){const r=await fetch("/api/keys/"+id,{method:"DELETE"});if(r.ok)setKeys(keys.map(k=>k.id===id?{...k,revokedAt:new Date().toISOString()}:k));}
  async function signOut(){await fetch("/api/auth/logout",{method:"POST"});setUser(null);setKeys([]);setUsage(null);setMessage("Signed out.");}
  return <main className="shell"><section className="page-head"><div className="eyebrow">DEVELOPER CONSOLE</div><h1>Your workspace.</h1><p>{previewMode?"Public, read-only Preview workspace. This page uses sample data and never creates or exposes real API credentials.":"Manage account access and API credentials. Raw API keys are displayed only once."}</p></section>
    {!ready ? <section className="panel"><div className="eyebrow">WORKSPACE</div><p className="hint">Preparing the workspace…</p></section> : previewMode ? <section className="panel preview-demo"><div className="eyebrow">PUBLIC PREVIEW / READ ONLY</div><h2>Explore the developer workspace.</h2><p className="hint">This is an isolated demonstration. Values below are illustrative, not connected to a real account. Sign-in, API-key creation and account mutations are disabled in Preview.</p><div className="preview-demo-grid"><div className="preview-demo-stat"><small>ENVIRONMENT</small><strong>PREVIEW</strong></div><div className="preview-demo-stat"><small>ACCESS</small><strong>PUBLIC</strong></div><div className="preview-demo-stat"><small>DATA MODE</small><strong>DEMO</strong></div><div className="preview-demo-stat"><small>API KEYS</small><strong>DISABLED</strong></div></div><div className="preview-demo-links"><Link className="button primary" href="/docs">Open Docs ↗</Link><Link className="button" href="/api/health">Service health ↗</Link><Link className="button" href="/terminal">Terminal ↗</Link><Link className="button" href="/playground">API playground ↗</Link></div></section> : !user ? <form className="auth-card" onSubmit={submitAuth}><h2>{mode==="login"?"Sign in":"Create developer account"}</h2>{mode==="register"&&<label>Display name<input value={name} onChange={e=>setName(e.target.value)} maxLength={80}/></label>}<label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" minLength={mode==="register"?12:1} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="button primary">{mode==="login"?"Sign in":"Create account"}</button><button type="button" className="text-button" onClick={()=>setMode(mode==="login"?"register":"login")}>{mode==="login"?"Need an account? Register":"Already registered? Sign in"}</button><p className="hint">{message}</p></form> : <><div className="account-bar"><div><strong>{user.name||user.email}</strong><small>{user.email} · {user.role}</small></div><button className="button" onClick={signOut}>Sign out</button></div><div className="stats-grid">{[["TOTAL REQUESTS",usage?.totalRequests??0],["ACTIVE API KEYS",usage?.activeKeys??keys.filter(k=>!k.revokedAt).length],["30D SUCCESS RATE",(usage?.last30Days.successRate??100)+"%"],["AVG LATENCY",(usage?.last30Days.averageLatencyMs??0)+" ms"]].map(([label,value])=><div className="stat" key={String(label)}><small>{label}</small><strong>{value}</strong></div>)}</div><section className="panel"><div className="panel-head"><div><div className="eyebrow">CREDENTIALS</div><h2>API keys</h2></div></div><form className="inline-form" onSubmit={createKey}><input value={keyName} onChange={e=>setKeyName(e.target.value)} aria-label="API key name" maxLength={80}/><fieldset className="scope-picker"><legend>KEY SCOPES</legend>{["echo:write","ai:execute"].map(scope=><label key={scope}><input type="checkbox" checked={keyScopes.includes(scope)} onChange={e=>setKeyScopes(current=>e.target.checked?[...current,scope]:current.filter(item=>item!==scope))}/>{scope}</label>)}</fieldset><button className="button primary" disabled={keyScopes.length===0}>Create key</button></form>{newKey&&<div className="secret"><strong>Copy this key now — it cannot be retrieved later.</strong><code>{newKey}</code><button className="button" onClick={()=>navigator.clipboard.writeText(newKey)}>Copy key</button></div>}<div className="key-list">{keys.map(k=><div className="key-row" key={k.id}><div><strong>{k.name}</strong><small>{k.prefix}•••• · {(k.scopes??["echo:write"]).join(", ")} · Created {new Date(k.createdAt).toLocaleDateString()}</small></div>{k.revokedAt?<span className="muted">REVOKED</span>:<button className="button danger" onClick={()=>revoke(k.id)}>Revoke</button>}</div>)}{keys.length===0&&<p className="hint">No API keys created yet.</p>}</div></section></>}
    <p className="hint">{message}</p></main>;
}