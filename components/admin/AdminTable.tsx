"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import s from "@/app/admin/admin.module.css";

export type Row = {
  id: string; name: string; city: string; type: string; owner: string; status: string; daysLeft: number;
  scans: number; rated: number; avg: number | null; google: number; lastAt: string | null; created: string;
};

const FILTERS = [["all", "All"], ["trial", "Trial"], ["ending", "Ending soon"], ["expired", "Trial ended"], ["active", "Paying"], ["paused", "Paused"], ["quiet", "No scans in 7 days"]] as const;
const ago = (t: string | null) => {
  if (!t) return "never";
  const d = Math.floor((Date.now() - new Date(t).getTime()) / 86400_000);
  return d < 1 ? "today" : d === 1 ? "yesterday" : `${d} days ago`;
};

export function Badge({ status, daysLeft }: { status: string; daysLeft?: number }) {
  const label = status === "trial" ? `Trial · ${daysLeft}d left` : status === "expired" ? "Trial ended" : status === "active" ? "Paying" : "Paused";
  return <span className={`${s.badge} ${s[status as "trial"]}`}>{label}</span>;
}

export default function AdminTable({ rows }: { rows: Row[] }) {
  const [q, setQ] = useState("");
  const [f, setF] = useState<(typeof FILTERS)[number][0]>("all");
  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (t && ![r.name, r.city, r.owner, r.type].some((v) => v.toLowerCase().includes(t))) return false;
      if (f === "all") return true;
      if (f === "ending") return r.status === "trial" && r.daysLeft <= 3;
      if (f === "quiet") return !r.lastAt || Date.now() - new Date(r.lastAt).getTime() > 7 * 86400_000;
      return r.status === f;
    });
  }, [rows, q, f]);

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <input type="search" aria-label="Search customers" placeholder="Search name, city or owner email" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 360 }} />
        <Link className="btn hot" href="/admin/new">Onboard business</Link>
      </div>
      <div className="row" role="group" aria-label="Filter" style={{ margin: "12px 0" }}>
        {FILTERS.map(([k, l]) => (
          <button key={k} type="button" className={f === k ? "dark" : ""} onClick={() => setF(k)} style={{ minHeight: 36, fontSize: 14 }}>
            {l} <span className="note" style={{ color: "inherit", opacity: 0.7 }}>{k === "all" ? rows.length : ""}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 ? <p className="note">No businesses match.</p> : (
        <div className={s.scroll}>
          <table>
            <thead><tr><th>Business</th><th>Owner</th><th>Plan</th><th>Scans 30d</th><th>Rating</th><th>Opened Google</th><th>Last scan</th></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/admin/b/${r.id}`}>{r.name}</Link><div className={s.sub}>{[r.type, r.city].filter(Boolean).join(" · ")}</div></td>
                  <td className={s.sub}>{r.owner}</td>
                  <td><Badge status={r.status} daysLeft={r.daysLeft} /></td>
                  <td>{r.scans}</td>
                  <td>{r.avg ? `${r.avg} ★ (${r.rated})` : "–"}</td>
                  <td>{r.google}</td>
                  <td className={s.sub}>{ago(r.lastAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
