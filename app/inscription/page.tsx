import { redirect } from "next/navigation";
import { sanitizeRedirectTo } from "@/lib/auth/redirect";

export default async function InscriptionPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string }>;
}) {
  const { redirectTo: rawRedirectTo } = await searchParams;
  const redirectTo = sanitizeRedirectTo(rawRedirectTo, "/compte");

  redirect(
    redirectTo !== "/compte"
      ? `/connexion?redirectTo=${encodeURIComponent(redirectTo)}`
      : "/connexion"
  );
}
