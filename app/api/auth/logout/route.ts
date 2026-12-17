import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { crossSite, json } from "@/lib/guard";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  await (await supabaseServer()).auth.signOut();
  return json({ ok: true });
}
