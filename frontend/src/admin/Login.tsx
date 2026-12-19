"use client";
import { useState } from "react";
import { Logo } from "@/components/Logo";
import { api, type Session } from "./api";
import { errorText, Field, Message } from "./ui";

/** İlk giriş ya da yönetici sıfırlamasından sonra: yeni parola ve kurtarma kodu. */
export function FirstPassword({ onDone }: { onDone: () => void }) {
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    try {
      const res = await api<{ recoveryCode: string }>("/auth/change-password", "POST", Object.fromEntries(new FormData(e.currentTarget)));
      setCode(res.recoveryCode);
    } catch (err) { setError(errorText(err)); }
  }
  if (code)
    return (
      <div className="login box">
        <h1 className="f">Parolanız kaydedildi</h1>
        <p>Kurtarma kodunuz yalnız şimdi gösterilir. Parolanızı unutursanız gerekecek; yazıp güvenli bir yerde saklayın.</p>
        <p className="big-code">{code}</p>
        <button className="btn" onClick={onDone}>Kodu sakladım, giriş yap</button>
      </div>
    );
  return (
    <form className="login box" onSubmit={submit}>
      <p className="brand f"><Logo /></p>
      <h1 className="f">Yeni parola belirleyin</h1>
      <Message error={error} />
      <Field label="Geçici parola" name="currentPassword" type="password" autoComplete="current-password" required />
      <Field label="Yeni parola (en az 12 karakter)" name="password" type="password" autoComplete="new-password" minLength={12} required />
      <button className="btn">Kaydet</button>
    </form>
  );
}

export function Login({ onLogin }: { onLogin: (s: Session) => void }) {
  const [forgot, setForgot] = useState(false);
  const [error, setError] = useState("");
  const [newCode, setNewCode] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setError("");
    try {
      if (forgot) setNewCode((await api<{ recoveryCode: string }>("/auth/reset-with-code", "POST", data)).recoveryCode);
      else onLogin(await api<Session>("/auth/login", "POST", data));
    } catch (err) { setError(errorText(err)); }
  }
  const swap = () => { setForgot(!forgot); setError(""); setNewCode(""); };

  if (newCode)
    return (
      <div className="login box">
        <h1 className="f">Parolanız değişti</h1>
        <p>Yeni kurtarma kodunuz. Yalnız şimdi gösterilir; yazıp güvenli bir yerde saklayın.</p>
        <p className="big-code">{newCode}</p>
        <button className="btn" onClick={swap}>Girişe dön</button>
      </div>
    );
  return (
    <form className="login box" onSubmit={submit} key={String(forgot)}>
      <p className="brand f"><Logo /></p>
      <h1 className="f">{forgot ? "Şifremi unuttum" : "Yönetim paneli"}</h1>
      <Message error={error} />
      <Field label="Kullanıcı adı" name="username" autoComplete="username" autoCapitalize="none" required />
      {forgot && <Field label="Kurtarma kodu" name="code" autoComplete="off" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX" required />}
      <Field label={forgot ? "Yeni parola (en az 12 karakter)" : "Parola"} name="password" type="password" autoComplete={forgot ? "new-password" : "current-password"} minLength={forgot ? 12 : undefined} required />
      <button className="btn">{forgot ? "Parolayı değiştir" : "Giriş yap"}</button>
      <button type="button" className="btn ghost gap-left" onClick={swap}>{forgot ? "Girişe dön" : "Şifremi unuttum"}</button>
    </form>
  );
}
