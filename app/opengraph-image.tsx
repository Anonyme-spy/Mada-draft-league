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
          background: "linear-gradient(135deg, #0B1020 0%, #151B2E 70%, #3E2E00 100%)",
          color: "#EFF0FF",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              padding: "8px 20px",
              borderRadius: "9999px",
              background: "rgba(255, 201, 51, 0.15)",
              border: "2px solid #FFC933",
              color: "#FFC933",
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

        <div style={{ display: "flex", gap: "32px", fontSize: "24px", color: "#FFC933", fontWeight: 700 }}>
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
