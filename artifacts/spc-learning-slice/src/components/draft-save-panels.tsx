import { useRef, useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  saveLearningJob, getGetLearningJobQueryKey, getListLearningJobsQueryKey, type ReviewedSnapshot,
} from "@workspace/api-client-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDraft } from "@/context/draft";
import { useAsyncScope } from "@/hooks/use-async-scope";
import { HANDOFF_MINUTES, writeHandoff } from "@/lib/handoff";
import { explain, toProblem } from "@/lib/api-problem";

/** Guest: reviewed snapshot is valid; offer sign-in to save, with an honest handoff explanation. */
export function GuestSavePanel({ snapshot }: { snapshot: ReviewedSnapshot | null }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [, setLocation] = useLocation();
  if (!snapshot) return null;
  const go = (to: "/sign-in" | "/sign-up") => {
    const r = writeHandoff(snapshot);
    if (!r.ok) { setErr(r.message); return; }
    setOpen(false); setLocation(to);
  };
  return (
    <section className="savepanel" aria-labelledby="h-guest-save" data-testid="panel-guest-save">
      <h2 id="h-guest-save">Keep this reviewed job</h2>
      <p>Your confirmed decisions and any remaining inventory can be saved together. As a guest, nothing is stored: it clears when you reload. To keep this review and get a personalized plan with short lessons, sign in and save it.</p>
      <div className="row"><button type="button" className="btn" onClick={() => { setErr(null); setOpen(true); }} data-testid="button-sign-in-to-save">Sign in to save</button></div>
      {err && <p className="note warn" role="alert" data-testid="error-handoff">{err}</p>}
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="dlg" data-testid="dialog-handoff">
          <AlertDialogHeader>
            <AlertDialogTitle>Hold this draft during sign-in?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="dlg-body">
                <p>To survive the sign-in redirect, the reviewed job and background text, any included cover-letter text, your corrections and SPC practice state are held in <strong>this tab's session storage</strong> for up to {HANDOFF_MINUTES} minutes. Original files are not included.</p>
                <p>It is tied to the first account that signs in here and removed when you save, discard, sign out or switch accounts. Nothing is saved to your account until you press Save afterwards.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          {err && <p className="err" role="alert">{err}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel className="btn alt" data-testid="button-cancel-handoff">Not now</AlertDialogCancel>
            <button type="button" className="btn alt" onClick={() => go("/sign-up")} data-testid="button-handoff-sign-up">Create account</button>
            <button type="button" className="btn" onClick={() => go("/sign-in")} data-testid="button-handoff-sign-in">Sign in</button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}

/** Signed in: explicit save of the in-memory (or handed-off) draft as a new saved job. */
export function SaveDraftPanel({ snapshot, compact }: { snapshot: ReviewedSnapshot | null; compact?: boolean }) {
  const { discard, fromHandoff } = useDraft();
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const [role, setRole] = useState("");
  const [company, setCompany] = useState("");
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const captureScope = useAsyncScope();
  const latestSnapshot = useRef(snapshot); latestSnapshot.current = snapshot;
  if (!snapshot) return null;

  const save = async () => {
    if (!consent || saving) return;
    const current = captureScope();
    setSaving(true); setErr(null);
    try {
      const job = await saveLearningJob({ role: role.trim() || undefined, company: company.trim() || undefined, snapshot, consent: true });
      if (!current()) return;
      qc.setQueryData(getGetLearningJobQueryKey(job.id), job);
      void qc.invalidateQueries({ queryKey: getListLearningJobsQueryKey() });
      if (latestSnapshot.current !== snapshot) {
        setSaving(false);
        setErr("The earlier reviewed version was saved in My jobs. Your newer edits were kept here and have not been saved.");
        return;
      }
      discard();
      setLocation(`/jobs/${job.id}`);
    } catch (e) {
      if (!current()) return;
      setErr(explain(toProblem(e)));
      setSaving(false);
    }
  };

  return (
    <section className={`savepanel${compact ? " compact" : ""}`} aria-labelledby="h-draft-save" data-testid="panel-save-draft">
      <h2 id="h-draft-save">Save this reviewed job</h2>
      {fromHandoff && <p className="sub" data-testid="text-handoff-note">Held temporarily in this tab during sign-in. It is not saved yet.</p>}
      <p className="sub">Saving stores the reviewed job and background text{snapshot.coverLetter ? ", the included cover-letter text" : ""}, your corrections and practice state with your account. Original files are not stored. Your other saved jobs are not changed.</p>
      <div className="grid2">
        <div><label htmlFor="in-role">Role (optional)</label><input id="in-role" className="inp" maxLength={160} value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Process Development Scientist" data-testid="input-role" /></div>
        <div><label htmlFor="in-company">Company (optional)</label><input id="in-company" className="inp" maxLength={160} value={company} onChange={(e) => setCompany(e.target.value)} data-testid="input-company" /></div>
      </div>
      <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} data-testid="checkbox-save-consent" /><span>Store this reviewed text with my account. I removed confidential and personal details.</span></label>
      {err && <p className="note warn" role="alert" data-testid="error-save-draft">{err} Your draft is still here. <button type="button" className="btn alt sm" onClick={() => void save()} data-testid="button-retry-save-draft">Retry</button></p>}
      <div className="row">
        <button type="button" className="btn" disabled={!consent || saving} aria-busy={saving} onClick={() => void save()} data-testid="button-save-draft">{saving ? <><span className="pulse" aria-hidden="true" /> Saving…</> : "Save job"}</button>
        <button type="button" className="btn alt" disabled={saving} onClick={() => setConfirmDiscard(true)} data-testid="button-discard-draft">Discard draft</button>
      </div>
      <AlertDialog open={confirmDiscard} onOpenChange={setConfirmDiscard}>
        <AlertDialogContent className="dlg">
          <AlertDialogHeader>
            <AlertDialogTitle>Discard this unsaved draft?</AlertDialogTitle>
            <AlertDialogDescription>The draft is removed from this tab, including the temporary sign-in copy. Saved jobs are not affected.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn alt">Keep draft</AlertDialogCancel>
            <button type="button" className="btn danger" onClick={() => { discard(); setConfirmDiscard(false); }} data-testid="button-confirm-discard">Discard</button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
