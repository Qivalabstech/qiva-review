import { loadOwner } from "@/lib/owner";
import SetupForm from "@/components/SetupForm";
import PlanBanner from "@/components/PlanBanner";
import { appUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function Setup({ searchParams: spP }: { searchParams: Promise<{ b?: string; new?: string }> }) {
  const searchParams = await spP;
  const { list, current } = await loadOwner(searchParams.b);
  const editing = searchParams.new ? null : current;
  return (
    <>
      {editing && <PlanBanner biz={editing} />}
      <main className="wrap" style={{ padding: "32px 20px 60px" }}>
        <SetupForm key={editing?.id || "new"} biz={editing} count={list.length} appUrl={appUrl()} />
      </main>
    </>
  );
}
