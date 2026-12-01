import { useEffect, useRef, useState } from "react";
import {
  generateLearningModule, recordLearningEvent, reportLearningModule,
  type LearningEventAction, type LearningJob, type PersonalizedModule, type PersonalizedPlan,
} from "@workspace/api-client-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ExerciseCard, type Answer } from "@/components/learning/exercise-card";
import { ModuleSummaryView } from "@/components/learning/module-summary";
import { summarizeModule } from "@/lib/module-summary";
import { ModuleHistory } from "@/components/learning/module-history";
import type { useJobRunner } from "@/hooks/use-job-runner";

type Runner = ReturnType<typeof useJobRunner>;
const IMP: Record<string, string> = { required: "Required", preferred: "Preferred", unclear: "Importance unclear" };

export function ModuleView({ job, plan, module: m, isCurrent, runner, onOpenModule, onOpenBacklog }: { job: LearningJob; plan: PersonalizedPlan; module: PersonalizedModule; isCurrent: boolean; runner: Runner; onOpenModule?: (id: string) => void; onOpenBacklog?: () => void }) {
  const full = summarizeModule(m).full;
  const [view, setView] = useState<"lesson" | "summary">(full ? "summary" : "lesson");
  const wasFull = useRef(full);
  useEffect(() => {
    if (full && !wasFull.current) { setView("summary"); setTimeout(() => document.querySelector<HTMLElement>(`[data-testid="panel-module-${m.id}"] [data-summary-heading]`)?.focus(), 0); }
    wasFull.current = full;
  }, [full, m.id]);
  const [showOptional, setShowOptional] = useState(false);
  const [regenOpen, setRegenOpen] = useState(false);
  const [ack, setAck] = useState(false);
  const [reason, setReason] = useState("");
  const [reject, setReject] = useState(false);
  const [reportErr, setReportErr] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const c = m.content;
  const pr = m.progress;
  const editable = isCurrent && !pr.rejected;
  const pending = runner.pending;

  const event = (action: LearningEventAction, label: string, exerciseId?: string, a: Answer = {}) =>
    runner.run(label, (rev) => recordLearningEvent(job.id, m.id, { expectedRevision: rev, action, exerciseId, ...(a.choiceId ? { choiceId: a.choiceId } : {}), ...(a.responseText !== undefined ? { responseText: a.responseText } : {}) }));
  const genSection = (sectionId: string) =>
    runner.run("Generating section", (rev) => generateLearningModule(job.id, m.id, { expectedRevision: rev, regenerate: false, acknowledgeReset: false, sectionId }));
  const outline = m.outline ?? [];
  const progressive = outline.length > 0;
  const secs = c?.sections ?? [];
  const reqOf = (ids: string[]) => (c?.exercises ?? []).filter((e) => ids.includes(e.id) && !e.optional);
  const secDone = (id: string) => { const sc = secs.find((x) => x.id === id); return !!sc && reqOf(sc.exerciseIds).every((e) => pr.exercises[e.id]?.correct); };
  const firstPending = outline.findIndex((o) => !secs.some((x) => x.id === o.id));
  const genLabel = pending && runner.status.label === "Generating section";
  const generate = (regen: boolean) =>
    runner.run(regen ? "Regenerating lesson" : "Generating lesson", (rev) => generateLearningModule(job.id, m.id, { expectedRevision: rev, regenerate: regen, acknowledgeReset: regen }));

  const skills = m.skillIds.map((id) => ({ id, f: job.snapshot.analysis.skills.find((s) => s.id === id), corr: job.snapshot.corrections[id] }));
  const prereqs = m.prerequisiteIds.map((id) => plan.modules.find((x) => x.id === id)?.title ?? id);
  const required = c?.exercises.filter((e) => !e.optional) ?? [];
  const optional = c?.exercises.filter((e) => e.optional) ?? [];
  const requiredDone = required.length > 0 && required.every((e) => pr.exercises[e.id]?.correct);
  const optionalVisible = requiredDone && (showOptional || optional.some((e) => (pr.exercises[e.id]?.attempts ?? 0) > 0));

  const submitReport = async () => {
    const r = reason.trim();
    if (r.length < 3) { setReportErr("Describe the problem in at least a few words."); return; }
    if (r.length > 1200) { setReportErr("Keep the description to 1,200 characters or fewer."); return; }
    setReportErr(null);
    const res = await runner.run(reject ? "Rejecting module" : "Saving concern", (rev) => reportLearningModule(job.id, m.id, { expectedRevision: rev, reason: r, reject }));
    if (res) { setReason(""); setReject(false); }
  };

  const exCard = (e: NonNullable<typeof c>["exercises"][number], n: number) => (
    <ExerciseCard key={e.id} ex={e} n={n} state={pr.exercises[e.id]} objectives={m.objectives}
      editable={editable} pending={pending} current={pr.currentExerciseId === e.id} simplerShown={pr.simplerShown}
      onSelect={(cid) => void event("select", "Saving selection", e.id, { choiceId: cid })}
      onAnswer={(a) => void event("answer", "Checking answer", e.id, a)}
      onHint={() => void event("hint", "Opening hint", e.id)}
      onFlag={isCurrent ? () => {
        setReason(previous => `${previous ? previous + "\n" : ""}Question ${e.id}: `);
        setReportOpen(true);
        setTimeout(() => document.getElementById(`rep-${m.id}`)?.focus(),0);
      } : undefined}
      onSimpler={() => void event("simpler", "Showing simpler explanation")} />
  );

  return (
    <article className="module" aria-labelledby={`mh-${m.id}`} data-testid={`panel-module-${m.id}`}>
      <header className="module-h">
        <h3 id={`mh-${m.id}`} tabIndex={-1}>{m.title}</h3>
        <div className="chips">
          <span className="chip">{m.level === "beginner" ? "Beginner" : "Intermediate"}</span>
          <span className="chip mono">About {m.estimatedMinutes} min (estimate)</span>
          {pr.completed && <span className="chip done" data-testid="text-module-completed">Completed</span>}
          {pr.rejected && <span className="chip warn" data-testid="text-module-rejected">Rejected by you</span>}
        </div>
      </header>
      <p><span className="k">Why it matters for this role:</span> {m.relevance}</p>
      {skills.length > 0 && (
        <p className="sub">From your reviewed findings: {skills.map((s, i) => (
          <span key={s.id}>{i > 0 && "; "}<strong>{s.f?.name ?? s.id}</strong> ({s.f ? IMP[s.f.importance] : "unmapped"}{s.corr ? `, you chose ${s.corr.level}` : ""})</span>
        ))}</p>
      )}
      {prereqs.length > 0 && <p className="sub">Suggested first: {prereqs.join(", ")}</p>}
      <p className="k">Objectives</p>
      <ol className="objs">{m.objectives.map((o, i) => <li key={i}>{o}</li>)}</ol>

      {pr.rejected && <p className="note warn" role="status">You rejected this lesson, so it does not count toward completion. {isCurrent ? "Regenerate it to get a new version; the rejected one is archived." : ""}</p>}

      {c && (
        <div className="viewtabs" role="tablist" aria-label="Module view">
          <button type="button" role="tab" aria-selected={view === "lesson"} className={view === "lesson" ? "on" : ""} onClick={() => setView("lesson")} data-testid={`tab-lesson-${m.id}`}>Lesson</button>
          <button type="button" role="tab" aria-selected={view === "summary"} className={view === "summary" ? "on" : ""} onClick={() => setView("summary")} data-testid={`tab-summary-${m.id}`}>Summary{full && " · complete"}</button>
        </div>
      )}
      {c && view === "summary" && <ModuleSummaryView module={m} plan={plan} onOpenModule={onOpenModule} onOpenBacklog={onOpenBacklog} />}

      {!c && (isCurrent ? (
        <div className="gen" data-testid="panel-generate-module">
          <p>The lesson is built progressively by AI from your saved reviewed information: first an outline and the first section, then each further section when you ask for it. It may contain mistakes; examples are fictional.</p>
          <button type="button" className="btn" disabled={pending} onClick={() => void generate(false)} data-testid="button-generate-module">
            {pending && runner.status.label === "Generating lesson" ? <><span className="pulse" aria-hidden="true" /> Generating…</> : "Generate outline and first section"}
          </button>
          {pending && runner.status.label === "Generating lesson" && <div className="skel" aria-hidden="true"><span /><span /><span /></div>}
        </div>
      ) : <p className="sub">This lesson was not generated in this previous plan version.</p>)}

      {c && view === "lesson" && progressive && (
        <>
          <nav className="outline" aria-label="Lesson outline" data-testid="list-outline">
            <p className="k">Outline</p>
            <ol>
              {outline.map((o, i) => {
                const gen = secs.some((x) => x.id === o.id);
                const st = gen ? (secDone(o.id) ? "Done" : "In progress") : i === firstPending ? "Next to generate" : "Waiting";
                return (
                  <li key={o.id} className={`ol-i${gen ? " gen" : ""}${gen && secDone(o.id) ? " done" : ""}`} data-testid={`outline-${o.id}`}>
                    <span className="mono ol-n">{String(i + 1).padStart(2, "0")}</span>
                    <span><a href={`#sec-${m.id}-${o.id}`} className="ol-t">{o.title}</a><span className="sub block">{o.purpose}</span></span>
                    <span className="ol-s mono">{st}</span>
                  </li>
                );
              })}
            </ol>
          </nav>
          {outline.map((o, i) => {
            const sc = secs.find((x) => x.id === o.id);
            if (!sc) {
              if (i !== firstPending) return (
                <section key={o.id} id={`sec-${m.id}-${o.id}`} className="sec pending" data-testid={`section-pending-${o.id}`}>
                  <h4><span className="mono">{i + 1}.</span> {o.title}</h4>
                  <p className="sub">Generated after the earlier sections.</p>
                </section>
              );
              const prevOk = outline.slice(0, i).every((p) => secDone(p.id));
              return (
                <section key={o.id} id={`sec-${m.id}-${o.id}`} className="sec pending next" data-testid={`section-pending-${o.id}`}>
                  <h4><span className="mono">{i + 1}.</span> {o.title}</h4>
                  <p>{o.purpose}</p>
                  {o.objectives.length > 0 && <ul className="sub">{o.objectives.map((x, k) => <li key={k}>{x}</li>)}</ul>}
                  {o.prerequisites.length > 0 && <p className="sub">Builds on: {o.prerequisites.join("; ")}</p>}
                  {isCurrent && !pr.rejected ? (
                    <>
                      {!prevOk && <p className="note" role="status" data-testid={`text-section-locked-${o.id}`}>Answer every required activity in the previous section correctly to unlock this section.</p>}
                      <button type="button" className="btn" disabled={pending || !prevOk} onClick={() => void genSection(o.id)} data-testid={`button-generate-section-${o.id}`}>
                        {genLabel ? <><span className="pulse" aria-hidden="true" /> Generating section…</> : "Generate section"}
                      </button>
                      {genLabel && <div className="skel" aria-hidden="true"><span /><span /><span /></div>}
                    </>
                  ) : <p className="sub">Not generated in this version.</p>}
                </section>
              );
            }
            const sreq = reqOf(sc.exerciseIds);
            const done = secDone(sc.id);
            return (
              <section key={o.id} id={`sec-${m.id}-${o.id}`} className={`sec lesson${done ? " done" : ""}`} aria-labelledby={`sh-${m.id}-${o.id}`} data-testid={`section-${sc.id}`}>
                <h4 id={`sh-${m.id}-${o.id}`}><span className="mono">{i + 1}.</span> {sc.title}</h4>
                <p className="prose-p">{sc.explanation}</p>
                {pr.simplerShown && sc.simplerExplanation && (
                  <div className="simpler" data-testid={`text-simpler-${sc.id}`}><h4>In simpler terms</h4><p className="prose-p">{sc.simplerExplanation}</p></div>
                )}
                <figure className="worked"><figcaption>Worked example <span className="tag">Fictional</span></figcaption><p className="prose-p">{sc.workedExample}</p></figure>
                {sreq.length > 0 && (
                  <>
                    <p className="sub">Required in this section: {sreq.filter((e) => pr.exercises[e.id]?.correct).length} of {sreq.length} correct.</p>
                    {sreq.map((e) => exCard(e, required.findIndex((x) => x.id === e.id) + 1))}
                  </>
                )}
                {done && sc.takeaways && <p className="takeaway" data-testid={`text-takeaways-${sc.id}`}><span className="k">Takeaway:</span> {sc.takeaways}</p>}
              </section>
            );
          })}
          {editable && (
            pr.simplerShown
              ? <button type="button" className="btn ghost sm" disabled={pending} onClick={() => void event("simpler", "Hiding simpler explanation")} data-testid="button-hide-simpler">Hide simpler explanations</button>
              : <button type="button" className="btn ghost sm" disabled={pending} onClick={() => void event("simpler", "Showing simpler explanation")} data-testid="button-show-simpler">Show simpler explanations</button>
          )}
        </>
      )}

      {c && view === "lesson" && !progressive && (
        <>
          <div className="note" data-testid="text-legacy-lesson">
            This lesson was generated before progressive outlines existed. It stays exactly as it is, with your progress, and is never replaced automatically. If you prefer a sectioned version, regenerate it explicitly; the current one is archived.
            {isCurrent && <div className="row"><button type="button" className="btn alt sm" disabled={pending} onClick={() => { setAck(false); setRegenOpen(true); }} data-testid="button-regenerate-progressive">Regenerate as a progressive outline</button></div>}
          </div>
          <section className="lesson" data-testid="section-lesson">
            <h4>Explanation</h4>
            <p className="prose-p">{c.explanation}</p>
            {pr.simplerShown ? (
              <div className="simpler" data-testid="text-simpler">
                <h4>In simpler terms</h4>
                <p className="prose-p">{c.simplerExplanation}</p>
                {editable && <button type="button" className="btn ghost sm" disabled={pending} onClick={() => void event("simpler", "Hiding simpler explanation")} data-testid="button-hide-simpler">Hide simpler explanation</button>}
              </div>
            ) : editable && (
              <button type="button" className="btn ghost sm" disabled={pending} onClick={() => void event("simpler", "Showing simpler explanation")} data-testid="button-show-simpler">Show a simpler explanation</button>
            )}
            <figure className="worked" data-testid="text-worked-example">
              <figcaption>Worked example <span className="tag">Fictional</span></figcaption>
              <p className="prose-p">{c.workedExample}</p>
            </figure>
          </section>

          <section aria-labelledby={`exh-${m.id}`}>
            <h4 id={`exh-${m.id}`}>Check your understanding</h4>
            <p className="sub">Answers are checked by the server; choose, check, use hints and retry as often as you like. Required questions: {required.filter((e) => pr.exercises[e.id]?.correct).length} of {required.length} correct.</p>
            {required.map((e, i) => exCard(e, i + 1))}
          </section>
        </>
      )}
      {c && view === "lesson" && (
        <>
          {full && (
            <div className="complete" role="status" data-testid="panel-completion">
              <h4>Lesson completed</h4>
              <p>{c.completionSummary}</p>
              <div className="row"><button type="button" className="btn alt sm" onClick={() => setView("summary")} data-testid="button-view-summary">View summary</button></div>
            </div>
          )}
          {optional.length > 0 && requiredDone && !optionalVisible && (
            <div className="row"><button type="button" className="btn alt" onClick={() => setShowOptional(true)} data-testid="button-show-optional">Try a harder optional follow-up</button></div>
          )}
          {optionalVisible && (
            <section aria-label="Optional follow-up">
              <h4>Optional harder follow-up</h4>
              <p className="sub">Does not affect completion.</p>
              {optional.map((e, i) => exCard(e, required.length + i + 1))}
            </section>
          )}
        </>
      )}

      {isCurrent && (
        <details className="mtools" open={reportOpen} onToggle={e => setReportOpen(e.currentTarget.open)} data-testid="section-module-tools">
          <summary>Report a problem or regenerate</summary>
          <div className="report">
            <label htmlFor={`rep-${m.id}`}>What is wrong with this lesson?</label>
            <textarea id={`rep-${m.id}`} className="small" maxLength={1200} value={reason} onChange={(e) => setReason(e.target.value)} data-testid="input-report-reason" />
            <p className="count">{reason.length} / 1,200</p>
            {c && (
              <label className="check"><input type="checkbox" checked={reject} onChange={(e) => setReject(e.target.checked)} data-testid="checkbox-report-reject" />
                <span>Reject this lesson. It stops counting toward completion and needs regeneration.</span></label>
            )}
            {reportErr && <p className="err" role="alert">{reportErr}</p>}
            <p className="sub">Your concern is saved with this job for your own reference. It is not sent to any support team.</p>
            <div className="row">
              <button type="button" className="btn alt sm" disabled={pending} onClick={() => void submitReport()} data-testid="button-submit-report">{reject ? "Save concern and reject" : "Save concern"}</button>
              {c && <button type="button" className="btn alt sm" disabled={pending} onClick={() => { setAck(false); setRegenOpen(true); }} data-testid="button-regenerate-module">Regenerate lesson</button>}
            </div>
          </div>
          {m.reports.length > 0 && (
            <>
              <p className="k">Saved concerns</p>
              <ul className="sub" data-testid="list-reports">{m.reports.map((r, i) => <li key={i}>{r}</li>)}</ul>
            </>
          )}
        </details>
      )}
      <ModuleHistory history={m.history} />

      <AlertDialog open={regenOpen} onOpenChange={setRegenOpen}>
        <AlertDialogContent className="dlg" data-testid="dialog-regenerate-module">
          <AlertDialogHeader>
            <AlertDialogTitle>Regenerate this lesson?</AlertDialogTitle>
            <AlertDialogDescription>A new lesson replaces the current one and your progress on it restarts. The current lesson, your answers, hints and completion are archived and stay viewable read-only below.</AlertDialogDescription>
          </AlertDialogHeader>
          <label className="check"><input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} data-testid="checkbox-ack-reset" /><span>I understand my progress on this lesson resets.</span></label>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn alt">Keep current lesson</AlertDialogCancel>
            <button type="button" className="btn" disabled={!ack || pending} onClick={() => { setRegenOpen(false); void generate(true); }} data-testid="button-confirm-regenerate">Regenerate</button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </article>
  );
}
