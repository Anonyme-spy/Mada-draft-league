import type { Metadata } from "next";
import { Scale } from "lucide-react";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { fr } from "@/lib/i18n/fr";

export const metadata: Metadata = {
  title: fr.legal.terms.title,
  description: fr.legal.terms.metaDescription,
};

export default function TermsPage() {
  return (
    <LegalDocument
      icon={<Scale className="h-5 w-5" aria-hidden="true" />}
      title={fr.legal.terms.title}
      subtitle={fr.legal.terms.subtitle}
      sections={fr.legal.terms.sections}
      related={fr.legal.terms.related}
    />
  );
}
