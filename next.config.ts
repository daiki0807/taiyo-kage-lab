import type { NextConfig } from "next";

const isGitHubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  output: isGitHubPages ? "export" : undefined,
  basePath: isGitHubPages ? "/taiyo-kage-lab" : "",
  assetPrefix: isGitHubPages ? "/taiyo-kage-lab/" : undefined,
  trailingSlash: true,
  env: { NEXT_PUBLIC_ASSET_BASE: isGitHubPages ? "/taiyo-kage-lab" : "" },
  images: {
    unoptimized: true,
  },
  turbopack: {
    root: process.cwd(),
  },
};

export default nextConfig;
