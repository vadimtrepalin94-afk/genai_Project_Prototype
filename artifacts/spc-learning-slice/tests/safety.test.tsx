import { describe, expect, it } from "vitest";
import { groundFindings, inputProblem, sourceExcerpt, type Finding } from "../../api-server/src/lib/analysis-safety";
import { initialCorrections, buildLearningPlan } from "../src/lib/learning-plan";

const f: Finding = {
  id: "test", name: "HPLC methods", importance: "required", status: "potential_gap",
  jobQuote: "Develop HPLC methods", backgroundQuote: "", rationale: "Relevant to role",
  clarification: "Have you used HPLC?", beginnerObjectives: ["Explain HPLC"], intermediateObjectives: ["Compare methods"],
  nextSteps: ["Review a reference"], activity: "spc",
};
describe("server grounding and deterministic correction safeguards", () => {
  it("downgrades absent evidence and explicit omissions to unknown", () => {
    expect(groundFindings([f], "Develop HPLC methods", "My chemistry PhD involves spectroscopy")[0].status).toBe("unknown");
    const quote = "I have not stated whether I have HPLC experience.";
    expect(groundFindings([{ ...f, backgroundQuote: quote }], "Develop HPLC methods", quote)[0].status).toBe("unknown");
  });
  it("rejects fabricated quotes and never assigns SPC practice to unrelated skills", () => {
    expect(() => groundFindings([{ ...f, jobQuote: "Invented role requirement" }], "Develop HPLC methods", "")).toThrow();
    expect(groundFindings([f], "Develop HPLC methods", "")[0].activity).toBe("recommendation_only");
  });
  it("shows the actual source excerpt despite harmless quote punctuation differences", () => {
    expect(sourceExcerpt("Develop instrument-control routines in Python.", "develop instrument control routines")).toBe("Develop instrument-control routines");
    expect(sourceExcerpt("Develop instrument-control routines in Python.", "Develop advanced instrument control routines")).toBeNull();
    expect(sourceExcerpt("Develop in Python.", "Python")).toBe("Python");
    const actual = groundFindings([{ ...f, backgroundQuote: "Invented background" }], "Develop HPLC methods", "I research spectroscopy.");
    expect(actual[0].status).toBe("unknown");
    expect(actual[0].backgroundQuote).toBe("");
  });
  it("requires reviews and honors experience, rejection, level, and priority", () => {
    const skills: Finding[] = [
      { ...f, id: "preferred", importance: "preferred", status: "unknown" },
      { ...f, id: "required", activity: "recommendation_only" },
    ];
    const analysis = { source: "live" as const, model: "synthetic-test", roleSummary: "Test", skills, notes: [] };
    const c = initialCorrections(analysis);
    expect(buildLearningPlan(analysis, c).ready).toBe(false);
    c.preferred.reviewed = c.required.reviewed = true;
    c.preferred.status = "needs_learning";
    c.required.level = "intermediate";
    const before = buildLearningPlan(analysis, c);
    expect(before.learning.map(s => s.id)).toEqual(["required", "preferred"]);
    expect(before.learning[0].objectives).toEqual(["Compare methods"]);
    c.required.status = "have_experience";
    c.required.addedExperience = "I developed and validated HPLC methods";
    c.preferred.status = "reject";
    const after = buildLearningPlan(analysis, c);
    expect(after.learning).toEqual([]);
    expect(after.strengths[0].addedExperience).toContain("validated");
    expect(after.rejectedIds).toEqual(["preferred"]);
  });
  it("rejects empty, repeated gibberish and oversize input, accepts meaningful text", () => {
    expect(inputProblem("", "job")).toBeTruthy();
    expect(inputProblem("asdf asdf asdf asdf asdf asdf", "job")).toBeTruthy();
    expect(inputProblem("x".repeat(12001), "job")).toBeTruthy();
    expect(inputProblem("Develop instrument control routines and analyze optical measurements", "job")).toBeUndefined();
  });
});
