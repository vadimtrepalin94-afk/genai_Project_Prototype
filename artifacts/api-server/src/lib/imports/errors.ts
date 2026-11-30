export class ImportIssue extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}
export const FILE_BYTES = 5 * 1024 * 1024;
export const EXTRACTED_CHARS = 100000;
export const PDF_PAGES = 20;
export function finishText(text: string): string {
  const cleaned = text.replace(/\r\n?/g, "\n").replace(/[ \t]+\n/g, "\n").replace(/\n{4,}/g, "\n\n\n").trim();
  if (!cleaned || !/[\p{L}\p{N}]/u.test(cleaned)) {
    throw new ImportIssue("NO_TEXT", "No readable text was found. Paste the relevant text or upload a text-based PDF, DOCX or TXT instead.");
  }
  if (cleaned.length > EXTRACTED_CHARS) throw new ImportIssue("TEXT_LIMIT", "The document contains over 100,000 characters. Upload a shorter document or paste the relevant sections.", 413);
  return cleaned;
}
