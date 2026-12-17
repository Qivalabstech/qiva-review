"use client";
import Link from "next/link";
import { useState } from "react";

export default function Login() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [err, setErr] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    try {
      const r = await fetch("/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email }) });
      const d = await r.json().catch(() => ({}));
      if (r.ok) setState("sent"); else { setErr(d.error || "Something went wrong."); setState("error"); }
    } catch { setErr("Network error. Try again."); setState("error"); }
  }

  return (
    <>
      <header className="top"><div className="wrap"><Link className="logo" href="/">Qiva<b>Review</b></Link></div></header>
      <main className="wrap" style={{ maxWidth: 440, padding: "56px 20px" }}>
        <div className="card">
          <h2>Log in or start your trial</h2>
          {state === "sent" ? (
            <p>Check <b>{email}</b> for a sign-in link. It opens your dashboard.</p>
          ) : (
            <form onSubmit={send}>
              <label htmlFor="email">Work email</label>
              <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
              <button className="hot" style={{ width: "100%", marginTop: 16 }} disabled={state === "sending"}>
                {state === "sending" ? "Sending…" : "Email me a sign-in link"}
              </button>
              {state === "error" && <p className="note" role="alert">{err}</p>}
              <p className="note">No password needed. New here? This starts your free trial.</p>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
