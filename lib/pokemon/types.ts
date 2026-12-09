export const POKEMON_TYPE_STYLES: Record<
  string,
  { fr: string; color: string; bg: string; border: string }
> = {
  Normal: { fr: "Normal", color: "#E2E8F0", bg: "rgba(148,163,184,0.16)", border: "rgba(148,163,184,0.35)" },
  Fire: { fr: "Feu", color: "#FB923C", bg: "rgba(249,115,22,0.16)", border: "rgba(249,115,22,0.38)" },
  Water: { fr: "Eau", color: "#38BDF8", bg: "rgba(56,189,248,0.16)", border: "rgba(56,189,248,0.38)" },
  Grass: { fr: "Plante", color: "#4ADE80", bg: "rgba(34,197,94,0.16)", border: "rgba(34,197,94,0.38)" },
  Electric: { fr: "Électrik", color: "#FFC933", bg: "rgba(255,201,51,0.16)", border: "rgba(255,201,51,0.4)" },
  Ice: { fr: "Glace", color: "#67E8F9", bg: "rgba(103,232,249,0.16)", border: "rgba(103,232,249,0.38)" },
  Fighting: { fr: "Combat", color: "#F87171", bg: "rgba(239,68,68,0.16)", border: "rgba(239,68,68,0.38)" },
  Poison: { fr: "Poison", color: "#C084FC", bg: "rgba(168,85,247,0.16)", border: "rgba(168,85,247,0.38)" },
  Ground: { fr: "Sol", color: "#F59E0B", bg: "rgba(217,119,6,0.16)", border: "rgba(217,119,6,0.38)" },
  Flying: { fr: "Vol", color: "#60A5FA", bg: "rgba(96,165,250,0.16)", border: "rgba(96,165,250,0.38)" },
  Psychic: { fr: "Psy", color: "#F472B6", bg: "rgba(236,72,153,0.16)", border: "rgba(236,72,153,0.38)" },
  Bug: { fr: "Insecte", color: "#A3E635", bg: "rgba(132,204,22,0.16)", border: "rgba(132,204,22,0.38)" },
  Rock: { fr: "Roche", color: "#D6B26E", bg: "rgba(180,145,80,0.16)", border: "rgba(180,145,80,0.38)" },
  Ghost: { fr: "Spectre", color: "#A855F7", bg: "rgba(168,85,247,0.16)", border: "rgba(168,85,247,0.38)" },
  Dragon: { fr: "Dragon", color: "#818CF8", bg: "rgba(129,140,248,0.16)", border: "rgba(129,140,248,0.38)" },
  Dark: { fr: "Ténèbres", color: "#94A3B8", bg: "rgba(100,116,139,0.22)", border: "rgba(100,116,139,0.42)" },
  Steel: { fr: "Acier", color: "#CBD5E1", bg: "rgba(148,163,184,0.18)", border: "rgba(148,163,184,0.38)" },
  Fairy: { fr: "Fée", color: "#F9A8D4", bg: "rgba(244,114,182,0.16)", border: "rgba(244,114,182,0.38)" },
};

export function getTypeStyle(type: string) {
  return (
    POKEMON_TYPE_STYLES[type] ?? {
      fr: type,
      color: "#DCE1FC",
      bg: "rgba(42,48,68,0.5)",
      border: "rgba(64,70,91,0.6)",
    }
  );
}
