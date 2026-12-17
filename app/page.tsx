import Link from "next/link";
import Footer from "@/components/Footer";
import { PLANS, SALES_WHATSAPP, TRIAL_DAYS } from "@/lib/plans";
import s from "./landing.module.css";

export default function Landing() {
  return (
    <>
      <header className="top">
        <div className="wrap">
          <Link className="logo" href="/">Qiva<b>Review</b></Link>
          <a className="nav" href="#pricing">Pricing</a>
          <Link className="nav" href="/login">Log in</Link>
        </div>
      </header>
      <main>
        <section className={s.hero}>
          <div className={`wrap ${s.heroIn}`}>
            <div>
              <h1>Fix it at the table.<br /><span>Earn the review.</span></h1>
              <p>Guests scan, rate and speak their review in any language. AI tidies their words without rewriting them. If something went wrong, your manager hears about it before the bill arrives.</p>
              <div className="row" style={{ marginTop: 22 }}>
                <Link className="btn hot" href="/login">Start {TRIAL_DAYS}-day free trial</Link>
                <a className="btn" style={{ background: "transparent", color: "#fff", borderColor: "rgba(255,255,255,.35)" }} href={`https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent("Hi, I want a QivaReview demo")}`}>Book a demo on WhatsApp</a>
              </div>
              <p className={s.small}>No card needed. Set up in 5 minutes.</p>
            </div>
            <div className={s.phone} aria-hidden="true">
              <div className={s.pbiz}>Spice Route Kitchen · Table 7</div>
              <h4>How was your visit?</h4>
              <div className={s.st}><i className={s.on}>★</i><i className={s.on}>★</i><i>★</i><i>★</i><i>★</i></div>
              <div className={s.bub}>&quot;Paneer tikka thanda tha, baaki theek. Service slow thi.&quot;</div>
              <div className={s.toast}>Manager is coming to Table 7 now</div>
              <div className={s.g}>Post on Google</div>
            </div>
          </div>
        </section>

        <div className="wrap">
          <section className={s.feats}>
            <div className="card"><h3>Speak, don&apos;t type</h3><p>Guests talk for 15 seconds in Hindi, Hinglish, Tamil or English. AI fixes filler words and grammar but keeps every opinion, complaint and dish name.</p></div>
            <div className="card"><h3>Save the Table</h3><p>A 1 or 2 star rating can call the manager to that table straight away, on the dashboard and on WhatsApp. Fix it before the guest leaves.</p></div>
            <div className="card"><h3>Know what to fix</h3><p>One tap turns the week&apos;s feedback into the top complaint, the top praise and one thing to fix today. AI drafts your replies to Google reviews too.</p></div>
          </section>

          <section className={s.how}>
            <h2>How it works</h2>
            <ol>
              <li><b>Print your QR codes.</b> One per table plus one for the counter, ready to print as table tents.</li>
              <li><b>Guests rate and speak.</b> No app, no login. Their own words, tidied, posted from their own Google account.</li>
              <li><b>You see it live.</b> Alerts for unhappy tables, ratings, what guests mention, and a weekly digest.</li>
            </ol>
          </section>

          <section className={s.law}>
            <div><h2>Built to stay on Google&apos;s right side</h2><p className="note">Tools that hand guests AI-written reviews to paste, or hide unhappy guests from Google, put your listing at risk. QivaReview avoids the patterns Google&apos;s Maps policy prohibits.</p></div>
            <ul>
              <li>Every guest sees the Google button, whatever they rated. No review gating.</li>
              <li>Reviews are the guest&apos;s own words. AI only tidies them, and the guest edits before posting.</li>
              <li>No staff names or keywords pushed into reviews, and no rewards for reviews.</li>
            </ul>
          </section>

          <section id="pricing" className={s.pricing}>
            <h2>Simple pricing</h2>
            <p className="note">Every plan starts with a {TRIAL_DAYS}-day free trial. Prices exclude GST.</p>
            <div className={s.plans}>
              {PLANS.map((p) => (
                <div key={p.id} className={`card ${p.featured ? s.featured : ""}`}>
                  <h3>{p.name}</h3>
                  <div className={s.price}>{p.price} <span className="note">{p.period}</span></div>
                  <ul>{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
                  {p.id === "chain" ? (
                    <a className="btn" href={`https://wa.me/${SALES_WHATSAPP}?text=${encodeURIComponent("Hi, I run several outlets and want QivaReview")}`}>Talk to us</a>
                  ) : (
                    <Link className={`btn ${p.featured ? "hot" : ""}`} href="/login">Start free trial</Link>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
