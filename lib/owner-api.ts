import "server-only";
import { supabaseServer } from "@/lib/supabase-server";

export const FEEDBACK_COLS = "id, business_id, table_no, rating, tags, text, tidied, opened_google, private, alert, alert_at, resolved_at, created_at, updated_at";

/** Returns the owner's client and checks they own the business (row level security does the check). */
export async function ownerBusiness(businessId: string) {
  const db = await supabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return null;
  const { data } = await db.from("businesses").select("id, name, type").eq("id", businessId).maybeSingle();
  return data ? { db, user: auth.user, biz: data } : null;
}
