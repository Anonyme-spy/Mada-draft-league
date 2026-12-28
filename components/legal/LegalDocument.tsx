import { ExternalLink } from "lucide-react";
import Link from "@/components/layout/NavigationLink";
import { fr } from "@/lib/i18n/fr";

const DISCORD_URL =
  process.env.NEXT_PUBLIC_DISCORD_INVITE_URL || "https://discord.gg/A2dZq7fdz";
const GITHUB_ISSUES_URL =
  "https://github.com/Anonyme-spy/Mada-draft-league/issues";

type LegalSection = {
  readonly id: string;
  readonly title: string;
  readonly paragraphs?: readonly string[];
  readonly items?: readonly string[];
  readonly note?: string;
};

type RelatedLink = {
  readonly href: string;
  readonly label: string;
};

export function LegalDocument({
  icon,
  title,
  subtitle,
  sections,
  related,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  sections: readonly LegalSection[];
  related: readonly RelatedLink[];
}) {
  return (
    <div className="space-y-6">
      <header className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-on-primary-container/25 bg-primary-container/60 text-on-primary-container">
            {icon}
          </span>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-on-background sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-on-surface-muted">
              {subtitle}
            </p>
            <p className="mt-3 text-xs font-medium text-on-surface-muted">
              {fr.legal.updated}
            </p>
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:items-start">
        <aside className="lg:sticky lg:top-24">
          <div className="rounded-2xl border border-outline-subtle bg-surface-card p-4">
            <nav aria-label={fr.legal.toc}>
              <h2 className="font-display text-sm font-bold text-on-background">
                {fr.legal.toc}
              </h2>
              <ol className="mt-3 grid gap-1 sm:grid-cols-2 lg:grid-cols-1">
                {sections.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="block rounded-lg px-2 py-1.5 text-[13px] leading-snug text-on-surface-muted transition-colors hover:bg-surface-elevated hover:text-on-surface"
                    >
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="mt-4 border-t border-outline-subtle pt-4">
              <h2 className="text-xs font-semibold text-on-surface-muted">
                {fr.legal.relatedTitle}
              </h2>
              <ul className="mt-2 space-y-1.5">
                {related.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13px] font-semibold text-primary underline underline-offset-2 hover:text-on-background"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-4 border-t border-outline-subtle pt-4">
              <h2 className="text-xs font-semibold text-on-surface-muted">
                {fr.legal.supportTitle}
              </h2>
              <div className="mt-2 flex flex-col gap-1.5 text-[13px]">
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-on-surface-muted underline underline-offset-2 hover:text-on-surface"
                >
                  <span>{fr.legal.supportDiscord}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href={GITHUB_ISSUES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-on-surface-muted underline underline-offset-2 hover:text-on-surface"
                >
                  <span>{fr.legal.supportGitHub}</span>
                  <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </aside>

        <article className="overflow-hidden rounded-2xl border border-outline-subtle bg-surface-card">
          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              className={`scroll-mt-24 px-5 py-6 sm:px-7 ${
                index > 0 ? "border-t border-outline-subtle" : ""
              }`}
            >
              <h2 className="font-display text-lg font-bold text-on-background sm:text-xl">
                {section.title}
              </h2>
              <div className="mt-3 max-w-[70ch] space-y-3 text-sm leading-relaxed text-on-surface-muted">
                {section.paragraphs?.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                {section.items && (
                  <ul className="list-disc space-y-2 pl-5 marker:text-primary">
                    {section.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                {section.note && (
                  <p className="rounded-xl border border-outline-subtle bg-surface-muted/70 p-3 text-xs leading-relaxed text-on-surface-muted">
                    {section.note}
                  </p>
                )}
              </div>
            </section>
          ))}
        </article>
      </div>
    </div>
  );
}
