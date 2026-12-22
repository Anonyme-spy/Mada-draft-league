export const POKEMON_TYPE_STYLES: Record<
  string,
  { fr: string; color: string; bg: string; border: string }
> = {
  Normal: { fr: "Normal", color: "var(--mdg-type-normal)", bg: "rgba(148,163,184,0.16)", border: "rgba(148,163,184,0.35)" },
  Fire: { fr: "Feu", color: "var(--mdg-type-feu)", bg: "rgba(249,115,22,0.16)", border: "rgba(249,115,22,0.38)" },
  Water: { fr: "Eau", color: "var(--mdg-type-eau)", bg: "rgba(56,189,248,0.16)", border: "rgba(56,189,248,0.38)" },
  Grass: { fr: "Plante", color: "var(--mdg-type-plante)", bg: "rgba(34,197,94,0.16)", border: "rgba(34,197,94,0.38)" },
  Electric: { fr: "Électrik", color: "var(--mdg-type-electrik)", bg: "rgba(255,201,51,0.16)", border: "rgba(255,201,51,0.4)" },
  Ice: { fr: "Glace", color: "var(--mdg-type-glace)", bg: "rgba(103,232,249,0.16)", border: "rgba(103,232,249,0.38)" },
  Fighting: { fr: "Combat", color: "var(--mdg-type-combat)", bg: "rgba(239,68,68,0.16)", border: "rgba(239,68,68,0.38)" },
  Poison: { fr: "Poison", color: "var(--mdg-type-poison)", bg: "rgba(168,85,247,0.16)", border: "rgba(168,85,247,0.38)" },
  Ground: { fr: "Sol", color: "var(--mdg-type-sol)", bg: "rgba(217,119,6,0.16)", border: "rgba(217,119,6,0.38)" },
  Flying: { fr: "Vol", color: "var(--mdg-type-vol)", bg: "rgba(96,165,250,0.16)", border: "rgba(96,165,250,0.38)" },
  Psychic: { fr: "Psy", color: "var(--mdg-type-psy)", bg: "rgba(236,72,153,0.16)", border: "rgba(236,72,153,0.38)" },
  Bug: { fr: "Insecte", color: "var(--mdg-type-insecte)", bg: "rgba(132,204,22,0.16)", border: "rgba(132,204,22,0.38)" },
  Rock: { fr: "Roche", color: "var(--mdg-type-roche)", bg: "rgba(180,145,80,0.16)", border: "rgba(180,145,80,0.38)" },
  Ghost: { fr: "Spectre", color: "var(--mdg-type-spectre)", bg: "rgba(168,85,247,0.16)", border: "rgba(168,85,247,0.38)" },
  Dragon: { fr: "Dragon", color: "var(--mdg-type-dragon)", bg: "rgba(129,140,248,0.16)", border: "rgba(129,140,248,0.38)" },
  Dark: { fr: "Ténèbres", color: "var(--mdg-type-tenebres)", bg: "rgba(100,116,139,0.22)", border: "rgba(100,116,139,0.42)" },
  Steel: { fr: "Acier", color: "var(--mdg-type-acier)", bg: "rgba(148,163,184,0.18)", border: "rgba(148,163,184,0.38)" },
  Fairy: { fr: "Fée", color: "var(--mdg-type-fee)", bg: "rgba(244,114,182,0.16)", border: "rgba(244,114,182,0.38)" },
};

export function getTypeStyle(type: string) {
  return (
    POKEMON_TYPE_STYLES[type] ?? {
      fr: type,
      color: "var(--mdg-on-surface)",
      bg: "var(--mdg-surface-elevated)",
      border: "var(--mdg-outline-subtle)",
    }
  );
}
