import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

/** Acts as the signed-in owner; row level security applies. */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(env("SUPABASE_URL"), env("SUPABASE_ANON_KEY"), {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, { ...options, httpOnly: true, secure: true, sameSite: "lax" }));
        } catch {
          /* called from a server component: middleware refreshes the session */
        }
      },
    },
  });
}

/** Service role: bypasses row level security. Server only. */
export function supabaseAdmin() {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
}

/** The signed-in owner, or null. */
export async function currentUser() {
  const { data } = await (await supabaseServer()).auth.getUser();
  return data.user;
}
