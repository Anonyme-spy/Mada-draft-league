import Link from "next/link";
import { ShieldCheck, UserRound } from "lucide-react";
import type { SessionUser } from "@/lib/auth/session";
import { fr } from "@/lib/i18n/fr";

export function HeaderAuthControl({
  initialUser,
  initialIsAdmin,
}: {
  initialUser: SessionUser | null;
  initialIsAdmin: boolean;
}) {
  const linkClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-outline-subtle bg-surface-card px-2.5 py-1.5 text-xs font-semibold text-on-surface-card transition-colors hover:border-on-primary-container/50 hover:text-on-primary-container";
  const adminLinkClass =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-on-primary-container/35 bg-primary-container/50 px-2.5 py-1.5 text-xs font-semibold text-on-primary-container transition-colors hover:border-on-primary-container/60 hover:bg-primary-container/80";

  if (!initialUser) {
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
      {initialIsAdmin && (
        <Link href="/admin" className={adminLinkClass}>
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{fr.auth.admin}</span>
        </Link>
      )}
    </div>
  );
}
