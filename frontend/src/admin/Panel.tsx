"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/Logo";
import type { User } from "@/lib/types";
import { api, refresh, setToken, type Session } from "./api";
import { FirstPassword, Login } from "./Login";
import { Account, Audit, Categories, Users } from "./Manage";
import { ProductForm } from "./ProductForm";
import { Dashboard, ProductList } from "./Products";

export function Panel() {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [, section = "", id] = usePathname().split("/").filter(Boolean);
  const router = useRouter();

  useEffect(() => { refresh().then((s) => setUser(s?.user ?? null), () => setUser(null)); }, []);

  // 30 dakika işlem yapılmazsa oturum kapatılır (açık unutulan bilgisayar).
  useEffect(() => {
    if (!user) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        await api("/auth/logout", "POST", {}).catch(() => {});
        setToken(null);
        setUser(null);
      }, 30 * 60_000);
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((e) => addEventListener(e, reset, { passive: true }));
    reset();
    return () => { clearTimeout(timer); events.forEach((e) => removeEventListener(e, reset)); };
  }, [user]);

  const signIn = (s: Session) => { setToken(s.accessToken); setUser(s.user); };
  const signOut = () => { setToken(null); setUser(null); router.replace("/yonetim"); };
  const logout = async () => { await api("/auth/logout", "POST", {}).catch(() => {}); signOut(); };

  if (user === undefined) return null;
  if (!user) return <Login onLogin={signIn} />;
  if (user.mustChangePassword) return <FirstPassword onDone={signOut} />;

  const admin = user.role === "ADMIN";
  const nav = [["", "Gösterge paneli"], ["urunler", "Ürünler"], ["kategoriler", "Kategoriler"], ...(admin ? [["kullanicilar", "Kullanıcılar"], ["gecmis", "İşlem geçmişi"]] : []), ["hesap", "Hesabım"]];
  const view =
    section === "urunler" ? (id ? <ProductForm id={id} key={id} /> : <ProductList />)
    : section === "kategoriler" ? <Categories admin={admin} />
    : section === "kullanicilar" && admin ? <Users me={user} />
    : section === "gecmis" && admin ? <Audit />
    : section === "hesap" ? <Account user={user} onSignOut={signOut} />
    : <Dashboard />;

  return (
    <div className="shell">
      <nav className="side">
        <b className="brand"><Logo /></b>
        {nav.map(([key, label]) => <Link key={key} href={`/yonetim${key ? `/${key}` : ""}`} aria-current={key === section ? "page" : undefined}>{label}</Link>)}
        <a href="/tr" target="_blank">Siteyi gör ↗</a>
        <a href="#" onClick={(e) => { e.preventDefault(); logout(); }}>Çıkış</a>
      </nav>
      <main>{view}</main>
    </div>
  );
}
