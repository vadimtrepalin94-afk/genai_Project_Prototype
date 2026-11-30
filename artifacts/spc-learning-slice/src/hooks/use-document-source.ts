import { useCallback, useEffect, useRef, useState } from "react";
import type { DocumentExtraction } from "@workspace/api-client-react";
import { describeImportError, uploadDocument, validateFile } from "@/lib/upload";

export type Extracted = {
  text: string; filename: string; kind: DocumentExtraction["kind"]; pages?: number;
  warnings: string[]; originalChars: number; file: File | null;
};
export type DocPhase = "idle" | "uploading" | "extracting" | "error";
type DocState = { file: File | null; phase: DocPhase; percent: number | null; extracted: Extracted | null; reviewed: boolean; error: string | null };
const EMPTY: DocState = { file: null, phase: "idle", percent: null, extracted: null, reviewed: false, error: null };

/** One document slot (background, job or cover letter). Late results after cancel/replace/reset are ignored. */
/** Optional rehydration from saved reviewed text. No original file is retained. */
export type DocumentInit = { text: string; label: string };

export function useDocumentSource(init?: DocumentInit) {
  const [s, setS] = useState<DocState>(() => init ? {
    ...EMPTY, reviewed: true,
    extracted: { text: init.text, filename: init.label, kind: "txt", warnings: [], originalChars: init.text.length, file: null },
  } : EMPTY);
  const ctrl = useRef<AbortController | null>(null);
  const gen = useRef(0);

  const abort = useCallback(() => { gen.current++; ctrl.current?.abort(); ctrl.current = null; }, []);
  useEffect(() => abort, [abort]);

  const pick = useCallback((file: File) => {
    abort();
    const bad = validateFile(file);
    if (bad) { setS((p) => ({ ...p, file, phase: "error", percent: null, error: bad, reviewed: false })); return; }
    const g = gen.current;
    const c = new AbortController(); ctrl.current = c;
    setS((p) => ({ ...p, file, phase: "uploading", percent: 0, error: null, reviewed: false }));
    uploadDocument(file, {
      signal: c.signal,
      onProgress: (loaded, total) => { if (g === gen.current) setS((p) => ({ ...p, percent: total ? Math.min(100, Math.round((loaded / total) * 100)) : null })); },
      onUploaded: () => { if (g === gen.current) setS((p) => ({ ...p, phase: "extracting", percent: null })); },
    }).then((res) => {
      if (g !== gen.current) return;
      ctrl.current = null;
      setS({
        file, phase: "idle", percent: null, error: null, reviewed: false,
        extracted: { text: res.text, filename: res.filename || file.name, kind: res.kind, pages: res.pages, warnings: res.warnings ?? [], originalChars: res.text.length, file },
      });
    }).catch((err) => {
      if (g !== gen.current || c.signal.aborted) return;
      ctrl.current = null;
      setS((p) => ({ ...p, phase: "error", percent: null, error: describeImportError(err), reviewed: false }));
    });
  }, [abort]);

  const cancel = useCallback(() => { abort(); setS((p) => ({ ...p, file: p.extracted?.file ?? null, phase: "idle", percent: null, error: null })); }, [abort]);
  const remove = useCallback(() => { abort(); setS(EMPTY); }, [abort]);
  const edit = useCallback((text: string) => setS((p) => (p.extracted ? { ...p, extracted: { ...p.extracted, text }, reviewed: false } : p)), []);
  const setReviewed = useCallback((reviewed: boolean) => setS((p) => ({ ...p, reviewed })), []);

  const busy = s.phase === "uploading" || s.phase === "extracting";
  /** True when the shown extraction came from an earlier file than the one last chosen. */
  const retained = !!s.extracted && s.file !== s.extracted.file;
  const effective = s.extracted && s.reviewed && !busy ? s.extracted.text : null;
  return { ...s, busy, retained, effective, hasWork: !!(s.file || s.extracted), pick, cancel, remove, reset: remove, edit, setReviewed };
}
export type DocumentSource = ReturnType<typeof useDocumentSource>;
