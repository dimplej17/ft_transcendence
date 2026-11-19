import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A custom HTTPS server is used at runtime. It cannot be combined with
  // Next.js standalone output, which provides its own HTTP server.
};

export default nextConfig;
