import type { Metadata, Viewport } from "next";
import { Barlow, Barlow_Condensed, IBM_Plex_Mono } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import "./globals.css";

const barlow = Barlow({ subsets: ["latin"], weight: ["400", "500", "600", "700"], variable: "--font-barlow" });
const condensed = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-barlow-condensed" });
const plex = IBM_Plex_Mono({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-plex-mono" });

// Runs before paint so a saved "Jour" choice never flashes dark.
const themeScript = `try{if(localStorage.getItem("mdg-theme")==="light")document.documentElement.dataset.theme="light"}catch(e){}`;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://mdg-draft-league.anonymespy.tech"
  ),
  title: {
    default: "MDG Draft League — Saison 3",
    template: "%s — MDG Draft League",
  },
  description:
    "Plateforme officielle de la MDG Draft League (Madagascar) : classement en direct, calendrier des matchs, effectifs des 14 coachs, statistiques Pokémon et Free Agency.",
  icons: { icon: "/favicon.png" },
  openGraph: {
    title: "MDG Draft League — Saison 3",
    description:
      "Ligue compétitive Pokémon de Madagascar — Classement, Matchs, Coachs et Stats.",
    type: "website",
    locale: "fr_FR",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0C1513",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      className={`${barlow.variable} ${condensed.variable} ${plex.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh bg-background text-on-background antialiased">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
