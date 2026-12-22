import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /* Lets a production build run beside the dev server: NEXT_DIST_DIR=.next-prod npx next build */
  distDir: process.env.NEXT_DIST_DIR || ".next",
};

export default nextConfig;
