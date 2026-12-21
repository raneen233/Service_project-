import type { NextConfig } from "next";

// The quiz and assignment pages call /api/quiz/... and /api/assignment/... from the browser.
// These rewrites send those calls to the API Gateway (same origin for the browser, so no CORS).
const gateway = (process.env.API_URL ?? "http://localhost:8080/api").replace(/\/$/, "");

const nextConfig: NextConfig = {
  compress: false, // so the live quiz leaderboard (Server-Sent Events) arrives immediately
  async rewrites() {
    return [
      { source: "/api/quiz/:path*", destination: `${gateway}/:path*` },
      { source: "/api/assignment/:path*", destination: `${gateway}/:path*` },
    ];
  },
};

export default nextConfig;
