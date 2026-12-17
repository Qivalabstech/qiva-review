import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { crossSite, ipHash, isUuid } from "@/lib/guard";
import { isActive, TAGS } from "@/lib/types";
import { sendTableAlert } from "@/lib/whatsapp";

export const dynamic = "force-dynamic";
const bad = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status, headers: { "cache-control": "no-store" } });

// A guest scan creates one feedback row and gets a private edit token for it.
export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const body = await req.json().catch(() => ({}));
  const { businessId, table } = body as { businessId?: unknown; table?: unknown };
  if (!isUuid(businessId)) return bad("invalid business");
  const db = supabaseAdmin();
  const { data: biz } = await db.from("businesses").select("id, plan, trial_ends_at, tables").eq("id", businessId).maybeSingle();
  if (!biz || !isActive(biz)) return bad("unavailable", 404);

  const ip = ipHash(req);
  const since = new Date(Date.now() - 3600_000).toISOString();
  const { count } = await db.from("feedback").select("id", { count: "exact", head: true }).eq("ip_hash", ip).gte("created_at", since);
  if ((count ?? 0) >= 30) return bad("too many requests", 429);

  const t = Number(table);
  const table_no = Number.isInteger(t) && t >= 1 && t <= Math.max(1, biz.tables) ? t : null;
  const { data, error } = await db.from("feedback").insert({ business_id: businessId, table_no, ip_hash: ip }).select("id, edit_token").single();
  if (error || !data) return bad("could not save", 500);
  return NextResponse.json({ id: data.id, token: data.edit_token });
}

// The guest updates their own row with the token.
export async function PATCH(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!isUuid(body.id) || !isUuid(body.token)) return bad("invalid");
  const db = supabaseAdmin();
  const { data: row } = await db
    .from("feedback")
    .select("id, business_id, table_no, rating, tags, text, alert, created_at")
    .eq("id", body.id)
    .eq("edit_token", body.token)
    .maybeSingle();
  if (!row) return bad("not found", 404);
  if (Date.now() - new Date(row.created_at).getTime() > 6 * 3600_000) return bad("expired", 410);

  const patch: Record<string, unknown> = {};
  if (Number.isInteger(body.rating) && (body.rating as number) >= 1 && (body.rating as number) <= 5) patch.rating = body.rating;
  if (Array.isArray(body.tags)) patch.tags = (body.tags as unknown[]).filter((t): t is string => typeof t === "string" && (TAGS as readonly string[]).includes(t));
  if (typeof body.text === "string") patch.text = body.text.slice(0, 2000);
  for (const k of ["tidied", "opened_google", "private"] as const) if (body[k] === true) patch[k] = true;

  let alertNow = false;
  if (body.alert === "open" && !row.alert) {
    patch.alert = "open";
    patch.alert_at = new Date().toISOString();
    alertNow = true;
  }
  if (!Object.keys(patch).length) return NextResponse.json({ ok: true });

  const { error } = await db.from("feedback").update(patch).eq("id", row.id);
  if (error) return bad("could not save", 500);

  let whatsapp: string | undefined;
  if (alertNow) {
    const { data: biz } = await db.from("businesses").select("manager_whatsapp").eq("id", row.business_id).maybeSingle();
    if (biz?.manager_whatsapp) {
      const rating = (patch.rating as number) ?? row.rating;
      const tags = ((patch.tags as string[]) ?? row.tags ?? []).join(", ");
      const text = ((patch.text as string) ?? row.text ?? "").slice(0, 300);
      const label = row.table_no ? `Table ${row.table_no}` : "Counter";
      const details = [`${rating} star${rating === 1 ? "" : "s"}`, tags, text && `"${text}"`].filter(Boolean).join(" · ");
      whatsapp = (await sendTableAlert(biz.manager_whatsapp, label, details).catch(() => ({ reason: "error" }))).reason;
    }
  }
  return NextResponse.json({ ok: true, whatsapp });
}
