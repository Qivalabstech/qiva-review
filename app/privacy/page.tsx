import Link from "next/link";
import Footer from "@/components/Footer";

export const metadata = { title: "Privacy policy · QivaReview" };

export default function Privacy() {
  return (
    <>
      <header className="top"><div className="wrap"><Link className="logo" href="/">Qiva<b>Review</b></Link></div></header>
      <main className="prose">
        <h1>Privacy policy</h1>
        <p className="note">Template. Have a lawyer review it before launch, and fill in your company details.</p>
        <h2>Who we are</h2>
        <p>QivaReview is operated by QivaLabs ([registered company name], [address]). Contact: [email].</p>
        <h2>Guests who leave feedback</h2>
        <p>When you scan a QivaReview code we store your star rating, the topics you tap, the text you type or speak, the table number and the time. We store a one-way hash of your IP address to stop spam; we do not store the IP address itself. We do not ask for your name, phone number or email. Speech is turned into text by your own browser. If you press &quot;Tidy my words&quot;, your text is sent to our AI provider (Anthropic) to fix grammar and returned to you; it is not used to train their models under our agreement.</p>
        <p>Posting on Google happens in your own Google account. We never see or post your Google review.</p>
        <h2>Business owners</h2>
        <p>We store your email address, business details and the manager&apos;s WhatsApp number you enter. If WhatsApp alerts are on, alert details are sent through Meta&apos;s WhatsApp Business Platform.</p>
        <h2>Where data is kept</h2>
        <p>Data is stored with Supabase ([region]). We keep feedback while your account is active and delete it within 30 days of account closure, or sooner on request.</p>
        <h2>Your rights</h2>
        <p>Under India&apos;s Digital Personal Data Protection Act, 2023 you can ask to access, correct or erase your data. Write to [email].</p>
      </main>
      <Footer />
    </>
  );
}
