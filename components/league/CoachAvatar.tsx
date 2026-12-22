function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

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
        alt={`Logo de l'équipe de ${name}`}
        referrerPolicy="no-referrer"
        loading="lazy"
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
