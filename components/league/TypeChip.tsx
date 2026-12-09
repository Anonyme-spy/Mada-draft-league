import { getTypeStyle } from "@/lib/pokemon/types";

export function TypeChip({ type }: { type: string }) {
  const style = getTypeStyle(type);
  return (
    <span
      style={{
        color: style.color,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
      className="inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold leading-tight"
    >
      {style.fr}
    </span>
  );
}
