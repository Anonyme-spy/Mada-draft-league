export type ActionResult = { ok: true } | { ok: false; error: string };

export type AuthActionResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: string };