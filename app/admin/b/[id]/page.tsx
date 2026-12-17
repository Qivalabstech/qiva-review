import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-server";
import { appUrl } from "@/lib/env";
import { isUuid } from "@/lib/guard";
import { guestUrl } from "@/lib/qr";
import type { Business, Feedback } from "@/lib/types";
import { Badge } from "@/components/admin/AdminTable";
import PlanControls from "@/components/admin/PlanControls";
import PaymentForm from "@/components/admin/PaymentForm";
import InviteBox from "@/components/admin/InviteBox";
import s from "../../admin.module.css";

export const dynamic = "force-dynamic";
const inr = (n: number) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const day = (t: string) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ new?: string }> };

export default async function BusinessDetail({ params, searchParams }: Props) {
  if (!(await requireAdmin())) notFound();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!isUuid(id)) notFound();
  const db = supabaseAdmin();
  const { data: b } = await db.from("businesses").select("*").eq("id", id).maybeSingle();
  if (!b) notFound();
  const biz = b as Business & { city: string | null };
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();

  const [owner, { data: stats }, { data: fb }, { data: pays }, { data: log }] = await Promise.all([
    db.auth.admin.getUserById(biz.owner_id),
    db.rpc("admin_business_stats", { since }),
    db.from("feedback").select("id, table_no, rating, tags, text, opened_google, private, alert, created_at").eq("business_id", id).gt("rating", 0).order("created_at", { ascending: false }).limit(20),
    db.from("payments").select("*").eq("business_id", id).order("paid_on", { ascending: false }).limit(50),
    db.from("admin_audit").select("at, admin_email, action, detail").eq("business_id", id).order("at", { ascending: false }).limit(20),
  ]);
  const ownerEmail = owner.data?.user?.email || "";
  const ownerLastIn = owner.data?.user?.last_sign_in_at;
  const x = ((stats || []) as { business_id: string; scans: number; rated: number; avg_rating: number | null; google: number; alerts: number; saved: number }[]).find((r) => r.business_id === id);
  const daysLeft = Math.ceil((new Date(biz.trial_ends_at).getTime() - Date.now()) / 86400_000);
  const status = biz.plan === "trial" && daysLeft <= 0 ? "expired" : biz.plan;
  const base = appUrl();
  const totalPaid = (pays || []).reduce((a, p) => a + Number(p.amount), 0);

  return (
    <main className="wrap" style={{ padding: "28px 20px 60px" }}>
      <p className="note"><Link href="/admin">← All customers</Link></p>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "end" }}>
        <div>
          <h2 style={{ margin: 0 }}>{biz.name}</h2>
          <p className="note" style={{ margin: "4px 0 0" }}>{[biz.type, biz.city].filter(Boolean).join(" · ")}</p>
        </div>
        <Badge status={status} daysLeft={daysLeft} />
      </div>

      {sp.new && <InviteBox name={biz.name} email={ownerEmail} phone={biz.manager_whatsapp} loginUrl={`${base}/login`} />}

      <div className={s.kpis}>
        {([["Scans, 30d", x?.scans ?? 0], ["Rated", x?.rated ?? 0], ["Avg rating", x?.avg_rating ?? "–"], ["Opened Google", x?.google ?? 0], ["Manager calls", x?.alerts ?? 0], ["Tables saved", x?.saved ?? 0]] as const).map(([l, n]) => (
          <div key={l} className={s.kpi}><div className={s.n}>{n}</div><div className={s.l}>{l}</div></div>
        ))}
      </div>

      <div className={s.grid2}>
        <div className="card">
          <h3>Details</h3>
          <dl className={s.facts}>
            <dt>Owner</dt><dd>{ownerEmail || "unknown"}{ownerLastIn ? <span className="note"> · last login {day(ownerLastIn)}</span> : <span className="note"> · hasn&apos;t logged in yet</span>}</dd>
            <dt>Manager WhatsApp</dt><dd>{biz.manager_whatsapp || "–"}</dd>
            <dt>Tables</dt><dd>{biz.tables}</dd>
            <dt>Google link</dt><dd><a href={biz.google_review_url} target="_blank" rel="noopener noreferrer">Open</a></dd>
            <dt>Guest page</dt><dd><a href={guestUrl(base, biz.slug)} target="_blank" rel="noopener noreferrer">{guestUrl(base, biz.slug)}</a></dd>
            <dt>Joined</dt><dd>{day(biz.created_at)}</dd>
            <dt>Trial ends</dt><dd>{day(biz.trial_ends_at)}</dd>
            <dt>Business ID</dt><dd className="note">{biz.slug}</dd>
          </dl>
          <div className="row" style={{ marginTop: 14 }}>
            <Link className="btn dark" href={`/admin/b/${id}/print`}>Print table tents</Link>
          </div>
        </div>
        <div className="card">
          <h3>Plan</h3>
          <PlanControls id={id} status={status} />
          <h3 style={{ marginTop: 22 }}>Record a payment</h3>
          <PaymentForm id={id} isActive={biz.plan === "active"} />
        </div>
      </div>

      <div className={s.grid2}>
        <div className="card">
          <h3>Recent feedback</h3>
          {!fb?.length ? <p className="note">No rated feedback yet.</p> : (fb as Feedback[]).map((f) => (
            <div key={f.id} className={s.fb}>
              <span className={s.st}>{"★".repeat(f.rating)}</span> <span className="note">{f.table_no ? `Table ${f.table_no}` : "Counter"} · {day(f.created_at)}{f.opened_google ? " · opened Google" : ""}{f.alert ? " · called manager" : ""}</span>
              {f.text && <p>{f.text}</p>}
            </div>
          ))}
        </div>
        <div className="card">
          <h3>Payments <span className="note">({inr(totalPaid)} total)</span></h3>
          {!pays?.length ? <p className="note">No payments recorded.</p> : (
            <div className={s.scroll}><table>
              <thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Reference</th></tr></thead>
              <tbody>{pays.map((p) => <tr key={p.id}><td>{day(p.paid_on)}</td><td>{inr(p.amount)}</td><td>{p.method}</td><td className={s.sub}>{p.reference || p.note || ""}</td></tr>)}</tbody>
            </table></div>
          )}
          <h3 style={{ marginTop: 22 }}>Activity log</h3>
          {!log?.length ? <p className="note">No admin actions yet.</p> : log.map((l, i) => (
            <div key={i} className={s.sub} style={{ padding: "4px 0" }}>{day(l.at)} · {l.action.replace(".", " ")} · {l.admin_email}</div>
          ))}
        </div>
      </div>
    </main>
  );
}
