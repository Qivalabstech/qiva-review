import { NextRequest, NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase-server";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (code && code.length < 200) await (await supabaseServer()).auth.exchangeCodeForSession(code);
  // Fixed destination: never redirect to an address taken from the request.
  return NextResponse.redirect(`${appUrl()}/dashboard`);
}
