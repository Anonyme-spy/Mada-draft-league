import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { LegalDocument } from "@/components/legal/LegalDocument";
import { fr } from "@/lib/i18n/fr";

export const metadata: Metadata = {
  title: fr.legal.privacy.title,
  description: fr.legal.privacy.metaDescription,
};

export default function PrivacyPage() {
  return (
    <LegalDocument
      icon={<ShieldCheck className="h-5 w-5" aria-hidden="true" />}
      title={fr.legal.privacy.title}
      subtitle={fr.legal.privacy.subtitle}
      sections={fr.legal.privacy.sections}
      related={fr.legal.privacy.related}
    />
  );
}
