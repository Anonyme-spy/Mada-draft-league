export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export type InstallState = "prompt" | "installed" | "manual";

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
