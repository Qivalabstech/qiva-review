import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase-server";
import type { Business } from "@/lib/types";

/** Loads the signed-in owner and their businesses; picks ?b= or the first one. */
export async function loadOwner(b?: string) {
  const db = await supabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data } = await db.from("businesses").select("*").order("created_at");
  const list = (data || []) as Business[];
  const current = list.find((x) => x.id === b) || list[0] || null;
  return { user: auth.user, list, current };
}
