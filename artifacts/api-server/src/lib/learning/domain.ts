import { z } from "zod";
import { GetLearningJobResponse, SaveLearningJobBody } from "@workspace/api-zod";
import { createHash } from "node:crypto";
import { sourceExcerpt } from "../analysis-safety";

export type PublicJob = z.infer<typeof GetLearningJobResponse>;
export type Snapshot = z.infer<typeof SaveLearningJobBody>["snapshot"];
export type PublicModule = PublicJob["plans"][number]["modules"][number];
export type Progress = PublicModule["progress"];
export const choiceSchema = z.object({ id: z.enum(["a", "b", "c", "d"]), text: z.string().min(3).max(700), feedback: z.string().min(10).max(1400) }).strict();
export const lessonSchema = z.object({
  explanation: z.string().min(100).max(5000),
  workedExample: z.string().min(100).max(4000),
  simplerExplanation: z.string().min(50).max(2000),
  completionSummary: z.string().min(20).max(900),
  exercises: z.array(z.object({
    kind: z.enum(["knowledge", "scenario"]),
    prompt: z.string().min(20).max(1800),
    choices: z.array(choiceSchema).min(3).max(4),
    correctChoiceId: z.enum(["a", "b", "c", "d"]),
    hints: z.array(z.string().min(5).max(600)).min(1).max(2),
    optional: z.boolean(),
    objectiveIndexes: z.array(z.number().int().min(0).max(7)).min(1).max(8),
  }).strict()).min(2).max(3),
}).strict();
export type Lesson = Omit<z.infer<typeof lessonSchema>, "exercises"> & {
  sections?: NonNullable<PublicModule["content"]>["sections"];
  exercises: (z.infer<typeof lessonSchema>["exercises"][number] & {
    id: string; interaction?: "single_choice" | "sequencing" | "short_explanation";
    assessmentCriteria?: string[]; requiredTerms?: string[][]; correctOrder?: string[];
  })[];
};
export type StoredModule = Omit<PublicModule, "content" | "history"> & {
  content?: Lesson;
  history: { archivedAt: string; content: Lesson; progress: Progress }[];
};
export type StoredPlan = Omit<PublicJob["plans"][number], "modules"> & { modules: StoredModule[] };
export type Payload = { snapshot: Snapshot; plans: StoredPlan[]; lastModuleId?: string };
export class LearningError extends Error {
  constructor(public status: number, public code: string, message: string) { super(message); }
}
export function fail(status: number, code: string, message: string): never { throw new LearningError(status, code, message); }
export const freshProgress = (): Progress => ({ exercises: {}, completed: false, simplerShown: false, rejected: false });
export function matchesRubric(response: string, groups: string[][]) {
  const normalize = (value: string) => value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const words = ` ${normalize(response)} `;
  // "uncertainty" must not pass a "certainty" criterion, nor "unchecked"
  // a "check" criterion. This remains disclosed keyword, not semantic grading.
  return groups.length > 0 && groups.every(group => group.some(term => {
    const phrase = normalize(term);
    return !!phrase && words.includes(` ${phrase} `);
  }));
}
export function validateSnapshot(s: Snapshot) {
  if (s.reviewScope) {
    const scope = s.reviewScope, ids = s.analysis.skills.map(f => f.id), groupIds = scope.groups.map(g => g.id);
    const members = scope.groups.flatMap(g => g.memberIds);
    if (new Set(ids).size !== ids.length || new Set(members).size !== ids.length || members.length !== ids.length
      || members.some(id => !ids.includes(id)) || new Set(groupIds).size !== groupIds.length
      || scope.groups.some(g => !g.memberIds.includes(g.id))
      || new Set(scope.selectedIds).size !== scope.selectedIds.length || scope.selectedIds.some(id => !groupIds.includes(id))
      || scope.visibleIds?.some(id => !scope.selectedIds.includes(id)))
      fail(400, "REVIEW_SCOPE", "Review groups must retain every original requirement exactly once. Your work has not been replaced.");
    if (!ids.some(id => s.corrections[id]?.reviewed)) fail(400, "REVIEW_REQUIRED", "Confirm at least one competency before saving.");
  }
  for (const f of s.analysis.skills) {
    if (!s.reviewScope && !s.corrections[f.id]?.reviewed) fail(400, "REVIEW_REQUIRED", "Confirm every finding before saving.");
    if (!sourceExcerpt(s.job, f.jobQuote)) fail(400, "STALE_SOURCES", "The job text and analysis no longer match. Analyze and review again.");
    if (f.backgroundQuote && !sourceExcerpt(s.background, f.backgroundQuote)) fail(400, "STALE_SOURCES", "The background and analysis no longer match. Analyze and review again.");
  }
  if (Buffer.byteLength(JSON.stringify(s.practice)) > 40000) fail(400, "STATE_LIMIT", "Practice state is too large. Keep your current work and retry with a smaller state.");
}
export function sourceHash(s: Snapshot) {
  const { practice: _practice, reviewScope: _scope, ...reviewed } = s;
  return createHash("sha256").update(stableReviewJSON(reviewed)).digest("hex");
}
// PostgreSQL JSONB reorders object keys. Key order is not a learner edit.
function stableReviewJSON(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stableReviewJSON).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.entries(v).filter(([, x]) => x !== undefined).sort(([a],[b]) => a.localeCompare(b)).map(([k,x]) => `${JSON.stringify(k)}:${stableReviewJSON(x)}`).join(",")}}`;
  return JSON.stringify(v) ?? "null";
}
/** Continuing review is additive only: any changed earlier decision/source
 * follows the existing stale-plan path instead of silently repurposing work. */
export function isReviewExtension(before: Snapshot, after: Snapshot) {
  return !!after.reviewScope && before.job === after.job && before.background === after.background
    && before.coverLetter === after.coverLetter && before.mode === after.mode
    && stableReviewJSON(before.analysis) === stableReviewJSON(after.analysis)
    && Object.entries(before.corrections).every(([id, c]) => !c.reviewed || stableReviewJSON(c) === stableReviewJSON(after.corrections[id]));
}
export function validatedLesson(raw: z.infer<typeof lessonSchema>, module: StoredModule): Lesson {
  const required = raw.exercises.filter(e => !e.optional);
  if (required.length < 2 || !required.some(e => e.kind === "scenario")) fail(502, "LESSON_VALIDATION", "AI lesson lacked two required exercises including a practical scenario. No prior content was changed; retry.");
  if (raw.exercises.filter(e => e.optional).length > 1 || raw.exercises.some((e,i) => e.optional && i !== raw.exercises.length-1)) fail(502, "LESSON_VALIDATION", "AI follow-up structure was invalid. Retry without losing prior work.");
  for (let i = 0; i < module.objectives.length; i++) if (!required.some(e => e.objectiveIndexes.includes(i))) fail(502, "LESSON_VALIDATION", "AI exercises did not cover every stated objective. Retry.");
  for (const e of raw.exercises) {
    if (new Set(e.choices.map(c => c.id)).size !== e.choices.length || !e.choices.some(c => c.id === e.correctChoiceId) || e.objectiveIndexes.some(i => i >= module.objectives.length)) fail(502, "LESSON_VALIDATION", "AI assessment choices were inconsistent. Retry.");
    if (new Set(e.choices.map(c => c.text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ""))).size !== e.choices.length)
      fail(502, "LESSON_VALIDATION", "Duplicate answer options were rejected. Retry.");
  }
  return { ...raw, workedExample: `Hypothetical example — not an employer procedure.\n\n${raw.workedExample}`,
    exercises: raw.exercises.map((e,i) => ({ ...e, id: `exercise-${i+1}` })) };
}
export function applyEvent(module: StoredModule, action: string, exerciseId?: string, choiceId?: string, responseText?: string) {
  const content = module.content;
  if (!content) fail(409, "GENERATE_FIRST", "Generate this lesson before attempting it.");
  if (module.progress.rejected) fail(409, "CONTENT_REJECTED", "This content was rejected. Regenerate explicitly before continuing; earlier work stays archived.");
  if (action === "simpler") { module.progress.simplerShown = true; return; }
  if (action === "open" && !exerciseId) return;
  const exercise = content.exercises.find(e => e.id === exerciseId);
  if (!exercise) fail(400, "INVALID_EXERCISE", "Choose an exercise in this saved module.");
  const requiredDone = content.exercises.filter(e => !e.optional).every(e => module.progress.exercises[e.id]?.correct);
  if (exercise.optional && !requiredDone) fail(409, "COMPLETE_REQUIRED", "Complete the required exercises before the optional harder follow-up.");
  module.progress.currentExerciseId = exercise.id;
  const state = module.progress.exercises[exercise.id] ??= { attempts: 0, correct: false, hintsUsed: 0, feedback: "" };
  if (action === "hint") state.hintsUsed = Math.min(exercise.hints.length, state.hintsUsed + 1);
  if (action === "select" || action === "answer") {
    if (exercise.interaction === "sequencing" || exercise.interaction === "short_explanation") {
      if (action !== "answer") return;
      const response = responseText?.trim() ?? "";
      if (!response) fail(400, "CHOOSE_ANSWER", "Enter a response before checking.");
      const correct = exercise.interaction === "sequencing"
        ? response.split(",").map(s => s.trim()).join(",") === exercise.correctOrder?.join(",")
        : matchesRubric(response, exercise.requiredTerms ?? []);
      if (state.attempts === 0) { state.firstAttemptCorrect = correct; state.firstAttemptHints = state.hintsUsed; }
      state.attempts++; state.responseText = response; state.correct ||= correct;
      state.feedback = exercise.interaction === "short_explanation"
        ? `${correct ? "The response matched" : "The response did not yet match"} the displayed keyword-based criteria. This checks terms, not semantic understanding. ${exercise.assessmentCriteria?.join(" ") ?? ""}`
        : correct ? "Your sequence matches the explained dependencies." : "Check which step must happen before the next; use the hint and retry.";
      state.optionFeedback = exercise.choices.map(c => `${c.text}: ${c.feedback}`);
    } else {
    const choice = exercise.choices.find(c => c.id === (choiceId ?? state.selectedId));
    if (!choice) fail(400, "CHOOSE_ANSWER", "Choose an answer before submitting.");
    state.selectedId = choice.id;
    if (action === "answer") {
      if (state.attempts === 0) { state.firstAttemptCorrect = choice.id === exercise.correctChoiceId; state.firstAttemptHints = state.hintsUsed; }
      state.attempts++;
      // A passed exercise stays passed; retries of optional work cannot erase it.
      state.correct = state.correct || choice.id === exercise.correctChoiceId;
      state.feedback = choice.feedback;
      state.optionFeedback = exercise.choices.map(c => `${c.text}: ${c.feedback}`);
    }
    }
  }
  module.progress.completed = (!module.outline || module.outline.every(s => content.sections?.some(c => c.id === s.id)))
    && content.exercises.filter(e => !e.optional).every(e => module.progress.exercises[e.id]?.correct) && !module.progress.rejected;
}
