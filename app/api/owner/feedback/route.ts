import { NextRequest } from "next/server";
import { isUuid, json } from "@/lib/guard";
import { FEEDBACK_COLS, ownerBusiness } from "@/lib/owner-api";

export const dynamic = "force-dynamic";

// The live board polls this. ?since= returns only rows changed after that time.
export async function GET(req: NextRequest) {
  const b = req.nextUrl.searchParams.get("b");
  const since = req.nextUrl.searchParams.get("since");
  if (!isUuid(b)) return json({ error: "invalid" }, 400);
  const o = await ownerBusiness(b);
  if (!o) return json({ error: "not found" }, 404);
  let q = o.db.from("feedback").select(FEEDBACK_COLS).eq("business_id", b);
  if (since && !Number.isNaN(Date.parse(since))) q = q.gt("updated_at", new Date(since).toISOString());
  else q = q.gte("created_at", new Date(Date.now() - 30 * 86400_000).toISOString());
  const { data, error } = await q.order("updated_at", { ascending: false }).limit(2000);
  if (error) return json({ error: "could not load" }, 500);
  return json({ rows: data || [], now: new Date().toISOString() });
}
