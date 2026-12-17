import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { supabaseAdmin } from "@/lib/supabase-server";
import { appUrl } from "@/lib/env";
import { isUuid } from "@/lib/guard";
import PrintTents from "@/components/PrintTents";

export const dynamic = "force-dynamic";

export default async function AdminPrint({ params }: { params: Promise<{ id: string }> }) {
  if (!(await requireAdmin())) notFound();
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { data: b } = await supabaseAdmin().from("businesses").select("name, slug, tables").eq("id", id).maybeSingle();
  if (!b) notFound();
  return <PrintTents name={b.name} slug={b.slug} tables={b.tables} appUrl={appUrl()} />;
}
