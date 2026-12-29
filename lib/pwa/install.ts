export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallState = "prompt" | "installed" | "manual";

export const PWA_PATH = "/pwa";

declare global {
  interface Window {
    __mdgInstallPrompt?: BeforeInstallPromptEvent;
  }
  interface Navigator {
    // Not yet in lib.dom.d.ts; supported on Chrome Android 84+ and desktop Chrome 140+.
    getInstalledRelatedApps?: () => Promise<readonly unknown[]>;
  }
}

// Runs in <head> before hydration so Chrome's early beforeinstallprompt is not lost,
// without suppressing the native install nudge on pages without the install button.
export const earlyInstallPromptScript = `try{if(location.pathname==="${PWA_PATH}"){window.addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__mdgInstallPrompt=e;})}}catch(e){}`;

export async function hasInstalledRelatedApps(
  nav: Pick<Navigator, "getInstalledRelatedApps">
): Promise<boolean> {
  try {
    const apps = await nav.getInstalledRelatedApps?.();
    return Array.isArray(apps) && apps.length > 0;
  } catch {
    return false;
  }
}

type PromptHost = Pick<Window, "__mdgInstallPrompt">;

export function isStandaloneWindow(
  win: Pick<Window, "matchMedia" | "navigator">
): boolean {
  const iosStandalone = (win.navigator as Navigator & { standalone?: boolean })
    .standalone;
  return (
    win.matchMedia("(display-mode: standalone)").matches ||
    iosStandalone === true
  );
}

export function resolveInstallState(
  hasInstallPrompt: boolean,
  installed: boolean
): InstallState {
  if (installed) return "installed";
  return hasInstallPrompt ? "prompt" : "manual";
}

export function captureInstallPrompt(
  host: PromptHost,
  event: Event
): BeforeInstallPromptEvent {
  event.preventDefault();
  const promptEvent = event as BeforeInstallPromptEvent;
  host.__mdgInstallPrompt = promptEvent;
  return promptEvent;
}

export function takeInstallPrompt(host: PromptHost): BeforeInstallPromptEvent | null {
  const promptEvent = host.__mdgInstallPrompt ?? null;
  delete host.__mdgInstallPrompt;
  return promptEvent;
}

export function clearInstallPrompt(host: PromptHost): void {
  delete host.__mdgInstallPrompt;
}
