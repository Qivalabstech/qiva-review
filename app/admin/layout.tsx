import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import Footer from "@/components/Footer";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · QivaReview", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Non-admins get a plain 404, so the admin area isn't advertised.
  if (!(await requireAdmin())) notFound();
  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link className="logo" href="/admin">Qiva<b>Review</b> <span style={{ fontSize: 13, fontWeight: 500, opacity: 0.8 }}>Admin</span></Link>
          <Link className="nav" href="/admin">Customers</Link>
          <Link className="nav" href="/admin/new">Onboard business</Link>
          <Link className="nav" href="/dashboard">My dashboard</Link>
        </div>
      </header>
      {children}
      <Footer />
    </>
  );
}
