import { Router, type Request, type Response, type NextFunction } from "express";
import { getAuth } from "@clerk/express";
import { z } from "zod";
import {
  SaveLearningJobBody, UpdateLearningJobBody, GenerateLearningPlanBody,
  GenerateLearningModuleBody, RecordLearningEventBody, ReportLearningModuleBody,
} from "@workspace/api-zod";
import { ownedJob, publicJob, persist, summaries, insertJob, removeJob } from "../lib/learning/store";
import { applyEvent, fail, freshProgress, LearningError, sourceHash, validateSnapshot, isReviewExtension, type StoredModule } from "../lib/learning/domain";
import { generatePlan, extendReviewBacklog } from "../lib/learning/generation";
import { generateProgressive } from "../lib/learning/progressive";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware";

const router = Router();
const owners = new WeakMap<Request, string>();
router.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  const id = getAuth(req).userId;
  if (!id) { res.status(401).json({ code: "SIGN_IN_REQUIRED", error: "Sign in to access saved learning. Guest work has not been saved." }); return; }
  // Cookie-authenticated mutations must originate from this app, not another site.
  if (req.method !== "GET" && req.headers.origin) {
    let host = "";
    try { host = new URL(req.headers.origin).host; } catch { /* denied below */ }
    if (host !== getClerkProxyHost(req) && host !== req.headers.host) { res.status(403).json({ code: "ORIGIN_REJECTED", error: "Use this app's own page to change saved learning." }); return; }
  }
  owners.set(req, id); next();
});
const wrap = (fn: (req: Request, res: Response, owner: string) => Promise<void>) =>
  (req: Request, res: Response, _next: NextFunction) => { void fn(req, res, owners.get(req)!).catch(error => {
    if (res.headersSent) return;
    if (error instanceof LearningError) { res.status(error.status).json({ code: error.code, error: error.message }); return; }
    if (error instanceof z.ZodError) { res.status(400).json({ code: "INVALID_SAVED_INPUT", error: "Some saved fields are invalid or too large. Your current draft is kept; review the input and retry." }); return; }
    req.log.warn({ event: "learning_request_failed" }, "Saved-learning request failed; no submitted content logged");
    res.status(503).json({ code: "SAVING_UNAVAILABLE", error: "Saved learning is temporarily unavailable. Your current work is kept. Retry without starting over." });
  }); };
