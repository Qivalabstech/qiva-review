import Link from "next/link";
import Footer from "@/components/Footer";

export const metadata = { title: "Terms · QivaReview" };

export default function Terms() {
  return (
    <>
      <header className="top"><div className="wrap"><Link className="logo" href="/">Qiva<b>Review</b></Link></div></header>
      <main className="prose">
        <h1>Terms of service</h1>
        <p className="note">Template. Have a lawyer review it before launch.</p>
        <h2>The service</h2>
        <p>QivaReview gives businesses QR codes, a guest feedback page and a dashboard. The trial lasts 14 days; after that the service continues on a paid plan.</p>
        <h2>Fair review rules</h2>
        <p>You agree not to use QivaReview to offer rewards or discounts for reviews, to discourage negative reviews, to ask only happy guests for reviews, to tell guests what to write, or to post reviews for guests. These rules follow Google&apos;s Maps user-generated content policy and India&apos;s IS 19000:2022 standard on online consumer reviews. We may suspend accounts that break them.</p>
        <h2>Payment</h2>
        <p>Plans are billed monthly in advance. Prices exclude GST. You can cancel any time; access continues to the end of the paid month.</p>
        <h2>Liability</h2>
        <p>Google decides which reviews it shows. We do not promise any number of reviews or any rating. Our total liability is limited to the fees you paid in the last three months.</p>
        <h2>Contact</h2>
        <p>[Company name], [address], [email]. Governing law: India, courts of [city].</p>
      </main>
      <Footer />
    </>
  );
}
