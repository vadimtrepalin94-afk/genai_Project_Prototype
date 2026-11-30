import { getExtractDocumentUrl, type DocumentExtraction } from "@workspace/api-client-react";

export const MAX_FILE_BYTES = 5 * 1024 * 1024;
export const MAX_PDF_PAGES = 20;
export const MAX_ANALYSIS_CHARS = 12000;
export const ACCEPT_DOCS =
  ".pdf,.docx,.txt,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";
export const LIMITS_TEXT = "PDF, DOCX or TXT. 5 MiB max per file; PDFs up to 20 pages. Scanned images are not read (no OCR); encrypted or damaged files are rejected.";

const EXT = /\.(pdf|docx|txt)$/i;

/** Client-side precheck. The server enforces the same limits authoritatively. */
export function validateFile(f: File): string | null {
  if (!EXT.test(f.name)) return `"${f.name}" is not a PDF, DOCX or TXT file.`;
  if (f.size === 0) return `"${f.name}" is empty.`;
  if (f.size > MAX_FILE_BYTES) return `"${f.name}" is ${(f.size / 1048576).toFixed(1)} MiB; the limit is 5 MiB per file.`;
  return null;
}

export type UploadFailure = { status?: number; data?: { code?: string; error?: string } | null; message: string };

/**
 * Uploads one file with real upload progress via XMLHttpRequest. Progress is
 * byte-level for the upload only; server-side extraction has no percentage, so
 * onUploaded signals the switch to an indeterminate stage.
 */
export function uploadDocument(
  file: File,
  opts: { signal?: AbortSignal; onProgress?: (loaded: number, total: number) => void; onUploaded?: () => void } = {},
): Promise<DocumentExtraction> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", getExtractDocumentUrl());
    xhr.timeout = 60000;
    xhr.withCredentials = true;
    xhr.upload.onprogress = (e) => opts.onProgress?.(e.loaded, e.lengthComputable ? e.total : 0);
    xhr.upload.onload = () => opts.onUploaded?.();
    xhr.onload = () => {
      let data: unknown = null;
      try { data = JSON.parse(xhr.responseText); } catch { data = null; }
      if (xhr.status >= 200 && xhr.status < 300 && data && typeof (data as DocumentExtraction).text === "string") {
        resolve(data as DocumentExtraction);
      } else {
        const d = data as UploadFailure["data"];
        reject({ status: xhr.status, data: d, message: d?.error ?? `The file could not be extracted (HTTP ${xhr.status}).` } satisfies UploadFailure);
      }
    };
    xhr.onerror = () => reject({ message: "The upload failed because of a network error." } satisfies UploadFailure);
    xhr.ontimeout = () => reject({ message: "Upload or extraction timed out. Your other entries are kept. Try a smaller file, retry, or paste the relevant text." } satisfies UploadFailure);
    xhr.onabort = () => reject(new DOMException("Upload cancelled", "AbortError"));
    if (opts.signal) {
      if (opts.signal.aborted) { reject(new DOMException("Upload cancelled", "AbortError")); return; }
      opts.signal.addEventListener("abort", () => xhr.abort(), { once: true });
    }
    const fd = new FormData();
    fd.append("file", file, file.name);
    xhr.send(fd);
  });
}

export function describeImportError(err: unknown): string {
  const e = (err ?? {}) as { data?: { error?: string } | null; message?: string };
  const d = e.data && typeof e.data === "object" ? e.data : null;
  return d?.error ?? e.message ?? "The import failed.";
}
