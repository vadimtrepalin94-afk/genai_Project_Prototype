import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { initialCorrections, buildLearningPlan } from "../artifacts/spc-learning-slice/src/lib/learning-plan.ts";

const evidence = JSON.parse(await fs.readFile("docs/evidence/live-analysis.json", "utf8"));
try { evidence.cases.push(...JSON.parse(await fs.readFile("docs/evidence/live-rechecks.json", "utf8")).cases); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const results = {
  method: "Deterministic planning function executed with actual live API responses; not browser tests",
  executedAt: new Date().toISOString(), cases: [],
};
function confirm(analysis) {
  const corrections = initialCorrections(analysis);
  for (const c of Object.values(corrections)) c.reviewed = true;
  return corrections;
}
function verify(e, check) {
  try { const observation = check(); results.cases.push({ id: e.id, repetition: e.repetition, result: "Pass", actual: observation, nextStep: "Human usability and expert recommendation review pending." }); }
  catch (error) { results.cases.push({ id: e.id, repetition: e.repetition, result: "Fail", actual: error.message, nextStep: "Investigate before claiming this case passed." }); }
}
for (const e of evidence.cases) {
  verify(e, () => {
    if (["empty-invalid", "gibberish", "missing-consent"].includes(e.id)) {
      assert.equal(e.status, 400);
      assert.ok(e.actual.code);
      return { httpStatus: e.status, error: e.actual, planGenerated: false };
    }
    assert.equal(e.status, 200); assert.equal(e.actual.source, "live");
    const analysis = e.actual;
    assert.equal(buildLearningPlan(analysis, initialCorrections(analysis)).ready, false);
    const corrections = confirm(analysis);
    const plan = buildLearningPlan(analysis, corrections);
    assert.equal(plan.ready, true);
    for (const s of analysis.skills) {
      assert.ok(e.input.job.replace(/\s+/g, " ").includes(s.jobQuote.replace(/\s+/g, " ")));
      if (s.backgroundQuote) assert.ok(e.input.background.replace(/\s+/g, " ").includes(s.backgroundQuote.replace(/\s+/g, " ")));
    }
    for (const t of plan.learning) {
      assert.ok(t.objectives.length && t.nextSteps.length);
    }
    if (e.id === "optical") {
      const py = analysis.skills.find(s => /python/i.test(s.name) && /control/i.test(s.name));
      const spc = analysis.skills.find(s => s.activity === "spc");
      const ell = analysis.skills.find(s => /ellipsometr/i.test(s.name));
      assert.equal(py?.status, "potential_gap"); assert.equal(spc?.status, "potential_gap");
      assert.equal(ell?.status, "unknown"); assert.equal(ell?.importance, "preferred");
      assert.ok(analysis.skills.some(s => s.status === "transferable" && /spectroscop|data analysis/i.test(s.backgroundQuote)));
      const before = plan.learning.length;
      corrections[py.id] = { ...corrections[py.id], status: "have_experience", addedExperience: "Evaluation-only correction: I have relevant instrument-control experience." };
      const corrected = buildLearningPlan(analysis, corrections);
      assert.equal(corrected.learning.some(s => s.id === py.id), false);
      assert.equal(corrected.learning.length, before - 1);
      assert.ok(corrected.strengths.some(s => s.id === py.id && s.addedExperience));
      return { summary: analysis.roleSummary, classifications: analysis.skills.map(({ name, status, importance }) => ({ name, status, importance })), initialPlan: plan, correctedPlan: corrected };
    }
    if (e.id === "semiconductor") {
      assert.ok(analysis.skills.some(s => s.activity === "spc" && s.status === "potential_gap"));
      assert.ok(plan.strengths.length > 0);
      assert.ok(plan.learning.some(s => s.offersSpcPractice));
    }
    if (e.id === "ambiguous") {
      assert.equal(analysis.skills.some(s => s.activity === "spc"), false);
      assert.ok(analysis.skills.filter(s => /python|deploy|pipeline/i.test(s.name)).every(s => s.status === "unknown"));
      assert.ok(plan.strengths.length > 0);
    }
    if (e.id === "corrected-omission") {
      const hplc = analysis.skills.filter(s => /hplc/i.test(s.name));
      assert.ok(hplc.length > 0); assert.ok(hplc.every(s => s.status === "unknown"));
      assert.equal(plan.learning.some(s => /hplc/i.test(s.name)), false);
      for (const s of hplc) corrections[s.id].status = "needs_learning";
      const interim = buildLearningPlan(analysis, corrections);
      assert.ok(interim.learning.some(s => /hplc/i.test(s.name)));
      for (const s of hplc) corrections[s.id] = {
        ...corrections[s.id], status: "have_experience",
        addedExperience: "I developed and validated HPLC methods during a collaborative project",
      };
      const corrected = buildLearningPlan(analysis, corrections);
      assert.equal(corrected.learning.some(s => /hplc/i.test(s.name)), false);
      assert.ok(hplc.every(s => corrected.strengths.some(t => t.id === s.id && t.addedExperience)));
      const rejectedId = hplc[0].id;
      corrections[rejectedId].status = "reject";
      const rejected = buildLearningPlan(analysis, corrections);
      assert.ok(rejected.rejectedIds.includes(rejectedId));
      assert.ok([...rejected.learning, ...rejected.strengths, ...rejected.clarification].every(s => s.id !== rejectedId));
      return { initialPlan: plan, interimNeedsLearning: interim, correctedPlan: corrected, rejectedPlan: rejected };
    }
    return { classifications: analysis.skills.map(({ name, status, importance }) => ({ name, status, importance })), actualPlan: plan };
  });
}
await fs.writeFile("docs/evidence/corrected-plans.json", JSON.stringify(results, null, 2) + "\n");
for (const r of results.cases) console.log(`${r.id} #${r.repetition}: ${r.result}${typeof r.actual === "string" ? ` — ${r.actual}` : ""}`);
if (results.cases.some(r => r.result === "Fail")) process.exitCode = 1;
