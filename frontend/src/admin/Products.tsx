"use client";
import Link from "next/link";
import { useState } from "react";
import type { Category, Product } from "@/lib/types";
import { api, useData } from "./api";
import { errorText, Head, Message, Status, Table } from "./ui";

export function Dashboard() {
  const products = useData<Product[]>("/admin/products");
  const categories = useData<Category[]>("/admin/categories");
  const list = products.data ?? [];
  const missing = list.filter((p) => !p.translations.en);
  const stats = [["Yayındaki ürün", list.filter((p) => p.status === "PUBLISHED").length], ["Taslak", list.filter((p) => p.status === "DRAFT").length], ["İngilizcesi eksik", missing.length], ["Kategori", categories.data?.length ?? 0]];
  return (
    <>
      <Head title="Gösterge paneli" />
      <Message error={products.error || categories.error} />
      <div className="stats">
        {stats.map(([label, n]) => <div className="box" key={label}><b>{n}</b><span className="muted">{label}</span></div>)}
      </div>
      {missing.length > 0 && (
        <>
          <h2>İngilizcesi eksik ürünler</h2>
          <Table cols={["Kod", "Ürün", ""]}>
            {missing.map((p) => <tr key={p.id}><td className="code">{p.code}</td><td>{p.translations.tr.name}</td><td><Link href={`/yonetim/urunler/${p.id}`}>Çeviri ekle</Link></td></tr>)}
          </Table>
        </>
      )}
    </>
  );
}

export function ProductList() {
  const { data, error, reload } = useData<Product[]>("/admin/products");
  const categories = useData<Category[]>("/admin/categories");
  const [q, setQ] = useState("");
  const [failed, setFailed] = useState("");
  const needle = q.toLocaleLowerCase("tr");
  const list = (data ?? []).filter((p) => `${p.translations.tr.name} ${p.code}`.toLocaleLowerCase("tr").includes(needle));

  async function remove(p: Product) {
    if (!confirm(`"${p.translations.tr.name}" ve görselleri silinsin mi?`)) return;
    try { await api(`/admin/products/${p.id}`, "DELETE"); reload(); } catch (e) { setFailed(errorText(e)); }
  }
  return (
    <>
      <Head title="Ürünler"><Link className="btn" href="/yonetim/urunler/yeni">Yeni ürün</Link></Head>
      <Message error={error || failed} />
      <div className="f search"><input type="search" placeholder="Ad veya kod ara" aria-label="Ad veya kod ara" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Table cols={["Kod", "Ürün", "Kategori", "Durum", "Öne çıkan", "İngilizce", ""]}>
        {list.map((p) => (
          <tr key={p.id}>
            <td className="code">{p.code}</td>
            <td><Link href={`/yonetim/urunler/${p.id}`}>{p.translations.tr.name}</Link></td>
            <td>{categories.data?.find((c) => c.id === p.categoryId)?.translations.tr.name}</td>
            <td><Status published={p.status === "PUBLISHED"} /></td>
            <td>{p.featured ? "★" : ""}</td>
            <td>{p.translations.en ? "Var" : <span className="tag warn">eksik</span>}</td>
            <td><Link className="btn ghost small" href={`/yonetim/urunler/${p.id}`}>Düzenle</Link> <button className="btn danger small" onClick={() => remove(p)}>Sil</button></td>
          </tr>
        ))}
        {data && !list.length && <tr><td colSpan={7}>Sonuç bulunamadı.</td></tr>}
      </Table>
    </>
  );
}
