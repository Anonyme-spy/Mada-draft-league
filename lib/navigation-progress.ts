export const NAVIGATION_START_EVENT = "mdg:navigation-start";

export const SHOW_DELAY_MS = 120;
export const ANNOUNCE_DELAY_MS = 400;
export const HIDE_DELAY_MS = 200;
export const SAFETY_TIMEOUT_MS = 12000;

export interface NavigationProgressSnapshot {
  visible: boolean;
  progress: number;
  announce: boolean;
}

type NavigateEvent = { preventDefault: () => void };

export function withNavigationProgress(
  onNavigate: ((event: NavigateEvent) => void) | undefined,
  start: () => void
): (event: NavigateEvent) => void {
  return (event) => {
    let canceled = false;
    onNavigate?.({
      preventDefault: () => {
        canceled = true;
        event.preventDefault();
      },
    });
    if (!canceled) start();
  };
}

export function createNavigationProgressController(
  onChange: (snapshot: NavigationProgressSnapshot) => void
) {
  let visible = false;
  let progress = 0;
  let announce = false;
  let isNavigating = false;
  let disposed = false;
  let showTimer: ReturnType<typeof setTimeout> | null = null;
  let announceTimer: ReturnType<typeof setTimeout> | null = null;
  let trickleTimer: ReturnType<typeof setInterval> | null = null;
  let hideTimer: ReturnType<typeof setTimeout> | null = null;
  let safetyTimer: ReturnType<typeof setTimeout> | null = null;

  function emit() {
    if (!disposed) onChange({ visible, progress, announce });
  }

  function clearTimers() {
    if (showTimer !== null) {
      clearTimeout(showTimer);
      showTimer = null;
    }
    if (announceTimer !== null) {
      clearTimeout(announceTimer);
      announceTimer = null;
    }
    if (trickleTimer !== null) {
      clearInterval(trickleTimer);
      trickleTimer = null;
    }
    if (hideTimer !== null) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    if (safetyTimer !== null) {
      clearTimeout(safetyTimer);
      safetyTimer = null;
    }
  }

  function finish() {
    if (!isNavigating || disposed) return;
    clearTimers();
    isNavigating = false;
    announce = false;

    if (visible) {
      progress = 100;
      emit();
      hideTimer = setTimeout(() => {
        visible = false;
        progress = 0;
        emit();
      }, HIDE_DELAY_MS);
    } else {
      visible = false;
      progress = 0;
    }
  }

  function start() {
    if (disposed) return;
    clearTimers();
    isNavigating = true;

    const beginVisuals = () => {
      visible = true;
      progress = progress > 20 && progress < 90 ? progress : 20;
      emit();
      trickleTimer = setInterval(() => {
        if (progress >= 88) return;
        const step = Math.max(2, Math.round((90 - progress) * 0.22));
        progress = Math.min(88, progress + step);
        emit();
      }, 180);
    };

    if (visible) {
      beginVisuals();
    } else {
      showTimer = setTimeout(beginVisuals, SHOW_DELAY_MS);
    }

    announceTimer = setTimeout(() => {
      announce = true;
      emit();
    }, ANNOUNCE_DELAY_MS);
    safetyTimer = setTimeout(() => {
      finish();
    }, SAFETY_TIMEOUT_MS);
  }

  function dispose() {
    disposed = true;
    clearTimers();
    isNavigating = false;
  }

  return { start, finish, dispose };
}
