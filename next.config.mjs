/** @type {import('next').NextConfig} */

// In production the browser only ever talks to the website's own address (/api/...).
// Next.js forwards those requests to the real API (API_URL), so login cookies are
// "first-party" and work on every browser, with no CORS or custom-domain setup.
// Locally API_URL is not set, so nothing changes: the app calls http://localhost:4000 directly.
const API_URL = process.env.API_URL; // e.g. https://fastcart-api.onrender.com  (no trailing slash)

const nextConfig = {
  reactStrictMode: true,
  async rewrites() {
    if (!API_URL) return [];
    return [{ source: "/api/:path*", destination: `${API_URL.replace(/\/$/, "")}/api/:path*` }];
  },
};
export default nextConfig;