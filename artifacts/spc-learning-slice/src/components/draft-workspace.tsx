import { useLocation } from "wouter";
import { useAuth } from "@clerk/react";
import { SpcSlice } from "@/components/spc-slice";
import { useDraft } from "@/context/draft";
import { GuestSavePanel, SaveDraftPanel } from "@/components/draft-save-panels";

/**
 * The in-memory draft lives above the routes so it survives SPA navigation
 * (home, sign-in, dashboard and saved jobs), including unfinished text/files.
 * Hidden drafts do not intercept browser history. Account changes clear them.
 */
export function DraftWorkspace() {
  const [loc] = useLocation();
  const { isLoaded, isSignedIn } = useAuth();
  const { snapshot, setSnapshot, epoch } = useDraft();
  const signedIn = isLoaded && !!isSignedIn;
  const visible = signedIn ? loc === "/new" : loc === "/";
  return (
    <div hidden={!visible} data-testid="draft-workspace">
      <SpcSlice
        key={epoch}
        active={visible}
        initialSnapshot={snapshot ?? undefined}
        onSnapshotChange={setSnapshot}
        context={signedIn ? <p className="ctxline" data-testid="text-draft-context">New job draft. Nothing is stored until you press Save job. Your saved jobs are untouched.</p> : null}
        accessory={!visible ? null : signedIn ? <SaveDraftPanel snapshot={snapshot} /> : <GuestSavePanel snapshot={snapshot} />}
      />
    </div>
  );
}
