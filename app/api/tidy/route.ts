import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-server";
import { crossSite, ipHash, isUuid, json, limited } from "@/lib/guard";
import { ask, TIDY_PROMPT } from "@/lib/ai";

export const dynamic = "force-dynamic";
const MAX_TIDY_PER_REVIEW = 5;

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const { id, token, text } = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  if (!isUuid(id) || !isUuid(token) || typeof text !== "string" || !text.trim()) return json({ error: "invalid" }, 400);
  if (limited("tidy:" + ipHash(req), 20, 3600_000)) return json({ error: "too many requests" }, 429);

  // Only a guest with a live feedback row may use the AI, a few times per review, which stops abuse of the endpoint.
  const db = supabaseAdmin();
  const { data: row } = await db.from("feedback").select("created_at, tidy_count").eq("id", id).eq("edit_token", token).maybeSingle();
  if (!row || Date.now() - new Date(row.created_at).getTime() > 6 * 3600_000) return json({ error: "not found" }, 404);
  if (row.tidy_count >= MAX_TIDY_PER_REVIEW) return json({ error: "limit reached" }, 429);
  await db.from("feedback").update({ tidy_count: row.tidy_count + 1 }).eq("id", id);

  try {
    return json({ text: await ask(TIDY_PROMPT + text.slice(0, 1500), 500) });
  } catch {
    return json({ error: "ai unavailable" }, 503);
  }
}
