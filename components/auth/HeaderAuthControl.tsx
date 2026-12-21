"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShieldCheck, UserRound } from "lucide-react";
import { authClient } from "@/lib/auth/client";
import type { SessionUser } from "@/lib/auth/session";
import { fr } from "@/lib/i18n/fr";

export function HeaderAuthControl({
  initialUser,
  initialIsAdmin,
}: {
  initialUser: SessionUser | null;
  initialIsAdmin: boolean;
}) {
  const { data: session, isPending } = authClient.useSession();
  const [isAdmin, setIsAdmin] = useState(
    initialUser ? initialIsAdmin : false
  );

  const liveUser = session?.user ?? null;
  const liveUserId = liveUser?.id ?? null;
  // Before the live session resolves, show the server-rendered state so a
  // reload never flickers to "connexion". Once resolved, trust the live
  // session so a sign-out clears the connected state immediately.
  const user = isPending ? initialUser : liveUser;

  useEffect(() => {
    if (isPending) return;
    if (!liveUserId) {
      setIsAdmin(false);
      return;
    }
    if (initialUser?.id === liveUserId) {
      setIsAdmin(initialIsAdmin);
      return;
    }
    // Never keep a previous user's admin state while the new session loads.
    setIsAdmin(false);
    let cancelled = false;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setIsAdmin(Boolean(data?.isAdmin));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isPending, liveUserId, initialUser?.id, initialIsAdmin]);

  const linkClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-on-primary-container/50 hover:text-on-primary-container";
  const adminLinkClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-on-primary-container/35 bg-primary-container/50 px-2.5 py-1.5 text-xs font-semibold text-on-primary-container transition-colors hover:border-on-primary-container/60 hover:bg-primary-container/80";

  if (!user) {
    return (
      <Link href="/connexion" className={linkClass}>
        {fr.auth.connexionTitle}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Link href="/compte" className={linkClass}>
        <UserRound className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>{fr.auth.account}</span>
      </Link>
      {isAdmin && (
        <Link href="/admin" className={adminLinkClass}>
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{fr.auth.admin}</span>
        </Link>
      )}
    </div>
  );
}