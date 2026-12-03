import type { SkillAnalysis, SkillFinding, SkillReviewScope, SkillReviewGroup } from "@workspace/api-client-react";
import type { Corrections } from "./learning-plan";

// Conservative semantic aliases, NOT edit distance/embeddings or a second AI
// request. Qualifiers outside these complete phrases prevent a match. In
// particular fitting != instrument control; SPC != specification interpretation.
const synonyms = [
  ["statistical process control", "spc", "spc monitoring", "statistical process control monitoring"],
  ["python instrument control", "instrument control in python", "python based instrument control", "python instrument automation"],
  ["python data fitting", "data fitting in python", "python curve fitting", "curve fitting with python"],
  ["optical alignment", "alignment of optical systems", "aligning optical systems"],
  ["laser safety", "laser safety procedures", "safe laser operation"],
  ["scpi command use", "scpi commands", "standard commands for programmable instruments"],
  ["data acquisition", "daq", "measurement data acquisition"],
  ["calibration traceability", "traceable calibration", "metrological traceability"],
  ["measurement uncertainty estimation", "measurement uncertainty", "uncertainty analysis", "estimating measurement uncertainty"],
  ["technical report writing", "technical reporting", "writing technical reports"],
  ["cross functional communication", "communication across disciplines"],
  ["specification interpretation", "interpreting product specifications", "manufacturing specification interpretation"],
  ["spectroscopic ellipsometry", "ellipsometric spectroscopy", "spectroscopic ellipsometry measurements"],
  ["matlab", "matlab programming"],
  ["labview", "labview programming"],
  ["sql", "structured query language"],
  ["git", "git version control"],
  ["machine learning", "ml"],
  ["raman spectroscopy", "raman spectroscopic measurements"],
];
const normalize = (s: string) => s.toLowerCase().replace(/[-_/]/g, " ").replace(/[^\p{L}\p{N}\s]/gu, "").replace(/\s+/g, " ").trim()
  .replace(/^(?:experience in|proficiency in|knowledge of|familiarity with)\s+/, "");
const aliases = new Map(synonyms.flatMap(list => list.map(s => [s, list[0]] as const)));
export const competencyKey = (f: SkillFinding) => {
  const name = normalize(f.name);
  let key = aliases.get(name) ?? name;
  if (/^(?:(?:use|using|apply|applying) )?(?:statistical process control|spc)(?: (?:to |for )?(?:monitor|monitoring|track|tracking)\b.*)?$/.test(name))
    key = "statistical process control";
  // Only fold the monitoring goal into SPC when that exact job evidence
  // explicitly ties the goal to SPC. Generic repeatability work stays separate.
  if (/^(?:monitor measurement repeatability|measurement repeatability monitoring)$/.test(name)
    && /\b(statistical process control|spc)\b/i.test(f.jobQuote)) key = "statistical process control";
  if (/\bpython\b/.test(name) && /\b(instrument control|instrument automation|control instruments)\b/.test(name)
    && !/\b(data fitting|curve fitting|data analysis)\b/.test(name)) key = "python instrument control";
  return `${f.requirementType === "eligibility" ? "eligibility" : "skill"}:${key}`;
};
export const shortlistLimit = (total: number, category: "core" | "preferred") =>
  Math.min(total, Math.ceil(total * (category === "core" ? .6 : .3)), category === "core" ? 10 : 6);

export function createReviewScope(a: SkillAnalysis, job: string, corrections?: Corrections): SkillReviewScope {
  const grouped = new Map<string, SkillFinding[]>();
  a.skills.forEach(f => grouped.set(competencyKey(f), [...(grouped.get(competencyKey(f)) ?? []), f]));
  const groups: SkillReviewGroup[] = [...grouped.values()].map(list => {
    const core = list.some(f => f.importance === "required" || (f.basis === "inferred" && f.importance === "unclear"));
    const bucket = list[0].requirementType === "eligibility" ? "eligibility" : core ? "core"
      : list.some(f => f.importance === "preferred") ? "preferred" : "unspecified";
    const representative = list.find(f => f.importance === "required") ?? list[0];
    return { id: list[0].id, title: representative.name, bucket, memberIds: list.map(f => f.id) };
  });
  // Job-only salience: emphasized wording, multiple distinct supporting
  // excerpts, then first occurrence in the posting. Never learner evidence.
  const score = (g: SkillReviewGroup) => {
    const excerpts = [...new Set(g.memberIds.map(id => a.skills.find(f => f.id === id)!.jobQuote))];
    const emphasis = excerpts.some(q => /\b(primary|essential|must|key responsibility|central|core responsibility)\b/i.test(q)) ? 100 : 0;
    const positions = excerpts.map(q => job.toLowerCase().indexOf(q.toLowerCase())).filter(n => n >= 0);
    return emphasis + Math.min(excerpts.length, 5) * 2 - (positions.length ? Math.min(...positions) / Math.max(1, job.length) : 1);
  };
  groups.sort((a, b) => score(b) - score(a));
  const selectedIds = (["core", "preferred"] as const).flatMap(bucket => {
    const list = groups.filter(g => g.bucket === bucket);
    return list.slice(0, shortlistLimit(list.length, bucket)).map(g => g.id);
  });
  const prior = corrections ? groups.filter(g => g.memberIds.every(id => corrections[id]?.reviewed)).map(g => g.id) : [];
  return { version: 1, groups, selectedIds: [...new Set([...selectedIds, ...prior])], visibleIds: selectedIds };
}

export function groupConflict(g: SkillReviewGroup, c: Corrections) {
  return new Set(g.memberIds.filter(id => c[id]?.reviewed).map(id =>
    `${c[id].status}:${c[id].experience ?? ""}:${!!c[id].practiceRequested}`)).size > 1;
}
export function confirmGroup(c: Corrections, ids: string[], from: string): Corrections {
  const next = { ...c };
  // Existing explicit decisions are never overwritten by deduplication.
  ids.forEach(id => { if (!c[id]?.reviewed) next[id] = { ...c[from], reviewed: true }; });
  return next;
}
export function reviewedRepresentatives(scope: SkillReviewScope, c: Corrections): Set<string> {
  return new Set(scope.groups.filter(g => !groupConflict(g, c)).flatMap(g => {
    const id = g.memberIds.find(id => c[id]?.reviewed);
    return id ? [id] : [];
  }));
}
