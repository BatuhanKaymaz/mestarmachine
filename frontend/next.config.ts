import type { NextConfig } from "next";

// Geliştirmede /api ve /uploads NestJS'e yönlendirilir. Yayında bunu Caddy yapar.
const api = process.env.API_PROXY;

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  rewrites: async () =>
    api ? [{ source: "/api/:path*", destination: `${api}/api/:path*` }, { source: "/uploads/:path*", destination: `${api}/uploads/:path*` }] : [],
};

export default nextConfig;
