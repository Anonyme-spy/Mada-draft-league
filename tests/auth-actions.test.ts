import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signUpEmail: vi.fn(),
  getSession: vi.fn(),
  getOrCreateProfile: vi.fn(),
}));

vi.mock("@/lib/auth/server", () => ({
  auth: {
    signUp: { email: mocks.signUpEmail },
    getSession: mocks.getSession,
  },
}));

vi.mock("@/lib/profiles/repository", () => ({
  getOrCreateProfile: mocks.getOrCreateProfile,
}));

import { signUpEmailAction } from "../app/actions/auth";

const input = {
  name: "Alice",
  email: "alice@example.com",
  password: "password123",
};

describe("signUpEmailAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.signUpEmail.mockResolvedValue({
      data: { user: { id: "user-1", name: "Alice" }, session: null },
      error: null,
    });
    mocks.getSession.mockResolvedValue({
      data: { session: null, user: null },
      error: null,
    });
    mocks.getOrCreateProfile.mockResolvedValue({
      userId: "user-1",
      displayName: "Alice",
      bio: null,
      updatedAt: new Date(),
    });
  });

  it("creates the profile and redirects to it after sign-up", async () => {
    const result = await signUpEmailAction({
      ...input,
      redirectTo: "/pronostics",
    });

    expect(result).toEqual({ ok: true, redirectTo: "/compte" });
    expect(mocks.getOrCreateProfile).toHaveBeenCalledWith("user-1", "Alice");
  });

  it("still succeeds when profile creation fails", async () => {
    mocks.getOrCreateProfile.mockRejectedValue(new Error("db down"));

    const result = await signUpEmailAction(input);

    expect(result).toEqual({ ok: true, redirectTo: "/compte" });
  });
});
