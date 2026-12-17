import { NextRequest } from "next/server";
import { crossSite, isUuid, json } from "@/lib/guard";
import { supabaseServer } from "@/lib/supabase-server";
import { reviewUrl, slugify } from "@/lib/types";

export const dynamic = "force-dynamic";
const TYPES = ["Restaurant", "Cafe", "Bar", "Bakery", "Salon", "Spa", "Clinic", "Gym", "Hotel", "Retail store"];

export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const db = await supabaseServer();
  const { data: auth } = await db.auth.getUser();
  if (!auth.user) return json({ error: "unauthorized" }, 401);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = typeof b.name === "string" ? b.name.trim().slice(0, 120) : "";
  const google = reviewUrl(typeof b.google === "string" ? b.google.slice(0, 500) : "");
  const tables = Math.min(100, Math.max(0, parseInt(String(b.tables), 10) || 0));
  const type = TYPES.includes(String(b.type)) ? String(b.type) : "Restaurant";
  const phoneRaw = typeof b.phone === "string" ? b.phone.trim() : "";
  const phone = phoneRaw ? phoneRaw.replace(/[^\d+]/g, "").slice(0, 16) : null;
  if (!name) return json({ error: "Add your business name." }, 400);
  if (!/^https:\/\/[^\s]+$/.test(google)) return json({ error: "Add a valid Google review link or Place ID." }, 400);
  if (phone && phone.replace(/\D/g, "").length < 10) return json({ error: "Enter the full WhatsApp number with country code." }, 400);

  const data = { name, type, google_review_url: google, tables, manager_whatsapp: phone };
  if (b.id !== undefined) {
    if (!isUuid(b.id)) return json({ error: "invalid" }, 400);
    const { data: rows, error } = await db.from("businesses").update(data).eq("id", b.id).select("id");
    if (error || !rows?.length) return json({ error: "Couldn't save." }, 400);
    return json({ id: b.id });
  }
  const { count } = await db.from("businesses").select("id", { count: "exact", head: true }).eq("owner_id", auth.user.id);
  if ((count ?? 0) >= 20) return json({ error: "Business limit reached. Contact us for more." }, 400);
  const slug = `${slugify(name)}-${crypto.randomUUID().slice(0, 6)}`;
  const { data: row, error } = await db.from("businesses").insert({ ...data, slug, owner_id: auth.user.id }).select("id").single();
  if (error || !row) return json({ error: "Couldn't save." }, 400);
  return json({ id: row.id });
}
