import type { NextConfig } from "next";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseImageHost = supabaseUrl ? new URL(supabaseUrl) : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: false,
  async redirects() {
    return [
      { source: "/shop", destination: "/katalog", permanent: true },
      { source: "/shop/:slug", destination: "/produk/:slug", permanent: true },
      { source: "/admin/variants", destination: "/admin/products", permanent: true },
    ];
  },
  images: {
    remotePatterns: supabaseImageHost
      ? [{
          protocol: supabaseImageHost.protocol === "http:" ? "http" : "https",
          hostname: supabaseImageHost.hostname,
          pathname: "/storage/v1/object/public/**",
        }]
      : [],
  },
};

export default nextConfig;
