import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { getSiteUrl } from "@/lib/site-url";

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") || requestHeaders.get("host");
  const origin = host
    ? `${requestHeaders.get("x-forwarded-proto") || "https"}://${host}`
    : getSiteUrl();

  return {
    name: "MDG Draft League — Saison 3",
    short_name: "MDG Draft",
    description:
      "Plateforme officielle de la MDG Draft League (Madagascar) : classement en direct, calendrier des matchs, effectifs des 14 coachs, statistiques Pokémon et Free Agency.",
    lang: "fr",
    id: `${origin}/`,
    start_url: "/",
    scope: "/",
    display: "standalone",
    related_applications: [
      { platform: "webapp", url: `${origin}/manifest.webmanifest`, id: `${origin}/` },
    ],
    background_color: "#0C1513",
    theme_color: "#0C1513",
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
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
