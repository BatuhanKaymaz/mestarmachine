"use client";
import { useState } from "react";
import type { AuditLog, Category, CategoryText, Locale, User } from "@/lib/types";
import { api, useData } from "./api";
import { errorText, Field, Head, Message, Table } from "./ui";

const date = (v: string | null) => (v ? new Date(v).toLocaleString("tr-TR") : "—");

const emptyText: CategoryText = { name: "", slug: "", description: "", seoTitle: "", seoDescription: "" };
const emptyCategory = { id: "", sortOrder: 0, translations: { tr: emptyText, en: emptyText } };

export function Categories({ admin }: { admin: boolean }) {
  const { data, error, reload } = useData<Category[]>("/admin/categories");
  const [edit, setEdit] = useState(emptyCategory);
  const [failed, setFailed] = useState("");
  async function run(action: () => Promise<unknown>) {
    setFailed("");
    try { await action(); setEdit(emptyCategory); reload(); } catch (e) { setFailed(errorText(e)); }
  }
  const set = (l: Locale, key: keyof CategoryText) => (v: string) =>
    setEdit((old) => ({ ...old, translations: { ...old.translations, [l]: { ...old.translations[l], [key]: v } } }));
  return (
    <>
      <Head title="Kategoriler" />
      <Message error={error || failed} />
      <Table cols={["Sıra", "Türkçe ad", "İngilizce ad", ""]}>
        {data?.map((c) => (
          <tr key={c.id}>
            <td>{c.sortOrder}</td>
            <td>{c.translations.tr.name}</td>
            <td>{c.translations.en?.name ?? <span className="tag warn">eksik</span>}</td>
            <td>
              <button className="btn ghost small" onClick={() => setEdit({ id: c.id, sortOrder: c.sortOrder, translations: { tr: c.translations.tr, en: c.translations.en ?? emptyText } })}>Düzenle</button>{" "}
              {admin && <button className="btn danger small" onClick={() => confirm("Kategori silinsin mi?") && run(() => api(`/admin/categories/${c.id}`, "DELETE"))}>Sil</button>}
            </td>
          </tr>
        ))}
      </Table>
      <form className="box" onSubmit={(e) => { e.preventDefault(); run(() => api(`/admin/categories${edit.id ? `/${edit.id}` : ""}`, edit.id ? "PUT" : "POST", edit)); }}>
        <h2>{edit.id ? "Kategoriyi düzenle" : "Yeni kategori"}</h2>
        <div className="two">
          {(["tr", "en"] as const).map((l) => {
            const lang = l === "tr" ? "Türkçe" : "İngilizce";
            return (
              <div key={l}>
                <Field label={`Ad (${lang})`} value={edit.translations[l].name} onChange={set(l, "name")} required={l === "tr"} />
                <Field label={`Açıklama (${lang})`} value={edit.translations[l].description} onChange={set(l, "description")} rows={3} />
                <Field label={`Arama motoru başlığı (${lang})`} value={edit.translations[l].seoTitle} onChange={set(l, "seoTitle")} />
                <Field label={`Arama motoru açıklaması (${lang})`} value={edit.translations[l].seoDescription} onChange={set(l, "seoDescription")} rows={2} />
              </div>
            );
          })}
        </div>
        <Field label="Sıra (küçük önce gelir)" type="number" min={0} value={String(edit.sortOrder)} onChange={(v) => setEdit({ ...edit, sortOrder: Number(v) })} />
        <button className="btn">{edit.id ? "Kaydet" : "Ekle"}</button>
        {edit.id && <button type="button" className="btn ghost gap-left" onClick={() => setEdit(emptyCategory)}>Vazgeç</button>}
      </form>
    </>
  );
}

