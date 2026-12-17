"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { reviewUrl, type Business } from "@/lib/types";
import { guestUrl } from "@/lib/qr";

const TYPES = ["Restaurant", "Cafe", "Bar", "Bakery", "Salon", "Spa", "Clinic", "Gym", "Hotel", "Retail store"];

export default function SetupForm({ biz, count, appUrl }: { biz: Business | null; count: number; appUrl: string }) {
  const router = useRouter();
  const [name, setName] = useState(biz?.name || "");
  const [type, setType] = useState(biz?.type || "Restaurant");
  const [google, setGoogle] = useState(biz?.google_review_url || "");
  const [tables, setTables] = useState(String(biz?.tables ?? 6));
  const [phone, setPhone] = useState(biz?.manager_whatsapp || "");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [qrs, setQrs] = useState<{ label: string; url: string; img: string }[]>([]);

  useEffect(() => {
    if (!biz) return;
    const items = [{ label: "Counter", url: guestUrl(appUrl, biz.slug) }].concat(
      Array.from({ length: biz.tables }, (_, i) => ({ label: `Table ${i + 1}`, url: guestUrl(appUrl, biz.slug, i + 1) }))
    );
    Promise.all(items.map(async (it) => ({ ...it, img: await QRCode.toDataURL(it.url, { margin: 1, width: 320, errorCorrectionLevel: "M" }) }))).then(setQrs);
  }, [biz, appUrl]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const url = reviewUrl(google);
    if (!url) { setMsg("Add your Google review link or Place ID."); return; }
    setBusy(true); setMsg("Saving…");
    try {
      const r = await fetch("/api/owner/business", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id: biz?.id, name, type, google, tables, phone }),
      });
      const d = await r.json().catch(() => ({}));
      setBusy(false);
      if (!r.ok) { setMsg(d.error || "Couldn't save."); return; }
      if (biz) { setMsg("Saved."); router.refresh(); }
      else { router.push(`/dashboard/setup?b=${d.id}`); router.refresh(); }
    } catch { setBusy(false); setMsg("Network error. Try again."); }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,380px),1fr))", gap: 28, alignItems: "start" }}>
      <form className="card" onSubmit={save}>
        <h2>{biz ? "Business details" : count ? "Add another business" : "Set up your business"}</h2>
        <label htmlFor="name">Business name</label>
        <input id="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Spice Route Kitchen" />
        <label htmlFor="type">Type</label>
        <select id="type" value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <label htmlFor="google">Google review link or Place ID</label>
        <input id="google" required value={google} onChange={(e) => setGoogle(e.target.value)} placeholder="https://g.page/r/.../review or ChIJ..." />
        <p className="note">In Google Business Profile, tap &quot;Ask for reviews&quot; and copy the link. Or paste your Place ID.</p>
        <label htmlFor="tables">Number of tables</label>
        <input id="tables" type="number" min={0} max={100} value={tables} onChange={(e) => setTables(e.target.value)} />
        <label htmlFor="phone">Manager&apos;s WhatsApp number</label>
        <input id="phone" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98xxxxxx10" />
        <p className="note">Gets a WhatsApp message when a guest calls the manager (Pro plan).</p>
        <div className="row" style={{ marginTop: 18 }}>
          <button className="hot" disabled={busy}>{biz ? "Save changes" : "Create & make QR codes"}</button>
          {biz && <Link className="btn" href="/dashboard/setup?new=1">Add another business</Link>}
        </div>
        <p className="note" role="status">{msg}</p>
      </form>

      <div>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h2 style={{ margin: 0 }}>QR codes</h2>
          {biz && <Link className="btn dark" href={`/dashboard/print?b=${biz.id}`}>Print table tents</Link>}
        </div>
        {!biz ? <p className="note">Save your business to get its QR codes.</p> : (
          <>
            <p className="note">Each code opens the guest page for that table. Open one on your phone to test it.</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(160px,1fr))", gap: 12, marginTop: 12 }}>
              {qrs.map((q) => (
                <div key={q.url} className="card" style={{ padding: 12, textAlign: "center" }}>
                  <b>{q.label}</b>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={q.img} alt={`QR code for ${q.label}`} style={{ width: "100%", height: "auto", display: "block", margin: "6px 0", background: "#fff", borderRadius: 8 }} />
                  <a className="note" href={q.url} target="_blank" rel="noopener noreferrer">Open</a>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
