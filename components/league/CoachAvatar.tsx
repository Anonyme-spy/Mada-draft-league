const AVATAR_PALETTE = [
  "from-amber-400/25 to-orange-500/20 text-amber-300 border-amber-400/40",
  "from-rose-500/25 to-red-600/20 text-rose-300 border-rose-400/40",
  "from-sky-400/25 to-blue-600/20 text-sky-300 border-sky-400/40",
  "from-emerald-400/25 to-teal-600/20 text-emerald-300 border-emerald-400/40",
  "from-lime-400/20 to-emerald-600/15 text-lime-300 border-lime-400/40",
  "from-fuchsia-400/25 to-pink-600/20 text-fuchsia-300 border-fuchsia-400/40",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function CoachAvatar({
  id,
  name,
  logoUrl,
  size = "md",
}: {
  id: number;
  name: string;
  logoUrl?: string;
  size?: "sm" | "md" | "lg";
}) {
  const sizeClass =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
        ? "h-14 w-14 text-lg"
        : "h-10 w-10 text-sm";

  if (logoUrl) {
    return (
      <img
        src={logoUrl}
        alt={`Logo ${name}`}
        loading="lazy"
        className={`${sizeClass} shrink-0 rounded-full border border-outline-subtle bg-surface-elevated object-cover`}
      />
    );
  }

  const palette = AVATAR_PALETTE[(id - 1) % AVATAR_PALETTE.length];
  return (
    <div
      aria-hidden="true"
      className={`${sizeClass} flex shrink-0 items-center justify-center rounded-full border bg-gradient-to-br font-display font-bold ${palette}`}
    >
      {getInitials(name)}
    </div>
  );
}
