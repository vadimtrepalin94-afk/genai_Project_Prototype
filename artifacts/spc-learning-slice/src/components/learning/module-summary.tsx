import { useId } from "react";
import type { PersonalizedModule, PersonalizedPlan } from "@workspace/api-client-react";
import { nextStep, summarizeModule } from "@/lib/module-summary";

export function ModuleSummaryView({ module: m, plan, onOpenModule, onOpenBacklog }: {
  module: PersonalizedModule; plan: PersonalizedPlan; onOpenModule?: (id: string) => void; onOpenBacklog?: () => void;
}) {
  const s = summarizeModule(m);
  const nx = nextStep(plan, m.id);
  // Both the lesson and the hidden job-summary tab may be mounted. Their
  // headings must not share an HTML id even though they show the same module.
  const headingId = `sum-${m.id}-${useId()}`;
  return (
    <section className="summary" aria-labelledby={headingId} data-testid={`panel-summary-${m.id}`}>
      <header className="sum-h">
        <h4 id={headingId} data-summary-heading={m.id} tabIndex={-1}>{m.title}: summary</h4>
        <span className={`chip ${s.full ? "done" : "warn"}`} data-testid={`text-summary-state-${m.id}`}>{s.full ? "Fully completed" : s.started ? "Partially completed" : "Not started"}</span>
      </header>
      <p className="sub">{s.full ? "Every outline section was generated and every required activity was answered correctly." : "Not complete yet: full completion needs every outline section generated and every required activity answered correctly."} This records practice in this app only; it is not a certification.</p>
      <dl className="metrics">
        <div><dt>Objectives practiced</dt><dd className="mono" data-testid={`text-metric-objectives-${m.id}`}>{s.objectivesPracticed.length} of {s.objectivesTotal}</dd></div>
        <div><dt>Required activities correct</dt><dd className="mono" data-testid={`text-metric-required-${m.id}`}>{s.requiredCorrect} of {s.requiredTotal}</dd></div>
        {s.sectionsTotal > 0 && <div><dt>Sections generated</dt><dd className="mono">{s.sectionsGenerated} of {s.sectionsTotal}</dd></div>}
        <div><dt>Correct first try, no hints</dt><dd className="mono" data-testid={`text-metric-first-${m.id}`}>{s.firstUnaided}{s.firstKnown ? ` of ${s.firstKnown}` : ""}</dd></div>
        <div><dt>Correct first try after hints</dt><dd className="mono">{s.firstWithHints}</dd></div>
        <div><dt>Correct after retrying</dt><dd className="mono" data-testid={`text-metric-eventual-${m.id}`}>{s.eventualAfterRetry}</dd></div>
        <div><dt>Hints used · attempts</dt><dd className="mono">{s.hintsTotal} · {s.attemptsTotal}</dd></div>
        {s.optionalTried > 0 && <div><dt>Optional follow-ups tried</dt><dd className="mono">{s.optionalTried}</dd></div>}
      </dl>
      {s.firstUnknown > 0 && <p className="sub" data-testid={`text-first-unknown-${m.id}`}>{s.firstUnknown} activit{s.firstUnknown === 1 ? "y was" : "ies were"} answered before first-attempt tracking existed, so first-try results for {s.firstUnknown === 1 ? "it are" : "them are"} unknown and not counted.</p>}
      {s.objectivesPracticed.length > 0 && (<><p className="k">Objectives practiced</p><ul>{s.objectivesPracticed.map((i) => <li key={i}>{m.objectives[i]}</li>)}</ul></>)}
      {s.takeaways.length > 0 && (<><p className="k">Takeaways</p><ul data-testid={`list-takeaways-${m.id}`}>{s.takeaways.map((t, i) => <li key={i}>{t}</li>)}</ul></>)}
      {s.remaining.length > 0 && (<><p className="k">Remaining work</p><ul data-testid={`list-remaining-${m.id}`}>{s.remaining.map((t, i) => <li key={i}>{t}</li>)}</ul></>)}
      {m.content?.exercises.some(e => (m.progress.exercises[e.id]?.attempts ?? 0) > 1 || (m.progress.exercises[e.id]?.hintsUsed ?? 0) > 0) && (
        <><p className="k">Worth revisiting</p><ul>{m.content.exercises.filter(e => (m.progress.exercises[e.id]?.attempts ?? 0) > 1 || (m.progress.exercises[e.id]?.hintsUsed ?? 0) > 0).map(e => <li key={e.id}>{e.prompt} — needed retries or hints; another practice attempt may help.</li>)}</ul></>
      )}
      <div className="next" data-testid={`text-next-${m.id}`}>
        <span className="k">Recommended next:</span>{" "}
        {!s.full ? "finish the remaining work above." : nx?.kind === "module" ? <>module “{nx.title}”.{onOpenModule && <button type="button" className="btn alt sm" onClick={() => onOpenModule(nx.id)} data-testid={`button-next-module-${m.id}`}>Open it</button>}</>
          : nx?.kind === "backlog" ? <>choose the next set of learning needs from your backlog.{onOpenBacklog && <button type="button" className="btn alt sm" onClick={onOpenBacklog} data-testid={`button-next-backlog-${m.id}`}>Go to backlog</button>}</>
          : "every module in this plan is complete."}
      </div>
    </section>
  );
}
