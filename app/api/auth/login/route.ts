import { NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { crossSite, ipHash, json, limited } from "@/lib/guard";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const { email } = (await req.json().catch(() => ({}))) as { email?: unknown };
  if (typeof email !== "string" || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Enter a valid email." }, 400);
  if (limited("login:" + ipHash(req), 5, 15 * 60_000) || limited("login:" + email.toLowerCase(), 3, 15 * 60_000)) {
    return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
  }
  const { error } = await (await supabaseServer()).auth.signInWithOtp({ email, options: { emailRedirectTo: `${appUrl()}/auth/callback` } });
  // Same answer whether or not the email exists, so accounts can't be discovered.
  if (error && error.status !== 400) return json({ error: "Couldn't send the email right now. Try again shortly." }, 503);
  return json({ ok: true });
}
