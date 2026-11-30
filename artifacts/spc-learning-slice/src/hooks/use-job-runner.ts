import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { getGetLearningJobQueryKey, getListLearningJobsQueryKey, type LearningJob } from "@workspace/api-client-react";
import { explain, toProblem } from "@/lib/api-problem";
import { useAsyncScope } from "@/hooks/use-async-scope";

export type RunStatus = { kind: "idle" | "saving" | "saved" | "error" | "conflict"; label: string; message?: string };

/**
 * Serializes every mutation on one saved job. Each action receives the latest cached
 * revision; the whole returned job replaces the cache. Conflicts refetch without
 * touching local editor state; failed actions can be retried.
 */
export function useJobRunner(jobId: string) {
  const qc = useQueryClient();
  const busy = useRef(false);
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState<RunStatus>({ kind: "idle", label: "" });
  const retryRef = useRef<(() => void) | null>(null);
  const key = getGetLearningJobQueryKey(jobId);
  const captureScope = useAsyncScope(jobId);
  useLayoutEffect(() => {
    busy.current = false; setPending(false); retryRef.current = null;
    setStatus({ kind: "idle", label: "" });
  }, [jobId]);

  const run = useCallback(async (label: string, fn: (revision: number) => Promise<LearningJob>, opts?: { replayOnConflict?: boolean }): Promise<LearningJob | null> => {
    const current = captureScope();
    if (!current()) return null;
    if (busy.current) return null;
    const job = qc.getQueryData<LearningJob>(key);
    if (!job) return null;
    busy.current = true; setPending(true);
    setStatus({ kind: "saving", label });
    try {
      const res = await fn(job.revision);
      if (!current()) return null;
      qc.setQueryData(key, res);
      void qc.invalidateQueries({ queryKey: getListLearningJobsQueryKey() });
      retryRef.current = null;
      setStatus({ kind: "saved", label });
      return res;
    } catch (e) {
      if (!current()) return null;
      const p = toProblem(e);
      retryRef.current = () => { void run(label, fn, opts); };
      if (p.status === 409) {
        // Snapshot updates must never be replayed over newer remote edits without an explicit decision.
        if (opts?.replayOnConflict === false) retryRef.current = null;
        await qc.invalidateQueries({ queryKey: key });
        if (!current()) return null;
        setStatus({ kind: "conflict", label, message: explain(p) });
      } else setStatus({ kind: "error", label, message: explain(p) });
      return null;
    } finally {
      if (current()) { busy.current = false; setPending(false); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qc, jobId, captureScope]);

  const retry = useCallback(() => retryRef.current?.(), []);
  return { run, pending, status, retry, clear: () => setStatus({ kind: "idle", label: "" }) };
}
