"use client";
import { useCallback, useEffect, useState } from "react";
import type { User } from "@/lib/types";

export type Session = { accessToken: string; user: User };
let token: string | null = null; // yalnız bellekte tutulur
let refreshing: Promise<Session | null> | null = null;
export const setToken = (t: string | null) => { token = t; };

/** Aynı anda tek yenileme isteği gider; refresh token her kullanımda değişir. */
export function refresh(): Promise<Session | null> {
  refreshing ??= fetch("/api/auth/refresh", { method: "POST" })
    .then(async (r) => {
      const session: Session | null = r.ok ? await r.json() : null;
      token = session?.accessToken ?? null;
      return session;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api<T>(path: string, method = "GET", body?: unknown, retry = true): Promise<T> {
  const form = body instanceof FormData;
  const res = await fetch(`/api${path}`, {
    method,
    headers: { ...(token && { Authorization: `Bearer ${token}` }), ...(body !== undefined && !form && { "Content-Type": "application/json" }) },
    body: form ? body : body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 401 && retry && token) {
    if (await refresh()) return api(path, method, body, false);
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- oturum bitti, bellek durumu sıfırlansın
    location.assign("/yonetim");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message ?? "İşlem başarısız.");
  return data as T;
}

export function useData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const reload = useCallback(() => {
    api<T>(path).then((d) => { setData(d); setError(""); }, (e: Error) => setError(e.message));
  }, [path]);
  useEffect(reload, [reload]);
  return { data, setData, error, reload };
}
