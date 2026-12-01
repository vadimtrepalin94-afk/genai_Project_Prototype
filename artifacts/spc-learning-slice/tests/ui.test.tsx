import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { SkillAnalysis } from "@workspace/api-client-react";
import { SpcSlice } from "../src/components/spc-slice";

const { request } = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("@workspace/api-client-react", () => ({
  analyzeSkills: request,
  useGetAnalysisStatus: () => ({ data: { configured: true, provider: "Mock provider for DOM test", model: "not-live" } }),
}));

// Mocked API responses exercise real React state/DOM, NOT a browser or live AI.
const finding = (id: string, name: string, activity: "spc" | "recommendation_only", status: "potential_gap" | "unknown" = "potential_gap") => ({
  id, name, activity, status, importance: "required" as const, jobQuote: name,
  backgroundQuote: status === "unknown" ? "" : "No formal training",
  rationale: "Relevant to the supplied role", clarification: "What experience can you add?",
  beginnerObjectives: ["Recognize the core concept"], intermediateObjectives: ["Compare approaches"],
  nextSteps: ["Read an introduction", "Try a fictional example"],
});
const fixture: SkillAnalysis = {
  source: "live", model: "mock-not-live", roleSummary: "DOM test fixture",
  skills: [finding("spc", "Statistical process control", "spc"), finding("python", "Python control", "recommendation_only", "unknown")],
  notes: [],
};
async function analyzeFixture() {
  fireEvent.click(screen.getByTestId("button-load-sample"));
  fireEvent.click(screen.getByTestId("checkbox-consent"));
  fireEvent.click(screen.getByTestId("button-submit-target"));
  await screen.findByText("Step 2. Review and correct findings");
}
async function confirmPlan() {
  fireEvent.click(screen.getByTestId("button-confirm-spc"));
  fireEvent.click(screen.getByTestId("button-confirm-python"));
  fireEvent.click(screen.getByTestId("button-generate-plan"));
  await screen.findByTestId("panel-plan");
}
beforeEach(() => {
  request.mockReset().mockResolvedValue(structuredClone(fixture));
  window.history.replaceState({}, "", "/");
});
afterEach(cleanup);

