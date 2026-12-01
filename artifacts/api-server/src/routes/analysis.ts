import { Router, type IRouter } from "express";
import { AnalyzeSkillsBody } from "@workspace/api-zod";
import { analyzeLive, ANALYSIS_MODEL, isAIConfigured, UnsuitableInput, ModelResponseFailure } from "../lib/analysis-provider";
import { GroundingFailure, inputProblem } from "../lib/analysis-safety";
import { PREPARED_JOB, PREPARED_BACKGROUND, preparedAnalysis } from "../lib/prepared-analysis";

const router: IRouter = Router();
let active = 0;
let windowStart = Date.now();
let liveCalls = 0;
// Deliberately small, process-local prototype budget; not durable production quotas.
const MAX_CALLS_PER_HOUR = 60;

router.get("/analysis/status", (_req, res) => {
  res.set("Cache-Control", "no-store").json({
    configured: isAIConfigured(), provider: "Replit AI Integrations / OpenAI", model: ANALYSIS_MODEL,
  });
});

router.post("/analysis", async (req, res): Promise<void> => {
  res.set("Cache-Control", "no-store");
  const parsed = AnalyzeSkillsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      code: "INVALID_INPUT", error: "Analysis did not start. Provide both fields and a mode, within 12,000 characters each. No input is silently truncated. For a longer posting analyze labeled parts separately, continuing with the next part; each result covers only that part, not the whole posting.",
      fields: {
        job: typeof req.body?.job !== "string" || !req.body.job.trim() ? "Enter a job description." : undefined,
        background: typeof req.body?.background !== "string" || !req.body.background.trim() ? "Enter a background summary." : undefined,
        coverLetter: typeof req.body?.coverLetter === "string" && req.body.coverLetter.length > 12000 ? "Shorten the optional cover letter to 12,000 characters." : undefined,
      },
    });
    return;
  }
  const { job, background, mode, consent, coverLetter } = parsed.data;
  const fields = { job: inputProblem(job, "job description"), background: inputProblem(background, "background summary") };
  if (fields.job || fields.background) {
    res.status(400).json({ code: "INVALID_INPUT", error: "Please review the highlighted inputs.", fields });
    return;
  }
  if (mode === "prepared") {
    if (coverLetter?.trim()) {
      res.status(400).json({ code: "PREPARED_COVER", error: "Prepared sample mode cannot interpret a cover letter. Exclude it explicitly or select live AI; your draft is kept." }); return;
    }
    if (job.trim() !== PREPARED_JOB || background.trim() !== PREPARED_BACKGROUND) {
      res.status(400).json({ code: "PREPARED_ONLY", error: "Prepared mode supports only the supplied fictional sample. Restore it, or explicitly select Live AI for other text." });
    } else res.json(preparedAnalysis());
    return;
  }
  if (!consent) {
    res.status(400).json({ code: "CONSENT_REQUIRED", error: "Confirm that this text may be sent via Replit to OpenAI for AI analysis." });
    return;
  }
  if (!isAIConfigured()) {
    res.status(503).json({ code: "AI_NOT_CONFIGURED", error: "Managed AI is not configured. Your inputs are kept. Retry after setup, or explicitly choose the prepared sample." });
    return;
  }
  if (Date.now() - windowStart > 3600000) { windowStart = Date.now(); liveCalls = 0; }
  if (liveCalls >= MAX_CALLS_PER_HOUR) {
    res.status(429).json({ code: "RATE_LIMIT", error: "The prototype's hourly live-analysis limit was reached. Keep your text and retry later, or use the prepared sample." });
    return;
  }
  if (active >= 2) {
    res.status(503).json({ code: "BUSY", error: "Analysis is busy. Your inputs are kept; please retry shortly." });
    return;
  }
  active++; liveCalls++;
  try {
    res.json(await analyzeLive(job, background, coverLetter));
  } catch (error) {
    if (error instanceof UnsuitableInput) {
      res.status(400).json({ code: "UNSUITABLE_INPUT", error: error.message });
    } else if (error instanceof ModelResponseFailure) {
      req.log.warn({ event: "analysis_failed", category: "ModelResponseFailure" }, "AI comparison failed validation");
      res.status(502).json({ code: "AI_RESPONSE_INVALID", error: "The AI returned an incomplete or inconsistent comparison. This is not a problem with your text. No partial analysis was accepted and your inputs are kept. Please retry." });
    } else {
      // Never log submitted text, provider content, error bodies, or credentials.
      req.log.warn({
        event: "analysis_failed",
        category: error instanceof GroundingFailure ? error.message : error instanceof Error ? error.name : "UnknownFailure",
      }, "AI analysis did not complete safely");
      res.status(502).json({ code: "AI_FAILED", error: "AI analysis could not be completed or safely validated. No prepared response was substituted. Your inputs are kept; please retry." });
    }
  } finally { active--; }
});

export default router;
