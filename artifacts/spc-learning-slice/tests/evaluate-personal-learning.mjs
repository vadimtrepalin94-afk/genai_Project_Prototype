/**
 * Actual Chromium + actual managed Clerk ticket sessions + PostgreSQL + AI.
 * Creates and cleans up synthetic test accounts only. Never prints/stores tokens,
 * credentials, cookies or storageState. Network mocks are explicitly identified.
 */
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { createHash, randomUUID } from "node:crypto";
import { chromium } from "playwright-core";
const requireAPI = createRequire(path.resolve("artifacts/api-server/package.json"));
const requireDB = createRequire(path.resolve("lib/db/package.json"));
const { clerkClient } = requireAPI("@clerk/express");
const { Pool } = requireDB("pg");
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const base = process.env.TEST_BASE_URL ?? `https://${process.env.REPLIT_DEV_DOMAIN}`;
const evidencePath = process.env.TEST_EVIDENCE_PATH ?? "docs/evidence/personal-learning-latest.json";
const old = JSON.parse(await fs.readFile("docs/evidence/live-analysis.json", "utf8"));
const baseline = old.cases.find(c => c.id === "optical" && c.status === 200).input;
const evidence = { executedAt: new Date().toISOString(), method: "Actual Chromium, real Clerk Backend-API-issued sign-in ticket exchanged by Clerk JS and cookie-authenticated app requests; real PostgreSQL and managed AI. Specific HTTP failure mocks labeled.", baselineInput: baseline, priorBaselineCommit: old.baseCommit, cases: [] };
const browser = await chromium.launch({ executablePath: "/repl/tools/bin/chromium", args: ["--no-sandbox"] });
const accounts = [], contexts = [];
let job, page, owner, moduleId, planId, lessonHash;
const v = (id, p = page) => p.locator(`[data-testid="${id}"]:visible`);
const hash = value => createHash("sha256").update(JSON.stringify(value)).digest("hex");
async function saveEvidence() { await fs.writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n"); }
async function test(name, criterion, action) {
  const row = { test: name, successCriterion: criterion, result: "Not run" }; evidence.cases.push(row);
  if (process.env.MAX_CASES && evidence.cases.length > Number(process.env.MAX_CASES)) {
    row.actual = { notRunReason: "Explicit focused-run MAX_CASES limit; no outcome inferred" };
    await saveEvidence(); return;
  }
  try { row.actual = await action(); row.result = "Pass"; console.log("PASS", name); }
  catch (e) { row.result = "Fail"; row.actual = { error: String(e?.message ?? e).slice(0, 2000) }; throw e; }
  finally { await saveEvidence(); }
}
async function api(url, method = "GET", data, context = page.context()) {
  const r = await context.request.fetch(`${base}/api/learning${url}`, { method, data });
  return { status: r.status(), body: r.status() === 204 ? null : await r.json() };
}
async function refreshJob(context = page.context()) {
  const r = await api(`/jobs/${job.id}`, "GET", undefined, context); assert.equal(r.status, 200); job = r.body; return job;
}
async function liveMutation(action, click) {
  const response = page.waitForResponse(r => r.request().method() === "POST" && r.url().includes(action), { timeout: 150000 });
  await click(); const r = await response; const data = await r.json();
  assert.equal(r.status(), 200, `Expected actual success, received ${r.status()} ${data.code ?? ""}`);
  job = data; return data;
}
async function createAccount() {
  const user = await clerkClient.users.createUser({
    emailAddress: [`synthetic-learning-${randomUUID()}@example.com`], skipPasswordRequirement: true,
    firstName: "Synthetic", lastName: "Evaluation",
  });
  accounts.push(user.id); return user.id;
}
async function authenticate(p, user) {
  await p.waitForFunction(() => !!window.Clerk?.loaded, { timeout: 60000 });
  const ticket = await clerkClient.signInTokens.createSignInToken({ userId: user, expiresInSeconds: 120 });
  await p.evaluate(async token => {
    const result = await window.Clerk.client.signIn.create({ strategy: "ticket", ticket: token });
    if (result.status !== "complete") throw new Error(`Clerk sign-in did not complete: ${result.status}`);
    await window.Clerk.setActive({ session: result.createdSessionId });
  }, ticket.token);
}
async function freshSession(user) {
  const context = await browser.newContext(); contexts.push(context);
  const p = await context.newPage(); p.setDefaultTimeout(15000);
  await p.goto(base); await authenticate(p, user);
  await p.goto(`${base}/dashboard`); await v("link-new-job", p).waitFor();
  return { p, context };
}
async function confirmAll() {
  const buttons = page.locator('[data-testid^="button-confirm-"]:visible');
  while (await buttons.count()) await buttons.first().click();
}
async function waitSaved() { await page.waitForTimeout(200); await refreshJob(); }
try {
  const context = await browser.newContext(); contexts.push(context);
  page = await context.newPage(); page.setDefaultTimeout(18000);
  if (process.env.REPLAY_ANALYSIS_FILE) {
    const prior = JSON.parse(await fs.readFile(process.env.REPLAY_ANALYSIS_FILE, "utf8"));
    assert.equal(prior.analysis?.source, "live");
    evidence.analysisReplay = { file: process.env.REPLAY_ANALYSIS_FILE, note: "Only initial analysis response is replayed from a previous actual managed-AI browser run. Authentication, persistence, plan/module generation and assessment remain real." };
    await page.route("**/api/analysis", async route => {
      const input = route.request().postDataJSON();
      assert.equal(input.job, baseline.job); assert.equal(input.background, baseline.background);
      await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(prior.analysis) });
    });
  }
  if (process.env.CONTINUE_FROM_EVIDENCE) {
    const previous = JSON.parse(await fs.readFile(process.env.CONTINUE_FROM_EVIDENCE, "utf8"));
    evidence.reusedChecks = { file: process.env.CONTINUE_FROM_EVIDENCE, passed: previous.cases.filter(c => c.result === "Pass").map(c => c.test), note: "Unchanged checks are not rerun. Continuation setup below uses real services, not mocked auth or fabricated completion." };
    await test("Real-service setup for remaining recovery checks", "Create a new synthetic owned job, genuine AI plan/lesson, and server-assessed completion.", async () => {
      owner = await createAccount();
      const session = await freshSession(owner); page = session.p;
      const saved = await api("/jobs", "POST", { role: "Synthetic Optical Instrumentation Engineer", company: "Example Photonics (fictional)", snapshot: previous.savedSnapshot, consent: true });
      assert.equal(saved.status, 201); job = saved.body;
      if (process.env.SEED_OBSERVED_PLAN) {
        const observed = structuredClone(previous.generatedPlan);
        assert.ok(observed?.modules[0]?.content);
        const completion = previous.cases.find(c => c.test === "Interactive attempts, hints, support and assessed completion").actual.progress;
        observed.modules[0].progress = completion;
        planId = observed.id; moduleId = observed.modules[0].id;
        // Targeted CRUD/report fixture only: prior genuine PUBLIC AI content and
        // observed actual progress, not a new generation/assessment claim.
        // No private answer key is needed or synthesized for these checks.
        const payload = { snapshot: previous.savedSnapshot, plans: [observed], lastModuleId: moduleId };
        await pool.query("UPDATE learning_jobs SET payload=$1::jsonb WHERE id=$2 AND owner_id=$3", [JSON.stringify(payload), job.id, owner]);
        await refreshJob(); lessonHash = hash(observed.modules[0].content);
        evidence.seededFixture = { source: process.env.CONTINUE_FROM_EVIDENCE, note: "Only targeted report/CRUD setup uses the previously observed public lesson and actual progress as a synthetic database fixture; no new AI or assessment is claimed." };
      } else {
      let r = await api(`/jobs/${job.id}/plan`, "POST", { expectedRevision: job.revision, regenerate: false, acknowledgeReset: false });
      assert.equal(r.status, 200); job = r.body;
      planId = job.plans.at(-1).id; moduleId = job.plans.at(-1).modules[0].id;
      r = await api(`/jobs/${job.id}/modules/${moduleId}/generate`, "POST", { expectedRevision: job.revision, regenerate: false, acknowledgeReset: false });
      assert.equal(r.status, 200); job = r.body;
      const raw = await pool.query("SELECT payload FROM learning_jobs WHERE id=$1 AND owner_id=$2", [job.id, owner]);
      const m = raw.rows[0].payload.plans.find(p => p.id === planId).modules[0];
      for (const ex of m.content.exercises.filter(e => !e.optional)) {
        r = await api(`/jobs/${job.id}/modules/${moduleId}/events`, "POST", { expectedRevision: job.revision, action: "answer", exerciseId: ex.id, choiceId: ex.correctChoiceId });
        assert.equal(r.status, 200); job = r.body;
      }
      assert.equal(job.plans.at(-1).modules[0].progress.completed, true);
      lessonHash = hash(job.plans.at(-1).modules[0].content);
      }
      await page.goto(`${base}/jobs/${job.id}`); await v("panel-completion").waitFor();
      await createAccount();
      await fs.mkdir("generated-artifacts/personal-learning", { recursive: true });
      await fs.writeFile("generated-artifacts/personal-learning/synthetic-background.txt", baseline.background);
      return { method: evidence.seededFixture ? "Actual Clerk and owned job save; previously observed synthetic public AI lesson/completion seeded ONLY for targeted report/CRUD checks" : "New actual Clerk account/session, actual save/AI plan/AI lesson/API-graded attempts; private synthetic answer key used for setup only", restoredReviewedSnapshotFrom: process.env.CONTINUE_FROM_EVIDENCE };
    });
  } else {
  await test("Guest import and exact non-sample live analysis", "Actual reviewed imported baseline inputs accepted; ellipsometry unknown/preferred and transferable experience recognized.", async () => {
    await fs.mkdir("generated-artifacts/personal-learning", { recursive: true });
    await fs.writeFile("generated-artifacts/personal-learning/synthetic-job.txt", baseline.job);
    await fs.writeFile("generated-artifacts/personal-learning/synthetic-background.txt", baseline.background);
    await page.goto(base);
    await v("radio-job-method-upload").check();
    await v("input-file-job").setInputFiles("generated-artifacts/personal-learning/synthetic-job.txt");
    await v("checkbox-review-job").check();
    await v("radio-bg-method-upload").check();
    await v("input-file-bg").setInputFiles("generated-artifacts/personal-learning/synthetic-background.txt");
    await v("checkbox-review-bg").check();
    await v("checkbox-consent").check();
    const response = page.waitForResponse(r => r.url().endsWith("/api/analysis") && r.request().method() === "POST", { timeout: 150000 });
    await v("button-submit-target").click(); const r = await response; const analysis = await r.json();
    evidence.analysis = analysis;
    assert.equal(r.status(), 200, `Analysis HTTP ${r.status()} ${analysis.code ?? ""}`);
    assert.ok(analysis.skills.some(f => /ellipsometr/i.test(f.name) && f.status === "unknown" && f.importance === "preferred"));
    assert.ok(analysis.skills.some(f => /spectroscop|data analysis/i.test(`${f.name} ${f.backgroundQuote} ${f.rationale}`) && f.status === "transferable"));
    const spc = analysis.skills.find(f => f.activity === "spc"); assert.ok(spc);
    let rejected = false;
    for (const f of analysis.skills) {
      let status = f.id === spc.id ? "needs_learning" : /python/i.test(f.name) ? "have_experience" : f.status === "transferable" ? "have_experience" : "unsure";
      if (!rejected && f.id !== spc.id && !/python|spectroscop/i.test(f.name)) { status = "reject"; rejected = true; }
      await v(`radio-status-${f.id}-${status}`).check();
    }
    // Chosen level is exercised in the actual AI plan, not inferred from a diagnostic.
    await v(`radio-level-${spc.id}-intermediate`).check();
    await confirmAll(); await v("button-sign-in-to-save").waitFor();
    evidence.analysis = analysis;
    return { status: r.status(), source: analysis.source, reviewedSkillCount: analysis.skills.length,
      method: evidence.analysisReplay ? "Actual browser uploads/extraction; initial analysis response explicitly replayed from previous genuine managed-AI evaluation" : "Actual browser file uploads, extraction API and managed AI; no mocks" };
  });
  await test("Real sign-in, explicit save and failure recovery", "Guest reviewed draft survives real sign-in; injected save failure retains it; retry durably saves.", async () => {
    owner = await createAccount();
    await v("button-sign-in-to-save").click(); await v("button-handoff-sign-in").click();
    await authenticate(page, owner);
    await page.goto(`${base}/dashboard`);
    await v("panel-save-draft").waitFor();
    await v("input-role").fill("Synthetic Optical Instrumentation Engineer");
    await v("input-company").fill("Example Photonics (fictional)");
    await v("checkbox-save-consent").check();
    let failOnce = true;
    const route = async route => {
      if (route.request().method() === "POST" && failOnce) { failOnce = false; await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ code: "SAVING_UNAVAILABLE", error: "Controlled synthetic saving failure" }) }); }
      else await route.continue();
    };
    await page.route("**/api/learning/jobs", route);
    await v("button-save-draft").click(); await v("error-save-draft").waitFor();
    assert.equal(await v("input-role").inputValue(), "Synthetic Optical Instrumentation Engineer");
    const response = page.waitForResponse(r => r.url().endsWith("/api/learning/jobs") && r.request().method() === "POST" && r.status() === 201);
    await v("button-retry-save-draft").click(); job = await (await response).json();
    await page.unroute("**/api/learning/jobs", route);
    await page.waitForURL(`**/jobs/${job.id}`);
    assert.equal(job.snapshot.job, baseline.job); assert.equal(job.snapshot.background, baseline.background);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("stem-skills.signin-handoff.v1")), null);
    evidence.savedSnapshot = job.snapshot;
    return { method: "Real Clerk ticket exchange and actual cookie-authenticated PostgreSQL save; FIRST save response deliberately mocked 503", revision: job.revision, inputRetainedExactly: true };
  });
  await test("Actual personalized AI plan and on-demand module", "Only corrected learning needs appear; real lesson covers objectives and includes a required practical scenario.", async () => {
    await liveMutation(`/jobs/${job.id}/plan`, () => v("button-generate-plan-ai").click());
    const plan = job.plans.at(-1); assert.equal(plan.source, "live"); assert.ok(plan.modules.length >= 1 && plan.modules.length <= 3);
    for (const m of plan.modules) for (const sid of m.skillIds) assert.equal(job.snapshot.corrections[sid].status, "needs_learning");
    planId = plan.id; moduleId = plan.modules[0].id;
    await v(`button-module-${moduleId}`).click();
    await liveMutation(`/modules/${moduleId}/generate`, () => v("button-generate-module").click());
    const m = job.plans.find(p => p.id === planId).modules.find(m => m.id === moduleId);
    assert.ok(m.content.exercises.filter(e => !e.optional).some(e => e.kind === "scenario"));
    assert.equal(m.progress.completed, false);
    assert.ok(!JSON.stringify(m.content).includes("correctChoiceId"));
    lessonHash = hash(m.content);
    evidence.generatedPlan = job.plans.find(p => p.id === planId);
    await page.screenshot({ path: evidencePath.replace(/\.json$/, "") + "-lesson.jpg", fullPage: false, type: "jpeg", quality: 75 });
    return { method: "Actual browser and real managed AI for both plan and lesson", modules: plan.modules.length, exercises: m.content.exercises.length, contentHash: lessonHash };
  });
  await test("Interactive attempts, hints, support and assessed completion", "Wrong choice is not completion; hint/simpler/retry work; required objectives determine completion.", async () => {
    const raw = await pool.query("SELECT payload FROM learning_jobs WHERE id=$1 AND owner_id=$2", [job.id, owner]);
    const stored = raw.rows[0].payload.plans.find(p => p.id === planId).modules.find(m => m.id === moduleId);
    const first = stored.content.exercises[0], second = stored.content.exercises[1];
    const wrong = first.choices.find(c => c.id !== first.correctChoiceId).id;
    await liveMutation(`/modules/${moduleId}/events`, () => v(`radio-choice-${first.id}-${wrong}`).check());
    await liveMutation(`/modules/${moduleId}/events`, () => v(`button-check-${first.id}`).click());
    assert.equal(job.plans.find(p => p.id === planId).modules[0].progress.completed, false);
    await v(`text-feedback-${first.id}`).waitFor();
    await liveMutation(`/modules/${moduleId}/events`, () => v(`button-hint-${first.id}`).click());
    await liveMutation(`/modules/${moduleId}/events`, () => v(`button-simpler-${first.id}`).click());
    await v("text-simpler").waitFor();
    for (const ex of [first, second]) {
      await liveMutation(`/modules/${moduleId}/events`, () => v(`radio-choice-${ex.id}-${ex.correctChoiceId}`).check());
      await liveMutation(`/modules/${moduleId}/events`, () => v(`button-check-${ex.id}`).click());
    }
    await v("panel-completion").waitFor();
    const m = job.plans.find(p => p.id === planId).modules[0];
    assert.equal(m.progress.exercises[first.id].attempts, 2); assert.equal(m.progress.exercises[first.id].hintsUsed, 1);
    assert.equal(m.progress.completed, true); assert.equal(m.progress.simplerShown, true);
    await v("button-show-optional").click();
    return { method: "Actual browser, generated answer-specific feedback and real server assessment; private synthetic answer key read only to select known wrong/correct test choices", progress: m.progress };
  });
  await test("Reload, independent session and stable content", "Cookie-authenticated independent session restores exact module, attempts, hints, selection and content.", async () => {
    await page.reload(); await v("panel-completion").waitFor();
    await refreshJob(); const original = job.plans.find(p => p.id === planId).modules[0];
    assert.equal(hash(original.content), lessonHash);
    const independent = await freshSession(owner);
    await independent.p.goto(`${base}/jobs/${job.id}`); await v("panel-completion", independent.p).waitFor();
    const r = await api(`/jobs/${job.id}`, "GET", undefined, independent.context);
    const resumed = r.body.plans.find(p => p.id === planId).modules[0];
    assert.equal(hash(resumed.content), lessonHash); assert.deepEqual(resumed.progress, original.progress); assert.equal(r.body.lastModuleId, moduleId);
    return { method: "Real separate Chromium context and second Clerk sign-in session; no localStorage/sessionStorage copying", contentHash: lessonHash, exactProgressMatch: true };
  });
  await test("Different-account and signed-out isolation", "Every private operation denies other owners and signed-out callers, including generation/deletion.", async () => {
    const otherId = await createAccount(), other = await freshSession(otherId);
    const list = await api("/jobs", "GET", undefined, other.context); assert.equal(list.body.length, 0);
    const unauth = await browser.newContext(); contexts.push(unauth);
    const paths = [
      [`/jobs/${job.id}`, "GET", undefined], [`/jobs/${job.id}`, "PUT", { snapshot: job.snapshot, consent: true, expectedRevision: job.revision }],
      [`/jobs/${job.id}`, "DELETE", undefined],
      [`/jobs/${job.id}/plan`, "POST", { expectedRevision: job.revision, regenerate: false, acknowledgeReset: false }],
      [`/jobs/${job.id}/modules/${moduleId}/generate`, "POST", { expectedRevision: job.revision, regenerate: false, acknowledgeReset: false }],
      [`/jobs/${job.id}/modules/${moduleId}/events`, "POST", { expectedRevision: job.revision, action: "open" }],
      [`/jobs/${job.id}/modules/${moduleId}/reports`, "POST", { expectedRevision: job.revision, reason: "Synthetic concern", reject: true }],
    ];
    const outcomes = [];
    for (const [url, method, data] of paths) {
      const b = await api(url, method, data, other.context), out = await api(url, method, data, unauth);
      assert.equal(b.status, 404); assert.equal(out.status, 401);
      outcomes.push({ operation: `${method} ${url.replace(job.id, ":owned-job").replace(moduleId, ":owned-module")}`, otherOwner: b.status, signedOut: out.status });
    }
    const create = await api("/jobs", "POST", { snapshot: job.snapshot, consent: true }, unauth); assert.equal(create.status, 401);
    const csrf = await page.context().request.post(`${base}/api/learning/jobs/${job.id}/modules/${moduleId}/events`, { headers: { Origin: "https://untrusted.example" }, data: { expectedRevision: job.revision, action: "open" } });
    assert.equal(csrf.status(), 403);
    await other.p.goto(`${base}/dashboard`); assert.equal(await v("panel-save-draft", other.p).count(), 0);
    return { method: "Actual Clerk accounts, real session cookies and HTTP requests; no auth mocks", outcomes, signedOutCreate: create.status, foreignOriginMutation: csrf.status() };
  });
  }
  if (!process.env.SEED_OBSERVED_PLAN) {
  await test("Generation failure, explicit regeneration and history", "Controlled failed generation preserves completion/content; actual explicit regeneration archives prior work.", async () => {
    const route = route => route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ code: "AI_GENERATION_FAILED", error: "Controlled generation failure; prior work unchanged." }) });
    await page.route("**/api/learning/jobs/*/modules/*/generate", route);
    await v("section-module-tools").locator("summary").click();
    await v("button-regenerate-module").click(); await v("checkbox-ack-reset").check(); await v("button-confirm-regenerate").click();
    await page.locator('[data-testid="status-save"].s-error').waitFor();
    await refreshJob(); let m = job.plans.find(p => p.id === planId).modules[0];
    assert.equal(hash(m.content), lessonHash); assert.equal(m.progress.completed, true);
    await page.unroute("**/api/learning/jobs/*/modules/*/generate", route);
    await liveMutation(`/modules/${moduleId}/generate`, () => v("status-save-retry").click());
    m = job.plans.find(p => p.id === planId).modules[0];
    assert.equal(m.history.length, 1); assert.equal(m.history[0].progress.completed, true); assert.equal(hash(m.history[0].content), lessonHash); assert.equal(m.progress.completed, false);
    await v("input-report-reason").fill("Synthetic evaluation: reject this explanation pending review.");
    await v("checkbox-report-reject").check();
    await liveMutation(`/modules/${moduleId}/reports`, () => v("button-submit-report").click());
    assert.equal(job.plans.find(p => p.id === planId).modules[0].progress.rejected, true);
    const invalid = await api(`/jobs/${job.id}/modules/${moduleId}/events`, "POST", { expectedRevision: job.revision, action: "open" }); assert.equal(invalid.status, 409);
    return { method: "Generation failure deliberately mocked in browser; regeneration/report/rejection used actual API, AI and database", completedHistoryPreserved: true, rejectedAttemptsStatus: invalid.status };
  });
  } else {
    await test("Owned report/rejection interface", "A real owner can report/reject the observed lesson; rejected content cannot count as completed or receive further attempts.", async () => {
      await v("section-module-tools").locator("summary").click();
      await v("input-report-reason").fill("Synthetic fixture evaluation: this explanation needs review.");
      await v("checkbox-report-reject").check();
      await liveMutation(`/modules/${moduleId}/reports`, () => v("button-submit-report").click());
      const m = job.plans[0].modules[0]; assert.equal(m.progress.rejected, true); assert.equal(m.progress.completed, false);
      const r = await api(`/jobs/${job.id}/modules/${moduleId}/events`, "POST", { expectedRevision: job.revision, action: "open" }); assert.equal(r.status, 409);
      return { method: "Actual browser report and actual authenticated database mutation; initial lesson/progress are the explicitly seeded previously observed fixture, not a fresh AI run", rejected: true, blockedAttemptStatus: r.status };
    });
  }
  await test("Multiple jobs, deletion, source corrections and no fabricated gaps", "A new job does not erase old data; confirmed deletion removes nested data; all-known corrected state yields zero modules.", async () => {
    await page.goto(`${base}/new`);
    const unfinished = "Synthetic unfinished job draft retained across SPA navigation.";
    await v("input-job").fill(unfinished);
    await v("radio-bg-method-upload").check();
    await v("input-file-bg").setInputFiles("generated-artifacts/personal-learning/synthetic-background.txt");
    await v("text-filename-bg").waitFor();
    await v("link-dashboard").click(); await v(`button-open-${job.id}`).click(); await v("link-new").click();
    assert.equal(await v("input-job").inputValue(), unfinished);
    assert.match(await v("text-filename-bg").innerText(), /synthetic-background/);
    await v("radio-mode-prepared").check(); await v("button-load-sample").click(); await v("button-submit-target").click();
    await page.getByRole("heading", { name: "Step 2. Review and correct findings" }).waitFor(); await confirmAll();
    await v("button-generate-plan").click(); await v("button-open-spc").click();
    await v("radio-exp-new").check(); await v("button-continue-2").click();
    await v("radio-diag-b").check(); await v("button-submit-diag").click(); await v("button-start-route").click();
    assert.ok(await page.getByRole("table").count());
    await v("radio-introObs-1").check(); await v("button-submit-introObs").click();
    await v("button-retry-introObs").click(); await v("radio-introObs-7").check(); await v("button-submit-introObs").click();
    await v("radio-introAct-a").check(); await v("button-submit-introAct").click(); await v("button-optional-challenge").click();
    await v("radio-chal-a").check(); await v("button-submit-chal").click(); await v("button-to-review").click();
    await v("input-role").fill("Synthetic second target job"); await v("checkbox-save-consent").check();
    const response = page.waitForResponse(r => r.url().endsWith("/api/learning/jobs") && r.status() === 201);
    await v("button-save-draft").click(); const second = await (await response).json();
    assert.equal(second.snapshot.practice.step, 4);
    await page.waitForURL(`**/jobs/${second.id}`); await page.reload(); await v("tab-edit").click();
    await page.getByRole("heading", { name: /Step 4/ }).waitFor();
    await page.goto(`${base}/dashboard`); await v(`card-job-${second.id}`).waitFor(); await v(`card-job-${job.id}`).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth));
    await page.screenshot({ path: evidencePath.replace(/\.json$/, "") + "-mobile-dashboard.jpg", type: "jpeg", quality: 75, fullPage: false });
    await v(`button-delete-${second.id}`).click(); await v("button-confirm-delete").click();
    await v(`card-job-${second.id}`).waitFor({ state: "hidden" });
    assert.equal((await api(`/jobs/${second.id}`)).status, 404); await refreshJob();
    const edited = structuredClone(job.snapshot);
    for (const c of Object.values(edited.corrections)) if (c.status === "needs_learning") c.status = "have_experience";
    const updated = await api(`/jobs/${job.id}`, "PUT", { snapshot: edited, role: job.role, company: "", consent: true, expectedRevision: job.revision });
    assert.equal(updated.status, 200); const stale = job.revision; job = updated.body;
    const conflict = await api(`/jobs/${job.id}`, "PUT", { snapshot: edited, consent: true, expectedRevision: stale }); assert.equal(conflict.status, 409);
    const empty = await api(`/jobs/${job.id}/plan`, "POST", { expectedRevision: job.revision, regenerate: false, acknowledgeReset: false });
    assert.equal(empty.status, 200); job = empty.body; assert.equal(job.plans.at(-1).source, "no_learning_needs"); assert.equal(job.plans.at(-1).modules.length, 0);
    assert.equal(job.company, "");
    if (!process.env.SEED_OBSERVED_PLAN) assert.equal(job.plans[0].modules[0].history[0].progress.completed, true);
    await page.goto(`${base}/jobs/${job.id}`);
    return { method: "Actual browser unfinished draft/file SPA retention, prepared SPC intro, wrong-answer retry, challenge, saved Step-4 reload, second job creation/deletion/mobile viewport; actual API source edit, conflict and no-gap plan rules (no AI call for zero needs)", otherSavedJobRetained: true, unfinishedDraftRetained: true, preparedSpcStepRestored: 4, conflictStatus: conflict.status, finalPlanModules: 0 };
  });
  await test("Logout and sign-in account boundary", "Signing out clears private UI and staged work; another account receives none of it.", async () => {
    await v("button-sign-out").click(); await v("link-sign-in").waitFor();
    const denied = await api(`/jobs/${job.id}`); assert.equal(denied.status, 401);
    assert.equal(await page.evaluate(() => sessionStorage.getItem("stem-skills.signin-handoff.v1")), null);
    await authenticate(page, accounts[1]); await page.goto(`${base}/dashboard`); await v("empty-jobs").waitFor();
    assert.equal(await v("panel-save-draft").count(), 0);
    return { method: "Actual Clerk signOut and different-user ticket sign-in in the same browser context", postLogoutStatus: denied.status, noGuestAttachment: true };
  });
} catch (e) {
  console.error("Evaluation stopped:", String(e?.message ?? e).slice(0, 500)); process.exitCode = 1;
  try { await page?.screenshot({ path: "generated-artifacts/personal-learning/failure.jpg", type: "jpeg" }); } catch {}
} finally {
  // Delete only this run's synthetic data and accounts; never blanket-delete.
  evidence.cleanup = { accountsCreated: accounts.length, accountsRemoved: 0, jobsRemoved: 0, failures: [] };
  if (accounts.length) {
    try {
      const deleted = await pool.query("DELETE FROM learning_jobs WHERE owner_id = ANY($1::text[])", [accounts]);
      evidence.cleanup.jobsRemoved = deleted.rowCount;
    } catch { evidence.cleanup.failures.push("Synthetic job cleanup failed"); }
  }
  for (const account of accounts) {
    try { await clerkClient.users.deleteUser(account); evidence.cleanup.accountsRemoved++; }
    catch { evidence.cleanup.failures.push("Synthetic account cleanup failed"); }
  }
  for (const context of contexts) await context.close().catch(() => {});
  await browser.close(); await pool.end();
  evidence.finishedAt = new Date().toISOString(); evidence.syntheticAccountsRemoved = evidence.cleanup.accountsRemoved; await saveEvidence();
}
