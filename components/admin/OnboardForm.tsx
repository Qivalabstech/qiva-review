"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const TYPES = ["Restaurant", "Cafe", "Bar", "Bakery", "Salon", "Spa", "Clinic", "Gym", "Hotel", "Retail store"];

export default function OnboardForm() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", type: "Restaurant", city: "", google: "", tables: "6", phone: "", ownerEmail: "", plan: "trial", trialDays: "14" });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("Creating…");
    try {
      const r = await fetch("/api/admin/business", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(f) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(d.error || "Couldn't create."); setBusy(false); return; }
      router.push(`/admin/b/${d.id}?new=1`);
    } catch { setMsg("Network error. Try again."); setBusy(false); }
  }

  return (
    <form className="card" onSubmit={submit}>
      <h3>Business</h3>
      <label htmlFor="name">Business name</label>
      <input id="name" required maxLength={120} value={f.name} onChange={set("name")} placeholder="Spice Route Kitchen" />
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", gap: "0 14px" }}>
        <div><label htmlFor="type">Type</label><select id="type" value={f.type} onChange={set("type")}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div><label htmlFor="city">City / area</label><input id="city" maxLength={80} value={f.city} onChange={set("city")} placeholder="Koramangala, Bengaluru" /></div>
        <div><label htmlFor="tables">Tables</label><input id="tables" type="number" min={0} max={100} value={f.tables} onChange={set("tables")} /></div>
      </div>
      <label htmlFor="google">Google review link or Place ID</label>
      <input id="google" required value={f.google} onChange={set("google")} placeholder="https://g.page/r/.../review or ChIJ..." />
      <p className="note">Find the Place ID by searching the business on Google&apos;s Place ID Finder, or ask the owner for the &quot;Ask for reviews&quot; link from their Business Profile.</p>

      <h3 style={{ marginTop: 24 }}>Owner</h3>
      <label htmlFor="email">Owner&apos;s email (they log in with this)</label>
      <input id="email" type="email" required value={f.ownerEmail} onChange={set("ownerEmail")} placeholder="owner@example.com" />
      <label htmlFor="phone">Manager&apos;s WhatsApp number</label>
      <input id="phone" inputMode="tel" value={f.phone} onChange={set("phone")} placeholder="+91 98xxxxxx10" />

      <h3 style={{ marginTop: 24 }}>Plan</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,200px),1fr))", gap: "0 14px" }}>
        <div><label htmlFor="plan">Start on</label>
          <select id="plan" value={f.plan} onChange={set("plan")}><option value="trial">Free trial</option><option value="active">Paid (active now)</option></select></div>
        {f.plan === "trial" && <div><label htmlFor="days">Trial length (days)</label><input id="days" type="number" min={1} max={90} value={f.trialDays} onChange={set("trialDays")} /></div>}
      </div>
      <div className="row" style={{ marginTop: 20 }}>
        <button className="hot" disabled={busy}>Create business</button>
        <span className="note" role="status">{msg}</span>
      </div>
    </form>
  );
}
