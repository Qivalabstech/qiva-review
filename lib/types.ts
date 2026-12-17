export type Business = {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  type: string;
  google_review_url: string;
  tables: number;
  manager_whatsapp: string | null;
  city?: string | null;
  plan: "trial" | "active" | "paused";
  trial_ends_at: string;
  created_at: string;
};

export type Feedback = {
  id: string;
  business_id: string;
  table_no: number | null;
  rating: number;
  tags: string[];
  text: string;
  tidied: boolean;
  opened_google: boolean;
  private: boolean;
  alert: "open" | "resolved" | null;
  alert_at: string | null;
  resolved_at: string | null;
  created_at: string;
  updated_at: string;
};

export const TAGS = ["Food", "Service", "Speed", "Ambience", "Value", "Cleanliness"] as const;

export function isActive(b: Pick<Business, "plan" | "trial_ends_at">) {
  return b.plan === "active" || (b.plan === "trial" && new Date(b.trial_ends_at) > new Date());
}

export function reviewUrl(input: string) {
  const g = input.trim();
  if (/^https:\/\//.test(g)) return g;
  return g ? "https://search.google.com/local/writereview?placeid=" + encodeURIComponent(g) : "";
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "biz";
}
