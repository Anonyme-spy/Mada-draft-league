"use client";

import { useState } from "react";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

const PIXEL_SIZE: Record<"sm" | "md" | "lg", number> = {
  sm: 32,
  md: 40,
  lg: 56,
};

export function CoachAvatar({
  name,
  logoUrl,
  size = "md",
}: {
  id: number;
  name: string;
  logoUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const [failed, setFailed] = useState(false);

  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-14 w-14 text-lg"
        : "h-10 w-10 text-sm";

  const px = PIXEL_SIZE[size];

  if (logoUrl && !failed) {
    return (
      <img
        src={logoUrl}
        alt={`Logo de l'équipe de ${name}`}
        width={px}
        height={px}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${sizeClass} shrink-0 rounded-full border border-outline-subtle bg-surface-elevated object-contain`}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border border-outline bg-surface-elevated font-display font-bold text-on-surface`}
    >
      {getInitials(name)}
    </div>
  );
}
