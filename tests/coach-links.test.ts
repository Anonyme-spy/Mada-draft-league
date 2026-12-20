import { describe, expect, it } from "vitest";
import {
  nextCoachLinkStatus,
  applyCoachLinkAction,
  CoachLinkLike,
} from "../lib/league/coach-links";

describe("nextCoachLinkStatus", () => {
  it("pending + approve -> approved", () => {
    expect(nextCoachLinkStatus("pending", "approve")).toBe("approved");
  });

  it("pending + reject -> rejected", () => {
    expect(nextCoachLinkStatus("pending", "reject")).toBe("rejected");
  });

  it("approved + revoke -> rejected", () => {
    expect(nextCoachLinkStatus("approved", "revoke")).toBe("rejected");
  });

  it("approved + approve -> null (no change)", () => {
    expect(nextCoachLinkStatus("approved", "approve")).toBeNull();
  });

  it("rejected + revoke -> null (no change)", () => {
    expect(nextCoachLinkStatus("rejected", "revoke")).toBeNull();
  });
});

describe("applyCoachLinkAction", () => {
  const existingLinks = [
    { id: 1, userId: "user1", coachId: 10, status: "pending" as const },
    { id: 2, userId: "user1", coachId: 20, status: "pending" as const },
    { id: 3, userId: "user2", coachId: 10, status: "pending" as const },
    { id: 4, userId: "user2", coachId: 30, status: "approved" as const },
  ];

  it("approving link rejects competing pending links", () => {
    const result = applyCoachLinkAction(existingLinks, 1, "approve");
    expect(result.ok).toBe(true);
    if (result.ok) {
      // Link 1 approved, link 2 (same user) and link 3 (same coach) should be rejected
      const statuses = new Map(
        result.links.map((l) => [l.id, l.status])
      );
      expect(statuses.get(1)).toBe("approved");
      expect(statuses.get(2)).toBe("rejected");
      expect(statuses.get(3)).toBe("rejected");
      expect(statuses.get(4)).toBe("approved");
    }
  });

  it("approving when another approved exists for same user returns conflict", () => {
    const link1 = { id: 1, userId: "user1", coachId: 10, status: "approved" as const };
    const link2 = { id: 2, userId: "user1", coachId: 20, status: "pending" as const };
    const links: CoachLinkLike[] = [link1, link2];
    const result = applyCoachLinkAction(links, 2, "approve");
    expect(result).toEqual({ ok: false, error: "conflict" });
  });

  it("approving when another approved exists for same coach returns conflict", () => {
    const link1 = { id: 1, userId: "user1", coachId: 10, status: "approved" as const };
    const link2 = { id: 2, userId: "user2", coachId: 10, status: "pending" as const };
    const links: CoachLinkLike[] = [link1, link2];
    const result = applyCoachLinkAction(links, 2, "approve");
    expect(result).toEqual({ ok: false, error: "conflict" });
  });

  it("missing link id returns not_found", () => {
    const result = applyCoachLinkAction([], 999, "approve");
    expect(result).toEqual({ ok: false, error: "not_found" });
  });

  it("pending + revoke returns invalid_state", () => {
    const result = applyCoachLinkAction([{ id: 1, userId: "user1", coachId: 10, status: "pending" } as any], 1, "revoke");
    expect(result).toEqual({ ok: false, error: "invalid_state" });
  });

  it("approved + approve returns invalid_state", () => {
    const result = applyCoachLinkAction([{ id: 1, userId: "user1", coachId: 10, status: "approved" } as any], 1, "approve");
    expect(result).toEqual({ ok: false, error: "invalid_state" });
  });
});