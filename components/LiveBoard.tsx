"use client";
import { useEffect, useMemo, useState } from "react";
import { TAGS, type Feedback } from "@/lib/types";
import s from "./board.module.css";

const DAY = 86400_000;
function ago(t: string) {
  const m = Math.round((Date.now() - new Date(t).getTime()) / 60000);
  return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
}

export default function LiveBoard({ businessId }: { businessId: string }) {
  const [rows, setRows] = useState<Feedback[]>([]);
  const [range, setRange] = useState(7);
  const [status, setStatus] = useState("Loading…");
  const [, tick] = useState(0);

  useEffect(() => {
    let alive = true;
    let since = "";
    let fails = 0;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const r = await fetch(`/api/owner/feedback?b=${businessId}${since ? `&since=${encodeURIComponent(since)}` : ""}`, { cache: "no-store" });
        if (r.status === 401 || r.status === 404) { window.location.href = "/login"; return; }
        if (!r.ok) throw new Error();
        const d = (await r.json()) as { rows: Feedback[]; now: string };
        if (!alive) return;
        fails = 0;
        setStatus("");
        if (!since) setRows(d.rows.sort((a, b) => b.created_at.localeCompare(a.created_at)));
        else if (d.rows.length) {
          setRows((prev) => {
            const map = new Map(prev.map((x) => [x.id, x]));
            d.rows.forEach((x) => map.set(x.id, x));
            return [...map.values()].sort((a, b) => b.created_at.localeCompare(a.created_at));
          });
        }
        since = d.now;
      } catch {
        fails++;
        if (alive) setStatus(fails > 2 ? "Connection lost. Retrying…" : "");
      }
      if (alive) timer = setTimeout(poll, document.hidden ? 20000 : 5000);
    }
    poll();
    const t = setInterval(() => tick((x) => x + 1), 30000);
    return () => { alive = false; clearTimeout(timer); clearInterval(t); };
  }, [businessId]);

  const open = rows.filter((r) => r.alert === "open");
  useEffect(() => {
    document.title = (open.length ? `(${open.length}) ` : "") + "QivaReview";
    if (open.length && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(200);
  }, [open.length]);

  const F = useMemo(() => rows.filter((r) => Date.now() - new Date(r.created_at).getTime() < range * DAY), [rows, range]);
  const rated = F.filter((r) => r.rating > 0);
  const avg = rated.length ? (rated.reduce((a, r) => a + r.rating, 0) / rated.length).toFixed(1) : "–";
  const saved = F.filter((r) => r.alert === "resolved").length;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, c: rated.filter((r) => r.rating === n).length }));
  const dmax = Math.max(1, ...dist.map((d) => d.c));
  const tc = TAGS.map((t) => ({ t, good: rated.filter((r) => r.rating >= 4 && r.tags.includes(t)).length, bad: rated.filter((r) => r.rating <= 3 && r.tags.includes(t)).length }));
  const tmax = Math.max(1, ...tc.map((x) => x.good + x.bad));

  async function resolve(id: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, alert: "resolved" } : r)));
    await fetch("/api/owner/resolve", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) }).catch(() => {});
  }

  return (
    <>
      {status && <p className="note">{status}</p>}
      <div className={s.alerts}>
        {open.map((r) => (
          <div key={r.id} className={s.alert} role="alert">
            <b>{r.table_no ? `Table ${r.table_no}` : "Counter"}</b>
            <p>{"★".repeat(r.rating)} {r.tags.join(", ")}{r.text ? ` · “${r.text}”` : ""}<br /><span className={s.when}>{ago(r.alert_at || r.created_at)}</span></p>
            <button type="button" onClick={() => resolve(r.id)}>Handled</button>
          </div>
        ))}
      </div>

      <div className="row" role="group" aria-label="Date range">
        {[1, 7, 30].map((d) => (
          <button key={d} type="button" className={range === d ? "dark" : ""} onClick={() => setRange(d)} style={{ minHeight: 38 }}>{d === 1 ? "Today" : `${d} days`}</button>
        ))}
      </div>

      <div className={s.kpis}>
        {[["Scans", F.length], ["Rated", rated.length], ["Avg rating", avg], ["Opened Google", F.filter((r) => r.opened_google).length], ["Tables saved", saved]].map(([l, n], i) => (
          <div key={l as string} className={`${s.kpi} ${i === 4 ? s.hot : ""}`}><div className={s.n}>{n}</div><div className={s.l}>{l}</div></div>
        ))}
      </div>

      <div className={s.grid2}>
        <div className="card"><h3>Ratings</h3>
          {dist.map((d) => (
            <div key={d.n} className={s.bar}><span>{d.n} star{d.n > 1 ? "s" : ""}</span><span className={s.t}><i className={d.n <= 2 ? s.h : ""} style={{ width: `${(d.c / dmax) * 100}%` }} /></span><span>{d.c}</span></div>
          ))}
        </div>
        <div className="card"><h3>What guests mention</h3>
          {tc.map((x) => (
            <div key={x.t} className={s.bar}><span>{x.t}</span><span className={s.t} style={{ display: "flex" }}><i style={{ width: `${(x.good / tmax) * 100}%` }} /><i className={s.h} style={{ width: `${(x.bad / tmax) * 100}%` }} /></span><span>{x.good + x.bad}</span></div>
          ))}
          <p className="note">Dark: praised (4–5 stars). Red: flagged as an issue (1–3 stars).</p>
        </div>
      </div>

      <div className="card"><h3>Recent feedback</h3>
        {rated.length === 0 ? <p className="note">No feedback in this period yet. Print your QR codes from Setup &amp; QR.</p> :
          rated.slice(0, 50).map((r) => (
            <div key={r.id} className={s.fb}>
              <div className={s.m}>
                <span className={s.st}>{"★".repeat(r.rating)}</span>
                <span>{r.table_no ? `Table ${r.table_no}` : "Counter"}</span>
                <span>{ago(r.created_at)}</span>
                {r.opened_google && <span className={s.tag}>Opened Google</span>}
                {r.private && <span className={s.tag}>Private</span>}
                {r.alert === "resolved" && <span className={s.tag}>Table saved</span>}
                {r.tags.map((t) => <span key={t} className={s.tag}>{t}</span>)}
              </div>
              {r.text && <p>{r.text}</p>}
            </div>
          ))}
      </div>
    </>
  );
}
