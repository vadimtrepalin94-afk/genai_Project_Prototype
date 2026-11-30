import type { ReviewedSnapshot } from "@workspace/api-client-react";

/**
 * Temporary same-tab sign-in handoff. Written ONLY after a guest explicitly chooses
 * "sign in to save". sessionStorage, 30-minute expiry, bound to the first signed-in
 * user and removed on save, discard, sign-out or account change. Never used for saved jobs.
 */
const KEY = "stem-skills.signin-handoff.v1";
export const HANDOFF_MINUTES = 30;
export type Handoff = { snapshot: ReviewedSnapshot; createdAt: number; expiresAt: number; userId: string | null };
export type StoreResult = { ok: true } | { ok: false; message: string };

function store(): Storage | null {
  try { return window.sessionStorage; } catch { return null; }
}

export function writeHandoff(snapshot: ReviewedSnapshot): StoreResult {
  const s = store();
  if (!s) return { ok: false, message: "This browser blocked temporary tab storage, so the draft cannot survive a redirect sign-in. Email sign-in in this tab keeps it in memory instead." };
  const now = Date.now();
  const h: Handoff = { snapshot, createdAt: now, expiresAt: now + HANDOFF_MINUTES * 60_000, userId: null };
  try { s.setItem(KEY, JSON.stringify(h)); return { ok: true }; }
  catch { return { ok: false, message: "Temporary tab storage is full or blocked, so the draft could not be held for the sign-in redirect. Email sign-in in this tab keeps it in memory instead." }; }
}

export function clearHandoff() {
  try { store()?.removeItem(KEY); } catch { /* storage unavailable: nothing to remove */ }
}

export function readHandoff(): Handoff | null {
  const s = store(); if (!s) return null;
  let raw: string | null = null;
  try { raw = s.getItem(KEY); } catch { return null; }
  if (!raw) return null;
  try {
    const h = JSON.parse(raw) as Handoff;
    if (!h || typeof h.expiresAt !== "number" || !h.snapshot || typeof h.snapshot.job !== "string") { clearHandoff(); return null; }
    if (Date.now() > h.expiresAt) { clearHandoff(); return null; }
    return h;
  } catch { clearHandoff(); return null; }
}

/** Binds an unbound handoff to this user; drops it if it belongs to someone else. */
export function bindHandoff(userId: string): Handoff | null {
  const h = readHandoff(); if (!h) return null;
  if (h.userId === null) {
    const bound = { ...h, userId };
    try { store()?.setItem(KEY, JSON.stringify(bound)); } catch { /* keep in memory only */ }
    return bound;
  }
  if (h.userId !== userId) { clearHandoff(); return null; }
  return h;
}
