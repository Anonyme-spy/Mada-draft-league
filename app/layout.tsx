import type { Metadata, Viewport } from "next";
import { Inter, Space_Grotesk, Space_Mono } from "next/font/google";
import { AppShell } from "@/components/layout/AppShell";
import { getSessionUser, isAdminSessionUser } from "@/lib/auth/session";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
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
  themeColor: "#10122E",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const user = await getSessionUser();
  const initialIsAdmin = isAdminSessionUser(user);

  return (
    <html
      lang="fr"
      className={`${spaceGrotesk.variable} ${inter.variable} ${spaceMono.variable}`}
    >
      <body className="min-h-dvh bg-background text-on-background antialiased">
        <AppShell initialUser={user} initialIsAdmin={initialIsAdmin}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}
