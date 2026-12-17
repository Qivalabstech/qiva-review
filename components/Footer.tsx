import Link from "next/link";

export default function Footer() {
  return (
    <footer>
      <div className="wrap">
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
        <span>© {new Date().getFullYear()} QivaLabs. QivaReview is not affiliated with Google.</span>
      </div>
    </footer>
  );
}
