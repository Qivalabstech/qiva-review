import { NextRequest } from "next/server";
import { crossSite, isUuid, json } from "@/lib/guard";
import { supabaseServer } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const { id } = (await req.json().catch(() => ({}))) as { id?: unknown };
  if (!isUuid(id)) return json({ error: "invalid" }, 400);
  const db = await supabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return json({ error: "unauthorized" }, 401);
  // Row level security limits this to the owner's own feedback.
  const { data, error } = await db.from("feedback").update({ alert: "resolved", resolved_at: new Date().toISOString() }).eq("id", id).eq("alert", "open").select("id");
  if (error) return json({ error: "could not save" }, 500);
  return json({ ok: true, changed: data?.length || 0 });
}
