import { ImageResponse } from "next/og";

export const alt = "MDG Draft League — Saison 3";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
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
          background: "linear-gradient(135deg, #10122E 0%, #14182B 70%, #3B1678 100%)",
          color: "#E9EAFF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              padding: "8px 20px",
              borderRadius: "9999px",
              background: "rgba(103, 44, 199, 0.25)",
              border: "2px solid #B498E9",
              color: "#B498E9",
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            SAISON 3 • MADAGASCAR
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div style={{ fontSize: "72px", fontWeight: 800, lineHeight: 1.05 }}>
            MDG Draft League
          </div>
          <div style={{ fontSize: "30px", color: "#A5AAC3" }}>
            Classement en direct, matchs, effectifs & stats Pokémon
          </div>
        </div>

        <div style={{ display: "flex", gap: "32px", fontSize: "24px", color: "#B498E9", fontWeight: 700 }}>
          <span>14 Coachs</span>
          <span>•</span>
          <span>7 Semaines</span>
          <span>•</span>
          <span>Mega Captain</span>
        </div>
      </div>
    ),
    size
  );
}
