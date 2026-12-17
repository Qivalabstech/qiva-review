import type { Metadata, Viewport } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/outfit/500.css";
import "@fontsource/outfit/600.css";
import "@fontsource/outfit/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "QivaReview: fix it at the table, earn the review",
  description: "Guests speak their review in any language, AI tidies their own words, and low ratings alert your manager before the guest leaves.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#3a1219" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
