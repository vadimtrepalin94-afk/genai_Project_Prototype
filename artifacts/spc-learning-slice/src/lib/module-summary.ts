import type { PersonalizedModule, PersonalizedPlan } from "@workspace/api-client-react";

export type ModuleSummary = {
  objectivesTotal: number; objectivesPracticed: number[];
  requiredTotal: number; requiredCorrect: number; optionalTried: number;
  firstKnown: number; firstUnaided: number; firstWithHints: number; firstUnknown: number;
  eventualAfterRetry: number; hintsTotal: number; attemptsTotal: number;
  sectionsTotal: number; sectionsGenerated: number;
  full: boolean; started: boolean;
  takeaways: string[]; remaining: string[];
};

/** Metrics from saved progress only. Unknown historical first attempts are counted as unknown, never guessed. */
export function summarizeModule(m: PersonalizedModule): ModuleSummary {
  const c = m.content; const pr = m.progress;
  const ex = c?.exercises ?? [];
  const req = ex.filter((e) => !e.optional);
  const st = (id: string) => pr.exercises[id];
  const practiced = new Set<number>();
  ex.forEach((e) => { if (st(e.id)?.correct) e.objectiveIndexes.forEach((i) => practiced.add(i)); });
  let firstKnown = 0, firstUnaided = 0, firstWithHints = 0, firstUnknown = 0, eventual = 0, hints = 0, attempts = 0;
  for (const e of ex) {
    const s = st(e.id); if (!s || s.attempts === 0) continue;
    hints += s.hintsUsed; attempts += s.attempts;
    if (s.firstAttemptCorrect === undefined) firstUnknown++;
    else {
      firstKnown++;
      if (s.firstAttemptCorrect) { if ((s.firstAttemptHints ?? 0) > 0) firstWithHints++; else firstUnaided++; }
      else if (s.correct) eventual++;
    }
  }
  const outline = m.outline ?? [];
  const secs = c?.sections ?? [];
  const generated = outline.filter((o) => secs.some((s) => s.id === o.id)).length;
  const requiredCorrect = req.filter((e) => st(e.id)?.correct).length;
  const allSections = outline.length === 0 || generated === outline.length;
  const full = !pr.rejected && !!c && req.length > 0 && requiredCorrect === req.length && allSections;
  const remaining: string[] = [];
  outline.filter((o) => !secs.some((s) => s.id === o.id)).forEach((o) => remaining.push(`Generate and work through "${o.title}"`));
  req.filter((e) => !st(e.id)?.correct).forEach((e) => remaining.push(`Answer correctly: ${e.prompt.length > 90 ? `${e.prompt.slice(0, 90)}…` : e.prompt}`));
  const takeaways = secs.filter(s => s.exerciseIds.every(id => st(id)?.correct)).map((s) => s.takeaways).filter((t) => t.trim());
  if (!takeaways.length && c?.completionSummary && full) takeaways.push(c.completionSummary);
  return {
    objectivesTotal: m.objectives.length, objectivesPracticed: [...practiced].sort((a, b) => a - b),
    requiredTotal: req.length, requiredCorrect, optionalTried: ex.filter((e) => e.optional && (st(e.id)?.attempts ?? 0) > 0).length,
    firstKnown, firstUnaided, firstWithHints, firstUnknown, eventualAfterRetry: eventual, hintsTotal: hints, attemptsTotal: attempts,
    sectionsTotal: outline.length, sectionsGenerated: generated, full, started: attempts > 0, takeaways, remaining,
  };
}

export const moduleDone = (m: PersonalizedModule) => summarizeModule(m).full;

/** Next recommendation: first unfinished module, else first backlog need. */
export function nextStep(plan: PersonalizedPlan, after?: string): { kind: "module"; id: string; title: string } | { kind: "backlog" } | null {
  const idx = plan.modules.findIndex((x) => x.id === after);
  const order = [...plan.modules.slice(idx + 1), ...plan.modules.slice(0, Math.max(idx, 0))];
  const m = order.find((x) => !x.progress.rejected && !moduleDone(x));
  if (m) return { kind: "module", id: m.id, title: m.title };
  return (plan.backlog?.length ?? 0) > 0 ? { kind: "backlog" } : null;
}
