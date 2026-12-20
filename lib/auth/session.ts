import { auth } from "@/lib/auth/server";
import { isAdminEmail } from "@/lib/admin/emails";

export type SessionUser = {
  id: string;
  email: string;
  name: string;
  image: string | null;
};

export function isAdminSessionUser(user: SessionUser | null): boolean {
  return isAdminEmail(user?.email, process.env.ADMIN_EMAILS);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  try {
    const { data: session, error } = await auth.getSession();
    if (error || !session?.user) return null;
    return {
      id: session.user.id,
      email: session.user.email ?? "",
      name: session.user.name ?? "",
      image: session.user.image ?? null,
    };
  } catch {
    return null;
  }
}

export async function getLinkedDiscordAccountId(): Promise<string | null> {
  try {
    const result = await auth.listAccounts();
    if (result.error || !result.data) return null;
    const discord = result.data.find(
      (account) => account.providerId === "discord"
    );
    return discord?.accountId ?? null;
  } catch {
    return null;
  }
}