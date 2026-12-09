import { describe, expect, it } from "vitest";
import {
  getPokeApiFallbackUrl,
  normalizePokemonSpriteId,
  parsePokemonName,
} from "../lib/pokemon/sprites";

describe("parsePokemonName", () => {
  it("extracts Mega Captain (M) marker", () => {
    expect(parsePokemonName("Mega Froslass (M)")).toEqual({
      displayName: "Mega Froslass",
      isMegaCaptain: true,
    });
    expect(parsePokemonName("Volcarona")).toEqual({
      displayName: "Volcarona",
      isMegaCaptain: false,
    });
  });
});

describe("normalizePokemonSpriteId", () => {
  it("normalizes Mega evolutions and X/Y/Z forms", () => {
    expect(normalizePokemonSpriteId("Mega Froslass (M)")).toBe("froslass-mega");
    expect(normalizePokemonSpriteId("Mega Charizard Y (M)")).toBe("charizard-megay");
    expect(normalizePokemonSpriteId("Mega Lucario Z")).toBe("lucario-megaz");
  });

  it("normalizes regional forms", () => {
    expect(normalizePokemonSpriteId("Hisuian Decidueye")).toBe("decidueye-hisui");
    expect(normalizePokemonSpriteId("Galarian Slowking")).toBe("slowking-galar");
    expect(normalizePokemonSpriteId("Alolan Ninetales")).toBe("ninetales-alola");
    expect(normalizePokemonSpriteId("Paldean Tauros Aqua")).toBe("tauros-paldeaaqua");
  });

  it("normalizes gendered and punctuated names", () => {
    expect(normalizePokemonSpriteId("Indeedee-F")).toBe("indeedee-f");
    expect(normalizePokemonSpriteId("Indeedee-M")).toBe("indeedee");
    expect(normalizePokemonSpriteId("Basculegion-Male")).toBe("basculegion");
    expect(normalizePokemonSpriteId("Sirfetch'd")).toBe("sirfetchd");
    expect(normalizePokemonSpriteId("Mr. Rime")).toBe("mrrime");
    expect(normalizePokemonSpriteId("Rotom-Heat")).toBe("rotom-heat");
    expect(normalizePokemonSpriteId("Kommo-o")).toBe("kommoo");
  });

  it("extracts PokeAPI dex fallback url", () => {
    expect(getPokeApiFallbackUrl("0478.0011")).toBe(
      "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/478.png"
    );
    expect(getPokeApiFallbackUrl(undefined)).toBeNull();
  });
});
