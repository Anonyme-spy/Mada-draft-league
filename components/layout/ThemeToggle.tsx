"use client";

import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === "light" ? "dark" : "light";
    root.dataset.theme = next;
    try {
      localStorage.setItem("mdg-theme", next);
    } catch {}
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Basculer entre le thème Nuit et le thème Jour"
      className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-outline-subtle bg-surface-card"
    >
      <Sun className="h-4 w-4 [[data-theme=light]_&]:hidden" aria-hidden="true" />
      <Moon className="hidden h-4 w-4 [[data-theme=light]_&]:block" aria-hidden="true" />
    </button>
  );
}
