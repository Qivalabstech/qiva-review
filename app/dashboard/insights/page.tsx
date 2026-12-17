import { redirect } from "next/navigation";
import { loadOwner } from "@/lib/owner";
import Insights from "@/components/Insights";
import BizPicker from "@/components/BizPicker";

export const dynamic = "force-dynamic";

export default async function Page({ searchParams: spP }: { searchParams: Promise<{ b?: string }> }) {
  const searchParams = await spP;
  const { list, current } = await loadOwner(searchParams.b);
  if (!current) redirect("/dashboard/setup");
  return (
    <main className="wrap" style={{ padding: "32px 20px 60px" }}>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "end" }}>
        <h2 style={{ margin: 0 }}>Insights for {current.name}</h2>
        <BizPicker list={list} current={current.id} />
      </div>
      <Insights businessId={current.id} />
    </main>
  );
}
