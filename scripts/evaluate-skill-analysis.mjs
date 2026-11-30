// Fictional evaluation inputs only. Run against the development shared proxy.
// Produces evidence, not application state. Criteria live in the fixture before execution.
import fs from "node:fs/promises";
import { execFileSync } from "node:child_process";

const cases = JSON.parse(await fs.readFile("docs/evaluation-cases.json", "utf8"));
const output = "docs/evidence/live-analysis.json";
await fs.mkdir("docs/evidence", { recursive: true });
const record = {
  method: "Node.js HTTP requests to actual development API through shared proxy; not browser tests",
  startedAt: new Date().toISOString(),
  baseCommit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(),
  note: "Uncommitted working revision on this base; no publish or push.",
  cases: [],
};
async function run(c, repetition = 1, override = {}) {
  const input = { job: c.job, background: c.background, mode: "live", consent: true, ...override };
  const started = Date.now();
  const res = await fetch("http://localhost:80/api/analysis", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
    signal: AbortSignal.timeout(125000),
  });
  const actual = await res.json();
  record.cases.push({
    id: c.id, repetition, input, successCriteria: c.successCriteria,
    status: res.status, durationMs: Date.now() - started, actual,
  });
  await fs.writeFile(output, JSON.stringify(record, null, 2) + "\n");
  console.log(`${c.id} #${repetition}: HTTP ${res.status}, ${actual.source ?? actual.code}`);
}
// Exactly three total requests of the preserved baseline strings.
const optical = cases.find(c => c.id === "optical");
for (let n = 1; n <= 3; n++) await run(optical, n);
for (const c of cases.filter(c => c.id !== "optical")) await run(c);
await run({ ...cases[3], id: "gibberish", job: "asdf asdf asdf asdf asdf", background: "qwer qwer qwer qwer qwer" });
await run({ ...optical, id: "missing-consent" }, 1, { consent: false });
console.log(`Saved actual API evidence to ${output}`);
