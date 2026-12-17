import { NextRequest } from "next/server";
import { crossSite, json } from "@/lib/guard";
import { audit, findOrCreateUser, requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-server";
import { reviewUrl, slugify } from "@/lib/types";

export const dynamic = "force-dynamic";
const TYPES = ["Restaurant", "Cafe", "Bar", "Bakery", "Salon", "Spa", "Clinic", "Gym", "Hotel", "Retail store"];
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

// Onboard a business on an owner's behalf.
export async function POST(req: NextRequest) {
  const blocked = crossSite(req);
  if (blocked) return blocked;
  const admin = await requireAdmin();
  if (!admin) return json({ error: "not found" }, 404);

  const b = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const name = str(b.name, 120);
  const email = str(b.ownerEmail, 254).toLowerCase();
  const google = reviewUrl(str(b.google, 500));
  const city = str(b.city, 80) || null;
  const type = TYPES.includes(String(b.type)) ? String(b.type) : "Restaurant";
  const tables = Math.min(100, Math.max(0, parseInt(String(b.tables), 10) || 0));
  const phoneRaw = str(b.phone, 30);
  const phone = phoneRaw ? phoneRaw.replace(/[^\d+]/g, "").slice(0, 16) : null;
  const plan = b.plan === "active" ? "active" : "trial";
  const trialDays = Math.min(90, Math.max(1, parseInt(String(b.trialDays), 10) || 14));

  if (!name) return json({ error: "Add the business name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: "Add the owner's email." }, 400);
  if (!/^https:\/\/\S+$/.test(google)) return json({ error: "Add a valid Google review link or Place ID." }, 400);
  if (phone && phone.replace(/\D/g, "").length < 10) return json({ error: "Enter the full WhatsApp number with country code." }, 400);

  const owner = await findOrCreateUser(email);
  if (!owner) return json({ error: "Couldn't create the owner's account. Check the email." }, 400);

  const slug = `${slugify(name)}-${crypto.randomUUID().slice(0, 6)}`;
  const { data, error } = await supabaseAdmin()
    .from("businesses")
    .insert({
      owner_id: owner.id, name, slug, type, city, google_review_url: google, tables, manager_whatsapp: phone, plan,
      trial_ends_at: new Date(Date.now() + trialDays * 86400_000).toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) return json({ error: "Couldn't save the business." }, 500);
  await audit(admin.email!, "business.create", data.id, { name, ownerEmail: email, plan, trialDays, newOwner: owner.created });
  return json({ id: data.id });
}
