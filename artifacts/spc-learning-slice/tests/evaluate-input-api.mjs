import fs from "node:fs/promises";
import path from "node:path";
import { createFixtures, BACKGROUND, JOB, COVER } from "./input-fixtures.mjs";

const base = process.env.TEST_BASE_URL ?? "http://localhost:80";
const directory = path.resolve("generated-artifacts/input-tests");
await createFixtures(directory);
const evidence = {
  method: "Actual development HTTP API requests; no browser interactions in this file",
  executedAt: new Date().toISOString(),
  cases: [],
};
async function save() { await fs.writeFile(process.env.TEST_EVIDENCE_PATH ?? "docs/evidence/input-api-latest.json", JSON.stringify(evidence, null, 2) + "\n"); }
for (const [filename, expectedStatus, expectedCode] of [
  ["synthetic-background.pdf", 200], ["synthetic-background.docx", 200], ["synthetic-background.txt", 200],
  ["synthetic-job.txt", 200], ["synthetic-cover.txt", 200],
  ["empty.txt", 400, "EMPTY_FILE"], ["oversized.txt", 413, "FILE_LIMIT"],
  ["malformed.pdf", 400, "MALFORMED_PDF"], ["malformed.docx", 400, "MALFORMED_DOCX"],
  ["unsupported.doc", 415, "UNSUPPORTED_FILE"], ["binary.txt", 400, "INVALID_TEXT"],
  ["synthetic-image-only.pdf", 400, "NO_PDF_TEXT"], ["empty-text.pdf", 400, "NO_PDF_TEXT"],
  ["synthetic-encrypted.pdf", 400, "ENCRYPTED"], ["synthetic-21-pages.pdf", 413, "PAGE_LIMIT"],
]) {
  const body = new FormData(); body.append("file", new Blob([await fs.readFile(path.join(directory, filename))]), filename);
  const r = await fetch(`${base}/api/imports/document`, { method: "POST", body, signal: AbortSignal.timeout(35000) });
  const actual = await r.json();
  const expectedText = filename.includes("background") ? BACKGROUND : filename.includes("job") ? JOB : COVER;
  const matches = r.status !== 200 || actual.text.replace(/\s+/g, " ").trim() === expectedText.replace(/\s+/g, " ").trim();
  const pass = r.status === expectedStatus && (!expectedCode || actual.code === expectedCode) && matches;
  evidence.cases.push({ test: filename, expected: { status: expectedStatus, code: expectedCode, originalTextMatchOnSuccess: true }, actual: { status: r.status, ...actual }, result: pass ? "Pass" : "Fail" });
  console.log(filename, r.status, actual.code ?? `${actual.text?.length} characters`, pass ? "Pass" : "FAIL");
  await save();
}
for (const url of ["http://127.0.0.1/", "http://169.254.169.254/", "http://[::1]/", "file:///etc/passwd"]) {
  const r = await fetch(`${base}/api/imports/job-link`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
  const actual = await r.json();
  evidence.cases.push({ test: "Unsafe URL rejection", input: url, expected: "400 UNSAFE_URL without private-network connection", actual: { status: r.status, ...actual }, result: r.status === 400 && actual.code === "UNSAFE_URL" ? "Pass" : "Fail" });
}
// Semantic analysis must not accept cover-only background or silently ignore it in prepared mode.
for (const [test, input, code] of [
  ["Cover cannot replace primary background", { job: JOB, background: "", coverLetter: COVER, mode: "live", consent: true }, "INVALID_INPUT"],
  ["No silent cover interpretation in prepared mode", { job: JOB, background: BACKGROUND, coverLetter: COVER, mode: "prepared", consent: false }, "PREPARED_COVER"],
]) {
  const r = await fetch(`${base}/api/analysis`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const actual = await r.json();
  evidence.cases.push({ test, input, expected: `400 ${code}`, actual: { status: r.status, ...actual }, result: r.status === 400 && actual.code === code ? "Pass" : "Fail" });
}
await save();
if (evidence.cases.some(c => c.result === "Fail")) process.exitCode = 1;
