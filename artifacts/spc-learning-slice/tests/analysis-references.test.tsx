import { beforeEach, describe, expect, it, vi } from "vitest";
const { create } = vi.hoisted(() => ({ create: vi.fn() }));
vi.mock("../../../lib/integrations-openai-ai-server/src/index.ts", () => ({
  openai: { chat: { completions: { create } } },
  zodResponseFormat: () => ({ type: "json_schema" }),
}));
import { analyzeLive, ModelResponseFailure, UnsuitableInput } from "../../api-server/src/lib/analysis-provider";
const job = "Develop Python instrument control. Statistical process control is required.";
const background = "I use Python for plotting, not instrument control. I have no formal SPC training.";
const requirements = [
  { name: "Develop Python instrument control", category: "Instruments and software", basis: "explicit", requirementType: "skill", importance: "required", jobQuote: "Develop Python instrument control." },
  { name: "Statistical process control", category: "Analysis and quality", basis: "explicit", requirementType: "skill", importance: "required", jobQuote: "Statistical process control is required." },
];
const finding = (ref: string) => ({ requirementRef: ref, backgroundQuote: "", status: "unknown", rationale: "Practical experience needs clarification.", clarification: "What practice have you done?", beginnerObjectives: ["Explain the method."], intermediateObjectives: ["Apply the method to a synthetic scenario."], nextSteps: ["Practice with supplied synthetic data."], activity: "recommendation_only" });
const output = (refs: string[]) => ({ usable: true, reason: "", roleSummary: "Synthetic optical role.", skills: refs.map(finding), coverLetterReview: [] });
const reply = (body: unknown) => ({ choices: [{ finish_reason: "stop", message: { content: JSON.stringify(body) } }] });
beforeEach(() => { create.mockReset(); create.mockResolvedValueOnce(reply({ requirements })); });
describe("live pipeline reference contract — MOCKED provider, not live evaluation", () => {
  it("joins reordered references with original job evidence, not array position", async () => {
    create.mockResolvedValueOnce(reply(output(["requirement-2", "requirement-1"])));
    const r = await analyzeLive(job, background);
    expect(r.skills.map(s => s.name)).toEqual(requirements.map(s => s.name));
    expect(r.skills.map(s => s.jobQuote)).toEqual(requirements.map(s => s.jobQuote));
    expect(create).toHaveBeenCalledTimes(2);
  });
  for (const refs of [["requirement-1"], ["requirement-1", "requirement-1"], ["requirement-1", "foreign"]]) {
    it(`rejects invalid coverage ${refs.join("/")} after exactly two comparison attempts`, async () => {
      create.mockResolvedValue(reply(output(refs)));
      await expect(analyzeLive(job, background)).rejects.toBeInstanceOf(ModelResponseFailure);
      expect(create).toHaveBeenCalledTimes(3); // one inventory, two comparisons
    });
  }
  it("recovers from one invalid reference response without losing requirements", async () => {
    create.mockResolvedValueOnce(reply(output(["requirement-1", "requirement-1"])));
    create.mockResolvedValueOnce(reply(output(["requirement-1", "requirement-2"])));
    const r = await analyzeLive(job, background);
    expect(r.skills).toHaveLength(2);
    expect(create).toHaveBeenCalledTimes(3);
  });
  it("keeps genuine model-identified unusable content distinct from identity failures", async () => {
    create.mockResolvedValueOnce(reply({ ...output([]), usable: false, reason: "No meaningful role." }));
    await expect(analyzeLive(job, background)).rejects.toBeInstanceOf(UnsuitableInput);
    expect(create).toHaveBeenCalledTimes(2);
  });
});
