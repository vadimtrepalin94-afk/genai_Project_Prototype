import { useCallback, useEffect, useRef, useState } from "react";
import { importJobLink } from "@workspace/api-client-react";
import { describeImportError } from "@/lib/upload";

export type LinkResult = { text: string; sourceUrl: string; title: string; warnings: string[]; forUrl: string; originalChars: number };
type LinkState = { url: string; phase: "idle" | "loading" | "error"; result: LinkResult | null; reviewed: boolean; error: string | null; errorCode?: string };
const EMPTY: LinkState = { url: "", phase: "idle", result: null, reviewed: false, error: null };

export function useJobLink() {
  const [s, setS] = useState<LinkState>(EMPTY);
  const ref = useRef(s); ref.current = s;
  const ctrl = useRef<AbortController | null>(null);
  const gen = useRef(0);
  const abort = useCallback(() => { gen.current++; ctrl.current?.abort(); ctrl.current = null; }, []);
  useEffect(() => abort, [abort]);

  const importNow = useCallback(() => {
    const u = ref.current.url.trim();
    abort();
    let ok = false;
    try { const p = new URL(u); ok = p.protocol === "https:" || p.protocol === "http:"; } catch { ok = false; }
    if (!ok) { setS((p) => ({ ...p, phase: "error", error: "Enter a full public link starting with https://", errorCode: "INVALID_URL" })); return; }
    const g = gen.current;
    const c = new AbortController(); ctrl.current = c;
    setS((p) => ({ ...p, phase: "loading", error: null, errorCode: undefined }));
    importJobLink({ url: u }, { signal: c.signal }).then((r) => {
      if (g !== gen.current) return;
      ctrl.current = null;
      setS((p) => ({ ...p, phase: "idle", reviewed: false, result: { ...r, warnings: r.warnings ?? [], forUrl: u, originalChars: r.text.length } }));
    }).catch((err) => {
      if (g !== gen.current || c.signal.aborted) return;
      ctrl.current = null;
      const code = (err as { data?: { code?: string } | null })?.data?.code;
      setS((p) => ({ ...p, phase: "error", error: describeImportError(err), errorCode: code }));
    });
  }, [abort]);

  const setUrl = useCallback((url: string) => setS((p) => ({ ...p, url, error: p.phase === "error" ? null : p.error, phase: p.phase === "error" ? "idle" : p.phase })), []);
  const cancel = useCallback(() => { abort(); setS((p) => ({ ...p, phase: "idle" })); }, [abort]);
  const remove = useCallback(() => { abort(); setS((p) => ({ ...p, phase: "idle", result: null, reviewed: false, error: null })); }, [abort]);
  const reset = useCallback(() => { abort(); setS(EMPTY); }, [abort]);
  const edit = useCallback((text: string) => setS((p) => (p.result ? { ...p, result: { ...p.result, text }, reviewed: false } : p)), []);
  const setReviewed = useCallback((reviewed: boolean) => setS((p) => ({ ...p, reviewed })), []);

  const busy = s.phase === "loading";
  /** Result exists but belongs to a different link than the one currently typed. */
  const stale = !!s.result && s.result.forUrl !== s.url.trim();
  const effective = s.result && s.reviewed && !stale && !busy ? s.result.text : null;
  return { ...s, busy, stale, effective, hasWork: !!(s.url.trim() || s.result), importNow, setUrl, cancel, remove, reset, edit, setReviewed };
}
export type JobLinkSource = ReturnType<typeof useJobLink>;
