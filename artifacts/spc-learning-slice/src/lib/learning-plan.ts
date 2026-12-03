import type { SkillAnalysis, SkillFinding, SkillReviewScope } from "@workspace/api-client-react";
import { reviewedRepresentatives } from "./review-inventory";

/** User-corrected status. Derived from the AI status, then confirmed or changed by the user. */
export type UserStatus = "needs_learning" | "have_experience" | "unsure" | "reject";
export type Level = "beginner" | "intermediate";
/** Optional, finer self-report. Older saved snapshots have no value here and keep working by status. */
export type ExperienceLevel = "none" | "some" | "proficient" | "unconfirmed" | "irrelevant";

export type Correction = {
  experience?: ExperienceLevel;
  /** Voluntary practice for "some experience". Never turns the finding into a deficit. */
  practiceRequested?: boolean;
  status: UserStatus;
  level: Level;
  /** Saved with the job and sent with the reviewed snapshot when you explicitly ask for an AI plan or lesson. */
  addedExperience: string;
  /** True only after the user explicitly confirms this finding. */
  reviewed: boolean;
};
export type Corrections = Record<string, Correction>;

export const EXPERIENCE: [ExperienceLevel, string, string][] = [
  ["none", "No experience", "Add to my learning plan as a learning need"],
  ["some", "Some experience", "A transferable strength; practice is optional"],
  ["proficient", "Already proficient", "A strength; never treated as a gap"],
  ["unconfirmed", "Not confirmed", "Keep as a question to clarify, not a gap"],
  ["irrelevant", "Not relevant", "The AI inference is wrong or does not apply"],
];
export const experienceLabel = (e?: ExperienceLevel) => EXPERIENCE.find((x) => x[0] === e)?.[1];

export const statusFor = (e: ExperienceLevel): UserStatus =>
  e === "none" ? "needs_learning" : e === "some" || e === "proficient" ? "have_experience" : e === "unconfirmed" ? "unsure" : "reject";

/** Patch for choosing an experience level; practice requests only survive on "some". */
export const experiencePatch = (e: ExperienceLevel, prev?: Correction): Partial<Correction> => ({
  experience: e, status: statusFor(e), practiceRequested: e === "some" ? !!prev?.practiceRequested : false,
});

export const deriveStatus = (s: SkillFinding["status"]): UserStatus =>
  s === "potential_gap" ? "needs_learning" : s === "transferable" || s === "demonstrated" ? "have_experience" : "unsure";
const deriveExperience = (s: SkillFinding["status"]): ExperienceLevel =>
  s === "potential_gap" ? "none" : s === "demonstrated" ? "proficient" : s === "transferable" ? "some" : "unconfirmed";

export const isEligibility = (f: SkillFinding) => f.requirementType === "eligibility";
export const categoryOf = (f: SkillFinding) => (f.category?.trim() ? f.category.trim() : "Other");

export function initialCorrections(analysis: SkillAnalysis): Corrections {
  const out: Corrections = {};
  for (const f of analysis.skills) {
    const experience = deriveExperience(f.status);
    out[f.id] = { experience, practiceRequested: false, status: statusFor(experience), level: "beginner", addedExperience: "", reviewed: false };
  }
  return out;
}

export type LearningItem = {
  id: string; name: string; importance: SkillFinding["importance"];
  relevance: string; jobQuote: string; level: Level;
  objectives: string[]; nextSteps: string[]; addedExperience: string;
  /** Learning because the user asked for practice on something they already have some experience in. */
  voluntary: boolean;
  /** Only true for a reviewed SPC finding in the learning list. */
  offersSpcPractice: boolean;
};
export type ClarificationItem = {
  id: string; name: string; importance: SkillFinding["importance"];
  question: string; jobQuote: string; addedExperience: string;
};
export type StrengthItem = {
  id: string; name: string; importance: SkillFinding["importance"];
  jobQuote: string; backgroundQuote: string; addedExperience: string; proficient: boolean;
  /** SPC strength may optionally open the challenge; never required. */
  optionalSpcChallenge: boolean;
};
export type EligibilityItem = { id: string; name: string; importance: SkillFinding["importance"]; jobQuote: string; status: UserStatus };
export type LearningPlan = {
  ready: boolean;
  unreviewedIds: string[];
  learning: LearningItem[];
  clarification: ClarificationItem[];
  strengths: StrengthItem[];
  eligibility: EligibilityItem[];
  rejectedIds: string[];
};

const rank: Record<SkillFinding["importance"], number> = { required: 0, preferred: 1, unclear: 2 };

/** Deterministic plan from corrected findings. Rejected findings and eligibility requirements are never learning items. */
export function buildLearningPlan(analysis: SkillAnalysis, corrections: Corrections, scope?: SkillReviewScope): LearningPlan {
  const sorted = analysis.skills
    .map((f, i) => ({ f, i }))
    .sort((a, b) => rank[a.f.importance] - rank[b.f.importance] || a.i - b.i)
    .map((x) => x.f);
  const unreviewedIds = sorted.filter((f) => !corrections[f.id]?.reviewed).map((f) => f.id);
  const eligible = scope ? reviewedRepresentatives(scope, corrections) : null;
  const plan: LearningPlan = { ready: scope ? !!eligible?.size : unreviewedIds.length === 0 && sorted.length > 0, unreviewedIds, learning: [], clarification: [], strengths: [], eligibility: [], rejectedIds: [] };
  if (!scope && unreviewedIds.length) return plan;
  for (const f of sorted) {
    const c = corrections[f.id];
    if (!c?.reviewed || (eligible && !eligible.has(f.id))) continue;
    const added = c.addedExperience.trim();
    if (c.status === "reject") { plan.rejectedIds.push(f.id); continue; }
    if (isEligibility(f)) { plan.eligibility.push({ id: f.id, name: f.name, importance: f.importance, jobQuote: f.jobQuote, status: c.status }); continue; }
    const voluntary = c.status === "have_experience" && c.experience === "some" && !!c.practiceRequested;
    if (c.status === "have_experience" && !voluntary) {
      plan.strengths.push({ id: f.id, name: f.name, importance: f.importance, jobQuote: f.jobQuote, backgroundQuote: f.backgroundQuote, addedExperience: added, proficient: c.experience === "proficient", optionalSpcChallenge: f.activity === "spc" });
    } else if (c.status === "unsure") {
      plan.clarification.push({ id: f.id, name: f.name, importance: f.importance, question: f.clarification, jobQuote: f.jobQuote, addedExperience: added });
    } else {
      plan.learning.push({
        id: f.id, name: f.name, importance: f.importance, relevance: f.rationale, jobQuote: f.jobQuote, level: c.level,
        objectives: c.level === "beginner" ? f.beginnerObjectives : f.intermediateObjectives,
        nextSteps: f.nextSteps, addedExperience: added, voluntary, offersSpcPractice: f.activity === "spc",
      });
    }
  }
  return plan;
}
