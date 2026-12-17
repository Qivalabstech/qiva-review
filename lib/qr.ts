export function guestUrl(base: string, slug: string, table?: number | null) {
  return `${base.replace(/\/$/, "")}/r/${slug}${table ? `?t=${table}` : ""}`;
}
