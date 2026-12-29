"use client";

import Image from "next/image";
import Link from "@/components/layout/NavigationLink";
import { usePathname } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  BookOpen,
  Calendar,
  ExternalLink,
  Home,
  LayoutGrid,
  Menu,
  Smartphone,
  Sparkles,
  Target,
  Trophy,
  Users,
  UserRound,
  X,
  type LucideIcon,
} from "lucide-react";
import { fr } from "@/lib/i18n/fr";
import { PWA_PATH } from "@/lib/pwa/install";
import type { SessionUser } from "@/lib/auth/session";
import { HeaderAuthControl } from "@/components/auth/HeaderAuthControl";
import { ThemeToggle } from "./ThemeToggle";
import { DataSourceStatus } from "./DataSourceStatus";
import { NavigationProgress } from "./NavigationProgress";

const DISCORD_URL =
  process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "https://discord.gg/A2dZq7fdz";
const GITHUB_URL = "https://github.com/Anonyme-spy/Mada-draft-league";
const LICENSE_URL = `${GITHUB_URL}/blob/main/LICENSE`;

const PRIMARY_NAV = [
  { href: "/", label: fr.nav.home, icon: Home },
  { href: "/classement", label: fr.nav.standings, icon: Trophy },
  { href: "/matchs", label: fr.nav.matches, icon: Calendar },
  { href: "/coachs", label: fr.nav.coaches, icon: Users },
];

export const SECONDARY_NAV = [
  { href: "/pronostics", label: fr.nav.predictions, icon: Target },
  { href: "/pokemon", label: fr.nav.pokemon, icon: Sparkles },
  { href: "/draft", label: fr.nav.draft, icon: LayoutGrid },
  { href: "/transactions", label: fr.nav.transactions, icon: ArrowLeftRight },
  { href: "/regles", label: fr.nav.rules, icon: BookOpen },
];

type MobileNavItem = { href: string; label: string; icon: LucideIcon };

export function getMobileSecondaryNav(initialUser: SessionUser | null): MobileNavItem[] {
  return [
    ...SECONDARY_NAV,
    { href: PWA_PATH, label: fr.nav.pwa, icon: Smartphone },
    ...(initialUser
      ? [{ href: "/compte", label: fr.auth.account, icon: UserRound }]
      : []),
  ];
}

