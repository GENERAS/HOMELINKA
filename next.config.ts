import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/properties", destination: "/", permanent: false },
      { source: "/locations", destination: "/areas", permanent: false },
      { source: "/locations/:slug", destination: "/:slug", permanent: false },
      {
        source: "/staff/moderation",
        destination: "/moderator",
        permanent: false,
      },
      { source: "/staff/support", destination: "/support", permanent: false },
      {
        source: "/staff/verification",
        destination: "/verification",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
