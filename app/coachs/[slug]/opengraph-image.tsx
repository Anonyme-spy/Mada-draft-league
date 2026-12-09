import { ImageResponse } from "next/og";
import { getLeagueData } from "@/lib/league/data";

export const alt = "Profil Coach — MDG Draft League";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function CoachOgImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getLeagueData();
  const coach = data.coaches.find((c) => c.slug === slug);
  const standings = data.weeklyStandings[String(data.currentWeek)] ?? [];
  const standing = coach
    ? standings.find((s) => s.coachId === coach.id)
    : undefined;
  const roster = coach ? data.rosters[String(coach.id)] ?? [] : [];
  const mega = roster.find((p) => p.isMegaCaptain);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0B1020 0%, #151B2E 80%, #2A3044 100%)",
          color: "#EFF0FF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ fontSize: "24px", color: "#FFC933", fontWeight: 700 }}>
            MDG DRAFT LEAGUE • SAISON 3
          </div>
          {standing && (
            <div
              style={{
                padding: "8px 22px",
                borderRadius: "9999px",
                background: "#FFC933",
                color: "#251A00",
                fontSize: "24px",
                fontWeight: 800,
              }}
            >
              Rang #{standing.rank}
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div style={{ fontSize: "68px", fontWeight: 800 }}>
            {coach?.teamName ?? "Équipe MDG"}
          </div>
          <div style={{ fontSize: "30px", color: "#A5AAC3" }}>
            Coach : {coach?.name ?? "Inconnu"}
          </div>
        </div>

        <div style={{ display: "flex", gap: "36px", fontSize: "26px" }}>
          <span style={{ color: "#EFF0FF", fontWeight: 700 }}>
            Bilan : {standing ? `${standing.wins}V - ${standing.losses}D` : "0V - 0D"}
          </span>
          {mega && (
            <span style={{ color: "#FFC933", fontWeight: 700 }}>
              Méga Capitaine : {mega.pokemon.displayName}
            </span>
          )}
        </div>
      </div>
    ),
    size
  );
}
