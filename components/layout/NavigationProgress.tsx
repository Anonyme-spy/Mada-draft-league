"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { fr } from "@/lib/i18n/fr";
import { getRouteKey } from "@/lib/navigation";
import {
  createNavigationProgressController,
  NAVIGATION_START_EVENT,
  type NavigationProgressSnapshot,
} from "@/lib/navigation-progress";

const INITIAL_SNAPSHOT: NavigationProgressSnapshot = {
  visible: false,
  progress: 0,
  announce: false,
};

function NavigationProgressInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const routeKey = getRouteKey(pathname, searchParams.toString());

  const [state, setState] = useState<NavigationProgressSnapshot>(INITIAL_SNAPSHOT);
  const controllerRef = useRef<ReturnType<typeof createNavigationProgressController> | null>(
    null
  );
  const prevRouteKeyRef = useRef(routeKey);

  useEffect(() => {
    let controller = createNavigationProgressController(setState);
    controllerRef.current = controller;

    function handleStart() {
      controller.start();
    }

    function handlePopState() {
      const key = getRouteKey(window.location.pathname, window.location.search);
      if (key !== prevRouteKeyRef.current) {
        controller.start();
      }
    }

    function handlePageShow(event: PageTransitionEvent) {
      if (!event.persisted) return;
      controller.dispose();
      controller = createNavigationProgressController(setState);
      controllerRef.current = controller;
      setState(INITIAL_SNAPSHOT);
    }

    window.addEventListener(NAVIGATION_START_EVENT, handleStart);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("pageshow", handlePageShow);
    return () => {
      window.removeEventListener(NAVIGATION_START_EVENT, handleStart);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("pageshow", handlePageShow);
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (prevRouteKeyRef.current !== routeKey) {
      prevRouteKeyRef.current = routeKey;
      controllerRef.current?.finish();
    }
  }, [routeKey]);

  return (
    <>
      <span role="status" aria-live="polite" className="sr-only">
        {state.announce ? fr.auth.loading : ""}
      </span>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 h-0.5"
      >
        <div
          className="h-full bg-primary transition-[width,opacity] duration-200 ease-out motion-reduce:transition-none"
          style={{
            width: `${state.progress}%`,
            opacity: state.visible ? 1 : 0,
          }}
        />
      </div>
    </>
  );
}

export function NavigationProgress() {
  return (
    <Suspense fallback={null}>
      <NavigationProgressInner />
    </Suspense>
  );
}
