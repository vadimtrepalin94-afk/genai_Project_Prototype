import { Worker } from "node:worker_threads";
import { ImportIssue } from "./errors";
let activeWorkers = 0;

export async function extractInWorker(bytes: Buffer, kind: "pdf" | "docx" | "txt"): Promise<unknown> {
  if (activeWorkers >= 2) throw new ImportIssue("IMPORT_BUSY", "Document extraction is busy. Your other inputs are kept; retry shortly.", 503);
  activeWorkers++;
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./document-worker.mjs", import.meta.url), {
      workerData: { bytes, kind }, resourceLimits: { maxOldGenerationSizeMb: 128, stackSizeMb: 4 },
    });
    let settled = false;
    const end = (error?: ImportIssue, value?: unknown) => {
      if (settled) return;
      settled = true; activeWorkers--; clearTimeout(timer); void worker.terminate();
      if (error) reject(error); else resolve(value);
    };
    const timer = setTimeout(() => end(new ImportIssue("EXTRACTION_TIMEOUT", "Extraction took too long. Use a simpler or shorter document, or paste its text.", 408)), 20000);
    worker.once("message", msg => msg.ok ? end(undefined, msg.value) : end(new ImportIssue(msg.code, msg.error, msg.status)));
    worker.once("error", () => end(new ImportIssue("EXTRACTION_FAILED", "The extraction worker could not process this document. Paste text or try a simpler PDF, DOCX or TXT.")));
    worker.once("exit", () => { if (!settled) end(new ImportIssue("EXTRACTION_FAILED", "Document extraction stopped safely. Try a simpler file or paste the text.")); });
  });
}
