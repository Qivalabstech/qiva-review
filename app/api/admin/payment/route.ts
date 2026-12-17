import { NextRequest } from "next/server";
import { crossSite, isUuid, json } from "@/lib/guard";
import { audit, requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
const METHODS = ["UPI", "Bank transfer", "Razorpay", "Cash", "Card", "Other"];

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const admin = await requireAdmin();
  if (!admin) return json({ error: "not found" }, 404);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!isUuid(b.id)) return json({ error: "invalid" }, 400);
  const amount = Math.round(Number(b.amount) * 100) / 100;
  if (!(amount > 0 && amount < 10_000_000)) return json({ error: "Enter the amount received." }, 400);
  const method = METHODS.includes(String(b.method)) ? String(b.method) : "Other";
  const paidOn = typeof b.paidOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.paidOn) ? b.paidOn : new Date().toISOString().slice(0, 10);
  const reference = typeof b.reference === "string" ? b.reference.trim().slice(0, 120) || null : null;
  const note = typeof b.note === "string" ? b.note.trim().slice(0, 500) || null : null;

  const db = supabaseAdmin();
  const { error } = await db.from("payments").insert({ business_id: b.id, amount, method, reference, note, paid_on: paidOn, recorded_by: admin.email });
  if (error) return json({ error: "Couldn't save the payment." }, 500);
  if (b.activate === true) await db.from("businesses").update({ plan: "active" }).eq("id", b.id);
  await audit(admin.email!, "payment.add", b.id, { amount, method, reference, paidOn, activated: b.activate === true });
  return json({ ok: true });
}
