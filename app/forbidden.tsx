import Link from "next/link";
import { fr } from "@/lib/i18n/fr";

export default function Forbidden() {
  return (
    <div className="mx-auto max-w-xl py-10 text-center">
      <div className="rounded-2xl border border-error/40 bg-error-container p-6">
        <h1 className="font-display text-xl font-bold text-on-error-container">
          {fr.admin.title}
        </h1>
        <p className="mt-2 text-sm text-on-error-container">
          {fr.admin.accessDenied}
        </p>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-xl border border-outline-subtle bg-surface-card px-4 py-2 text-sm font-semibold text-on-surface-card transition-colors hover:border-primary/50 hover:text-primary"
        >
          {fr.nav.backHome}
        </Link>
      </div>
    </div>
  );
}
