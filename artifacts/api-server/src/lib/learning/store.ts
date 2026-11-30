import { db, learningJobsTable as jobs, type LearningJobRow } from "@workspace/db";
import { and, eq, desc } from "drizzle-orm";
import { GetLearningJobResponse } from "@workspace/api-zod";
import { fail, type Payload } from "./domain";

export type OwnedJob = LearningJobRow & { data: Payload };
export async function ownedJob(owner: string, id: string): Promise<OwnedJob> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail(404, "NOT_FOUND", "Saved job not found.");
  const [row] = await db.select().from(jobs).where(and(eq(jobs.id, id), eq(jobs.ownerId, owner)));
  if (!row) return fail(404, "NOT_FOUND", "Saved job not found.");
  return { ...row, data: row.payload as unknown as Payload };
}
export function publicJob(row: OwnedJob) {
  // Zod strips private correctChoiceId/choice.feedback from stored lessons/history.
  return GetLearningJobResponse.parse({
    ...row.data, id: row.id, role: row.role, company: row.company,
    revision: row.revision, sourceRevision: row.sourceRevision, updatedAt: row.updatedAt.toISOString(),
  });
}
export async function persist(row: OwnedJob, expected: number, changes: { role?: string; company?: string; sourceRevision?: number } = {}) {
  if (Buffer.byteLength(JSON.stringify(row.data)) > 1500000) return fail(413, "SAVED_SIZE_LIMIT", "This job has reached the saved-history limit. Existing work is unchanged; save a separate job instead.");
  const [saved] = await db.update(jobs).set({
    ...changes, payload: row.data as unknown as Record<string, unknown>, revision: expected + 1, updatedAt: new Date(),
  }).where(and(eq(jobs.id, row.id), eq(jobs.ownerId, row.ownerId), eq(jobs.revision, expected))).returning();
  if (!saved) return fail(409, "REVISION_CONFLICT", "Saved work changed in another request or session. Your current draft is kept. Reload saved data before retrying; do not overwrite it blindly.");
  return publicJob({ ...saved, data: saved.payload as unknown as Payload });
}
export async function summaries(owner: string) {
  const rows = await db.select().from(jobs).where(eq(jobs.ownerId, owner)).orderBy(desc(jobs.updatedAt));
  return rows.map(row => {
    const data = row.payload as unknown as Payload;
    const currentPlans = data.plans.filter(p => p.sourceRevision === row.sourceRevision);
    const active = currentPlans.find(p => p.modules.some(m => m.id === data.lastModuleId)) ?? currentPlans.at(-1);
    return { id: row.id, role: row.role, company: row.company, updatedAt: row.updatedAt.toISOString(),
      lastModuleId: data.lastModuleId, moduleCount: active?.modules.length ?? 0,
      completedCount: active?.modules.filter(m => m.progress.completed && !m.progress.rejected).length ?? 0 };
  });
}
export async function insertJob(owner: string, role: string, company: string, data: Payload) {
  const [row] = await db.insert(jobs).values({ ownerId: owner, role, company, payload: data as unknown as Record<string, unknown> }).returning();
  return publicJob({ ...row!, data });
}
export async function removeJob(owner: string, id: string) {
  await ownedJob(owner, id);
  await db.delete(jobs).where(and(eq(jobs.id, id), eq(jobs.ownerId, owner)));
}
