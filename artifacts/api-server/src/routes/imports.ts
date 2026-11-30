import { Router, type IRouter, type RequestHandler } from "express";
import multer from "multer";
import { ExtractDocumentResponse, ImportJobLinkBody, ImportJobLinkResponse } from "@workspace/api-zod";
import { FILE_BYTES, ImportIssue } from "../lib/imports/errors";
import { extractInWorker } from "../lib/imports/document-service";
import { publicHtml } from "../lib/imports/public-fetch";
import { jobContent } from "../lib/imports/job-content";

const router: IRouter = Router();
let activeImports = 0;
const slots: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "no-store").set("X-Content-Type-Options", "nosniff");
  if (activeImports >= 3) { res.status(503).json({ code: "IMPORT_BUSY", error: "Document/link importing is busy. Your other inputs are kept; please retry." }); return; }
  activeImports++;
  let released = false;
  const release = () => { if (!released) { released = true; activeImports--; } };
  res.once("finish", release); res.once("close", release); next();
};
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: FILE_BYTES, files: 1, fields: 0, parts: 2 } }).single("file");
router.post("/imports/document", slots, (req, res) => {
  const uploadDeadline = setTimeout(() => {
    if (!res.headersSent && !res.destroyed) {
      res.once("finish", () => req.destroy());
      res.status(408).json({ code: "UPLOAD_TIMEOUT", error: "The upload took over 30 seconds. Retry with a smaller file or paste text; other inputs are kept." });
    }
  }, 30000);
  res.once("close", () => clearTimeout(uploadDeadline));
  upload(req, res, async error => {
    clearTimeout(uploadDeadline);
    if (res.headersSent || res.destroyed) return;
    if (error) {
      res.status(error.code === "LIMIT_FILE_SIZE" ? 413 : 400).json({
        code: error.code === "LIMIT_FILE_SIZE" ? "FILE_LIMIT" : "INVALID_UPLOAD",
        error: error.code === "LIMIT_FILE_SIZE" ? "Files must be 5 MiB or smaller. Choose a smaller file or paste relevant text." : "Choose exactly one PDF, DOCX or TXT file. Your other inputs are kept.",
      }); return;
    }
    if (!req.file) { res.status(400).json({ code: "MISSING_FILE", error: "Choose a PDF, DOCX or TXT file, or type/paste text instead." }); return; }
    let original = req.file.originalname;
    try { original = new TextDecoder("utf-8", { fatal: true }).decode(Buffer.from(original, "latin1")); } catch { /* Keep valid non-UTF8 legacy filename metadata. */ }
    const filename = original.split(/[\\/]/).pop()!.replace(/[\x00-\x1f\x7f]/g, "").slice(-160);
    const kind = filename.toLowerCase().split(".").pop();
    if (kind !== "pdf" && kind !== "docx" && kind !== "txt") { res.status(415).json({ code: "UNSUPPORTED_FILE", error: "Only .pdf, .docx and .txt files are supported. Convert your document or paste its text." }); return; }
    try {
      const value = await extractInWorker(req.file.buffer, kind);
      res.json(ExtractDocumentResponse.parse({ ...value as object, filename }));
    } catch (e) {
      const issue = e instanceof ImportIssue ? e : new ImportIssue("EXTRACTION_FAILED", "Extraction could not be completed. Try a simpler document or paste the text.");
      res.status(issue.status).json({ code: issue.code, error: issue.message });
    } finally { if (req.file) req.file.buffer = Buffer.alloc(0); }
  });
});
router.post("/imports/job-link", slots, async (req, res): Promise<void> => {
  const parsed = ImportJobLinkBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ code: "INVALID_URL", error: "Enter a complete public HTTP/HTTPS job URL of at most 2,048 characters, or paste/upload the posting." }); return; }
  try {
    const page = await publicHtml(parsed.data.url);
    res.json(ImportJobLinkResponse.parse(jobContent(page.html, page.sourceUrl)));
  } catch (e) {
    const issue = e instanceof ImportIssue ? e : new ImportIssue("IMPORT_FAILED", "Job import could not be completed. Paste the text or upload a document instead; your other inputs are kept.", 422);
    res.status(issue.status).json({ code: issue.code, error: issue.message });
  }
});
export default router;
