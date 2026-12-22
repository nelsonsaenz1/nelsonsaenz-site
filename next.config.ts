import { existsSync } from "node:fs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /* Lets a production build run beside the dev server: NEXT_DIST_DIR=.next-prod npx next build */
  distDir: process.env.NEXT_DIST_DIR || ".next",
  /* Put a wide picture at public/banner.jpg and the ride hangs it on a billboard between the pier and the Dumbo street. Without the file there is no billboard. */
  env: { NEXT_PUBLIC_BANNER: existsSync("public/banner.jpg") ? "1" : "" },
};

export default nextConfig;
