"use client";

import { useEffect, useState } from "react";
import { fr } from "@/lib/i18n/fr";

type Status = "loading" | "live" | "fallback";

export function DataSourceStatus() {
  const [status, setStatus] = useState<Status>("loading");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/data-status")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { source: string; updatedAt: string }) => {
        if (cancelled) return;
        setStatus(d.source === "google-sheets" ? "live" : "fallback");
        setUpdatedAt(d.updatedAt);
      })
      .catch(() => {
        if (!cancelled) setStatus("fallback");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const dotClass =
    status === "live"
      ? "animate-pulse bg-success motion-reduce:animate-none"
      : status === "fallback"
        ? "bg-error"
        : "bg-outline";

  const label =
    status === "live"
      ? fr.footer.status.live
      : status === "fallback"
        ? fr.footer.status.fallback
        : fr.footer.status.loading;

  return (
    <span
      role="status"
      aria-atomic="true"
      className="inline-flex items-center gap-1.5 rounded-full border border-outline-subtle bg-surface-card px-2.5 py-1 text-[11px] font-semibold text-on-surface-card"
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotClass}`} aria-hidden="true" />
      {label}
      {status === "live" && updatedAt ? (
        <span className="font-medium text-on-surface-muted">
          {fr.footer.status.updatedAt(updatedAt)}
        </span>
      ) : null}
    </span>
  );
}
