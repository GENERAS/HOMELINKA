import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HomeLinka - Rwanda House & Room Finder",
    short_name: "HomeLinka",
    description:
      "Browse available rooms and houses across Rwanda. Direct landlord contacts, no broker fees.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait-primary",
    background_color: "#F7F8F7",
    theme_color: "#087E73",
    categories: ["housing", "lifestyle", "travel"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Search rooms",
        short_name: "Search",
        url: "/?sort=newest",
      },
      {
        name: "Saved rooms",
        short_name: "Saved",
        url: "/saved",
      },
      {
        name: "My unlocks",
        short_name: "Unlocks",
        url: "/unlocks",
      },
    ],
  };
}
