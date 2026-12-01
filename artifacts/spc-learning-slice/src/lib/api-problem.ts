export type ApiProblem = { status?: number; code?: string; message: string };

/** Normalizes generated-client errors (safe {code,error} bodies) without exposing internals. */
export function toProblem(e: unknown): ApiProblem {
  const a = (e ?? {}) as { status?: unknown; data?: unknown; message?: unknown };
  const d = a.data && typeof a.data === "object" ? (a.data as { error?: unknown; code?: unknown }) : null;
  return {
    status: typeof a.status === "number" ? a.status : undefined,
    code: typeof d?.code === "string" ? d.code : undefined,
    message: typeof d?.error === "string" ? d.error : typeof a.message === "string" ? a.message : "The request failed.",
  };
}

export function explain(p: ApiProblem): string {
  if (p.status === 401) return "Your session has ended. Sign in again; the work on this page is kept until you leave it.";
  if (p.status === 403 || p.status === 404) return "This saved job was not found for your account.";
  if (p.status === 409) return "This job changed in another tab or request. The latest saved version was loaded; your unsaved work here was kept.";
  if (p.status === 429) return "Too many requests. Wait a moment, then retry.";
  if (p.status === 400 || p.status === 422) return p.message;
  if (p.status === 503) return "The service is temporarily unavailable. Your work here is kept; retry shortly.";
  return `The server could not be reached or failed. Nothing was lost here. ${p.status ? `(${p.status})` : ""}`.trim();
}
