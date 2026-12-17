import "server-only";

// Every setting is read on the server only. None is sent to the browser.
const REQUIRED = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "APP_URL", "IP_HASH_SALT"] as const;

export function env(name: (typeof REQUIRED)[number] | "ANTHROPIC_API_KEY" | "ANTHROPIC_MODEL"): string {
  const v = process.env[name];
  if (!v && (REQUIRED as readonly string[]).includes(name)) throw new Error(`Missing server setting ${name}`);
  return v || "";
}

export const appUrl = () => env("APP_URL").replace(/\/$/, "");
