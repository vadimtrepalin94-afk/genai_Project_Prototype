import { pgTable, uuid, text, integer, jsonb, timestamp, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

// One owner-scoped aggregate keeps plan/module versions and attempts atomic.
// Contains reviewed text and structured learning only, never uploaded bytes.
export const learningJobsTable = pgTable("learning_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  ownerId: text("owner_id").notNull(),
  role: text("role").notNull().default(""),
  company: text("company").notNull().default(""),
  revision: integer("revision").notNull().default(1),
  sourceRevision: integer("source_revision").notNull().default(1),
  payload: jsonb("payload").$type<Record<string, unknown>>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, t => [index("learning_jobs_owner_idx").on(t.ownerId)]);
export const insertLearningJobSchema = createInsertSchema(learningJobsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type LearningJobRow = typeof learningJobsTable.$inferSelect;
