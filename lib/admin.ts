import "server-only";
import { currentUser, supabaseAdmin } from "@/lib/supabase-server";

/** Admin access is a server setting: ADMIN_EMAILS=you@qivalabs.com,partner@qivalabs.com */
function adminEmails() {
  return (process.env.ADMIN_EMAILS || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

/** The signed-in admin, or null. Requires a confirmed email that is on the list. */
export async function requireAdmin() {
  const u = await currentUser();
  if (!u?.email || !u.email_confirmed_at) return null;
  return adminEmails().includes(u.email.toLowerCase()) ? u : null;
}

export async function audit(adminEmail: string, action: string, businessId: string | null, detail: Record<string, unknown> = {}) {
  await supabaseAdmin().from("admin_audit").insert({ admin_email: adminEmail, action, business_id: businessId, detail });
}

/** user id -> email for all owners (paged). */
export async function emailMap() {
  const map = new Map<string, string>();
  const auth = supabaseAdmin().auth.admin;
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await auth.listUsers({ page, perPage: 1000 });
    if (error || !data?.users?.length) break;
    data.users.forEach((u) => u.email && map.set(u.id, u.email));
    if (data.users.length < 1000) break;
  }
  return map;
}

/** Finds the owner's account, or creates it (confirmed, no email sent). They log in with their email at /login. */
export async function findOrCreateUser(email: string): Promise<{ id: string; created: boolean } | null> {
  const auth = supabaseAdmin().auth.admin;
  const { data, error } = await auth.createUser({ email, email_confirm: true });
  if (data?.user) return { id: data.user.id, created: true };
  if (error && !/already|registered|exists/i.test(error.message)) return null;
  for (const [id, e] of await emailMap()) if (e.toLowerCase() === email.toLowerCase()) return { id, created: false };
  return null;
}

export const PLAN_LABEL: Record<string, string> = { trial: "Trial", active: "Active", paused: "Paused" };
