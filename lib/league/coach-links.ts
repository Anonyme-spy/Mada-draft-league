export const COACH_LINK_STATUSES = ["pending", "approved", "rejected"] as const;
export type CoachLinkStatus = (typeof COACH_LINK_STATUSES)[number];
export type CoachLinkAction = "approve" | "reject" | "revoke";

export type CoachLinkLike = {
  id: number;
  userId: string;
  coachId: number;
  status: CoachLinkStatus;
};

export type CoachLinkTransitionResult =
  | { ok: true; links: CoachLinkLike[] }
  | { ok: false; error: "not_found" | "invalid_state" | "conflict" };

/**
 * Returns the next status for a coach link given current status and action.
 * Returns null if the transition is invalid (no change possible).
 */
export function nextCoachLinkStatus(
  current: CoachLinkStatus,
  action: CoachLinkAction
): CoachLinkStatus | null {
  if (current === "pending") {
    if (action === "approve") return "approved";
    if (action === "reject") return "rejected";
  }
  if (current === "approved") {
    if (action === "revoke") return "rejected";
  }
  // All other combinations are no-ops
  return null;
}

/**
 * Applies an action to a coach link, handling conflicts.
 * Returns the updated links array on success, or an error on failure.
 */
export function applyCoachLinkAction(
  links: CoachLinkLike[],
  linkId: number,
  action: CoachLinkAction
): CoachLinkTransitionResult {
  const targetIndex = links.findIndex((l) => l.id === linkId);
  if (targetIndex === -1) {
    return { ok: false, error: "not_found" };
  }

  const target = links[targetIndex];
  const newStatus = nextCoachLinkStatus(target.status, action);

  if (newStatus === null) {
    return { ok: false, error: "invalid_state" };
  }

  // Check for conflicts: if approving, ensure no other approved link for same user or coach
  if (action === "approve") {
    const hasExistingApproved = links.some(
      (l) =>
        l.status === "approved" &&
        l.id !== linkId &&
        (l.coachId === target.coachId || l.userId === target.userId)
    );
    if (hasExistingApproved) {
      return { ok: false, error: "conflict" };
    }
  }

  // Build the new links array with updated status
  // For approve/reject, also reject other pending links for same user or coach
  const resultLinks: CoachLinkLike[] = links.map((l) => {
    // Target link gets the new status
    if (l.id === linkId) {
      return { ...l, status: newStatus };
    }
    // For approve: reject other pending for same user or coach
    if (action === "approve" && l.status === "pending") {
      if (l.userId === target.userId || l.coachId === target.coachId) {
        return { ...l, status: "rejected" as CoachLinkStatus };
      }
    }
    return { ...l };
  });

  return { ok: true, links: resultLinks };
}