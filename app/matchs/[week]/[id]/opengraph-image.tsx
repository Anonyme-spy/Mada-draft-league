import { ImageResponse } from "next/og";
import { getEffectiveLeagueData } from "@/lib/league/data";

export const alt = "Match — MDG Draft League";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function MatchOgImage({
  params,
}: {
  params: Promise<{ week: string; id: string }>;
}) {
  const { week, id } = await params;
  const data = await getEffectiveLeagueData();
  const match = data.matches.find((m) => m.id === id && String(m.week) === week);
  const coachA = match ? data.coaches.find((c) => c.id === match.coachAId) : undefined;
  const coachB = match ? data.coaches.find((c) => c.id === match.coachBId) : undefined;

  const isPlayed =
    match?.status === "played" &&
    match.scoreA !== undefined &&
    match.scoreB !== undefined;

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
          background: "linear-gradient(135deg, #10122E 0%, #14182B 75%, #4A1015 100%)",
          color: "#E9EAFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ fontSize: "24px", color: "#B498E9", fontWeight: 700 }}>
          {`MDG DRAFT LEAGUE • SAISON 3 • SEMAINE ${week}`}
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "24px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ fontSize: "46px", fontWeight: 800 }}>
              {coachA?.teamName ?? "Équipe A"}
            </div>
            <div style={{ fontSize: "24px", color: "#A5AAC3" }}>{coachA?.name}</div>
          </div>

          <div
            style={{
              padding: "16px 32px",
              borderRadius: "20px",
              background: "#14182B",
              border: "2px solid #B498E9",
              color: "#B498E9",
              fontSize: "48px",
              fontWeight: 800,
            }}
          >
            {isPlayed ? `${match?.scoreA} - ${match?.scoreB}` : "VS"}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              flex: 1,
            }}
          >
            <div style={{ fontSize: "46px", fontWeight: 800 }}>
              {coachB?.teamName ?? "Équipe B"}
            </div>
            <div style={{ fontSize: "24px", color: "#A5AAC3" }}>{coachB?.name}</div>
          </div>
        </div>

        <div style={{ fontSize: "22px", color: "#A5AAC3" }}>
          {isPlayed ? "Résultat officiel" : "Affiche à venir"}
        </div>
      </div>
    ),
    size
  );
}
