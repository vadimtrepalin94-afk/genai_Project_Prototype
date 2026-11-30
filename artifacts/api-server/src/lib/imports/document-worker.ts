import { parentPort, workerData } from "node:worker_threads";
import { extractBytes } from "./document-extraction";
import { ImportIssue } from "./errors";

// No paths, URLs, document actions, macros, or embedded resources are followed.
try {
  parentPort?.postMessage({ ok: true, value: await extractBytes(Buffer.from(workerData.bytes), workerData.kind) });
} catch (error) {
  const issue = error instanceof ImportIssue ? error : new ImportIssue("EXTRACTION_FAILED", "The document could not be extracted safely. Save a fresh file or paste its text.");
  parentPort?.postMessage({ ok: false, code: issue.code, error: issue.message, status: issue.status });
}
