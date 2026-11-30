import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useAuth } from "@clerk/react";
import type { ReviewedSnapshot } from "@workspace/api-client-react";
import { bindHandoff, clearHandoff } from "@/lib/handoff";

type DraftCtx = {
  /** Latest valid reviewed snapshot of the in-memory draft, or null. */
  snapshot: ReviewedSnapshot | null;
  setSnapshot: (s: ReviewedSnapshot | null) => void;
  /** Changes whenever the draft workspace must remount (cleared, seeded, account change). */
  epoch: number;
  /** Clears the in-memory draft and any sign-in handoff. Never touches saved jobs. */
  discard: () => void;
  /** True when the current draft came through (or is backed by) the temporary sign-in handoff. */
  fromHandoff: boolean;
  notice: string | null;
  dismissNotice: () => void;
};
const Ctx = createContext<DraftCtx | null>(null);

export function DraftProvider({ children }: { children: ReactNode }) {
  const { isLoaded, userId } = useAuth();
  const [snapshot, setSnapshotState] = useState<ReviewedSnapshot | null>(null);
  const [epoch, setEpoch] = useState(0);
  const [fromHandoff, setFromHandoff] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const prev = useRef<string | null | undefined>(undefined);
  const snapRef = useRef(snapshot); snapRef.current = snapshot;

  const setSnapshot = useCallback((s: ReviewedSnapshot | null) => setSnapshotState(s), []);
  const discard = useCallback(() => {
    clearHandoff(); setSnapshotState(null); setFromHandoff(false); setEpoch((e) => e + 1);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    const uid = userId ?? null;
    const before = prev.current;
    prev.current = uid;
    if (before !== undefined && before !== null && before !== uid) {
      // Signed out or switched account: nothing from the previous account may carry over.
      discard();
      setNotice(uid ? "You switched accounts, so the previous draft was cleared." : null);
      return;
    }
    if (uid) {
      const h = bindHandoff(uid);
      if (h && !snapRef.current) { setSnapshotState(h.snapshot); setFromHandoff(true); setEpoch((e) => e + 1); }
      else if (h) setFromHandoff(true);
    }
  }, [isLoaded, userId, discard]);

  return (
    <Ctx.Provider value={{ snapshot, setSnapshot, epoch, discard, fromHandoff, notice, dismissNotice: () => setNotice(null) }}>
      {children}
    </Ctx.Provider>
  );
}

export function useDraft() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useDraft must be used inside DraftProvider");
  return c;
}
