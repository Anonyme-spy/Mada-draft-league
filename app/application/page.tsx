import type { Metadata } from "next";
import Image from "next/image";
import { InstallAppPrompt } from "@/components/pwa/InstallAppPrompt";
import { fr } from "@/lib/i18n/fr";

export const metadata: Metadata = {
  title: fr.pwa.title,
  description: fr.pwa.metaDescription,
};

function ManualSteps({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5">
      <h3 className="font-display text-base font-bold text-on-surface">{title}</h3>
      <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-on-surface-card">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}

export default function ApplicationPage() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-outline-subtle bg-surface-card p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <Image
            src="/icons/icon-192.png"
            alt={fr.brand.logoAlt}
            width={72}
            height={72}
            className="h-18 w-18 shrink-0 rounded-2xl object-contain"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-on-background sm:text-3xl">
              {fr.pwa.title}
            </h1>
            <p className="mt-1 text-sm text-on-surface-muted">{fr.pwa.subtitle}</p>
          </div>
        </div>
        <div className="mt-5">
          <InstallAppPrompt />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-primary">
          {fr.pwa.manualTitle}
        </h2>
        <div className="grid gap-4 md:grid-cols-2">
          <ManualSteps title={fr.pwa.iosTitle} steps={fr.pwa.iosSteps} />
          <ManualSteps title={fr.pwa.androidTitle} steps={fr.pwa.androidSteps} />
        </div>
      </section>
    </div>
  );
}
