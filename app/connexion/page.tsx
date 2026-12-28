import type { Metadata } from "next";
import Image from "next/image";
import { redirect } from "next/navigation";
import { SocialAuthButton } from "@/components/auth/SocialAuthButton";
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

  return (
    <div className="mx-auto max-w-md py-6 sm:py-10">
      <div className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
        <div className="h-px w-full bg-surface-card" />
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
            {fr.auth.connexionTitle}
          </h1>
          <p className="mt-1.5 text-sm text-on-surface-muted">
            {fr.auth.connexionSubtitle}
          </p>

          <div className="mt-6 space-y-3">
            <SocialAuthButton
              provider="discord"
              mode="signin"
              redirectTo={redirectTo}
            />
            <SocialAuthButton
              provider="google"
              mode="signin"
              redirectTo={redirectTo}
            />
          </div>
        </div>
      </div>
    </div>
  );
}