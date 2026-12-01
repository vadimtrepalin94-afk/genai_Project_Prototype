import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { joinRequirementReferences, ModelResponseFailure } from "../../api-server/src/lib/requirement-references";
import { matchesRubric } from "../../api-server/src/lib/learning/domain";
import { ModuleSummaryView } from "../src/components/learning/module-summary";
import { explain } from "../src/lib/api-problem";

describe("reliability safeguards — deterministic synthetic tests, no live AI", () => {
  const requirements = [
    { requirementRef: "requirement-1", name: "Python instrument control", jobQuote: "Develop control routines." },
    { requirementRef: "requirement-2", name: "SPC", jobQuote: "Monitor using SPC." },
  ];
  it("joins reordered responses by immutable reference and retains source-owned names/evidence", () => {
    const joined = joinRequirementReferences(requirements, [
      { requirementRef: "requirement-2", status: "unknown", name: "rewritten name", jobQuote: "invented" },
      { requirementRef: "requirement-1", status: "potential_gap", name: "different wording", jobQuote: "invented" },
    ]);
    expect(joined.map(f => f.name)).toEqual(requirements.map(f => f.name));
    expect(joined[0].status).toBe("potential_gap");
    expect(joined[1].jobQuote).toBe("Monitor using SPC.");
  });
  for (const [label, refs] of [
    ["missing", ["requirement-1"]], ["duplicate", ["requirement-1", "requirement-1"]],
    ["foreign", ["requirement-1", "requirement-3"]], ["empty", []],
  ] as const) it(`rejects ${label} references, never returns a misleading partial join`, () => {
    expect(() => joinRequirementReferences(requirements, refs.map(requirementRef => ({ requirementRef })))).toThrow(ModelResponseFailure);
  });
  it("rejects inconsistent inventory identity as well as inconsistent model identity", () => {
    expect(() => joinRequirementReferences([requirements[0], requirements[0]], requirements)).toThrow(ModelResponseFailure);
  });
  it("matches disclosed whole terms/phrases, not misleading substrings", () => {
    expect(matchesRubric("An unchecked result increases uncertainty.", [["check"], ["certainty"]])).toBe(false);
    expect(matchesRubric("Check the result; document the control-limit comparison.", [["verify", "check"], ["control limit"], ["document"]])).toBe(true);
    expect(matchesRubric("Any response", [[""]])).toBe(false);
  });
  it("does not mislabel a saving-service outage as an AI outage", () => {
    expect(explain({status:503,message:"Synthetic save failure"})).toMatch(/work here is kept/);
    expect(explain({status:503,message:"Synthetic save failure"})).not.toMatch(/AI/);
  });
  it("gives simultaneously mounted lesson and overview summaries unique heading ids", () => {
    const m: any = { id: "synthetic-module", title: "Synthetic", objectives: [], progress: { exercises: {}, completed: false } };
    const p: any = { modules: [m], backlog: [] };
    const view = render(<><ModuleSummaryView module={m} plan={p} /><ModuleSummaryView module={m} plan={p} /></>);
    const sections = [...view.container.querySelectorAll("section")];
    expect(new Set(sections.map(s => s.getAttribute("aria-labelledby"))).size).toBe(2);
    sections.forEach(s => expect(view.container.querySelector(`[id="${s.getAttribute("aria-labelledby")}"]`)).not.toBeNull());
    view.unmount();
  });
});
