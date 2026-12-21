"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  ExternalLink,
  Home,
  LayoutGrid,
  Menu,
  Sparkles,
  Target,
  Trophy,
  Users,
  UserRound,
  X,
} from "lucide-react";
import { fr } from "@/lib/i18n/fr";
import type { SessionUser } from "@/lib/auth/session";
import { HeaderAuthControl } from "@/components/auth/HeaderAuthControl";
import { DataSourceStatus } from "./DataSourceStatus";

const DISCORD_URL =
  process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "https://discord.gg/A2dZq7fdz";

const PRIMARY_NAV = [
  { href: "/", label: fr.nav.home, icon: Home },
  { href: "/classement", label: fr.nav.standings, icon: Trophy },
  { href: "/matchs", label: fr.nav.matches, icon: Calendar },
  { href: "/coachs", label: fr.nav.coaches, icon: Users },
];

const SECONDARY_NAV = [
  { href: "/pronostics", label: fr.nav.predictions, icon: Target },
  { href: "/pokemon", label: fr.nav.pokemon, icon: Sparkles },
  { href: "/draft", label: fr.nav.draft, icon: LayoutGrid },
  { href: "/transactions", label: fr.nav.transactions, icon: ArrowLeftRight },
  { href: "/regles", label: fr.nav.rules, icon: BookOpen },
];

function MdgCrest() {
  return (
    <Image
      src="/logo.png"
      alt={fr.brand.logoAlt}
      width={40}
      height={40}
      className="h-10 w-10 shrink-0 object-contain"
    />
  );
}

export function AppShell({
  children,
  initialUser,
  initialIsAdmin,
}: {
  children: React.ReactNode;
  initialUser: SessionUser | null;
  initialIsAdmin: boolean;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const desktopNav = [...PRIMARY_NAV, ...SECONDARY_NAV];
  const mobileSecondaryNav = initialUser
    ? [...SECONDARY_NAV, { href: "/compte", label: fr.auth.account, icon: UserRound }]
    : SECONDARY_NAV;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-on-background">
      {/* Desktop & Mobile Top Header */}
      <header className="sticky top-0 z-40 border-b border-outline-subtle bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-2 px-4 lg:px-5 xl:gap-4 xl:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <MdgCrest />
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold leading-tight tracking-tight text-on-background whitespace-nowrap sm:text-base">
                {fr.brand.name}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-on-primary-container whitespace-nowrap">
                {fr.brand.seasonLabel(3)} • {fr.brand.country}
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <nav aria-label={fr.nav.mainNavLabel} className="hidden items-center gap-0.5 lg:flex xl:gap-1">
            {desktopNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`whitespace-nowrap rounded-lg border px-1.5 py-1.5 text-xs font-medium transition-colors xl:px-2.5 xl:text-sm ${
                    active
                      ? "border-on-primary-container/25 bg-primary/20 text-on-primary-container"
                      : "border-transparent text-on-surface-muted hover:bg-surface-elevated hover:text-on-surface"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
            <span className="hidden rounded-full border border-outline-subtle bg-surface-card px-2.5 py-1 text-xs font-semibold text-on-surface-card whitespace-nowrap xl:inline-flex">
              {fr.brand.seasonLabel(3)}
            </span>
            <HeaderAuthControl
              initialUser={initialUser}
              initialIsAdmin={initialIsAdmin}
            />
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-primary px-3 py-2 text-xs font-bold text-on-primary transition-transform hover:brightness-105 active:scale-[0.98] xl:px-3.5 xl:text-sm"
            >
              <span>{fr.nav.discord}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pb-24 pt-5 lg:px-6 lg:pb-12 lg:pt-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-outline-subtle bg-surface-muted/60 pb-24 pt-6 lg:pb-8">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-2 px-4 text-xs text-on-surface-muted sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <p>{fr.footer.disclaimer}</p>
          <DataSourceStatus />
        </div>
      </footer>

      {/* Mobile "Plus" Drawer */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 backdrop-blur-xs lg:hidden"
          onClick={() => setMoreOpen(false)}
        >
          <div
            className="w-full rounded-t-2xl border-t border-outline-subtle bg-surface-card p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-on-surface">
                {fr.nav.exploreLigue}
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label={fr.nav.closeMenu}
                className="rounded-lg bg-surface-elevated p-2 text-on-surface-muted hover:text-on-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {mobileSecondaryNav.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition-colors ${
                      active
                        ? "border-on-primary-container/35 bg-primary/20 text-on-primary-container"
                        : "border-outline-subtle bg-surface-muted text-on-surface-card hover:border-on-primary-container/30"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label={fr.nav.mobileNavLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-subtle bg-surface-card/95 backdrop-blur-md lg:hidden"
      >
        <div className="grid h-16 grid-cols-5">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                  active ? "text-on-primary-container" : "text-on-surface-muted"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
              mobileSecondaryNav.some((s) => isActive(s.href)) ||
              pathname.startsWith("/compte")
                ? "text-on-primary-container"
                : "text-on-surface-muted"
            }`}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span>{fr.nav.more}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
