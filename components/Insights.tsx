"use client";
import { useState } from "react";

type Digest = { headline: string; top_complaint: string; top_praise: string; fix_today: string };

export default function Insights({ businessId }: { businessId: string }) {
  const [dig, setDig] = useState<Digest | null>(null);
  const [digMsg, setDigMsg] = useState("");
  const [review, setReview] = useState("");
  const [reply, setReply] = useState("");
  const [repMsg, setRepMsg] = useState("");
  const [copied, setCopied] = useState(false);

  async function digest() {
    setDigMsg("Reading this week's feedback…"); setDig(null);
    try {
      const r = await fetch("/api/digest", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ businessId }) });
      const d = await r.json();
      if (d.empty) setDigMsg("No rated feedback in the last 7 days yet.");
      else if (d.digest) { setDig(d.digest); setDigMsg(`Based on ${d.count} pieces of feedback from the last 7 days.`); }
      else setDigMsg("Couldn't write the digest right now. Try again in a minute.");
    } catch { setDigMsg("Couldn't write the digest right now. Try again in a minute."); }
  }

  async function draft() {
    if (!review.trim()) { setRepMsg("Paste a review first."); return; }
    setRepMsg("Drafting…"); setReply(""); setCopied(false);
    try {
      const r = await fetch("/api/reply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ businessId, review }) });
      const d = await r.json();
      if (d.reply) { setReply(d.reply); setRepMsg(""); } else setRepMsg("Couldn't draft right now. Try again in a minute.");
    } catch { setRepMsg("Couldn't draft right now. Try again in a minute."); }
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,380px),1fr))", gap: 18, marginTop: 18 }}>
      <div className="card">
        <h3>Weekly digest</h3>
        <p className="note">AI reads the last 7 days of feedback and tells you what to fix.</p>
        <button type="button" className="dark" onClick={digest}>Write this week&apos;s digest</button>
        <p className="note" role="status">{digMsg}</p>
        {dig && (
          <dl>
            {([["This week", dig.headline], ["Top complaint", dig.top_complaint], ["Top praise", dig.top_praise], ["Fix today", dig.fix_today]] as const).map(([k, v]) => (
              <div key={k} style={{ margin: "10px 0" }}><dt className="note">{k}</dt><dd style={{ margin: 0 }}>{v}</dd></div>
            ))}
          </dl>
        )}
      </div>
      <div className="card">
        <h3>Reply to a Google review</h3>
        <label htmlFor="rev" style={{ marginTop: 4 }}>Paste the review</label>
        <textarea id="rev" rows={4} value={review} onChange={(e) => setReview(e.target.value)} placeholder="Food was good but we waited 40 minutes for a table…" />
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" className="dark" onClick={draft}>Draft reply</button>
          {reply && <button type="button" onClick={() => navigator.clipboard.writeText(reply).then(() => setCopied(true))}>{copied ? "Copied" : "Copy"}</button>}
        </div>
        <p className="note" role="status">{repMsg}</p>
        {reply && <p style={{ whiteSpace: "pre-wrap" }}>{reply}</p>}
        <p className="note">Paste the reply under the review in Google Business Profile.</p>
      </div>
    </div>
  );
}
