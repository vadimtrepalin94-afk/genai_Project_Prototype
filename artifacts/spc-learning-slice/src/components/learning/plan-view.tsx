import { useState } from "react";
import { moduleDone, summarizeModule } from "@/lib/module-summary";
import { generateLearningPlan, recordLearningEvent, type LearningJob, type PersonalizedModule } from "@workspace/api-client-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ModuleView } from "@/components/learning/module-view";
import type { useJobRunner } from "@/hooks/use-job-runner";
import { fmtDate } from "@/lib/format";

type Runner = ReturnType<typeof useJobRunner>;

export function PlanView({ job, runner, onOpenSpc, onReview }: { job: LearningJob; runner: Runner; onOpenSpc: () => void; onReview?: () => void }) {
  const [chosen, setChosen] = useState<string[]>([]);
  const plans = job.plans;
  const current = [...plans].reverse().find((p) => p.sourceRevision === job.sourceRevision) ?? null;
  const [selPlan, setSelPlan] = useState<string | null>(null);
  const plan = plans.find((p) => p.id === selPlan) ?? current ?? plans[plans.length - 1] ?? null;
  const isCurrent = !!plan && plan.sourceRevision === job.sourceRevision;
  const [selMod, setSelMod] = useState<string | null>(null);
  const [regenOpen, setRegenOpen] = useState(false);
  const pending = runner.pending;
  const generating = pending && runner.status.label.includes("plan");

  const mod = plan ? plan.modules.find((m) => m.id === selMod) ?? plan.modules.find((m) => m.id === job.lastModuleId) ?? plan.modules[0] ?? null : null;

  const genPlan = async (regenerate: boolean) => {
    const res = await runner.run(regenerate ? "Generating a new plan version" : "Generating plan", (rev) => generateLearningPlan(job.id, { expectedRevision: rev, regenerate, acknowledgeReset: regenerate }));
    if (res) { setSelPlan(null); setSelMod(null); }
  };
  const genNext = async () => {
    if (!chosen.length) return;
    const ids = chosen;
    const res = await runner.run("Generating plan for chosen backlog", (rev) => { const body = { expectedRevision: rev, regenerate: false, acknowledgeReset: false, skillIds: ids }; return generateLearningPlan(job.id, body); });
    if (res) { setChosen([]); setSelPlan(null); setSelMod(null); }
  };
  const openModuleId = (id: string) => { const m = plan?.modules.find((x) => x.id === id); if (m) pick(m); };
  const openBacklog = () => setTimeout(() => document.getElementById("h-backlog")?.focus(), 0);
  const skillName = (id: string) => job.snapshot.analysis.skills.find((s) => s.id === id)?.name ?? id;
  const backlog = plan?.backlog ?? [];
  const live = plan ? plan.modules : [];
  const planComplete = live.length > 0 && live.every(moduleDone);
  const pick = (m: PersonalizedModule) => {
    setSelMod(m.id);
    setTimeout(() => document.getElementById(`mh-${m.id}`)?.focus(), 0);
    if (isCurrent && m.content && !m.progress.rejected) {
      const exId = m.progress.currentExerciseId ?? m.content.exercises.find((e) => !e.optional)?.id;
      void runner.run("Opening lesson", (rev) => recordLearningEvent(job.id, m.id, { expectedRevision: rev, action: "open", exerciseId: exId }));
    }
  };

  const spc = job.snapshot.analysis.skills.find((f) => f.activity === "spc");
  const spcCorr = spc ? job.snapshot.corrections[spc.id] : undefined;
  const spcRelevant = !!spc && !!spcCorr?.reviewed && (spcCorr.status === "needs_learning" || spcCorr.status === "have_experience");

  return (
    <div data-testid="panel-learning">
      {!!job.snapshot.reviewScope && <section className="card">
        <h2>Review scope</h2><p>Plans use confirmed decisions only. {job.snapshot.reviewScope.groups.filter(g => g.memberIds.some(id => !job.snapshot.corrections[id]?.reviewed)).length} competencies remain unreviewed or partially reviewed; none is assumed to be a gap or satisfied.</p>
        <button type="button" className="btn alt" onClick={onReview ?? onOpenSpc} data-testid="button-continue-skill-review">Review remaining skills</button>
        <p className="sub">Save additional decisions to add confirmed needs to the current backlog without erasing lessons or progress. Changing earlier decisions keeps previous plans as historical versions.</p>
      </section>}
      {plans.length === 0 || !current ? (
        <section className="card gen" data-testid="panel-generate-plan">
          <h2>{plans.length === 0 ? "Personalized learning plan" : "Your inputs changed"}</h2>
          <p>{plans.length === 0
            ? "When you ask, AI builds a short plan (up to about three modules) from your saved reviewed job, background, cover letter, corrections and notes; these are sent to AI only when you press the button. It may be wrong. It covers learning needs and requested practice, never eligibility requirements or anything you marked proficient; remaining needs stay in a visible backlog."
            : "Earlier plans were built from previous inputs. They stay viewable below but are not current recommendations."}</p>
          <button type="button" className="btn" disabled={pending} onClick={() => void genPlan(false)} data-testid="button-generate-plan-ai">
            {generating ? <><span className="pulse" aria-hidden="true" /> Generating plan…</> : plans.length === 0 ? "Generate my plan" : "Generate a plan for current inputs"}
          </button>
          {generating && <div className="skel" aria-hidden="true"><span /><span /><span /></div>}
        </section>
      ) : null}

      {plan && (
        <section className="card" aria-labelledby="h-plan" data-testid={`panel-plan-${plan.id}`}>
          <div className="plan-top">
            <h2 id="h-plan">{isCurrent ? "Your plan" : "Previous plan version"}</h2>
            {plans.length > 1 && (
              <label className="inline-sel">Version
                <select value={plan.id} onChange={(e) => { setSelPlan(e.target.value); setSelMod(null); }} data-testid="select-plan-version">
                  {plans.map((p, i) => (
                    <option key={p.id} value={p.id}>v{i + 1} · {fmtDate(p.createdAt)}{p.sourceRevision === job.sourceRevision ? (p.id === current?.id ? " · current" : " · same inputs") : " · previous inputs"}</option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {!isCurrent && <p className="note warn" role="status" data-testid="text-plan-stale">Built from previous inputs (input version {plan.sourceRevision}; now {job.sourceRevision}). Shown read-only for reference, not as a current recommendation.</p>}
          {isCurrent && current && plan.id !== current.id && <p className="note" data-testid="text-plan-older">An older version built from the same inputs. Lessons here are read-only; the newest version is current.</p>}
          <p className="source live" data-testid="text-plan-source">
            {plan.source === "live" ? "AI-generated from your saved reviewed information. It may be wrong; check it against the posting." : "No learning needs: your confirmed corrections mark nothing as needing learning, so no modules were created."}
          </p>
          {plan.introduction && <p data-testid="text-plan-intro">{plan.introduction}</p>}
          {plan.clarifications.length > 0 && (
            <><h3>To clarify with the employer or yourself</h3><ul data-testid="list-clarifications">{plan.clarifications.map((c, i) => <li key={i}>{c}</li>)}</ul></>
          )}
          {spcRelevant && (
            <div className="note spcnote" data-testid="text-spc-option">
              <strong>Prepared SPC practice</strong> is available because you marked “{spc!.name}” as {spcCorr!.status === "needs_learning" ? "a learning need" : "experience you have (optional practice)"}. It uses fictional data and fixed feedback.
              <div className="row"><button type="button" className="btn alt sm" onClick={onOpenSpc} data-testid="button-open-saved-spc">Open SPC practice</button></div>
            </div>
          )}

          {plan.modules.length > 0 && (
            <>
              <h3>Modules</h3>
              <ol className="modpick" data-testid="list-modules">
                {plan.modules.map((m, i) => {
                  const ex = m.content?.exercises.filter((e) => !e.optional) ?? [];
                  const right = ex.filter((e) => m.progress.exercises[e.id]?.correct).length;
                  const full = moduleDone(m);
                  const state = m.progress.rejected ? "Rejected" : full ? "Completed" : m.progress.completed ? "Partly done" : m.content ? `${right}/${ex.length} correct` : "Not generated";
                  return (
                    <li key={m.id}>
                      <button type="button" className={`modbtn${mod?.id === m.id ? " on" : ""}`} aria-pressed={mod?.id === m.id} onClick={() => pick(m)} data-testid={`button-module-${m.id}`}>
                        <span className="mono modn">{String(i + 1).padStart(2, "0")}</span>
                        <span className="modt">{m.title}<span className="sub">{m.level === "beginner" ? "Beginner" : "Intermediate"} · about {m.estimatedMinutes} min (estimate)</span></span>
                        <span className={`modstate${full ? " done" : ""}${m.progress.rejected ? " warn" : ""}`}>{state}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
          {planComplete && (
            <div className="complete plansum" role="status" data-testid="panel-plan-summary">
              <h3>Plan complete</h3>
              <p>Every selected module in this plan is fully completed.</p>
              <ul>{live.map((m) => { const s = summarizeModule(m); return <li key={m.id}><strong>{m.title}</strong>: {s.objectivesPracticed.length} of {s.objectivesTotal} objectives practiced, {s.firstUnaided} correct first try without hints, {s.hintsTotal} hints used.</li>; })}</ul>
              <p className="sub">{backlog.length ? "Recommended next: choose the next set from your backlog below." : "No learning needs remain in your backlog."} Practice here is not certification.</p>
            </div>
          )}
          {backlog.length > 0 && (
            <div className="backlog" data-testid="panel-backlog">
              <h3 id="h-backlog" tabIndex={-1}>Backlog: confirmed needs not in this plan</h3>
              <p className="sub">Kept so nothing you confirmed disappears. Pick any of them to build a new plan version for just those needs; this plan and its progress stay available as an earlier version, and anything you do not pick stays in the backlog.</p>
              <ul className="bl-list">
                {backlog.map((id) => {
                  const f = job.snapshot.analysis.skills.find((s) => s.id === id);
                  return (
                    <li key={id}>
                      <label className={`opt${chosen.includes(id) ? " sel" : ""}`}>
                        <input type="checkbox" disabled={!isCurrent || pending} checked={chosen.includes(id)} onChange={(e) => setChosen((c) => e.target.checked ? [...c, id] : c.filter((x) => x !== id))} data-testid={`checkbox-backlog-${id}`} />
                        <span><strong>{skillName(id)}</strong>{f && <span className="sub"> · {f.importance === "required" ? "Required" : f.importance === "preferred" ? "Preferred" : "Importance unclear"}{job.snapshot.corrections[id]?.practiceRequested ? " · voluntary practice" : ""}</span>}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {isCurrent ? (
                <div className="row">
                  <button type="button" className="btn" disabled={pending || chosen.length === 0} onClick={() => void genNext()} data-testid="button-start-next-set">
                    {pending && runner.status.label === "Generating plan for chosen backlog" ? <><span className="pulse" aria-hidden="true" /> Generating…</> : `Start a plan with ${chosen.length || "the"} chosen need${chosen.length === 1 ? "" : "s"}`}
                  </button>
                  {chosen.length > 0 && <button type="button" className="btn ghost sm" onClick={() => setChosen([])} data-testid="button-clear-backlog">Clear choice</button>}
                </div>
              ) : <p className="sub">Select the current plan version to act on its backlog.</p>}
            </div>
          )}
          {isCurrent && plan.id === current?.id && (
            <div className="row">
              <button type="button" className="btn ghost sm" disabled={pending} onClick={() => setRegenOpen(true)} data-testid="button-regenerate-plan">Generate a new plan version</button>
            </div>
          )}
          {generating && <div className="skel" aria-hidden="true"><span /><span /><span /></div>}
        </section>
      )}

      {plan && mod && (
        <section className="card" data-testid="panel-module">
          <ModuleView key={`${plan.id}:${mod.id}:${mod.history.length}`} job={job} plan={plan} module={mod} isCurrent={isCurrent && plan.id === current?.id} runner={runner} onOpenModule={openModuleId} onOpenBacklog={openBacklog} />
        </section>
      )}

      <AlertDialog open={regenOpen} onOpenChange={setRegenOpen}>
        <AlertDialogContent className="dlg" data-testid="dialog-regenerate-plan">
          <AlertDialogHeader>
            <AlertDialogTitle>Create a new plan version?</AlertDialogTitle>
            <AlertDialogDescription>AI builds a fresh plan from the same saved inputs. The current plan, its lessons and progress stay available as an earlier version you can select and view.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn alt">Cancel</AlertDialogCancel>
            <button type="button" className="btn" onClick={() => { setRegenOpen(false); void genPlan(true); }} data-testid="button-confirm-regenerate-plan">Create new version</button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
