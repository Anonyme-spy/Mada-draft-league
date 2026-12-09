const REGIONAL_PREFIXES: Array<[RegExp, string]> = [
  [/^Alolan\s+/i, "alola"],
  [/^Galarian\s+/i, "galar"],
  [/^Hisuian\s+/i, "hisui"],
  [/^Paldean\s+/i, "paldea"],
];

const EXACT_SPRITE_OVERRIDES: Record<string, string> = {
  "basculegion-male": "basculegion",
  "basculegion-female": "basculegion-f",
  "basculegion-f": "basculegion-f",
  "indeedee-m": "indeedee",
  "indeedee-male": "indeedee",
  "indeedee-f": "indeedee-f",
  "indeedee-female": "indeedee-f",
  "meowstic-m": "meowstic",
  "meowstic-f": "meowstic-f",
  "oinkologne-m": "oinkologne",
  "oinkologne-f": "oinkologne-f",
  "paldean tauros aqua": "tauros-paldeaaqua",
  "paldean tauros blaze": "tauros-paldeablaze",
  "paldean tauros combat": "tauros-paldeacombat",
  "ursaluna-bloodmoon": "ursaluna-bloodmoon",
  "ogerpon-hearthflame": "ogerpon-hearthflame",
  "ogerpon-wellspring": "ogerpon-wellspring",
  "ogerpon-cornerstone": "ogerpon-cornerstone",
  "rotom-heat": "rotom-heat",
  "rotom-wash": "rotom-wash",
  "rotom-mow": "rotom-mow",
  "rotom-frost": "rotom-frost",
  "rotom-fan": "rotom-fan",
  "sirfetch'd": "sirfetchd",
  "farfetch'd": "farfetchd",
  "mr. mime": "mrmime",
  "mr. rime": "mrrime",
  "mime jr.": "mimejr",
  "type: null": "typenull",
  "ho-oh": "hooh",
  "porygon-z": "porygonz",
  "kommo-o": "kommoo",
  "hakamo-o": "hakamoo",
  "jangmo-o": "jangmoo",
  "ting-lu": "tinglu",
  "chien-pao": "chienpao",
  "wo-chien": "wochien",
  "chi-yu": "chiyu",
};

export function parsePokemonName(rawName: string): {
  displayName: string;
  isMegaCaptain: boolean;
} {
  const trimmed = rawName.trim();
  const isMegaCaptain = /\(M\)\s*$/i.test(trimmed);
  const displayName = trimmed.replace(/\s*\(M\)\s*$/i, "").trim();
  return { displayName, isMegaCaptain };
}

function cleanBaseToken(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’.:\s]/g, "")
    .replace(/[^a-z0-9-]/g, "");
}

export function normalizePokemonSpriteId(rawName: string): string {
  const { displayName } = parsePokemonName(rawName);
  const lower = displayName.toLowerCase();

  if (EXACT_SPRITE_OVERRIDES[lower]) {
    return EXACT_SPRITE_OVERRIDES[lower];
  }

  // Mega X / Y / Z e.g. "Mega Charizard Y", "Mega Lucario Z", "Mega Mewtwo X"
  const megaVariantMatch = displayName.match(/^Mega\s+(.+?)\s+([XYZ])$/i);
  if (megaVariantMatch) {
    const base = cleanBaseToken(megaVariantMatch[1]).replace(/-/g, "");
    const variant = megaVariantMatch[2].toLowerCase();
    return `${base}-mega${variant}`;
  }

  // Standard Mega e.g. "Mega Froslass", "Mega Lopunny"
  const megaMatch = displayName.match(/^Mega\s+(.+)$/i);
  if (megaMatch) {
    const base = cleanBaseToken(megaMatch[1]).replace(/-/g, "");
    return `${base}-mega`;
  }

  // Regional prefixes e.g. "Hisuian Decidueye" -> "decidueye-hisui"
  for (const [regex, suffix] of REGIONAL_PREFIXES) {
    if (regex.test(displayName)) {
      const rest = displayName.replace(regex, "");
      return `${cleanBaseToken(rest).replace(/-/g, "")}-${suffix}`;
    }
  }

  // Preserve known hyphenated form suffixes (e.g. "oricorio-pom-pom", "lycanroc-dusk")
  return cleanBaseToken(displayName);
}

export function getShowdownSpriteUrl(spriteId: string): string {
  return `https://play.pokemonshowdown.com/sprites/ani/${spriteId}.gif`;
}

export function getShowdownStaticFallbackUrl(spriteId: string): string {
  return `https://play.pokemonshowdown.com/sprites/dex/${spriteId}.png`;
}

export function getPokeApiFallbackUrl(dexId?: string): string | null {
  if (!dexId) return null;
  const numPart = Number.parseInt(dexId.split(".")[0] ?? "", 10);
  if (!Number.isFinite(numPart) || numPart <= 0) return null;
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${numPart}.png`;
}
