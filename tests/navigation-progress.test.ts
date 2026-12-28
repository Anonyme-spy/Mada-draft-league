import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRouteKey, isInternalNavigation } from "../lib/navigation";
import {
  createNavigationProgressController,
  NAVIGATION_START_EVENT,
  withNavigationProgress,
  type NavigationProgressSnapshot,
} from "../lib/navigation-progress";

describe("getRouteKey", () => {
  it("normalizes an optional leading ? in search", () => {
    expect(getRouteKey("/matchs", "?week=1")).toBe(
      getRouteKey("/matchs", "week=1")
    );
    expect(getRouteKey("/matchs", "?week=1")).toBe("/matchs?week=1");
  });
});

describe("isInternalNavigation", () => {
  const base = "https://example.com/";

  it("accepts same-origin routes with a different pathname", () => {
    expect(isInternalNavigation("/classement", base)).toBe(true);
  });

  it("accepts same-origin routes with a different query", () => {
    expect(
      isInternalNavigation("/matchs?week=2", "https://example.com/matchs?week=1")
    ).toBe(true);
  });

  it("rejects hash-only and same-route hash links", () => {
    expect(isInternalNavigation("#top", "https://example.com/matchs")).toBe(false);
    expect(isInternalNavigation("/matchs#top", "https://example.com/matchs")).toBe(false);
  });

  it("rejects external origins and non-http schemes", () => {
    expect(isInternalNavigation("https://discord.gg/abc", base)).toBe(false);
    expect(isInternalNavigation("mailto:a@b.c", base)).toBe(false);
  });

  it("rejects empty, invalid, and identical URLs", () => {
    expect(isInternalNavigation("", base)).toBe(false);
    expect(isInternalNavigation("http://[", base)).toBe(false);
    expect(isInternalNavigation("/", base)).toBe(false);
    expect(isInternalNavigation("/matchs?week=1#top", "https://example.com/matchs?week=1")).toBe(false);
  });
});

describe("withNavigationProgress", () => {
  it("starts progress once for an accepted navigation", () => {
    const start = vi.fn();
    const caller = vi.fn();
    const event = { preventDefault: vi.fn() };

    withNavigationProgress(caller, start)(event);

    expect(caller).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(start).toHaveBeenCalledTimes(1);
  });

  it("does not start progress when the caller cancels navigation", () => {
    const start = vi.fn();
    const caller = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const event = { preventDefault: vi.fn() };

    withNavigationProgress(caller, start)(event);

    expect(caller).toHaveBeenCalledTimes(1);
    expect(event.preventDefault).toHaveBeenCalledTimes(1);
    expect(start).not.toHaveBeenCalled();
  });

  it("starts progress when no caller onNavigate is provided", () => {
    const start = vi.fn();

    withNavigationProgress(undefined, start)({ preventDefault: vi.fn() });

    expect(start).toHaveBeenCalledTimes(1);
  });
});

describe("createNavigationProgressController", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const setup = () => {
    const onChange = vi.fn<(snapshot: NavigationProgressSnapshot) => void>();
    const controller = createNavigationProgressController(onChange);
    const last = (): NavigationProgressSnapshot | undefined =>
      onChange.mock.calls.at(-1)?.[0];
    return { onChange, controller, last };
  };

  it("exposes the shared start event name", () => {
    expect(NAVIGATION_START_EVENT).toBeTruthy();
  });

  it("keeps the bar hidden before 120 ms and shows it at 120 ms", () => {
    const { onChange, controller, last } = setup();

    controller.start();
    vi.advanceTimersByTime(119);
    expect(onChange).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1);
    expect(last()).toEqual({ visible: true, progress: 20, announce: false });
  });

  it("announces loading after 400 ms", () => {
    const { last, controller } = setup();

    controller.start();
    vi.advanceTimersByTime(399);
    expect(last()?.announce).toBe(false);

    vi.advanceTimersByTime(1);
    expect(last()?.announce).toBe(true);
    expect(last()?.visible).toBe(true);
  });

  it("never flashes when finishing before 120 ms", () => {
    const { onChange, controller } = setup();

    controller.start();
    vi.advanceTimersByTime(50);
    controller.finish();
    vi.advanceTimersByTime(1000);

    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("reaches 100% and hides/resets 200 ms after finishing while visible", () => {
    const { onChange, controller, last } = setup();

    controller.start();
    vi.advanceTimersByTime(120);
    controller.finish();

    expect(last()).toEqual({ visible: true, progress: 100, announce: false });
    vi.advanceTimersByTime(199);
    expect(last()?.visible).toBe(true);

    vi.advanceTimersByTime(1);
    expect(last()).toEqual({ visible: false, progress: 0, announce: false });
    expect(onChange.mock.calls.some(([snapshot]) => snapshot.visible && snapshot.progress === 100)).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("keeps the hide timer when finish() is called twice during fade-out", () => {
    const { controller, last } = setup();

    controller.start();
    vi.advanceTimersByTime(120);
    controller.finish();
    controller.finish();
    vi.advanceTimersByTime(200);

    expect(last()).toEqual({ visible: false, progress: 0, announce: false });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("finishes on the 12 s safety timeout without stale timers", () => {
    const { controller, last } = setup();

    controller.start();
    vi.advanceTimersByTime(12000);

    expect(last()).toEqual({ visible: true, progress: 100, announce: false });
    vi.advanceTimersByTime(200);
    expect(last()).toEqual({ visible: false, progress: 0, announce: false });
    expect(vi.getTimerCount()).toBe(0);
  });

  it("stops emitting and clears timers after dispose", () => {
    const { onChange, controller } = setup();

    controller.start();
    vi.advanceTimersByTime(120);
    const callsBeforeDispose = onChange.mock.calls.length;
    controller.dispose();
    vi.advanceTimersByTime(20000);

    expect(onChange.mock.calls.length).toBe(callsBeforeDispose);
    expect(vi.getTimerCount()).toBe(0);
  });
});
