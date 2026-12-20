"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { authClient } from "@/lib/auth/client";
import { fr } from "@/lib/i18n/fr";

export function HeaderAuthControl() {
  const { data: session, isPending } = authClient.useSession();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (!session?.user) {
      setIsAdmin(false);
      return;
    }
    let cancelled = false;
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled) setIsAdmin(Boolean(data?.isAdmin));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [session?.user]);

  if (isPending) return null;

  const linkClass =
    "rounded-lg border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-primary/50 hover:text-primary";

  if (!session?.user) {
    return (
      <Link href="/connexion" className={linkClass}>
        {fr.auth.connexionTitle}
      </Link>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <Link href="/compte" className={linkClass}>
        {fr.auth.account}
      </Link>
      {isAdmin && (
        <Link href="/admin" className={linkClass}>
          {fr.auth.admin}
        </Link>
      )}
    </div>
  );
}