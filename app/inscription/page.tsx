import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DiscordButton } from "@/components/auth/DiscordButton";
import { EmailAuthForm } from "@/components/auth/EmailAuthForm";
import { sanitizeRedirectTo } from "@/lib/auth/redirect";
import { getSessionUser } from "@/lib/auth/session";
import { fr } from "@/lib/i18n/fr";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: fr.auth.inscriptionTitle,
  description: fr.auth.inscriptionSubtitle,
};

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo: rawRedirectTo } = await searchParams;
  const redirectTo = sanitizeRedirectTo(rawRedirectTo, "/compte");

  const user = await getSessionUser();
  if (user) {
    redirect(redirectTo);
  }

  const signinHref =
    redirectTo !== "/compte"
      ? `/connexion?redirectTo=${encodeURIComponent(redirectTo)}`
      : "/connexion";

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
        <div className="h-px w-full bg-gradient-to-r from-transparent via-on-primary-container/60 to-transparent" />
        <div className="surface-card-header flex items-center justify-between gap-3 px-6 py-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <Image
              src="/logo.png"
              alt={fr.brand.name}
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-contain"
            />
            <span className="font-display text-sm font-bold text-on-background">
              {fr.brand.name}
            </span>
          </div>
          <span className="rounded-full border border-on-primary-container/30 bg-primary-container/40 px-2.5 py-0.5 text-[11px] font-semibold text-on-primary-container">
            {fr.brand.seasonLabel(3)}
          </span>
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="font-display text-2xl font-bold tracking-tight text-on-background">
            {fr.auth.inscriptionTitle}
          </h1>
          <p className="mt-1.5 text-sm text-on-surface-muted">
            {fr.auth.inscriptionSubtitle}
          </p>

          <div className="mt-6">
            <EmailAuthForm mode="signup" redirectTo={redirectTo} />
          </div>

          <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
            <span className="h-px flex-1 bg-outline-subtle" />
            <span>{fr.auth.orSeparator}</span>
            <span className="h-px flex-1 bg-outline-subtle" />
          </div>

          <DiscordButton mode="signin" redirectTo="/compte" />

          <p className="mt-6 text-center text-sm text-on-surface-muted">
            {fr.auth.hasAccount}{" "}
            <Link
              href={signinHref}
              className="font-semibold text-on-primary-container underline-offset-4 hover:underline"
            >
              {fr.auth.signIn}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