export function MobileSecondaryNavTile({
  item,
  active,
  onClick,
}: {
  item: MobileNavItem;
  active: boolean;
  onClick: () => void;
}) {
  const Icon = item.icon;
  const className = `flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold transition-all active:scale-[0.98] motion-reduce:active:scale-100 ${
    active
      ? "border-on-primary-container/35 bg-primary/20 text-on-primary-container"
      : "border-outline-subtle bg-surface-muted text-on-surface-card hover:border-on-primary-container/30"
  }`;
  const content = (
    <>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{item.label}</span>
    </>
  );

  // Full document load lets the guarded head script capture beforeinstallprompt on /pwa.
  return item.href === PWA_PATH ? (
    <a
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {content}
    </a>
  ) : (
    <Link
      href={item.href}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={className}
    >
      {content}
    </Link>
  );
}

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
  initialUser = null,
  initialIsAdmin = false,
}: {
  children: React.ReactNode;
  initialUser?: SessionUser | null;
  initialIsAdmin?: boolean;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const moreTriggerRef = useRef<HTMLButtonElement>(null);
  const moreCloseRef = useRef<HTMLButtonElement>(null);
  const morePanelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef(false);
  const desktopNav = [...PRIMARY_NAV, ...SECONDARY_NAV];
  const mobileSecondaryNav = getMobileSecondaryNav(initialUser);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  const closeMoreMenu = useCallback((restoreFocus = false) => {
    restoreFocusRef.current = restoreFocus;
    setMoreOpen(false);
  }, []);

  useEffect(() => {
    if (moreOpen) {
      moreCloseRef.current?.focus();
    } else if (restoreFocusRef.current) {
      restoreFocusRef.current = false;
      moreTriggerRef.current?.focus();
    }
  }, [moreOpen]);

  useEffect(() => {
    if (!moreOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMoreMenu(true);
        return;
      }
      if (event.key !== "Tab" || !morePanelRef.current) return;

      const focusable = morePanelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [moreOpen, closeMoreMenu]);

  useEffect(() => {
    closeMoreMenu();
  }, [pathname, closeMoreMenu]);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-on-background">
      <a
        href="#main-content"
        inert={moreOpen}
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-on-primary"
      >
        {fr.nav.skipToContent}
      </a>
      <Suspense fallback={null}>
        <NavigationProgress />
      </Suspense>
      {/* Desktop & Mobile Top Header */}
      <header inert={moreOpen} className="sticky top-0 z-40 border-b border-outline-subtle bg-background/90">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-2 px-4 lg:px-5 xl:gap-4 xl:px-6">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <MdgCrest />
            <span className="whitespace-nowrap font-display text-sm font-bold uppercase leading-none max-[359px]:sr-only min-[390px]:text-base sm:text-xl">
              {fr.brand.name}
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav aria-label={fr.nav.mainNavLabel} className="hidden items-center gap-0.5 lg:flex">
            {desktopNav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex h-16 items-center whitespace-nowrap border-b-2 px-2 text-[13px] transition-colors ${
                    active
                      ? "border-primary font-semibold text-on-surface"
                      : "border-transparent text-on-surface-muted hover:text-on-surface"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 xl:gap-2">
            <ThemeToggle />
            <HeaderAuthControl
              initialUser={initialUser}
              initialIsAdmin={initialIsAdmin}
            />
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="items-center gap-1.5 whitespace-nowrap hidden h-11 rounded-lg border border-outline-subtle bg-surface-elevated px-3 text-sm font-semibold sm:inline-flex 2xl:px-3.5"
            >
              <span>{fr.nav.discord}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        id="main-content"
        tabIndex={-1}
        inert={moreOpen}
        className="mx-auto w-full max-w-[1240px] flex-1 scroll-mt-20 px-4 pb-24 pt-5 outline-none lg:px-8 lg:pb-12 lg:pt-8"
      >
        {children}
      </main>

      {/* Footer */}
      <footer inert={moreOpen} className="border-t border-outline-subtle bg-surface-muted/60 pb-24 pt-6 lg:pb-8">
        <div className="mx-auto flex max-w-[1240px] flex-col gap-2 px-4 text-xs text-on-surface-muted sm:flex-row sm:items-center sm:justify-between lg:px-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>{fr.footer.disclaimer}</p>
            <p>{fr.footer.copyright}</p>
            <Link
              href="/confidentialite"
              className="underline underline-offset-2 hover:text-on-surface"
            >
              {fr.footer.privacy}
            </Link>
            <Link
              href="/conditions-utilisation"
              className="underline underline-offset-2 hover:text-on-surface"
            >
              {fr.footer.terms}
            </Link>
            <a
              href={LICENSE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-on-surface"
            >
              {fr.footer.license}
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 hover:text-on-surface"
            >
              {fr.footer.github}
            </a>
          </div>
          <DataSourceStatus />
        </div>
      </footer>

      {/* Mobile "Plus" Drawer */}
      {moreOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/70 lg:hidden"
          onClick={() => closeMoreMenu(true)}
        >
          <div
            ref={morePanelRef}
            role="dialog"
            aria-modal="true"
            aria-label={fr.nav.exploreLigue}
            className="w-full rounded-t-2xl border-t border-outline-subtle bg-surface-card p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-on-surface">
                {fr.nav.exploreLigue}
              </span>
              <button
                ref={moreCloseRef}
                type="button"
                onClick={() => closeMoreMenu(true)}
                aria-label={fr.nav.closeMenu}
                className="rounded-lg bg-surface-elevated p-2 text-on-surface-muted hover:text-on-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {mobileSecondaryNav.map((item) => (
                <MobileSecondaryNavTile
                  key={item.href}
                  item={item}
                  active={isActive(item.href)}
                  onClick={() => closeMoreMenu()}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Tab Bar */}
      <nav
        inert={moreOpen}
        aria-label={fr.nav.mobileNavLabel}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-outline-subtle bg-surface-card/95 lg:hidden"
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
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-[color,transform] active:scale-[0.98] motion-reduce:active:scale-100 ${
                  active ? "text-on-primary-container" : "text-on-surface-muted"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <button
            ref={moreTriggerRef}
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-haspopup="dialog"
            className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-[color,transform] active:scale-[0.98] motion-reduce:active:scale-100 ${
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
