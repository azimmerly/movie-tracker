import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  redirects: async () => [
    { source: "/", destination: "/lists", permanent: false },
  ],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "image.tmdb.org",
      },
      {
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
    ],
  },
};

export default nextConfig;
