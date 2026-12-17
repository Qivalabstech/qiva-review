import { redirect } from "next/navigation";
import { loadOwner } from "@/lib/owner";
import PrintTents from "@/components/PrintTents";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function Print({ searchParams: spP }: { searchParams: Promise<{ b?: string }> }) {
  const searchParams = await spP;
  const { current } = await loadOwner(searchParams.b);
  if (!current) redirect("/dashboard/setup");
  return <PrintTents name={current.name} slug={current.slug} tables={current.tables} appUrl={appUrl()} />;
}
