"use server";

import { auth } from "@/lib/auth/server";
import { sanitizeRedirectTo } from "@/lib/auth/redirect";
import type { AuthActionResult } from "@/lib/actions/types";
import { fr } from "@/lib/i18n/fr";
import { getOrCreateProfile } from "@/lib/profiles/repository";

export async function signInEmailAction(input: {
  email: string;
  password: string;
  redirectTo?: string;
}): Promise<AuthActionResult> {
  const email = input.email?.trim() ?? "";
  const password = input.password ?? "";

  if (!email || !password) {
    return { ok: false, error: fr.auth.errors.requiredFields };
  }

  try {
    const result = await auth.signIn.email({ email, password });
    if (result.error) {
      return { ok: false, error: fr.auth.errors.invalidCredentials };
    }
    return {
      ok: true,
      redirectTo: sanitizeRedirectTo(input.redirectTo, "/"),
    };
  } catch {
    return { ok: false, error: fr.auth.errors.generic };
  }
}

export async function signUpEmailAction(input: {
  name: string;
  email: string;
  password: string;
  redirectTo?: string;
}): Promise<AuthActionResult> {
  const name = input.name?.trim() ?? "";
  const email = input.email?.trim() ?? "";
  const password = input.password ?? "";

  if (!name || !email || !password) {
    return { ok: false, error: fr.auth.errors.requiredFields };
  }
  if (password.length < 8) {
    return { ok: false, error: fr.auth.errors.passwordTooShort };
  }

  try {
    const result = await auth.signUp.email({ name, email, password });
    if (result.error) {
      return { ok: false, error: fr.auth.errors.signupFailed };
    }

    // Profile creation is best-effort: a DB failure must not block sign-up
    // (the profile is also ensured on /compte).
    try {
      let userId: string | undefined = result.data?.user?.id;
      let displayName = result.data?.user?.name ?? name;
      if (!userId) {
        const sessionData = (await auth.getSession()).data;
        userId = sessionData?.user?.id;
        displayName = sessionData?.user?.name ?? displayName;
      }
      if (userId) {
        await getOrCreateProfile(userId, displayName);
      }
    } catch {
      // Logged nowhere on purpose; sign-up already succeeded.
    }

    return {
      ok: true,
      redirectTo: sanitizeRedirectTo(input.redirectTo, "/compte"),
    };
  } catch {
    return { ok: false, error: fr.auth.errors.generic };
  }
}