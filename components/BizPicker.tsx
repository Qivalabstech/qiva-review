"use client";
import { usePathname, useRouter } from "next/navigation";
import type { Business } from "@/lib/types";

export default function BizPicker({ list, current }: { list: Business[]; current: string }) {
  const router = useRouter();
  const path = usePathname();
  if (list.length < 2) return null;
  return (
    <div>
      <label htmlFor="biz" style={{ marginTop: 0 }}>Business</label>
      <select id="biz" value={current} onChange={(e) => router.push(`${path}?b=${e.target.value}`)} style={{ width: "auto", minWidth: 220 }}>
        {list.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </div>
  );
}
