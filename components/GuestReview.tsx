"use client";
import { useEffect, useRef, useState } from "react";
import { TAGS } from "@/lib/types";
import s from "./guest.module.css";

const LABELS = ["", "Bad", "Not good", "Okay", "Good", "Loved it"];
const LANGS = [
  ["hi-IN", "हिंदी / Hinglish"],
  ["en-IN", "English"],
  ["ta-IN", "தமிழ்"],
  ["te-IN", "తెలుగు"],
  ["mr-IN", "मराठी"],
  ["bn-IN", "বাংলা"],
  ["gu-IN", "ગુજરાતી"],
  ["kn-IN", "ಕನ್ನಡ"],
] as const;

type Props = { businessId: string; name: string; googleUrl: string; table: number | null };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Rec = any;

export default function GuestReview({ businessId, name, googleUrl, table }: Props) {
  const [ids, setIds] = useState<{ id: string; token: string } | null>(null);
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [orig, setOrig] = useState<string | null>(null);
  const [tidyMsg, setTidyMsg] = useState("");
  const [tidying, setTidying] = useState(false);
  const [alerted, setAlerted] = useState(false);
  const [done, setDone] = useState<"" | "google" | "private">("");
  const [lang, setLang] = useState("hi-IN");
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState("");
  const [canSpeak, setCanSpeak] = useState(false);
  const recRef = useRef<Rec>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const textTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const textRef = useRef("");

  useEffect(() => {
    const w = window as Rec;
    setCanSpeak(!!(w.SpeechRecognition || w.webkitSpeechRecognition));
    fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ businessId, table }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setIds(d))
      .catch(() => {});
  }, [businessId, table]);

  function save(patch: Record<string, unknown>) {
    if (!ids) return;
    queue.current = queue.current
      .then(() => fetch("/api/feedback", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...ids, ...patch }), keepalive: true }))
      .catch(() => {});
  }

  function pickRating(n: number) { setRating(n); save({ rating: n }); }
  function toggleTag(t: string) {
    const next = tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t];
    setTags(next); save({ tags: next });
  }
  function onText(v: string) {
    textRef.current = v;
    setText(v);
    clearTimeout(textTimer.current);
    textTimer.current = setTimeout(() => save({ text: v.trim() }), 1200);
  }

  function toggleMic() {
    const w = window as Rec;
    if (listening) { recRef.current?.stop(); return; }
    const R = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!R) return;
    const rec = new R();
    rec.lang = lang; rec.interimResults = true; rec.continuous = true;
    rec.onresult = (e: Rec) => {
      let fin = "", interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript;
      }
      if (fin) { const prev = textRef.current; onText((prev ? prev.trimEnd() + " " : "") + fin.trim()); }
      setPartial(interim);
    };
    rec.onerror = (e: Rec) => { setPartial(e.error === "not-allowed" ? "Mic not allowed. You can type instead." : ""); };
    rec.onend = () => { setListening(false); setPartial(""); };
    recRef.current = rec;
    try { rec.start(); setListening(true); } catch { setListening(false); }
  }

  async function tidy() {
    if (!ids || !text.trim()) { setTidyMsg("Say or type something first."); return; }
    setTidying(true); setTidyMsg("Tidying…");
    try {
      const r = await fetch("/api/tidy", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...ids, text }) });
      const d = await r.json();
      if (r.ok && d.text) {
        setOrig(text); textRef.current = d.text; setText(d.text); save({ text: d.text, tidied: true });
        setTidyMsg("Check it and change anything that isn't what you meant.");
      } else setTidyMsg("Couldn't tidy right now. Your text is unchanged.");
    } catch { setTidyMsg("Couldn't tidy right now. Your text is unchanged."); }
    setTidying(false);
  }

  function callManager() {
    setAlerted(true);
    save({ alert: "open", rating, tags, text: text.trim() });
  }

  function openGoogle() {
    const v = text.trim();
    if (v) navigator.clipboard?.writeText(v).catch(() => {});
    save({ text: v, opened_google: true });
    setTimeout(() => setDone("google"), 300);
  }

  if (done) {
    return (
      <main className={s.wrap}><div className={s.done}>
        <h2>Thank you!</h2>
        <p className="note">{done === "google" ? (text.trim() ? "Your review is copied. Paste it on the Google page that just opened, then tap the stars there." : "Add your stars on the Google page that just opened.") : "Your feedback reached the team."}</p>
      </div></main>
    );
  }

  return (
    <main className={s.wrap}>
      <div className={s.biz}>{name}{table ? ` · Table ${table}` : ""}</div>
      <h2 className={s.c}>How was your visit?</h2>
      <div className={s.stars} role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === rating} aria-label={`${n} star${n > 1 ? "s" : ""}`} className={n <= rating ? s.on : ""} onClick={() => pickRating(n)}>★</button>
        ))}
      </div>
      <div className={s.lab}>{LABELS[rating]}</div>

      {rating > 0 && (
        <>
          <div className={s.chips}>
            {TAGS.map((t) => (
              <button key={t} type="button" aria-pressed={tags.includes(t)} onClick={() => toggleTag(t)}>{rating <= 3 ? "Issue: " : ""}{t}</button>
            ))}
          </div>

          <label htmlFor="txt">Tell them in your own words</label>
          <div className={s.say}>
            <textarea id="txt" value={text} onChange={(e) => onText(e.target.value)} placeholder={canSpeak ? "Tap the mic and speak, or type here" : "Type your review here"} maxLength={2000} />
            {canSpeak && <button type="button" className={`${s.mic} ${listening ? s.live : ""}`} aria-label={listening ? "Stop" : "Speak your review"} onClick={toggleMic}>🎙</button>}
          </div>
          {canSpeak && (
            <div className="row" style={{ marginTop: 8 }}>
              <label htmlFor="lang" className="note" style={{ margin: 0, fontWeight: 500 }}>Speaking in</label>
              <select id="lang" value={lang} onChange={(e) => setLang(e.target.value)} style={{ width: "auto" }} disabled={listening}>
                {LANGS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          )}
          {partial && <p className="note">{partial}</p>}
          <div className="row" style={{ marginTop: 10 }}>
            <button type="button" onClick={tidy} disabled={tidying || !ids}>Tidy my words</button>
            {orig !== null && <button type="button" onClick={() => { textRef.current = orig; setText(orig); setOrig(null); setTidyMsg(""); save({ text: orig.trim() }); }}>Undo</button>}
            <span className="note" role="status">{tidyMsg}</span>
          </div>

          {(rating <= 2 || alerted) && (
            <div className={s.save}>
              <h3>Sorry it wasn&apos;t great</h3>
              {alerted ? (
                <p role="status">Done. The manager has been told{table ? ` to come to Table ${table}` : ""}.</p>
              ) : (
                <>
                  <p>The manager can come to your table right now and sort it out.</p>
                  <button type="button" className="hot" onClick={callManager} disabled={!ids}>Call the manager to my table</button>
                </>
              )}
            </div>
          )}

          <div className={s.go}>
            <a className="btn dark" href={googleUrl} target="_blank" rel="noopener noreferrer" onClick={openGoogle}>Copy my review &amp; open Google</a>
            <button type="button" onClick={() => { save({ text: text.trim(), private: true }); setDone("private"); }}>Only send to the owner</button>
          </div>
          <p className="note" style={{ textAlign: "center", marginTop: 12 }}>Your review goes to Google exactly as you write it, good or bad.</p>
        </>
      )}
      <p className="note" style={{ textAlign: "center", marginTop: 28 }}>Powered by QivaReview · <a href="/privacy">Privacy</a></p>
    </main>
  );
}