export function Users({ me }: { me: User }) {
  const { data, error, reload } = useData<User[]>("/admin/users");
  const [failed, setFailed] = useState("");
  const [info, setInfo] = useState("");
  async function run(action: () => Promise<unknown>, done: string) {
    setFailed(""); setInfo("");
    try { await action(); setInfo(done); reload(); return true; } catch (e) { setFailed(errorText(e)); return false; }
  }
  function reset(u: User) {
    const password = prompt(`${u.username} için yeni geçici parola (en az 12 karakter):`);
    if (password) run(() => api(`/admin/users/${u.id}/reset-password`, "POST", { password }), "Parola sıfırlandı.");
  }
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (await run(() => api("/admin/users", "POST", Object.fromEntries(new FormData(form))), "Kullanıcı oluşturuldu.")) form.reset();
  }
  return (
    <>
      <Head title="Kullanıcılar" />
      <Message error={error || failed} info={info} />
      <Table cols={["Ad", "Kullanıcı adı", "Rol", "Durum", "Son giriş", ""]}>
        {data?.map((u) => (
          <tr key={u.id}>
            <td>{u.name}</td><td>{u.username}</td><td className="code">{u.role}</td>
            <td><span className={`tag ${u.isActive ? "ok" : "muted"}`}>{u.isActive ? "Aktif" : "Pasif"}</span></td>
            <td>{date(u.lastLoginAt)}</td>
            <td>{u.id !== me.id && (
              <>
                <button className="btn ghost small" onClick={() => reset(u)}>Parola sıfırla</button>{" "}
                <button className={`btn small ${u.isActive ? "danger" : "ghost"}`} onClick={() => run(() => api(`/admin/users/${u.id}`, "PUT", { isActive: !u.isActive }), "Güncellendi.")}>{u.isActive ? "Pasifleştir" : "Etkinleştir"}</button>
              </>
            )}</td>
          </tr>
        ))}
      </Table>
      <form className="box" onSubmit={create}>
        <h2>Yeni kullanıcı</h2>
        <div className="two">
          <Field label="Ad" name="name" />
          <Field label="Kullanıcı adı" name="username" autoCapitalize="none" autoComplete="off" pattern="[A-Za-z0-9._\-]{3,}" required />
          <label className="f">Rol<select name="role"><option>EDITOR</option><option>ADMIN</option></select></label>
          <Field label="Geçici parola (en az 12 karakter)" name="password" type="password" autoComplete="new-password" minLength={12} required />
        </div>
        <button className="btn">Oluştur</button>
      </form>
    </>
  );
}

export function Audit() {
  const { data, error } = useData<AuditLog[]>("/admin/audit-logs");
  return (
    <>
      <Head title="İşlem geçmişi" />
      <Message error={error} />
      <Table cols={["Zaman", "Kullanıcı", "İşlem", "Kayıt", "IP"]}>
        {data?.map((a) => <tr key={a.id}><td>{date(a.createdAt)}</td><td>{a.username}</td><td>{a.action}</td><td className="code">{a.entity}</td><td className="code">{a.ip}</td></tr>)}
      </Table>
    </>
  );
}

export function Account({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>, path: string) {
    e.preventDefault();
    setError("");
    try {
      const res = await api<{ recoveryCode?: string }>(path, "POST", Object.fromEntries(new FormData(e.currentTarget)));
      if (res.recoveryCode) setCode(res.recoveryCode);
      else { alert("Parola değişti. Yeniden giriş yapın."); onSignOut(); }
    } catch (err) { setError(errorText(err)); }
  }
  return (
    <>
      <Head title="Hesabım" />
      <Message error={error} />
      <form className="box narrow" onSubmit={(e) => submit(e, "/auth/recovery-code")}>
        <h2>Kurtarma kodu</h2>
        <p className="muted f">{user.hasRecoveryCode || code ? "Yeni kod oluşturursanız eskisi geçersiz olur." : "Henüz kodunuz yok. Parolanızı unutursanız bu kodla sıfırlarsınız."}</p>
        {code && <><p>Kod yalnız şimdi gösterilir; yazıp saklayın.</p><p className="big-code">{code}</p></>}
        <Field label="Mevcut parola" name="currentPassword" type="password" autoComplete="current-password" required />
        <button className="btn ghost">Yeni kod oluştur</button>
      </form>
      <form className="box narrow" onSubmit={(e) => submit(e, "/auth/change-password")}>
        <h2>Parola değiştir</h2>
        <Field label="Mevcut parola" name="currentPassword" type="password" autoComplete="current-password" required />
        <Field label="Yeni parola (en az 12 karakter)" name="password" type="password" autoComplete="new-password" minLength={12} required />
        <button className="btn">Değiştir</button>
      </form>
    </>
  );
}
