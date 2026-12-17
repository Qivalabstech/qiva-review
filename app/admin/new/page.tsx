import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import OnboardForm from "@/components/admin/OnboardForm";

export const dynamic = "force-dynamic";

export default async function NewBusiness() {
  if (!(await requireAdmin())) notFound();
  return (
    <main className="wrap" style={{ padding: "28px 20px 60px", maxWidth: 760 }}>
      <h2>Onboard a business</h2>
      <p className="note">Creates the business under the owner&apos;s email. If they don&apos;t have an account yet, one is made for them. They log in at the app with that email and their QR codes are ready.</p>
      <OnboardForm />
    </main>
  );
}
