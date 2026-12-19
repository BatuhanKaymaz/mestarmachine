import { NextRequest, NextResponse } from "next/server";

// Bilinen bir rotaya uymayan adresler için sade 404 sayfası.
const notFoundHtml = (nonce: string) => `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Sayfa bulunamadı | MestarMachine</title>
<style nonce="${nonce}">body{font:16px/1.5 system-ui,sans-serif;color:#1d2329;min-height:100vh;margin:0;display:grid;place-content:center;justify-items:center;text-align:center;padding:24px}a{display:inline-block;margin:6px;padding:10px 20px;border:1px solid #0b5394;border-radius:3px;color:#0b5394;text-decoration:none}</style></head>
<body><img src="/icon.svg" alt="MestarMachine" width="72" height="72"><h1>Sayfa bulunamadı</h1><p lang="en">Page not found</p><p><a href="/tr">Ana sayfa</a><a href="/en" lang="en">Home</a></p></body></html>`;

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") return NextResponse.redirect(new URL("/tr", request.url));

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' ${dev ? "'unsafe-inline'" : `'nonce-${nonce}'`}`,
    "img-src 'self' blob: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", csp);
  const known = /^\/(tr|en|yonetim)(\/|$)|^\/icon\.svg$/.test(request.nextUrl.pathname);
  const response = known
    ? NextResponse.next({ request: { headers } })
    : new NextResponse(notFoundHtml(nonce), { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
  response.headers.set("Content-Security-Policy", csp);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (request.nextUrl.pathname.startsWith("/yonetim")) {
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    response.headers.set("Cache-Control", "no-store");
  }
  return response;
}

export const config = { matcher: ["/((?!api|uploads|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)"] };
