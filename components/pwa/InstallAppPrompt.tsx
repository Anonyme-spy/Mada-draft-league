"use client";

import { CheckCircle2, Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { fr } from "@/lib/i18n/fr";
import {
  captureInstallPrompt,
  clearInstallPrompt,
  isStandaloneWindow,
  resolveInstallState,
  takeInstallPrompt,
  type BeforeInstallPromptEvent,
} from "@/lib/pwa/install";

export function InstallAppPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const installingRef = useRef(false);

  useEffect(() => {
    const earlyPrompt = takeInstallPrompt(window);
    if (isStandaloneWindow(window)) setInstalled(true);
    if (earlyPrompt) setPromptEvent(earlyPrompt);
    setHydrated(true);

    function handleBeforeInstallPrompt(event: Event) {
      setPromptEvent(captureInstallPrompt(window, event));
      setNotice(null);
    }

    function handleAppInstalled() {
      clearInstallPrompt(window);
      setInstalled(true);
      setPromptEvent(null);
      setNotice(null);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!promptEvent || installingRef.current) return;
    installingRef.current = true;
    const event = promptEvent;
    setPromptEvent(null);
    clearInstallPrompt(window);
    setInstalling(true);
    setNotice(null);
    try {
      await event.prompt();
      const { outcome } = await event.userChoice;
      if (outcome === "accepted") {
        setInstalled(true);
      } else {
        setNotice(fr.pwa.installCancelled);
      }
    } catch {
      setNotice(fr.pwa.installError);
    } finally {
      installingRef.current = false;
      setInstalling(false);
    }
  }

  // Avoid a false-negative hint on SSR/first paint before browser state is known.
  if (!hydrated) return null;

  const state = resolveInstallState(Boolean(promptEvent), installed);

  if (state === "installed") {
    return (
      <section className="flex items-start gap-3 rounded-2xl border border-outline-subtle bg-surface-muted/70 p-4">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h2 className="font-display text-sm font-bold text-on-surface">
            {fr.pwa.installedTitle}
          </h2>
          <p className="mt-1 text-sm leading-relaxed text-on-surface-muted">
            {fr.pwa.installedBody}
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-2.5">
      {state === "prompt" ? (
        <button
          type="button"
          onClick={handleInstall}
          disabled={installing}
          aria-busy={installing}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{fr.pwa.installButton}</span>
        </button>
      ) : (
        <p className="rounded-xl border border-outline-subtle bg-surface-muted/70 px-4 py-3 text-sm leading-relaxed text-on-surface-muted">
          {fr.pwa.manualHint}
        </p>
      )}
      {notice && (
        <p role="status" className="text-sm text-on-surface-muted">
          {notice}
        </p>
      )}
    </div>
  );
}
