import { NextRequest } from "next/server";
import { crossSite, isUuid, json } from "@/lib/guard";
import { audit, requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const admin = await requireAdmin();
  if (!admin) return json({ error: "not found" }, 404);

  const { id, action, days } = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!isUuid(id)) return json({ error: "invalid" }, 400);
  const db = supabaseAdmin();
  const { data: biz } = await db.from("businesses").select("plan, trial_ends_at").eq("id", id).maybeSingle();
  if (!biz) return json({ error: "not found" }, 404);

  let patch: Record<string, unknown>;
  if (action === "activate") patch = { plan: "active" };
  else if (action === "pause") patch = { plan: "paused" };
  else if (action === "extend") {
    const d = Math.min(365, Math.max(1, parseInt(String(days), 10) || 7));
    const from = Math.max(Date.now(), new Date(biz.trial_ends_at).getTime());
    patch = { plan: "trial", trial_ends_at: new Date(from + d * 86400_000).toISOString() };
  } else return json({ error: "invalid action" }, 400);

  const { error } = await db.from("businesses").update(patch).eq("id", id);
  if (error) return json({ error: "Couldn't save." }, 500);
  await audit(admin.email!, "plan." + action, id, { from: biz.plan, ...patch });
  return json({ ok: true });
}
