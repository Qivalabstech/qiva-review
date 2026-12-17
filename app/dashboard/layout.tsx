import { Suspense } from "react";
import DashNav from "@/components/DashNav";
import Footer from "@/components/Footer";
import { requireAdmin } from "@/lib/admin";

export default async function DashLayout({ children }: { children: React.ReactNode }) {
  const isAdmin = !!(await requireAdmin());
  return (
    <>
      <Suspense><DashNav isAdmin={isAdmin} /></Suspense>
      {children}
      <Footer />
    </>
  );
}
