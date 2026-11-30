import { describe, it, expect } from "vitest";
import { applyEvent, freshProgress, validatedLesson, validateSnapshot, sourceHash, type StoredModule, type Snapshot } from "../../api-server/src/lib/learning/domain";
import { generatePlan } from "../../api-server/src/lib/learning/generation";
const model = { output: "", calls: 0 };
const mockRequest: NonNullable<Parameters<typeof generatePlan>[2]> = async schema => {
  model.calls++;
  return schema.parse(JSON.parse(model.output));
};
const question = (kind: "knowledge" | "scenario", optional = false) => ({
  kind, optional, prompt: "Choose a safe next step for this hypothetical measurement scenario.",
  choices: [
    { id: "a" as const, text: "Review the supplied measurement and process records.", feedback: "Correct: reviewing the records is an appropriate investigation step." },
    { id: "b" as const, text: "Assume the instrument is certainly broken.", feedback: "Incorrect: this alone does not identify a specific failure; investigate first." },
    { id: "c" as const, text: "Claim all product is defective without investigation.", feedback: "Incorrect: the evidence does not justify that conclusion; review records." },
  ], correctChoiceId: "a" as const, hints: ["Distinguish a signal from proof of a specific cause."], objectiveIndexes: [0],
});
const rawLesson = () => ({
  explanation: "A hypothetical learning example compares measurement behavior over time. A signal is a reason to investigate rather than proof of a specific cause.",
  workedExample: "Hypothetical example: a laboratory record has one unusual reading. Review the measurement and process records before reaching a causal conclusion.",
  simplerExplanation: "An unusual value is a question to investigate, not a diagnosis of a particular failure.",
  completionSummary: "Practiced an investigation decision with hypothetical information; not workplace competence.",
  exercises: [question("knowledge"), question("scenario"), question("scenario", true)],
});
const moduleFixture = (): StoredModule => ({
  id: "module-synthetic", title: "Investigating fictional signals", skillIds: ["spc"], level: "beginner",
  objectives: ["Recognize an appropriate investigation step."], relevance: "The fictional role asks for SPC investigation.",
  estimatedMinutes: 8, prerequisiteIds: [], progress: freshProgress(), history: [], reports: [],
});
const snapshot = (): Snapshot => ({
  job: "Fictional job requires SPC and Python; ellipsometry is preferred.",
  background: "Fictional learner has spectroscopy experience and lacks SPC training.",
  mode: "live",
  analysis: {
    source: "live", model: "synthetic mock for unit testing", roleSummary: "Fictional role", notes: [],
    skills: ["spc", "python", "spectroscopy", "ellipsometry"].map(id => ({
      id, name: id, importance: id === "ellipsometry" ? "preferred" as const : "required" as const,
      jobQuote: "Fictional job requires SPC and Python; ellipsometry is preferred.", backgroundQuote: "",
      status: "unknown" as const, rationale: "A fictional role requirement.", clarification: "Clarify experience first.",
      beginnerObjectives: ["Learn the introductory concept."], intermediateObjectives: ["Apply a hypothetical decision."],
      nextSteps: ["Read a trusted introductory explanation."], activity: id === "spc" ? "spc" as const : "recommendation_only" as const,
    })),
  },
  corrections: {
    spc: { status: "needs_learning", level: "intermediate", addedExperience: "", reviewed: true },
    python: { status: "reject", level: "beginner", addedExperience: "Not relevant to this reviewed goal.", reviewed: true },
    spectroscopy: { status: "have_experience", level: "intermediate", addedExperience: "Self-reported lab experience.", reviewed: true },
    ellipsometry: { status: "unsure", level: "beginner", addedExperience: "", reviewed: true },
  },
  practice: {},
});
describe("Server assessment rules (synthetic, no browser/auth/provider)", () => {
  it("opening and selecting do not count as assessed completion", () => {
    const m = moduleFixture(); m.content = validatedLesson(rawLesson(), m);
    applyEvent(m, "open"); applyEvent(m, "select", "exercise-1", "a");
    expect(m.progress.completed).toBe(false);
    expect(m.progress.exercises["exercise-1"]?.attempts).toBe(0);
  });
  it("stores wrong-answer feedback, hints, simpler support and successful retries", () => {
    const m = moduleFixture(); m.content = validatedLesson(rawLesson(), m);
    applyEvent(m, "answer", "exercise-1", "b");
    expect(m.progress.exercises["exercise-1"]?.correct).toBe(false);
    expect(m.progress.exercises["exercise-1"]?.feedback).toContain("specific failure");
    applyEvent(m, "hint", "exercise-1"); applyEvent(m, "simpler");
    expect(m.progress.simplerShown).toBe(true);
    expect(m.progress.exercises["exercise-1"]?.hintsUsed).toBe(1);
    applyEvent(m, "answer", "exercise-1", "a"); applyEvent(m, "answer", "exercise-2", "a");
    expect(m.progress.completed).toBe(true);
    expect(m.progress.exercises["exercise-1"]?.attempts).toBe(2);
  });
  it("only offers harder work after required exercises and never requires it for completion", () => {
    const m = moduleFixture(); m.content = validatedLesson(rawLesson(), m);
    expect(() => applyEvent(m, "open", "exercise-3")).toThrow("required exercises");
    applyEvent(m, "answer", "exercise-1", "a"); applyEvent(m, "answer", "exercise-2", "a");
    applyEvent(m, "answer", "exercise-3", "b"); expect(m.progress.completed).toBe(true);
  });
  it("rejects invalid exercise/choice and blocks attempts on rejected content", () => {
    const m = moduleFixture(); m.content = validatedLesson(rawLesson(), m);
    expect(() => applyEvent(m, "answer", "other", "a")).toThrow("Choose an exercise");
    expect(() => applyEvent(m, "answer", "exercise-1", "z")).toThrow("Choose an answer");
    m.progress.rejected = true;
    expect(() => applyEvent(m, "answer", "exercise-1", "a")).toThrow("rejected");
  });
  it("requires a practical scenario, full objective coverage and consistent choices", () => {
    const m = moduleFixture();
    const noScenario = rawLesson(); noScenario.exercises.forEach(e => e.kind = "knowledge");
    expect(() => validatedLesson(noScenario, m)).toThrow("practical scenario");
    m.objectives.push("Another objective not assessed.");
    expect(() => validatedLesson(rawLesson(), m)).toThrow("every stated objective");
    m.objectives.pop();
    const bad = rawLesson(); bad.exercises[0]!.choices[1]!.id = "a";
    expect(() => validatedLesson(bad, m)).toThrow("inconsistent");
  });
  it("requires reviewed matching sources and distinguishes practice from changed learning sources", () => {
    const s = snapshot(); validateSnapshot(s);
    const changed = structuredClone(s); changed.practice = { step: 4 };
    expect(sourceHash(changed)).toBe(sourceHash(s));
    changed.corrections.spc!.level = "beginner"; expect(sourceHash(changed)).not.toBe(sourceHash(s));
    s.corrections.spc!.reviewed = false; expect(() => validateSnapshot(s)).toThrow("Confirm every");
    s.corrections.spc!.reviewed = true; s.job = "Changed unrelated source"; expect(() => validateSnapshot(s)).toThrow("no longer match");
  });
});
describe("AI planning policy (mocked model, no live AI)", () => {
  const output = (ids: string[]) => ({ introduction: "A concise hypothetical prioritized learning plan.",
    modules: [{ title: "Learn to interpret SPC", skillIds: ids, objectives: ["Interpret a fictional signal safely."], relevance: "The supplied role mentions SPC.", estimatedMinutes: 8, prerequisiteIndexes: [] }] });
  it("honors chosen level and leaves unknown/preferred experience as clarification", async () => {
    model.output = JSON.stringify(output(["spc"]));
    const p = await generatePlan(snapshot(), 1, mockRequest);
    expect(p.modules[0]?.level).toBe("intermediate");
    expect(p.clarifications[0]).toContain("preferred");
    expect(p.modules.flatMap(m => m.skillIds)).toEqual(["spc"]);
  });
  it.each(["python", "spectroscopy", "ellipsometry", "invented"])("rejects reintroduced or fabricated deficit %s", async id => {
    model.output = JSON.stringify(output([id]));
    await expect(generatePlan(snapshot(), 1, mockRequest)).rejects.toThrow("corrected skill scope");
  });
  it("creates no modules and makes no AI call when no learning needs remain", async () => {
    const s = snapshot(); s.corrections.spc!.status = "have_experience"; const before = model.calls;
    const p = await generatePlan(s, 2, mockRequest);
    expect(p.source).toBe("no_learning_needs"); expect(p.modules).toHaveLength(0); expect(model.calls).toBe(before);
  });
});
