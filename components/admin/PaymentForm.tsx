"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

export default function PaymentForm({ id, isActive }: { id: string; isActive: boolean }) {
  const router = useRouter();
  const [f, setF] = useState({ amount: "", method: "UPI", reference: "", paidOn: today(), note: "", activate: !isActive });
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg("Saving…");
    try {
      const r = await fetch("/api/admin/payment", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, ...f }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) { setMsg("Payment recorded."); setF({ ...f, amount: "", reference: "", note: "", activate: false }); router.refresh(); }
      else setMsg(d.error || "Couldn't save.");
    } catch { setMsg("Network error."); }
    setBusy(false);
  }

  return (
    <form onSubmit={submit}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,140px),1fr))", gap: "0 12px" }}>
        <div><label htmlFor="amt">Amount (₹)</label><input id="amt" type="number" min="1" step="0.01" required value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></div>
        <div><label htmlFor="method">Method</label>
          <select id="method" value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}>{["UPI", "Bank transfer", "Razorpay", "Cash", "Card", "Other"].map((m) => <option key={m}>{m}</option>)}</select></div>
        <div><label htmlFor="paid">Date</label><input id="paid" type="date" value={f.paidOn} onChange={(e) => setF({ ...f, paidOn: e.target.value })} /></div>
      </div>
      <label htmlFor="ref">UPI / transaction reference</label>
      <input id="ref" maxLength={120} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} placeholder="e.g. UTR 4123…" />
      <label htmlFor="pnote">Note</label>
      <input id="pnote" maxLength={500} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. Pro plan, December" />
      {!isActive && (
        <label style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 500 }}>
          <input type="checkbox" checked={f.activate} onChange={(e) => setF({ ...f, activate: e.target.checked })} style={{ width: 20, height: 20 }} />
          Also activate their paid plan
        </label>
      )}
      <div className="row" style={{ marginTop: 12 }}>
        <button className="dark" disabled={busy}>Record payment</button>
        <span className="note" role="status">{msg}</span>
      </div>
    </form>
  );
}
