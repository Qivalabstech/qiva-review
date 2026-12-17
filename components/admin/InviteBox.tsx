"use client";
import { useState } from "react";

export default function InviteBox({ name, email, phone, loginUrl }: { name: string; email: string; phone: string | null; loginUrl: string }) {
  const [copied, setCopied] = useState(false);
  const text = `Hi! Your QivaReview dashboard for ${name} is ready.\n\nLog in here: ${loginUrl}\nUse this email: ${email}\n\nYou'll get a sign-in link by email. Your table QR codes are under "Setup & QR", ready to print.`;
  const wa = phone ? `https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}` : null;
  return (
    <div className="card" style={{ margin: "18px 0", borderColor: "var(--ok)" }}>
      <h3>Business created. Send the owner their login</h3>
      <pre style={{ whiteSpace: "pre-wrap", font: "inherit", fontSize: 14, margin: "8px 0 12px" }}>{text}</pre>
      <div className="row">
        <button type="button" className="dark" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}>{copied ? "Copied" : "Copy message"}</button>
        {wa && <a className="btn" href={wa} target="_blank" rel="noopener noreferrer">Open in WhatsApp</a>}
      </div>
      <p className="note">Opening WhatsApp only prepares the message; you press send yourself.</p>
    </div>
  );
}
