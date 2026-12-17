import type { Business } from "@/lib/types";
import { isActive } from "@/lib/types";
import { SALES_WHATSAPP } from "@/lib/plans";

export default function PlanBanner({ biz }: { biz: Business }) {
  const active = isActive(biz);
  if (biz.plan === "active") return null;
  const days = Math.ceil((new Date(biz.trial_ends_at).getTime() - Date.now()) / 86400_000);
  const msg = active
    ? `Free trial: ${days} day${days === 1 ? "" : "s"} left.`
    : "Your trial has ended, so guest QR codes are paused.";
  const wa = `https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent(`Hi, I want to activate QivaReview for ${biz.name} (${biz.slug})`)}`;
  return (
    <div className="banner noprint">
      <div className="wrap row">
        <span>{msg}</span>
        <a href={wa} style={{ fontWeight: 700 }}>Activate your plan on WhatsApp</a>
      </div>
    </div>
  );
}
