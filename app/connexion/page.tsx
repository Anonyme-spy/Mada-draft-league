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
  title: fr.auth.connexionTitle,
  description: fr.auth.connexionSubtitle,
};

export default async function ConnexionPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo: rawRedirectTo } = await searchParams;
  const redirectTo = sanitizeRedirectTo(rawRedirectTo, "/");

  const user = await getSessionUser();
  if (user) {
    redirect(redirectTo);
  }

  const signupHref =
    redirectTo !== "/"
      ? `/inscription?redirectTo=${encodeURIComponent(redirectTo)}`
      : "/inscription";

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="rounded-2xl border border-outline-subtle bg-surface-card p-6 sm:p-8">
        <h1 className="font-display text-2xl font-bold text-on-background">
          {fr.auth.connexionTitle}
        </h1>
        <p className="mt-1 text-sm text-on-surface-muted">
          {fr.auth.connexionSubtitle}
        </p>

        <div className="mt-6">
          <EmailAuthForm mode="signin" redirectTo={redirectTo} />
        </div>

        <div className="my-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-on-surface-muted">
          <span className="h-px flex-1 bg-outline-subtle" />
          <span>ou</span>
          <span className="h-px flex-1 bg-outline-subtle" />
        </div>

        <DiscordButton mode="signin" redirectTo={redirectTo} />

        <p className="mt-6 text-center text-sm text-on-surface-muted">
          {fr.auth.noAccount}{" "}
          <Link href={signupHref} className="font-semibold text-primary hover:underline">
            {fr.auth.signUp}
          </Link>
        </p>
      </div>
    </div>
  );
}