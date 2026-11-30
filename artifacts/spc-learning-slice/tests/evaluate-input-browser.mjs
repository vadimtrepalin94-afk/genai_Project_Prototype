import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { createFixtures, JOB, BACKGROUND, COVER } from "./input-fixtures.mjs";

const directory = path.resolve("generated-artifacts/input-tests");
await createFixtures(directory);
const base = process.env.TEST_BASE_URL ?? "http://localhost:80";
const evidencePath = process.env.TEST_EVIDENCE_PATH ?? "docs/evidence/input-browser.json";
const browser = await chromium.launch({ executablePath: "/repl/tools/bin/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
const evidence = { executedAt: new Date().toISOString(), method: `Actual Chromium ${browser.version()} interaction with the running app; mock responses explicitly labeled per case`, cases: [] };
const tid = (page, id) => page.getByTestId(id);
async function fresh(viewport = { width: 1280, height: 900 }) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  await page.goto(base);
  await tid(page, "input-job").waitFor();
  return { page, context };
}
async function caseRun(test, criterion, run) {
  try { const actual = await run(); evidence.cases.push({ test, successCriteria: criterion, actual, result: "Pass" }); console.log("PASS", test); }
  catch (error) { evidence.cases.push({ test, successCriteria: criterion, actual: error.message, result: "Fail" }); console.log("FAIL", test, error.message.slice(0, 350)); }
  await fs.writeFile(evidencePath, JSON.stringify(evidence, null, 2) + "\n");
}
async function file(page, slot, filename) {
  await tid(page, `input-file-${slot}`).setInputFiles(path.join(directory, filename));
  await tid(page, `text-filename-${slot}`).filter({ hasText: filename }).waitFor();
  await tid(page, `input-extracted-${slot}`).waitFor();
}
async function confirmAll(page) {
  for (const cb of await page.locator('[data-testid^="checkbox-reconcile-"]').all()) await cb.check();
  const buttons = page.locator('[data-testid^="button-confirm-"]');
  while (await buttons.count()) await buttons.first().click();
}

await caseRun("Text-only prepared SPC regression in a real browser", "No file/cover required; complete intro with wrong-answer recovery, optional challenge and review.", async () => {
  const { page, context } = await fresh();
  try {
    await tid(page, "radio-mode-prepared").check();
    await tid(page, "button-load-sample").click();
    await tid(page, "button-submit-target").click();
    await page.getByRole("heading", { name: "Step 2. Review and correct findings" }).waitFor();
    await confirmAll(page); await tid(page, "button-generate-plan").click();
    await tid(page, "button-open-spc").click();
    await tid(page, "radio-exp-new").check(); await tid(page, "button-continue-2").click();
    await tid(page, "radio-diag-b").check(); await tid(page, "button-submit-diag").click();
    await tid(page, "button-start-route").click();
    assert.ok(await page.getByRole("table").count());
    await tid(page, "radio-introObs-1").check(); await tid(page, "button-submit-introObs").click();
    assert.match(await tid(page, "feedback-introObs").innerText(), /Not yet/);
    await tid(page, "button-retry-introObs").click();
    await tid(page, "radio-introObs-7").check(); await tid(page, "button-submit-introObs").click();
    await tid(page, "radio-introAct-a").check(); await tid(page, "button-submit-introAct").click();
    await tid(page, "button-optional-challenge").click();
    await tid(page, "radio-chal-a").check(); await tid(page, "button-submit-chal").click();
    await tid(page, "button-to-review").click();
    assert.match(await tid(page, "review-chal").innerText(), /Latest answer correct/);
    return { method: "Real browser and real prepared API, no mocks or AI call", review: await tid(page, "text-practiced").innerText() };
  } finally { await context.close(); }
});
await caseRun("Real browser document extraction and failure retention", "PDF/DOCX/TXT work; invalid/oversized/image-only replacement preserves previous extraction and unrelated job.", async () => {
  const { page, context } = await fresh();
  try {
    await tid(page, "input-job").fill(JOB);
    await tid(page, "input-skills").fill("A retained typed background draft.");
    await tid(page, "radio-bg-method-upload").check();
    for (const name of ["synthetic-background.pdf", "synthetic-background.docx", "synthetic-background.txt"]) {
      await file(page, "bg", name);
      assert.equal((await tid(page, "input-extracted-bg").inputValue()).replace(/\s+/g, " "), BACKGROUND);
    }
    const errorObservations = [];
    for (const name of ["empty.txt", "oversized.txt", "synthetic-image-only.pdf"]) {
      await tid(page, "input-file-bg").setInputFiles(path.join(directory, name));
      await tid(page, "text-extract-error-bg").waitFor();
      errorObservations.push({ name, message: await tid(page, "text-extract-error-bg").innerText() });
      assert.equal(await tid(page, "input-extracted-bg").inputValue(), BACKGROUND);
      assert.equal(await tid(page, "input-job").inputValue(), JOB);
    }
    await tid(page, "radio-bg-method-text").check();
    assert.equal(await tid(page, "input-skills").inputValue(), "A retained typed background draft.");
    await tid(page, "radio-bg-method-upload").check();
    assert.equal(await tid(page, "input-extracted-bg").inputValue(), BACKGROUND);
    return { method: "Actual browser uploads + actual extraction API", formats: ["PDF", "DOCX", "TXT"], retainedTypedAndExtractedAlternatives: true, errorObservations };
  } finally { await context.close(); }
});
let liveResponse;
await caseRun("Reviewed file text and optional cover reach live AI separately", "Edited job/background and reviewed cover sent once each; aspiration/contradiction reviewed; corrected plan and edit invalidation remain functional.", async () => {
  const { page, context } = await fresh();
  try {
    await tid(page, "radio-job-method-upload").check(); await file(page, "job", "synthetic-job.txt");
    const editedJob = JOB + " Reviewed job note: communicate clearly with laboratory colleagues.";
    await tid(page, "input-extracted-job").fill(editedJob); await tid(page, "checkbox-review-job").check();
    await tid(page, "radio-bg-method-upload").check(); await file(page, "bg", "synthetic-background.docx");
    const editedBg = BACKGROUND + " Reviewed background note: I document measurement conditions.";
    await tid(page, "input-extracted-bg").fill(editedBg); await tid(page, "checkbox-review-bg").check();
    await file(page, "cover", "synthetic-cover.txt");
    await tid(page, "checkbox-review-cover").check();
    await tid(page, "checkbox-consent").check();
    const attempts = [];
    let response;
    for (let attempt = 1; attempt <= 2; attempt++) {
      const result = page.waitForResponse(r => r.url().endsWith("/api/analysis") && r.request().method() === "POST", { timeout: 125000 });
      await tid(page, attempt === 1 ? "button-submit-target" : "button-retry-analysis").click();
      response = await result;
      const sent = response.request().postDataJSON();
      const actual = await response.json();
      attempts.push({ attempt, status: response.status(), sent, actual });
      if (response.ok()) break;
    }
    await fs.writeFile(evidencePath.replace(/\.json$/, "-live-cover.json"), JSON.stringify({ method: "Real browser submission, real reviewed extraction and managed AI; no mock", attempts }, null, 2) + "\n");
    assert.ok(response.ok(), "Live provider did not deliver a safely validated response; see input-live-cover.json");
    liveResponse = attempts.at(-1).actual;
    assert.equal(attempts.at(-1).sent.job, editedJob);
    assert.equal(attempts.at(-1).sent.background, editedBg);
    assert.equal(attempts.at(-1).sent.coverLetter, COVER);
    assert.ok(liveResponse.coverLetterReview.some(n => n.kind === "aspiration"));
    assert.ok(liveResponse.coverLetterReview.some(n => n.kind === "contradiction"));
    await tid(page, "section-cover-review").waitFor();
    const spc = liveResponse.skills.find(s => s.activity === "spc");
    assert.ok(spc);
    await tid(page, `radio-status-${spc.id}-have_experience`).check();
    await tid(page, `input-added-${spc.id}`).fill("Synthetic test correction: relevant SPC experience clarified.");
    await confirmAll(page);
    await page.screenshot({ path: "docs/evidence/input-cover-browser.jpg", type: "jpeg", quality: 70 });
    await tid(page, "button-generate-plan").click();
    assert.match(await tid(page, `plan-strength-${spc.id}`).innerText(), /Synthetic test correction/);
    assert.equal(await tid(page, `plan-learning-${spc.id}`).count(), 0);
    await tid(page, "button-back-2").click(); await tid(page, "button-back-1").click();
    await tid(page, "input-extracted-bg").fill(editedBg + " Further correction.");
    assert.equal(await tid(page, "checkbox-review-bg").isChecked(), false);
    assert.equal(await tid(page, "button-forward-2").count(), 0);
    await tid(page, "text-stale").waitFor();
    return { method: "Real browser + actual extraction + actual managed AI", attempts: attempts.map(a => ({ attempt: a.attempt, status: a.status })), transmittedReviewedTextExactly: true, coverKinds: liveResponse.coverLetterReview.map(n => n.kind), correctedSpcMovedToStrengths: true, editingInvalidatedPreviousFindings: true };
  } finally { await context.close(); }
});
await caseRun("Public job import, switching, edited text and blocked-link recovery", "Actual public job imports; inactive typed/upload/link drafts retained; link edits propagate; blocked/expired link gives paste/upload recovery.", async () => {
  const { page, context } = await fresh();
  try {
    const imported = JSON.parse(await fs.readFile(path.join(directory, "public-job-import.json"), "utf8"));
    const draft = JOB + " Typed job draft marker.";
    await tid(page, "input-job").fill(draft); await tid(page, "input-skills").fill(BACKGROUND);
    await tid(page, "radio-job-method-link").check();
    await tid(page, "input-job-url").fill(imported.inputUrl);
    const network = page.waitForResponse(r => r.url().endsWith("/api/imports/job-link"));
    await tid(page, "button-import-link").click();
    const result = await network; const resultData = await result.json();
    assert.equal(result.status(), 200, JSON.stringify(resultData));
    await tid(page, "input-extracted-link").waitFor();
    const reviewed = JOB + " Reviewed link text marker.";
    await tid(page, "input-extracted-link").fill(reviewed); await tid(page, "checkbox-review-link").check();
    await tid(page, "radio-job-method-text").check();
    assert.equal(await tid(page, "input-job").inputValue(), draft);
    await tid(page, "radio-job-method-upload").check(); await file(page, "job", "synthetic-job.txt");
    await tid(page, "radio-job-method-link").check();
    assert.equal(await tid(page, "input-extracted-link").inputValue(), reviewed);
    let captured;
    await page.route("**/api/analysis", async route => {
      captured = route.request().postDataJSON();
      await route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ code: "CONTROLLED_TEST", error: "Controlled browser request-capture failure; no provider called." }) });
    });
    await tid(page, "checkbox-consent").check(); await tid(page, "button-submit-target").click();
    await tid(page, "button-retry-analysis").waitFor();
    assert.equal(captured.job, reviewed); assert.equal(captured.background, BACKGROUND);
    assert.equal(captured.coverLetter, undefined);
    await tid(page, "input-job-url").fill("https://www.linkedin.com/jobs/view/0/");
    await tid(page, "text-link-stale").waitFor();
    const failure = page.waitForResponse(r => r.url().endsWith("/api/imports/job-link"));
    await tid(page, "button-import-link").click(); const failed = await failure;
    assert.equal(failed.ok(), false);
    await tid(page, "button-link-fallback-upload").waitFor();
    const error = await tid(page, "text-link-error").innerText();
    await tid(page, "button-link-fallback-paste").click();
    assert.equal(await tid(page, "input-job").inputValue(), draft);
    assert.equal(await tid(page, "input-skills").inputValue(), BACKGROUND);
    return { method: "Actual browser and real job-link requests; analysis request capture uses explicitly mocked 502, no AI call", publicPosting: { title: resultData.title, sourceUrl: resultData.sourceUrl, textLength: resultData.text.length }, editedLinkTextTransmittedExactly: true, inactiveAlternativesRetained: true, failureStatus: failed.status(), failureMessage: error, immediateRecoveryWorked: true };
  } finally { await context.close(); }
});
await caseRun("Optional cover failure can be excluded without blocking primary text", "Failed optional upload is not silently included; primary background remains mandatory; explicit exclusion sends text-only payload.", async () => {
  const { page, context } = await fresh();
  try {
    await tid(page, "input-job").fill(JOB);
    await file(page, "cover", "synthetic-cover.txt"); await tid(page, "checkbox-review-cover").check();
    await tid(page, "checkbox-consent").check(); await tid(page, "button-submit-target").click();
    await tid(page, "error-skills").waitFor();
    await tid(page, "input-skills").fill(BACKGROUND);
    await tid(page, "input-file-cover").setInputFiles(path.join(directory, "empty.txt"));
    await tid(page, "text-extract-error-cover").waitFor();
    await tid(page, "button-submit-target").click(); await tid(page, "error-cover").waitFor();
    await tid(page, "checkbox-include-cover").uncheck();
    let captured;
    await page.route("**/api/analysis", async route => {
      captured = route.request().postDataJSON();
      await route.fulfill({ status: 502, contentType: "application/json", body: JSON.stringify({ code: "CONTROLLED_TEST", error: "Controlled capture: no provider called." }) });
    });
    await tid(page, "button-submit-target").click(); await tid(page, "button-retry-analysis").waitFor();
    assert.equal(captured.background, BACKGROUND); assert.equal(captured.coverLetter, undefined);
    return { method: "Browser with actual cover extraction/client validation; mocked analysis response for payload capture only", primaryStillRequired: true, failedCoverNotSilentlyUsed: true, explicitExclusionWorked: true, sent: captured };
  } finally { await context.close(); }
});
await caseRun("Mobile layout and keyboard file/restart controls", "390px layout fits; keyboard activates file choice/review; protected reset keeps work until confirmed.", async () => {
  const { page, context } = await fresh({ width: 390, height: 844 });
  try {
    await tid(page, "input-job").fill(JOB);
    await tid(page, "radio-bg-method-upload").check();
    const chooserEvent = page.waitForEvent("filechooser");
    await tid(page, "input-file-bg").focus(); await tid(page, "input-file-bg").press("Enter");
    const chooser = await chooserEvent; await chooser.setFiles(path.join(directory, "synthetic-background.docx"));
    await tid(page, "input-extracted-bg").waitFor();
    await tid(page, "checkbox-review-bg").focus(); await page.keyboard.press("Space");
    assert.equal(await tid(page, "checkbox-review-bg").isChecked(), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "Horizontal overflow at 390px");
    await tid(page, "input-extracted-bg").scrollIntoViewIfNeeded();
    await page.screenshot({ path: "docs/evidence/input-mobile-browser.jpg", type: "jpeg", quality: 70 });
    await tid(page, "button-start-over").focus(); await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Keep working" }).click();
    assert.equal(await tid(page, "input-extracted-bg").inputValue(), BACKGROUND);
    await tid(page, "button-start-over").click();
    await page.getByRole("button", { name: "Clear and start over" }).click();
    assert.equal(await tid(page, "input-job").inputValue(), "");
    await tid(page, "radio-bg-method-upload").check();
    assert.equal(await tid(page, "input-extracted-bg").count(), 0);
    return { method: "Actual Chromium at 390×844 with real DOCX extraction", nativeFileChooserActivatedByKeyboard: true, reviewCheckboxActivatedByKeyboard: true, horizontalOverflow: false, protectedAndConfirmedResetWorked: true };
  } finally { await context.close(); }
});
await browser.close();
if (evidence.cases.some(c => c.result === "Fail")) process.exitCode = 1;
