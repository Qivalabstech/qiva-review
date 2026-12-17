import { Suspense } from "react";
import DashNav from "@/components/DashNav";
import Footer from "@/components/Footer";

export default function DashLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Suspense><DashNav /></Suspense>
      {children}
      <Footer />
    </>
  );
}
