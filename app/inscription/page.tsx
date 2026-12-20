import type { Metadata } from "next";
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
      <div className="rounded-2xl border border-outline-subtle bg-surface-card p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-on-background">
          {fr.auth.inscriptionTitle}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">
          {fr.auth.inscriptionSubtitle}
        </p>

        <div className="mt-6">
          <EmailAuthForm mode="signup" redirectTo={redirectTo} />
        </div>

        <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
          <span className="h-px flex-1 bg-outline-subtle" />
          <span>ou</span>
          <span className="h-px flex-1 bg-outline-subtle" />
        </div>

        <DiscordButton mode="signin" redirectTo={redirectTo} />

        <p className="mt-6 text-center text-sm text-on-surface-muted">
          {fr.auth.hasAccount}{" "}
          <Link href={signinHref} className="font-semibold text-primary hover:underline">
            {fr.auth.signIn}
          </Link>
        </p>
      </div>
    </div>
  );
}