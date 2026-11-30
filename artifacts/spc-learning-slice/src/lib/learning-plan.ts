import type { SkillAnalysis, SkillFinding } from "@workspace/api-client-react";

/** User-corrected status. Derived from the AI status, then confirmed or changed by the user. */
export type UserStatus = "needs_learning" | "have_experience" | "unsure" | "reject";
export type Level = "beginner" | "intermediate";

export type Correction = {
  status: UserStatus;
  level: Level;
  /** Local only. Never sent to the server after the initial analysis call. */
  addedExperience: string;
  /** True only after the user explicitly confirms this finding. */
  reviewed: boolean;
};
export type Corrections = Record<string, Correction>;

export const deriveStatus = (s: SkillFinding["status"]): UserStatus =>
  s === "potential_gap" ? "needs_learning" : s === "transferable" ? "have_experience" : "unsure";

export function initialCorrections(analysis: SkillAnalysis): Corrections {
  const out: Corrections = {};
  for (const f of analysis.skills) {
    out[f.id] = { status: deriveStatus(f.status), level: "beginner", addedExperience: "", reviewed: false };
  }
  return out;
}

export type LearningItem = {
  id: string; name: string; importance: SkillFinding["importance"];
  relevance: string; jobQuote: string; level: Level;
  objectives: string[]; nextSteps: string[]; addedExperience: string;
  /** Only true for a reviewed SPC finding the user marked needs_learning. */
  offersSpcPractice: boolean;
};
export type ClarificationItem = {
  id: string; name: string; importance: SkillFinding["importance"];
  question: string; jobQuote: string; addedExperience: string;
};
export type StrengthItem = {
  id: string; name: string; importance: SkillFinding["importance"];
  jobQuote: string; backgroundQuote: string; addedExperience: string;
  /** SPC strength may optionally open the challenge; never required. */
  optionalSpcChallenge: boolean;
};
export type LearningPlan = {
  ready: boolean;
  unreviewedIds: string[];
  learning: LearningItem[];
  clarification: ClarificationItem[];
  strengths: StrengthItem[];
  rejectedIds: string[];
};

const rank: Record<SkillFinding["importance"], number> = { required: 0, preferred: 1, unclear: 2 };

/** Deterministic plan from corrected findings. Rejected findings are excluded from every list. */
export function buildLearningPlan(analysis: SkillAnalysis, corrections: Corrections): LearningPlan {
  const sorted = analysis.skills
    .map((f, i) => ({ f, i }))
    .sort((a, b) => rank[a.f.importance] - rank[b.f.importance] || a.i - b.i)
    .map((x) => x.f);
  const unreviewedIds = sorted.filter((f) => !corrections[f.id]?.reviewed).map((f) => f.id);
  const plan: LearningPlan = { ready: unreviewedIds.length === 0 && sorted.length > 0, unreviewedIds, learning: [], clarification: [], strengths: [], rejectedIds: [] };
  if (unreviewedIds.length) return plan;
  for (const f of sorted) {
    const c = corrections[f.id];
    const added = c.addedExperience.trim();
    if (c.status === "reject") { plan.rejectedIds.push(f.id); continue; }
    if (c.status === "have_experience") {
      plan.strengths.push({ id: f.id, name: f.name, importance: f.importance, jobQuote: f.jobQuote, backgroundQuote: f.backgroundQuote, addedExperience: added, optionalSpcChallenge: f.activity === "spc" });
    } else if (c.status === "unsure") {
      plan.clarification.push({ id: f.id, name: f.name, importance: f.importance, question: f.clarification, jobQuote: f.jobQuote, addedExperience: added });
    } else {
      plan.learning.push({
        id: f.id, name: f.name, importance: f.importance, relevance: f.rationale, jobQuote: f.jobQuote, level: c.level,
        objectives: c.level === "beginner" ? f.beginnerObjectives : f.intermediateObjectives,
        nextSteps: f.nextSteps, addedExperience: added, offersSpcPractice: f.activity === "spc",
      });
    }
  }
  return plan;
}
