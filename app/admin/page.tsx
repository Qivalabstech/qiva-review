import { notFound } from "next/navigation";
import { emailMap, requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-server";
import type { Business } from "@/lib/types";
import AdminTable, { type Row } from "@/components/admin/AdminTable";
import s from "./admin.module.css";

export const dynamic = "force-dynamic";
const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");

export default async function AdminHome() {
  if (!(await requireAdmin())) notFound();
  const db = supabaseAdmin();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10);
  const [{ data: biz }, { data: stats }, { data: pays }, emails] = await Promise.all([
    db.from("businesses").select("*").order("created_at", { ascending: false }).limit(5000),
    db.rpc("admin_business_stats", { since }),
    db.from("payments").select("business_id, amount, paid_on").gte("paid_on", monthStart),
    emailMap(),
  ]);
  const list = (biz || []) as (Business & { city: string | null })[];
  const st = new Map(((stats || []) as { business_id: string; scans: number; rated: number; avg_rating: number | null; google: number; saved: number; last_at: string }[]).map((x) => [x.business_id, x]));
  const now = Date.now();

  const rows: Row[] = list.map((b) => {
    const x = st.get(b.id);
    const daysLeft = Math.ceil((new Date(b.trial_ends_at).getTime() - now) / 86400_000);
    const status = b.plan === "trial" && daysLeft <= 0 ? "expired" : b.plan;
    return {
      id: b.id, name: b.name, city: b.city || "", type: b.type, owner: emails.get(b.owner_id) || "",
      status, daysLeft, scans: Number(x?.scans || 0), rated: Number(x?.rated || 0), avg: x?.avg_rating ?? null,
      google: Number(x?.google || 0), lastAt: x?.last_at || null, created: b.created_at,
    };
  });

  const revenue = (pays || []).reduce((a, p) => a + Number(p.amount), 0);
  const K: [string, string | number, boolean?][] = [
    ["Businesses", rows.length],
    ["Paying", rows.filter((r) => r.status === "active").length],
    ["On trial", rows.filter((r) => r.status === "trial").length],
    ["Trials ending in 3 days", rows.filter((r) => r.status === "trial" && r.daysLeft <= 3).length, true],
    ["Scans, 30 days", rows.reduce((a, r) => a + r.scans, 0)],
    ["Received this month", inr(revenue)],
  ];

  return (
    <main className="wrap" style={{ padding: "28px 20px 60px" }}>
      <h2 style={{ margin: 0 }}>Customers</h2>
      <div className={s.kpis}>
        {K.map(([l, n, hot]) => (
          <div key={l} className={`${s.kpi} ${hot ? s.hot : ""}`}><div className={s.n}>{n}</div><div className={s.l}>{l}</div></div>
        ))}
      </div>
      <AdminTable rows={rows} />
    </main>
  );
}
