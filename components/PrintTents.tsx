"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { guestUrl } from "@/lib/qr";
import s from "./print.module.css";

export default function PrintTents({ name, slug, tables, appUrl }: { name: string; slug: string; tables: number; appUrl: string }) {
  const [items, setItems] = useState<{ label: string; img: string }[]>([]);
  useEffect(() => {
    const list = [{ label: "Counter", t: null as number | null }].concat(Array.from({ length: tables }, (_, i) => ({ label: `Table ${i + 1}`, t: i + 1 })));
    Promise.all(list.map(async (x) => ({ label: x.label, img: await QRCode.toDataURL(guestUrl(appUrl, slug, x.t), { margin: 1, width: 600, errorCorrectionLevel: "M" }) }))).then(setItems);
  }, [appUrl, slug, tables]);

  return (
    <main className="wrap" style={{ padding: "24px 20px 60px" }}>
      <div className="row noprint" style={{ justifyContent: "space-between", marginBottom: 16 }}>
        <p className="note" style={{ margin: 0 }}>A6 table tents, 4 per A4 page. Print, cut and fold or slide into acrylic stands.</p>
        <button className="hot" type="button" onClick={() => window.print()} disabled={!items.length}>Print</button>
      </div>
      <div className={s.sheet}>
        {items.map((it) => (
          <div key={it.label} className={s.tent}>
            <div className={s.name}>{name}</div>
            <div className={s.ask}>How was your visit?</div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={it.img} alt={`QR code for ${it.label}`} />
            <div className={s.how}>Scan, tap the stars, and say it in your own words. Any language.</div>
            <div className={s.label}>{it.label}</div>
          </div>
        ))}
      </div>
    </main>
  );
}
