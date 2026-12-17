"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function PlanControls({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirmPause, setConfirmPause] = useState(false);

  async function act(action: string, days?: number) {
    setBusy(true); setMsg("Saving…"); setConfirmPause(false);
    try {
      const r = await fetch("/api/admin/plan", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, action, days }) });
      const d = await r.json().catch(() => ({}));
      setMsg(r.ok ? "Saved." : d.error || "Couldn't save.");
      if (r.ok) router.refresh();
    } catch { setMsg("Network error."); }
    setBusy(false);
  }

  return (
    <div>
      <div className="row">
        {status !== "active" && <button type="button" className="hot" disabled={busy} onClick={() => act("activate")}>Activate paid plan</button>}
        {[7, 14, 30].map((d) => <button key={d} type="button" disabled={busy} onClick={() => act("extend", d)}>+{d} days trial</button>)}
        {status !== "paused" && (confirmPause
          ? <button type="button" disabled={busy} onClick={() => act("pause")} style={{ borderColor: "var(--hot)", color: "var(--hot)" }}>Confirm pause</button>
          : <button type="button" disabled={busy} onClick={() => setConfirmPause(true)}>Pause</button>)}
      </div>
      <p className="note" role="status">{confirmPause ? "Pausing stops their guest QR codes working. Click Confirm pause to continue." : msg}</p>
    </div>
  );
}