const id = (req: Request) => String(req.params.jobId);
const generationKeys = new Set<string>();
async function generating<T>(owner: string, jobId: string, action: () => Promise<T>): Promise<T> {
  const key = `${owner}:${jobId}`;
  if ([...generationKeys].some(k => k.startsWith(owner + ":")) || generationKeys.size >= 3) return fail(429, "GENERATION_BUSY", "Another generation is running. Keep your work and retry shortly.");
  generationKeys.add(key);
  try { return await action(); } catch (e) {
    if (e instanceof LearningError) throw e;
    return fail(502, "AI_GENERATION_FAILED", "AI generation failed or returned unusable content. No prepared material was substituted and existing saved work is unchanged. Retry.");
  } finally { generationKeys.delete(key); }
}
function checkRevision(actual: number, expected: number) {
  if (actual !== expected) fail(409, "REVISION_CONFLICT", "Saved data changed. Keep your draft and reload saved data before retrying.");
}
function moduleFor(row: Awaited<ReturnType<typeof ownedJob>>, moduleId: string): StoredModule {
  const module = row.data.plans.flatMap(p => p.modules).find(m => m.id === moduleId);
  if (!module) return fail(404, "NOT_FOUND", "Saved module not found.");
  return module;
}
router.get("/jobs", wrap(async (_req, res, owner) => { res.json(await summaries(owner)); }));
router.post("/jobs", wrap(async (req, res, owner) => {
  const input = SaveLearningJobBody.parse(req.body);
  if (!input.consent) fail(400, "SAVE_CONSENT", "Confirm that you want to save reviewed text and learning to your account.");
  validateSnapshot(input.snapshot);
  res.status(201).json(await insertJob(owner, input.role?.trim() ?? "", input.company?.trim() ?? "", { snapshot: input.snapshot, plans: [] }));
}));
router.get("/jobs/:jobId", wrap(async (req, res, owner) => { res.json(publicJob(await ownedJob(owner, id(req)))); }));
router.put("/jobs/:jobId", wrap(async (req, res, owner) => {
  const row = await ownedJob(owner, id(req)), input = UpdateLearningJobBody.parse(req.body);
  checkRevision(row.revision, input.expectedRevision);
  if (!input.consent) fail(400, "SAVE_CONSENT", "Confirm saving to your account.");
  validateSnapshot(input.snapshot);
  const changed = sourceHash(row.data.snapshot) !== sourceHash(input.snapshot) && !isReviewExtension(row.data.snapshot, input.snapshot);
  row.data.snapshot = input.snapshot;
  if (changed) delete row.data.lastModuleId;
  else extendReviewBacklog(row.data.plans, input.snapshot, row.sourceRevision);
  res.json(await persist(row, input.expectedRevision, { role: input.role?.trim() ?? row.role, company: input.company?.trim() ?? row.company, sourceRevision: row.sourceRevision + Number(changed) }));
}));
router.delete("/jobs/:jobId", wrap(async (req, res, owner) => { await removeJob(owner, id(req)); res.status(204).end(); }));
router.post("/jobs/:jobId/plan", wrap(async (req, res, owner) => {
  const row = await ownedJob(owner, id(req)), input = GenerateLearningPlanBody.parse(req.body);
  checkRevision(row.revision, input.expectedRevision);
  const existing = row.data.plans.slice().reverse().find(p => p.sourceRevision === row.sourceRevision);
  if (existing && !input.regenerate && !input.skillIds?.length) { res.json(publicJob(row)); return; }
  if (input.regenerate && !input.acknowledgeReset) fail(400, "CONFIRM_REGENERATION", "Confirm creating a new plan version. Earlier plans and attempts will remain available.");
  const output = await generating(owner, row.id, () => generatePlan(row.data.snapshot, row.sourceRevision, undefined, input.skillIds));
  row.data.plans.push(output);
  delete row.data.lastModuleId;
  // The compare-and-swap also prevents saving a late AI result after edit/deletion.
  res.json(await persist(row, input.expectedRevision));
}));
router.post("/jobs/:jobId/modules/:moduleId/generate", wrap(async (req, res, owner) => {
  const row = await ownedJob(owner, id(req)), input = GenerateLearningModuleBody.parse(req.body);
  checkRevision(row.revision, input.expectedRevision);
  const module = moduleFor(row, String(req.params.moduleId));
  if (module.content && !input.regenerate && !input.sectionId) { res.json(publicJob(row)); return; }
  if (input.sectionId && module.content?.sections?.some(s => s.id === input.sectionId) && !input.regenerate) { res.json(publicJob(row)); return; }
  const containing = row.data.plans.find(p => p.modules.some(m => m.id === module.id))!;
  if (containing.sourceRevision !== row.sourceRevision) fail(409, "STALE_PLAN", "These sources were edited. Previous content remains viewable; generate a new plan before new lessons.");
  if (module.content && input.regenerate && !input.acknowledgeReset) fail(400, "CONFIRM_REGENERATION", "Confirm archiving the existing lesson and attempts before generating a replacement.");
  if (input.sectionId && !module.outline) fail(409, "LEGACY_LESSON", "This earlier lesson remains unchanged. Explicitly regenerate to create progressive sections.");
  if (input.regenerate) {
    if (module.content) module.history.push({ archivedAt: new Date().toISOString(), content: module.content, progress: structuredClone(module.progress) });
    delete module.content; delete module.outline; module.progress = freshProgress();
  }
  // Mutations are committed only after successful generation and quality validation.
  await generating(owner, row.id, () => generateProgressive(row.data.snapshot, module, input.sectionId));
  row.data.lastModuleId = module.id;
  res.json(await persist(row, input.expectedRevision));
}));
router.post("/jobs/:jobId/modules/:moduleId/events", wrap(async (req, res, owner) => {
  const row = await ownedJob(owner, id(req)), input = RecordLearningEventBody.parse(req.body);
  checkRevision(row.revision, input.expectedRevision);
  const module = moduleFor(row, String(req.params.moduleId));
  const plan = row.data.plans.find(p => p.modules.some(m => m.id === module.id))!;
  if (module.prerequisiteIds.some(prereq => !plan.modules.find(m => m.id === prereq)?.progress.completed)) fail(409, "PREREQUISITE", "Complete the earlier prerequisite module first.");
  applyEvent(module, input.action, input.exerciseId, input.choiceId, input.responseText);
  row.data.lastModuleId = module.id;
  res.json(await persist(row, input.expectedRevision));
}));
router.post("/jobs/:jobId/modules/:moduleId/reports", wrap(async (req, res, owner) => {
  const row = await ownedJob(owner, id(req)), input = ReportLearningModuleBody.parse(req.body);
  checkRevision(row.revision, input.expectedRevision);
  const module = moduleFor(row, String(req.params.moduleId));
  module.reports.push(input.reason.trim());
  if (input.reject) { module.progress.rejected = true; module.progress.completed = false; }
  res.json(await persist(row, input.expectedRevision));
}));
export default router;
