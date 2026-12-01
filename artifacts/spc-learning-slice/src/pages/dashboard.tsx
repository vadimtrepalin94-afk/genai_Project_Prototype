import { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListLearningJobs, deleteLearningJob, getListLearningJobsQueryKey, getGetLearningJobQueryKey, type LearningJobSummary,
} from "@workspace/api-client-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useDraft } from "@/context/draft";
import { SaveDraftPanel } from "@/components/draft-save-panels";
import { explain, toProblem } from "@/lib/api-problem";
import { fmtDate } from "@/lib/format";

export default function Dashboard() {
  const jobs = useListLearningJobs();
  const { snapshot, notice, dismissNotice } = useDraft();
  const qc = useQueryClient();
  const [del, setDel] = useState<LearningJobSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [delErr, setDelErr] = useState<string | null>(null);
  const [announce, setAnnounce] = useState("");

  const doDelete = async () => {
    if (!del) return;
    setDeleting(true); setDelErr(null);
    try {
      await deleteLearningJob(del.id);
      qc.setQueryData(getListLearningJobsQueryKey(), (old: LearningJobSummary[] | undefined) => old?.filter((j) => j.id !== del.id));
      qc.removeQueries({ queryKey: getGetLearningJobQueryKey(del.id) });
      void qc.invalidateQueries({ queryKey: getListLearningJobsQueryKey() });
      setAnnounce(`Deleted ${del.role || "untitled role"}.`);
      setDel(null);
    } catch (e) { setDelErr(explain(toProblem(e))); }
    finally { setDeleting(false); }
  };

  const list = jobs.data ?? [];
  return (
    <main className="shell">
      <div className="slice-head">
        <h1>My saved jobs</h1>
        <Link href="/new" className="btn" data-testid="link-new-job">New job</Link>
      </div>
      <p className="sub">Each saved job keeps its reviewed text, corrections, plans and lesson progress. Original files are never stored.</p>
      <p className="sr-only" aria-live="polite">{announce}</p>
      {notice && <p className="note" role="status" data-testid="text-draft-notice">{notice} <button type="button" className="btn ghost sm" onClick={dismissNotice}>Dismiss</button></p>}
      {snapshot && (
        <>
          <SaveDraftPanel snapshot={snapshot} />
          <p className="sub"><Link href="/new" data-testid="link-continue-draft">Review the draft first</Link> before saving.</p>
        </>
      )}

      {jobs.isLoading && (
        <ul className="jobs" aria-busy="true" aria-label="Loading saved jobs">
          {[0, 1, 2].map((i) => <li key={i} className="jobcard skelcard"><span /><span /><span /></li>)}
        </ul>
      )}
      {jobs.isError && (
        <div className="note warn" role="alert" data-testid="error-jobs">
          <strong>Your saved jobs could not be loaded.</strong> {explain(toProblem(jobs.error))}
          <div className="row"><button type="button" className="btn alt" onClick={() => void jobs.refetch()} data-testid="button-retry-jobs">Retry</button></div>
        </div>
      )}
      {jobs.isSuccess && list.length === 0 && (
        <div className="empty" data-testid="empty-jobs">
          <svg viewBox="0 0 120 48" aria-hidden="true" className="empty-chart"><line x1="4" y1="12" x2="116" y2="12" /><line x1="4" y1="36" x2="116" y2="36" /><polyline points="4,26 20,22 36,27 52,23 68,25 84,21 100,26 116,24" /></svg>
          <h2>No saved jobs yet</h2>
          <p>Analyze one posting against your background, confirm each finding, then save it here to get a personalized plan and short lessons.</p>
          <Link href="/new" className="btn" data-testid="link-empty-new">Start a job</Link>
        </div>
      )}
      {list.length > 0 && (
        <ul className="jobs" data-testid="list-jobs">
          {list.map((j) => {
            const pct = j.moduleCount ? Math.round((j.completedCount / j.moduleCount) * 100) : 0;
            return (
              <li key={j.id} className="jobcard" data-testid={`card-job-${j.id}`}>
                <div className="jobcard-main">
                  <Link href={`/jobs/${j.id}`} className="jobcard-title" data-testid={`link-job-${j.id}`}>{j.role || "Untitled role"}</Link>
                  {j.company && <span className="sub"> · {j.company}</span>}
                  <p className="sub mono">Updated {fmtDate(j.updatedAt)}</p>
                </div>
                <div className="jobcard-prog" aria-label={`${j.completedCount} of ${j.moduleCount} modules completed`}>
                  <span className="mono" data-testid={`text-progress-${j.id}`}>{j.moduleCount ? `${j.completedCount}/${j.moduleCount} modules` : "No plan yet"}</span>
                  <span className="bar"><span style={{ transform: `scaleX(${pct / 100})` }} /></span>
                </div>
                <div className="jobcard-act">
                  <Link href={`/jobs/${j.id}`} className="btn alt sm" data-testid={`button-open-${j.id}`}>Open</Link>
                  {j.moduleCount > 0 && <Link href={`/jobs/${j.id}?view=summary`} className="btn ghost sm" data-testid={`link-summary-${j.id}`}>Summary</Link>}
                  <button type="button" className="btn ghost sm" onClick={() => { setDelErr(null); setDel(j); }} data-testid={`button-delete-${j.id}`}>Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <AlertDialog open={!!del} onOpenChange={(o) => { if (!o && !deleting) setDel(null); }}>
        <AlertDialogContent className="dlg" data-testid="dialog-delete-job">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{del?.role || "Untitled role"}”?</AlertDialogTitle>
            <AlertDialogDescription>This permanently deletes the saved job with its reviewed text, corrections, every plan version, lessons, attempts, archived versions and saved concerns. It cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          {delErr && <p className="err" role="alert" data-testid="error-delete">{delErr}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel className="btn alt" disabled={deleting}>Keep job</AlertDialogCancel>
            <button type="button" className="btn danger" disabled={deleting} onClick={() => void doDelete()} data-testid="button-confirm-delete">{deleting ? "Deleting…" : delErr ? "Retry delete" : "Delete permanently"}</button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
}
