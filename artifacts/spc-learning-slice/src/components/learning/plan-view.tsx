import { useState } from "react";
import { generateLearningPlan, recordLearningEvent, type LearningJob, type PersonalizedModule } from "@workspace/api-client-react";
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ModuleView } from "@/components/learning/module-view";
import type { useJobRunner } from "@/hooks/use-job-runner";
import { fmtDate } from "@/lib/format";

type Runner = ReturnType<typeof useJobRunner>;

export function PlanView({ job, runner, onOpenSpc }: { job: LearningJob; runner: Runner; onOpenSpc: () => void }) {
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
      {plans.length === 0 || !current ? (
        <section className="card gen" data-testid="panel-generate-plan">
          <h2>{plans.length === 0 ? "Personalized learning plan" : "Your inputs changed"}</h2>
          <p>{plans.length === 0
            ? "When you ask, AI builds a short plan (up to about three modules) from your saved reviewed job, background, cover letter and corrections. It may be wrong, and it only includes what your corrections mark as learning needs."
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
                  const state = m.progress.rejected ? "Rejected" : m.progress.completed ? "Completed" : m.content ? `${right}/${ex.length} correct` : "Not generated";
                  return (
                    <li key={m.id}>
                      <button type="button" className={`modbtn${mod?.id === m.id ? " on" : ""}`} aria-pressed={mod?.id === m.id} onClick={() => pick(m)} data-testid={`button-module-${m.id}`}>
                        <span className="mono modn">{String(i + 1).padStart(2, "0")}</span>
                        <span className="modt">{m.title}<span className="sub">{m.level === "beginner" ? "Beginner" : "Intermediate"} · about {m.estimatedMinutes} min (estimate)</span></span>
                        <span className={`modstate${m.progress.completed ? " done" : ""}${m.progress.rejected ? " warn" : ""}`}>{state}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </>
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
          <ModuleView key={`${plan.id}:${mod.id}:${mod.history.length}`} job={job} plan={plan} module={mod} isCurrent={isCurrent && plan.id === current?.id} runner={runner} />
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
