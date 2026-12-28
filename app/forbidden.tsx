import Link from "@/components/layout/NavigationLink";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { fr } from "@/lib/i18n/fr";

export default function Forbidden() {
  return (
    <div className="mx-auto max-w-lg py-12 sm:py-16">
      <div className="rounded-2xl border border-error/40 bg-surface-card p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-error/40 bg-error-container text-on-error-container">
          <ShieldAlert className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-tight text-on-background">
          {fr.admin.title}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-sm text-on-surface-muted">
          {fr.admin.accessDenied}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition-all hover:brightness-105 active:scale-[0.99]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{fr.nav.backHome}</span>
        </Link>
      </div>
    </div>
  );
}
