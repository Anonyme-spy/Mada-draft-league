"use client";

import { useState } from "react";
import {
  getPokeApiFallbackUrl,
  getShowdownSpriteUrl,
  getShowdownStaticFallbackUrl,
} from "@/lib/pokemon/sprites";

export function PokemonSprite({
  spriteId,
  name,
  dexId,
  size = 56,
  className = "",
}: {
  spriteId: string;
  name: string;
  dexId?: string;
  size?: number;
  className?: string;
}) {
  const candidates = [
    getShowdownSpriteUrl(spriteId),
    getShowdownStaticFallbackUrl(spriteId),
    getPokeApiFallbackUrl(dexId),
  ].filter((url): url is string => Boolean(url));

  const [attempt, setAttempt] = useState(0);
  const src = candidates[attempt];

  if (!src) {
    return (
      <div
        role="img"
        aria-label={name}
        style={{ width: size, height: size }}
        className={`flex shrink-0 items-center justify-center rounded-xl border border-outline-subtle bg-surface-elevated/70 ${className}`}
      >
        <svg width={size * 0.55} height={size * 0.55} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="9" stroke="var(--mdg-on-surface-muted)" strokeWidth="1.5" />
          <path d="M3 12H21" stroke="var(--mdg-on-surface-muted)" strokeWidth="1.5" />
          <circle cx="12" cy="12" r="2.5" fill="var(--mdg-surface-card)" stroke="var(--mdg-outline)" strokeWidth="1.5" />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setAttempt((prev) => prev + 1)}
      style={{ width: size, height: size }}
      className={`shrink-0 object-contain drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] ${className}`}
    />
  );
}
