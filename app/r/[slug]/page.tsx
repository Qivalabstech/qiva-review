import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase-server";
import { isActive } from "@/lib/types";
import GuestReview from "@/components/GuestReview";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ t?: string }> };

async function load(slug: string) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const { data } = await supabaseAdmin()
    .from("businesses")
    .select("id, name, google_review_url, tables, plan, trial_ends_at")
    .eq("slug", slug)
    .maybeSingle();
  return data;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const b = await load(slug);
  return { title: b ? `Rate ${b.name}` : "QivaReview", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const b = await load(slug);
  if (!b) notFound();
  if (!isActive(b)) {
    return (
      <main style={{ maxWidth: 480, margin: "0 auto", padding: "60px 20px", textAlign: "center" }}>
        <h2>This feedback page isn&apos;t available</h2>
        <p className="note">Please let the staff know. Thank you!</p>
      </main>
    );
  }
  const t = parseInt(sp.t || "", 10);
  const table = Number.isInteger(t) && t >= 1 && t <= b.tables ? t : null;
  return <GuestReview businessId={b.id} name={b.name} googleUrl={b.google_review_url} table={table} />;
}
