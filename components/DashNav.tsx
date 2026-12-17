"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export default function DashNav() {
  const path = usePathname();
  const b = useSearchParams().get("b");
  const q = b ? `?b=${b}` : "";
  const item = (href: string, label: string) => (
    <Link className={`nav ${path === href ? "on" : ""}`} href={href + q}>{label}</Link>
  );
  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", headers: { "content-type": "application/json" }, body: "{}" }).catch(() => {});
    window.location.href = "/";
  }
  return (
    <header className="top">
      <div className="wrap">
        <Link className="logo" href={"/dashboard" + q}>Qiva<b>Review</b></Link>
        {item("/dashboard", "Live")}
        {item("/dashboard/insights", "Insights")}
        {item("/dashboard/setup", "Setup & QR")}
        <button type="button" onClick={logout} style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.3)", minHeight: 38 }}>Log out</button>
      </div>
    </header>
  );
}
