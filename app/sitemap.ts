import type { MetadataRoute } from "next";
import { getLeagueData } from "@/lib/league/data";
import { getSiteUrl } from "@/lib/site-url";

const PUBLIC_ROUTES: Array<{
  path: string;
  changeFrequency: NonNullable<
    MetadataRoute.Sitemap[number]["changeFrequency"]
  >;
  priority: number;
}> = [
  { path: "/", changeFrequency: "daily", priority: 1 },
  { path: "/classement", changeFrequency: "daily", priority: 0.9 },
  { path: "/matchs", changeFrequency: "daily", priority: 0.8 },
  { path: "/coachs", changeFrequency: "weekly", priority: 0.8 },
  { path: "/pronostics", changeFrequency: "daily", priority: 0.7 },
  { path: "/draft", changeFrequency: "weekly", priority: 0.6 },
  { path: "/pokemon", changeFrequency: "weekly", priority: 0.6 },
  { path: "/transactions", changeFrequency: "weekly", priority: 0.6 },
  { path: "/regles", changeFrequency: "monthly", priority: 0.5 },
  { path: "/conditions-utilisation", changeFrequency: "yearly", priority: 0.3 },
  { path: "/confidentialite", changeFrequency: "yearly", priority: 0.3 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const entries: MetadataRoute.Sitemap = PUBLIC_ROUTES.map(
    ({ path, ...rest }) => ({
      url: path === "/" ? `${siteUrl}/` : `${siteUrl}${path}`,
      ...rest,
    })
  );

  try {
    const data = await getLeagueData();
    for (const coach of data.coaches) {
      entries.push({
        url: `${siteUrl}/coachs/${encodeURIComponent(coach.slug)}`,
        changeFrequency: "weekly",
        priority: 0.6,
      });
    }
  } catch (error) {
    console.warn(
      "[MDG DL] Sitemap: coach profiles omitted, league data unavailable:",
      error
    );
  }

  return entries;
}
