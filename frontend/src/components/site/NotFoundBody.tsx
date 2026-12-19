import Link from "next/link";
import { Logo } from "@/components/Logo";

export const NotFoundBody = () => (
  <main className="notfound">
    <p className="logo"><Logo /></p>
    <h1>Sayfa bulunamadı</h1>
    <p className="muted" lang="en">Page not found</p>
    <p className="actions">
      <Link className="btn" href="/tr">Ana sayfa</Link>
      <Link className="btn ghost" href="/en" lang="en">Home</Link>
    </p>
  </main>
);
