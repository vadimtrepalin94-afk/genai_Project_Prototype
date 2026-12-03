import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearch } from "wouter";
import {
  useGetLearningJob, getGetLearningJobQueryKey, updateLearningJob, type LearningJob, type ReviewedSnapshot,
} from "@workspace/api-client-react";
import { SpcSlice } from "@/components/spc-slice";
import { PlanView } from "@/components/learning/plan-view";
import { ModuleSummaryView } from "@/components/learning/module-summary";
import { SaveStatus } from "@/components/save-status";
import { useJobRunner } from "@/hooks/use-job-runner";
import { explain, toProblem } from "@/lib/api-problem";
import { fmtDate } from "@/lib/format";

/** Key-order-independent serialization for dirty checks against the server copy. */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v as object).sort().filter((k) => (v as Record<string, unknown>)[k] !== undefined).map((k) => `${JSON.stringify(k)}:${canon((v as Record<string, unknown>)[k])}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}

export default function JobPage() {
  const params = useParams();
  const id = params.id ?? "";
  const q = useGetLearningJob(id, { query: { enabled: !!id, queryKey: getGetLearningJobQueryKey(id) } });

  if (q.isLoading) return (
    <main className="shell" aria-busy="true">
      <div className="skel big" aria-hidden="true"><span /><span /><span /></div>
      <div className="card skelcard" aria-hidden="true"><span /><span /><span /></div>
    </main>
  );
  if (q.isError || !q.data) {
    const p = toProblem(q.error);
    return (
      <main className="shell">
        <section className="card" role="alert" data-testid="error-job">
          <h1>{p.status === 404 || p.status === 403 ? "Saved job not found" : "This job could not be loaded"}</h1>
          <p>{explain(p)}</p>
          <div className="row">
            {p.status !== 404 && p.status !== 403 && <button type="button" className="btn" onClick={() => void q.refetch()} data-testid="button-retry-job">Retry</button>}
            <Link href="/dashboard" className="btn alt" data-testid="link-back-dashboard">Back to my jobs</Link>
          </div>
        </section>
      </main>
    );
  }
  return <JobWorkspace key={q.data.id} job={q.data} refetching={q.isFetching} />;
}

function JobWorkspace({ job, refetching }: { job: LearningJob; refetching: boolean }) {
  const runner = useJobRunner(job.id);
  const search = useSearch();
  const [tab, setTab] = useState<"learn" | "summary" | "edit">(new URLSearchParams(search).get("view") === "summary" ? "summary" : "learn");
  const curPlan = [...job.plans].reverse().find((p) => p.sourceRevision === job.sourceRevision) ?? null;
  const [editorEpoch, setEditorEpoch] = useState(0);
  const [reviewRequest, setReviewRequest] = useState(0);
  const [editSnap, setEditSnap] = useState<ReviewedSnapshot | null>(job.snapshot);
  const [role, setRole] = useState(job.role);
  const [company, setCompany] = useState(job.company);

  const baseline = useMemo(() => canon(job.snapshot), [job.snapshot]);
  const snapDirty = !editSnap || canon(editSnap) !== baseline;
  const metaDirty = role.trim() !== job.role || company.trim() !== job.company;
  const dirty = snapDirty || metaDirty;

  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const save = () => {
    if (!editSnap) return;
    void runner.run("Saving changes", (rev) => updateLearningJob(job.id, {
      role: role.trim(), company: company.trim(), snapshot: editSnap, consent: true, expectedRevision: rev,
    }), { replayOnConflict: false });
  };
  const editConflict = runner.status.kind === "conflict" && runner.status.label === "Saving changes";
  const savingEdits = runner.pending && runner.status.label === "Saving changes";

  const savePanel = (
    <section className="savepanel" aria-labelledby="h-job-save" data-testid="panel-save-changes">
      <h2 id="h-job-save">Save to “{job.role || "Untitled role"}”</h2>
      <p className="sub">Lesson answers, hints and progress save automatically. Changes to the reviewed inputs and SPC practice here save only when you press Save changes.</p>
      <div className="grid2">
        <div><label htmlFor="ed-role">Role</label><input id="ed-role" className="inp" maxLength={160} value={role} onChange={(e) => setRole(e.target.value)} data-testid="input-edit-role" /></div>
        <div><label htmlFor="ed-company">Company</label><input id="ed-company" className="inp" maxLength={160} value={company} onChange={(e) => setCompany(e.target.value)} data-testid="input-edit-company" /></div>
      </div>
      {!editSnap ? (
        <p className="note warn" role="status" data-testid="text-save-blocked">Not savable yet: confirm a competency in prioritized review, or finish legacy full review. Keep sources unchanged or analyze again; the saved version is untouched.</p>
      ) : (
        <p className="sub" data-testid="text-dirty">{dirty ? "Unsaved changes, including your exact SPC practice position." : "Everything here matches the saved version."} Changing reviewed text or corrections makes earlier plans previous-input versions.</p>
      )}
      {editConflict && (
        <div className="note warn" role="alert" data-testid="panel-edit-conflict">
          <strong>This job was changed elsewhere (now revision {job.revision}).</strong> Your edits here were kept and nothing was overwritten. Either revert to load the newer saved version, or explicitly replace it with your edits; replacing discards the other changes to the reviewed inputs and may make current plans previous-input versions.
          <div className="row"><button type="button" className="btn danger sm" disabled={!editSnap || runner.pending} onClick={save} data-testid="button-overwrite-remote">Replace saved version with my edits</button></div>
        </div>
      )}
      <div className="row">
        <button type="button" className="btn" disabled={!editSnap || !dirty || runner.pending} aria-busy={savingEdits} onClick={save} data-testid="button-save-changes">
          {savingEdits ? <><span className="pulse" aria-hidden="true" /> Saving…</> : "Save changes"}
        </button>
        <button type="button" className="btn alt" disabled={!dirty || runner.pending} onClick={() => { setEditorEpoch((n) => n + 1); setRole(job.role); setCompany(job.company); }} data-testid="button-revert-edits">Revert to saved version</button>
      </div>
    </section>
  );

  return (
    <main className="jobpage">
      <div className="shell">
        <p className="crumb"><Link href="/dashboard" data-testid="link-crumb-dashboard">My jobs</Link> / <span>{job.role || "Untitled role"}</span></p>
        <div className="slice-head">
          <div>
            <h1 data-testid="text-job-title">{job.role || "Untitled role"}{job.company && <span className="h1sub"> · {job.company}</span>}</h1>
            <p className="sub mono" data-testid="text-job-meta">Saved {fmtDate(job.updatedAt)} · revision {job.revision}{refetching ? " · refreshing" : ""}</p>
          </div>
        </div>
        <div className="tabs" role="tablist" aria-label="Job sections">
          <button type="button" role="tab" id="t-learn" aria-selected={tab === "learn"} aria-controls="p-learn" className={tab === "learn" ? "on" : ""} onClick={() => setTab("learn")} data-testid="tab-learn">Plan and lessons</button>
          <button type="button" role="tab" id="t-sum" aria-selected={tab === "summary"} aria-controls="p-sum" className={tab === "summary" ? "on" : ""} onClick={() => setTab("summary")} data-testid="tab-summary">Progress summary</button>
          <button type="button" role="tab" id="t-edit" aria-selected={tab === "edit"} aria-controls="p-edit" className={tab === "edit" ? "on" : ""} onClick={() => setTab("edit")} data-testid="tab-edit">
            Reviewed inputs and SPC practice{dirty && <span className="dirtydot" aria-label="unsaved changes" />}
          </button>
        </div>
        <div role="tabpanel" id="p-learn" aria-labelledby="t-learn" hidden={tab !== "learn"}>
          <PlanView job={job} runner={runner} onOpenSpc={() => setTab("edit")} onReview={() => { setTab("edit"); setReviewRequest(n => n + 1); }} />
        </div>
        <div role="tabpanel" id="p-sum" aria-labelledby="t-sum" hidden={tab !== "summary"} data-testid="panel-job-summary">
          {!curPlan || curPlan.modules.length === 0 ? (
            <section className="card empty"><h2>Nothing to summarize yet</h2><p>Generate a plan for the current inputs and work through a lesson; its summary appears here.</p>
              <div className="row"><button type="button" className="btn alt" onClick={() => setTab("learn")} data-testid="button-summary-to-learn">Go to plan and lessons</button></div></section>
          ) : (
            <section className="card">
              <h2>Progress summary</h2>
              <p className="sub">For the current plan. Figures come from saved attempts only.</p>
              {curPlan.modules.map((m) => <ModuleSummaryView key={m.id} module={m} plan={curPlan} onOpenModule={() => setTab("learn")} onOpenBacklog={() => setTab("learn")} />)}
            </section>
          )}
        </div>
      </div>
      <div role="tabpanel" id="p-edit" aria-labelledby="t-edit" hidden={tab !== "edit"}>
        <SpcSlice key={editorEpoch} active={tab === "edit"} variant="saved" reviewRequest={reviewRequest} initialSnapshot={job.snapshot} onSnapshotChange={setEditSnap}
          context={<p className="ctxline" data-testid="text-editor-context">Editing the saved reviewed snapshot. Text comes from what you reviewed; original files were not kept. Changes are stored only when you press Save changes.</p>}
          accessory={savePanel} />
      </div>
      <div className="savebar"><div className="savebar-in"><SaveStatus status={runner.status} onRetry={editConflict ? undefined : runner.retry} /></div></div>
    </main>
  );
}
