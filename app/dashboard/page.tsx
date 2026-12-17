import { redirect } from "next/navigation";
import { loadOwner } from "@/lib/owner";
import LiveBoard from "@/components/LiveBoard";
import PlanBanner from "@/components/PlanBanner";
import BizPicker from "@/components/BizPicker";

export const dynamic = "force-dynamic";

export default async function Dashboard({ searchParams: spP }: { searchParams: Promise<{ b?: string }> }) {
  const searchParams = await spP;
  const { list, current } = await loadOwner(searchParams.b);
  if (!current) redirect("/dashboard/setup");
  return (
    <>
      <PlanBanner biz={current} />
      <main className="wrap" style={{ paddingBottom: 60 }}>
        <div className="row" style={{ justifyContent: "space-between", alignItems: "end", padding: "32px 0 8px" }}>
          <div><h2 style={{ margin: 0 }}>{current.name}</h2><p className="note" style={{ margin: "4px 0 0" }}>Live. Feedback appears as guests submit it.</p></div>
          <BizPicker list={list} current={current.id} />
        </div>
        <LiveBoard businessId={current.id} />
      </main>
    </>
  );
}