describe("real component DOM integration with mocked API (not browser tests)", () => {
  it("keeps a long posting and explains incomplete analysis with part-by-part recovery", async () => {
    render(<SpcSlice />);
    fireEvent.click(screen.getByTestId("button-load-sample"));
    const text="Synthetic process engineering responsibility with documentation. ".repeat(250);
    fireEvent.change(screen.getByTestId("input-job"),{target:{value:text}});
    fireEvent.click(screen.getByTestId("checkbox-consent"));
    fireEvent.click(screen.getByTestId("button-submit-target"));
    expect((screen.getByTestId("input-job") as HTMLTextAreaElement).value).toBe(text);
    expect(screen.getByText(/full posting exceeds/).textContent).toContain("No text was truncated");
    expect(request).not.toHaveBeenCalled();
  });
  it("shows findings after submission and lets a corrected unknown leave the gap plan", async () => {
    render(<SpcSlice />);
    await analyzeFixture();
    expect((screen.getByTestId("button-generate-plan") as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByTestId("radio-experience-python-proficient"));
    fireEvent.change(screen.getByTestId("input-added-python"), { target: { value: "I wrote instrument-control scripts" } });
    await confirmPlan();
    expect(screen.getByTestId("plan-strength-python").textContent).toContain("I wrote instrument-control scripts");
    expect(screen.queryByTestId("plan-learning-python")).toBeNull();
    expect(screen.getByTestId("plan-learning-spc")).toBeTruthy();
  });
  it("preserves incorrect-answer retry, introductory completion and optional challenge", async () => {
    render(<SpcSlice />);
    await analyzeFixture(); await confirmPlan();
    fireEvent.click(screen.getByTestId("button-open-spc"));
    fireEvent.click(screen.getByTestId("radio-exp-new"));
    fireEvent.click(screen.getByTestId("button-continue-2"));
    fireEvent.click(screen.getByTestId("radio-diag-b"));
    fireEvent.click(screen.getByTestId("button-submit-diag"));
    fireEvent.click(screen.getByTestId("button-start-route"));
    fireEvent.click(screen.getByTestId("radio-introObs-1"));
    fireEvent.click(screen.getByTestId("button-submit-introObs"));
    expect(screen.getByTestId("feedback-introObs").textContent).toContain("Not yet");
    fireEvent.click(screen.getByTestId("button-retry-introObs"));
    fireEvent.click(screen.getByTestId("radio-introObs-7"));
    fireEvent.click(screen.getByTestId("button-submit-introObs"));
    fireEvent.click(screen.getByTestId("radio-introAct-a"));
    fireEvent.click(screen.getByTestId("button-submit-introAct"));
    expect(screen.getByTestId("panel-intro-success")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-optional-challenge"));
    fireEvent.click(screen.getByTestId("radio-chal-a"));
    fireEvent.click(screen.getByTestId("button-submit-chal"));
    fireEvent.click(screen.getByTestId("button-to-review"));
    expect(screen.getByTestId("review-introObs").textContent).toContain("Latest answer correct");
    expect(screen.getByTestId("review-chal").textContent).toContain("Latest answer correct");
  });
  it("protects start over at every step and clears only after confirmation", async () => {
    render(<SpcSlice />);
    await analyzeFixture();
    fireEvent.click(screen.getByTestId("button-start-over"));
    expect(screen.getByRole("alertdialog")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Keep working" }));
    expect(screen.getByText("Step 2. Review and correct findings")).toBeTruthy();
    fireEvent.click(screen.getByTestId("button-start-over"));
    fireEvent.click(screen.getByRole("button", { name: "Clear and start over" }));
    await screen.findByText("Step 1. Target job and background");
    expect((screen.getByTestId("input-job") as HTMLTextAreaElement).value).toBe("");
    expect((screen.getByTestId("input-skills") as HTMLTextAreaElement).value).toBe("");
  });
  it("retains sources on back, invalidates results on source edit, and allows no-SPC plans", async () => {
    request.mockResolvedValue({ ...fixture, skills: [finding("python", "Python control", "recommendation_only")] });
    render(<SpcSlice />);
    await analyzeFixture();
    fireEvent.click(screen.getByTestId("button-confirm-python"));
    fireEvent.click(screen.getByTestId("button-generate-plan"));
    expect(screen.queryByTestId("button-open-spc")).toBeNull();
    fireEvent.click(screen.getByTestId("button-back-2"));
    fireEvent.click(screen.getByTestId("button-back-1"));
    expect((screen.getByTestId("input-job") as HTMLTextAreaElement).value.length).toBeGreaterThan(0);
    fireEvent.change(screen.getByTestId("input-job"), { target: { value: "A different meaningful job description" } });
    expect(screen.queryByTestId("button-forward-2")).toBeNull();
    expect(screen.getByTestId("text-stale")).toBeTruthy();
  });
  it("shows provider failure with retry and preserves exact input", async () => {
    request.mockRejectedValue({ status: 502, data: { error: "Provider failed", code: "AI_FAILED" } });
    render(<SpcSlice />);
    fireEvent.change(screen.getByTestId("input-job"), { target: { value: "Exact job text retained" } });
    fireEvent.change(screen.getByTestId("input-skills"), { target: { value: "Exact background retained" } });
    fireEvent.click(screen.getByTestId("checkbox-consent"));
    fireEvent.click(screen.getByTestId("button-submit-target"));
    await screen.findByTestId("button-retry-analysis");
    expect((screen.getByTestId("input-job") as HTMLTextAreaElement).value).toBe("Exact job text retained");
    expect((screen.getByTestId("input-skills") as HTMLTextAreaElement).value).toBe("Exact background retained");
    expect(screen.getByTestId("text-request-error").textContent).toContain("Provider failed");
  });
  it("rejects empty fields without requesting AI", () => {
    render(<SpcSlice />);
    fireEvent.click(screen.getByTestId("button-submit-target"));
    expect(screen.getByTestId("error-job")).toBeTruthy();
    expect(screen.getByTestId("error-skills")).toBeTruthy();
    expect(request).not.toHaveBeenCalled();
  });
  it("ignores a late result after start over", async () => {
    let finish!: (data: SkillAnalysis) => void;
    request.mockImplementation(() => new Promise<SkillAnalysis>(r => { finish = r; }));
    render(<SpcSlice />);
    fireEvent.click(screen.getByTestId("button-load-sample"));
    fireEvent.click(screen.getByTestId("checkbox-consent"));
    fireEvent.click(screen.getByTestId("button-submit-target"));
    fireEvent.click(screen.getByTestId("button-start-over"));
    fireEvent.click(screen.getByRole("button", { name: "Clear and start over" }));
    finish(fixture);
    await waitFor(() => expect((screen.getByTestId("input-job") as HTMLTextAreaElement).value).toBe(""));
    expect(screen.queryByTestId("text-role-summary")).toBeNull();
  });
});
