import { describe, expect, it, vi } from "vitest";
import { publicTarget, publicHtml, publicAddress } from "../../api-server/src/lib/imports/public-fetch";
import { jobContent } from "../../api-server/src/lib/imports/job-content";
import { groundCoverNotes, reconcileContradictions } from "../../api-server/src/lib/cover-letter-safety";
import { BACKGROUND, COVER, JOB } from "./input-fixtures.mjs";

const publicDNS = async () => [{ address: "93.184.215.14", family: 4 }];
describe("public job import security, with mocked resolver/transport", () => {
  it.each(["http://127.0.0.1/", "http://2130706433/", "http://0x7f000001/", "http://[::1]/", "http://[::ffff:127.0.0.1]/", "http://169.254.169.254/", "http://10.0.0.1/", "http://192.168.0.1/", "http://172.16.0.1/", "http://[fd00::1]/", "http://[fe80::1]/", "file:///etc/passwd", "ftp://public.example/", "http://localhost/", "http://example.com:8080/", "https://user:pass@example.com/"])("blocks %s before a private connection", async raw => {
    await expect(publicTarget(raw, publicDNS)).rejects.toHaveProperty("code", "UNSAFE_URL");
  });
  it("rejects private-only and mixed DNS answers", async () => {
    await expect(publicTarget("https://public.example.org", async () => [{ address: "10.1.2.3", family: 4 }])).rejects.toHaveProperty("code", "UNSAFE_URL");
    await expect(publicTarget("https://public.example.org", async () => [...await publicDNS(), { address: "127.0.0.1", family: 4 }])).rejects.toHaveProperty("code", "UNSAFE_URL");
    expect(publicAddress("8.8.8.8")).toBe(true);
    expect(publicAddress("::ffff:169.254.169.254")).toBe(false);
  });
  it("revalidates redirects and passes the verified address to transport", async () => {
    const request = vi.fn(async () => ({ status: 302, headers: { location: "http://169.254.169.254/latest/meta-data/" }, body: "" }));
    await expect(publicHtml("https://public.example.org/job", { resolve: publicDNS, request })).rejects.toHaveProperty("code", "UNSAFE_URL");
    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][1]).toEqual({ address: "93.184.215.14", family: 4 });
  });
  it("does not turn a blocked or expired response into success", async () => {
    for (const status of [401, 403, 429, 404, 410]) {
      await expect(publicHtml("https://public.example.org/job", { resolve: publicDNS, request: async () => ({ status, headers: {}, body: "" }) })).rejects.toBeInstanceOf(Error);
    }
  });
});
describe("job content recognition (synthetic HTML, not live-site imports)", () => {
  it("extracts a single public JobPosting's description", () => {
    const page = `<html><head><title>Optical engineer</title><script type="application/ld+json">${JSON.stringify({ "@type": "JobPosting", title: "Optical Process Engineer", description: `<p>${JOB}</p>` })}</script></head></html>`;
    expect(jobContent(page, "https://public.example.org/job").text).toContain("Responsibilities include");
  });
  it.each([
    "<title>Sign in | Jobs</title><main><h1>Sign in</h1></main>",
    "<title>Just a moment</title><main>Verify you are human</main>",
    `<title>Jobs</title><nav>${JOB}</nav>`,
    `<main><h1>Careers</h1><p>${JOB}</p></main>`,
    `<main><h1>Careers at Example</h1><p>${JOB}</p></main>`,
    `<title>Welcome to Jobs</title><main><h1>Welcome</h1><input type="password"/><p>${JOB}</p></main>`,
  ])("rejects login, anti-bot and generic navigation", page => {
    expect(() => jobContent(page, "https://public.example.org/")).toThrow();
  });
  it("rejects structured expired postings", () => {
    const page = `<script type="application/ld+json">${JSON.stringify({ "@type": "JobPosting", title: "Engineer", description: JOB, validThrough: "2001-01-01" })}</script>`;
    expect(() => jobContent(page, "https://public.example.org/job")).toThrow(/expired/);
  });
});
describe("supplemental cover letter grounding", () => {
  it("does not turn aspirations into demonstrated experience and verifies conflict citations", () => {
    const notes = groundCoverNotes([
      { kind: "experience_claim", coverLetterQuote: "I aspire to learn Python instrument control.", backgroundQuote: "", explanation: "Claim" },
      { kind: "contradiction", coverLetterQuote: "I have formal statistical process control training and have used control charts.", backgroundQuote: "I have no formal statistical process control training.", explanation: "These statements conflict; review the correct status." },
      { kind: "context", coverLetterQuote: "Invented quote", backgroundQuote: "", explanation: "Not grounded" },
    ], COVER, BACKGROUND);
    expect(notes.map(n => n.kind)).toEqual(["aspiration", "contradiction"]);
    expect(notes[0].explanation).toContain("not demonstrated");
    const skills = reconcileContradictions([{
      id: "spc", name: "SPC", status: "potential_gap", importance: "required", jobQuote: "statistical process control",
      backgroundQuote: "I have no formal statistical process control training.", rationale: "Potential need", clarification: "",
      beginnerObjectives: ["Read"], intermediateObjectives: ["Compare"], nextSteps: ["Practice"], activity: "spc",
    }], notes);
    expect(skills[0].status).toBe("unknown");
    expect(skills[0].rationale).toContain("disagree");
    expect(groundCoverNotes(notes, "", BACKGROUND)).toEqual([]);
  });
  it("flags direct opposing claims when the model omits or mislabels a contradiction", () => {
    const primary = "I have no formal statistical process control training.";
    const cover = "I have formal statistical process control training and have used control charts.";
    const omitted = groundCoverNotes([], cover, primary);
    expect(omitted[0].kind).toBe("contradiction");
    const mislabeled = groundCoverNotes([{ kind: "experience_claim", coverLetterQuote: cover, backgroundQuote: primary, explanation: "This directly conflicts with the background." }], cover, primary);
    expect(mislabeled[0].kind).toBe("contradiction");
  });
});
