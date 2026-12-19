"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Category, Locale, Product, ProductSpec, ProductText } from "@/lib/types";
import { api, useData } from "./api";
import { errorText, Field, Head, Message } from "./ui";

const emptyText: ProductText = { name: "", slug: "", summary: "", description: "", seoTitle: "", seoDescription: "" };
const emptySpec = (n: number): ProductSpec => ({ id: `new-${Date.now()}-${n}`, sortOrder: n, tr: { label: "", value: "" }, en: { label: "", value: "" } });

export function ProductForm({ id }: { id: string }) {
  const products = useData<Product[]>("/admin/products");
  const categories = useData<Category[]>("/admin/categories");
  if (!products.data || !categories.data) return <Message error={products.error || categories.error} info="Yükleniyor…" />;
  const found = products.data.find((p) => p.id === id);
  if (id !== "yeni" && !found) return <p>Ürün bulunamadı. <Link href="/yonetim/urunler">Ürün listesi</Link></p>;
  const initial: Product = found ?? { id: "", code: "", status: "DRAFT", featured: false, sortOrder: 0, categoryId: categories.data[0]?.id ?? "", translations: { tr: emptyText }, images: [], specs: [] };
  return <Editor key={initial.id} initial={initial} categories={categories.data} />;
}

function Editor({ initial, categories }: { initial: Product; categories: Category[] }) {
  const router = useRouter();
  const [p, setP] = useState(initial);
  const [tab, setTab] = useState<Locale>("tr");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const text = p.translations[tab] ?? emptyText;
  const lang = tab === "tr" ? "Türkçe" : "İngilizce";

  const set = (patch: Partial<Product>) => { setP((old) => ({ ...old, ...patch })); setInfo(""); };
  const setText = (key: keyof ProductText) => (v: string) => set({ translations: { ...p.translations, [tab]: { ...text, [key]: v } } });
  const setSpec = (i: number, key: "label" | "value", v: string) => set({ specs: p.specs.map((s, n) => (n === i ? { ...s, [tab]: { ...s[tab], [key]: v } } : s)) });

  async function run(action: () => Promise<void>) {
    setBusy(true); setError(""); setInfo("");
    try { await action(); } catch (e) { setError(errorText(e)); }
    setBusy(false);
  }
  const save = (e: React.FormEvent) => {
    e.preventDefault();
    run(async () => {
      const saved = await api<Product>(`/admin/products${p.id ? `/${p.id}` : ""}`, p.id ? "PUT" : "POST", p);
      if (!p.id) return router.replace(`/yonetim/urunler/${saved.id}`);
      setP(saved); setInfo("Kaydedildi. Sitede sayfayı yenileyince görünür.");
    });
  };
  // Görsel işlemleri hemen uygulanır; formdaki kaydedilmemiş alanlara dokunmaz.
  const images = (method: string, suffix = "", body?: unknown) =>
    run(async () => {
      const saved = await api<Product>(`/admin/products/${p.id}/images${suffix}`, method, body);
      setP((old) => ({ ...old, images: saved.images }));
    });
  const upload = (file?: File) => { if (!file) return; const body = new FormData(); body.append("file", file); images("POST", "", body); };
  const move = (i: number, by: number) => {
    const order = p.images.map((x) => x.id);
    [order[i], order[i + by]] = [order[i + by], order[i]];
    images("PUT", "", { order });
  };

  return (
    <>
      <Head title={initial.translations.tr.name || "Yeni ürün"}><Link href="/yonetim/urunler">← Ürün listesi</Link></Head>
      <form onSubmit={save}>
        <div className="cols">
          <div>
            <div className="box">
              <div className="tabs" role="tablist">
                {(["tr", "en"] as const).map((l) => (
                  <button type="button" role="tab" aria-selected={l === tab} key={l} onClick={() => setTab(l)}>
                    {l.toUpperCase()} {l === "en" && !p.translations.en?.name && <span className="tag warn">eksik</span>}
                  </button>
                ))}
              </div>
              {tab === "en" && <p className="muted f">İsteğe bağlı. Ürün adı boş bırakılırsa ürün İngilizce sitede görünmez.</p>}
              <Field label={`Ürün adı (${lang})`} value={text.name} onChange={setText("name")} maxLength={200} />
              <Field label={`Adres (slug, ${lang}). Boş bırakılırsa addan üretilir`} value={text.slug} onChange={setText("slug")} maxLength={200} />
              <Field label={`Özet (${lang})`} value={text.summary} onChange={setText("summary")} rows={2} />
              <Field label={`Açıklama (${lang})`} value={text.description} onChange={setText("description")} rows={6} />
              <Field label={`Arama motoru başlığı (${lang})`} value={text.seoTitle} onChange={setText("seoTitle")} maxLength={200} />
              <Field label={`Arama motoru açıklaması (${lang})`} value={text.seoDescription} onChange={setText("seoDescription")} rows={2} />
            </div>
            <div className="box">
              <h2>Görseller</h2>
              {!p.id ? <p className="muted">Görsel eklemek için önce ürünü kaydedin.</p> : (
                <>
                  <div className="imgs">
                    {p.images.map((img, i) => (
                      <div key={img.id}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={img.thumb} alt={`Görsel ${i + 1}`} />
                        {(["tr", "en"] as const).map((l) => (
                          <input key={l} value={img.alt[l] ?? ""} maxLength={200} placeholder={`Açıklama (${l.toUpperCase()})`} aria-label={`Görsel ${i + 1} açıklaması (${l.toUpperCase()})`}
                            onChange={(e) => setP((old) => ({ ...old, images: old.images.map((x) => (x.id === img.id ? { ...x, alt: { ...x.alt, [l]: e.target.value } } : x)) }))}
                            onBlur={() => api(`/admin/products/${p.id}/images/${img.id}`, "PUT", { alt: img.alt }).catch((e) => setError(errorText(e)))} />
                        ))}
                        <div className="row">
                          <button type="button" className="btn ghost small" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label="Sola taşı">←</button>
                          <button type="button" className="btn ghost small" disabled={busy || i === p.images.length - 1} onClick={() => move(i, 1)} aria-label="Sağa taşı">→</button>
                          <button type="button" className="btn danger small" disabled={busy} onClick={() => confirm("Görsel silinsin mi?") && images("DELETE", `/${img.id}`)}>Sil</button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <label className="drop">
                    Görsel ekle (JPEG, PNG veya WebP, en çok 5 MB). İlk görsel kapaktır.
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                </>
              )}
            </div>
            <div className="box">
              <h2>Teknik özellikler ({lang})</h2>
              {p.specs.map((s, i) => (
                <div className="spec" key={s.id}>
                  <input value={s[tab].label} onChange={(e) => setSpec(i, "label", e.target.value)} placeholder="Etiket" aria-label="Etiket" />
                  <input value={s[tab].value} onChange={(e) => setSpec(i, "value", e.target.value)} placeholder="Değer" aria-label="Değer" />
                  <button type="button" className="btn danger small" onClick={() => set({ specs: p.specs.filter((_, n) => n !== i) })}>Sil</button>
                </div>
              ))}
              <button type="button" className="btn ghost small" disabled={p.specs.length >= 50} onClick={() => set({ specs: [...p.specs, emptySpec(p.specs.length)] })}>Satır ekle</button>
            </div>
          </div>
          <div className="box">
            <Field label="Ürün kodu" value={p.code} onChange={(v) => set({ code: v })} maxLength={40} required />
            <label className="f">Kategori
              <select value={p.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.translations.tr.name}</option>)}
              </select>
            </label>
            <Field label="Sıra (küçük önce gelir)" type="number" min={0} value={String(p.sortOrder)} onChange={(v) => set({ sortOrder: Number(v) })} />
            <label><input type="checkbox" checked={p.status === "PUBLISHED"} onChange={(e) => set({ status: e.target.checked ? "PUBLISHED" : "DRAFT" })} />Yayında</label>
            <label className="f"><input type="checkbox" checked={p.featured} onChange={(e) => set({ featured: e.target.checked })} />Ana sayfada öne çıkar</label>
            <Message error={error} info={info} />
            <button className="btn" disabled={busy}>Kaydet</button>
          </div>
        </div>
      </form>
    </>
  );
}
