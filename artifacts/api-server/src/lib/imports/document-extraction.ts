import { fromBuffer } from "yauzl";
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { EXTRACTED_CHARS, FILE_BYTES, finishText, ImportIssue, PDF_PAGES } from "./errors";

function xmlText(xml: string): string {
  if (/<!DOCTYPE|<!ENTITY/i.test(xml) || XMLValidator.validate(xml) !== true) {
    throw new ImportIssue("MALFORMED_DOCX", "The DOCX document contains unsupported or malformed XML. Save a fresh DOCX or paste its text.");
  }
  const tree = new XMLParser({
    preserveOrder: true, ignoreAttributes: true, removeNSPrefix: true,
    processEntities: true, trimValues: false,
  }).parse(xml);
  let length = 0;
  const walk = (nodes: unknown, inText = false, depth = 0): string => {
    if (depth > 100) throw new ImportIssue("MALFORMED_DOCX", "This DOCX is too deeply nested. Save a simpler document or paste the text.");
    if (!Array.isArray(nodes)) return "";
    let result = "";
    for (const node of nodes) {
      for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
        if (key === "#text" && inText) { result += String(value); length += String(value).length; }
        else if (key === "tab") result += "\t";
        else if (key === "br" || key === "cr") result += "\n";
        else if (key !== ":@") result += walk(value, key === "t", depth + 1) + (key === "p" ? "\n" : "");
      }
      if (length > EXTRACTED_CHARS) throw new ImportIssue("TEXT_LIMIT", "The extracted document is too long. Use a shorter document or paste relevant sections.", 413);
    }
    return result;
  };
  return finishText(walk(tree));
}

async function docxText(buffer: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    fromBuffer(buffer, { lazyEntries: true, validateEntrySizes: true }, (err, zip) => {
      if (err || !zip) { reject(new ImportIssue("MALFORMED_DOCX", "This is not a readable DOCX archive. Save a fresh DOCX or paste its text.")); return; }
      let entries = 0, expanded = 0, xml = "", hasTypes = false, hasDocument = false, settled = false;
      const fail = (issue: ImportIssue) => { if (!settled) { settled = true; zip.close(); reject(issue); } };
      zip.on("error", () => fail(new ImportIssue("MALFORMED_DOCX", "The DOCX archive is damaged. Save a fresh copy or paste the text.")));
      zip.on("entry", entry => {
        if ((entry.generalPurposeBitFlag & 1) !== 0) { fail(new ImportIssue("ENCRYPTED", "Password-protected documents are unsupported. Upload an unencrypted copy you may use, or paste the text.")); return; }
        expanded += entry.uncompressedSize;
        if (++entries > 500 || expanded > 10 * 1024 * 1024 || entry.uncompressedSize > 5 * 1024 * 1024) {
          fail(new ImportIssue("EXPANSION_LIMIT", "This DOCX expands beyond the safe extraction limit. Save a smaller document or paste relevant sections.", 413)); return;
        }
        if (entry.fileName === "[Content_Types].xml") hasTypes = true;
        if (entry.fileName !== "word/document.xml") { zip.readEntry(); return; }
        if (hasDocument) { fail(new ImportIssue("MALFORMED_DOCX", "This DOCX contains duplicate document data. Save a fresh copy.")); return; }
        hasDocument = true;
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError || !stream) { fail(new ImportIssue("MALFORMED_DOCX", "The DOCX text cannot be read. Save a fresh copy or paste text.")); return; }
          const chunks: Buffer[] = []; let size = 0;
          stream.on("data", chunk => {
            size += chunk.length;
            if (size > 2 * 1024 * 1024) { stream.destroy(); fail(new ImportIssue("EXPANSION_LIMIT", "DOCX text data exceeds the safe limit. Use a shorter document.", 413)); }
            else chunks.push(chunk);
          });
          stream.on("error", () => fail(new ImportIssue("MALFORMED_DOCX", "The DOCX text is damaged. Save a fresh document or paste the text.")));
          stream.on("end", () => { xml = Buffer.concat(chunks).toString("utf8"); if (!settled) zip.readEntry(); });
        });
      });
      zip.on("end", () => {
        if (settled) return;
        settled = true;
        if (!hasTypes || !hasDocument) { reject(new ImportIssue("MALFORMED_DOCX", "This ZIP is not a DOCX document. Upload a valid .docx, PDF or TXT.")); return; }
        try { resolve(xmlText(xml)); } catch (e) { reject(e); }
      });
      zip.readEntry();
    });
  });
}

export async function extractBytes(buffer: Buffer, kind: "pdf" | "docx" | "txt") {
  if (!buffer.length) throw new ImportIssue("EMPTY_FILE", "The file is empty. Choose a non-empty PDF, DOCX or TXT, or type your text.");
  if (buffer.length > FILE_BYTES) throw new ImportIssue("FILE_LIMIT", "Files must be 5 MiB or smaller. Upload a shorter file or paste the relevant text.", 413);
  const warnings = ["Check the extracted text before analysis: document layout, headers and formatting may not be preserved."];
  if (kind === "txt") {
    let text: string;
    try {
      const utf16 = buffer[0] === 0xff && buffer[1] === 0xfe ? "utf-16le" : buffer[0] === 0xfe && buffer[1] === 0xff ? "utf-16be" : "utf-8";
      text = new TextDecoder(utf16, { fatal: true }).decode(buffer);
      if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text)) throw new Error("binary");
    } catch { throw new ImportIssue("INVALID_TEXT", "TXT must contain readable UTF-8 or BOM-marked UTF-16 text, not binary data. Save as UTF-8 TXT or paste the text."); }
    return { text: finishText(text), kind, warnings };
  }
  if (kind === "docx") {
    if (buffer.length < 2 || buffer.readUInt16BE(0) !== 0x504b) throw new ImportIssue("MALFORMED_DOCX", "This file is not a DOCX document. Save it as .docx or paste its text.");
    return { text: await docxText(buffer), kind, warnings };
  }
  if (!buffer.subarray(0, 1024).includes(Buffer.from("%PDF-"))) throw new ImportIssue("MALFORMED_PDF", "This file is not a readable PDF. Save a fresh PDF or paste its text.");
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: new Uint8Array(buffer), disableFontFace: true,
    useSystemFonts: false, useWorkerFetch: false, isOffscreenCanvasSupported: false,
    isImageDecoderSupported: false, stopAtErrors: true, verbosity: 0,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > PDF_PAGES) throw new ImportIssue("PAGE_LIMIT", "PDFs may have at most 20 pages. Upload fewer pages or paste relevant sections.", 413);
    let text = "";
    for (let page = 1; page <= doc.numPages; page++) {
      const content = await (await doc.getPage(page)).getTextContent();
      text += content.items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("") + "\n";
      if (text.length > EXTRACTED_CHARS) throw new ImportIssue("TEXT_LIMIT", "The PDF contains too much text. Upload fewer pages or paste relevant sections.", 413);
    }
    if (text.replace(/\s/g, "").length < 10) throw new ImportIssue("NO_PDF_TEXT", "This PDF has no usable text layer (it may be scanned or image-only). OCR is not implemented. Paste text, or upload a text-based PDF, DOCX or TXT.");
    return { text: finishText(text), kind, pages: doc.numPages, warnings };
  } catch (error) {
    if (error instanceof ImportIssue) throw error;
    if (error instanceof Error && error.name === "PasswordException") throw new ImportIssue("ENCRYPTED", "This PDF is password-protected. Upload an unencrypted copy you may use, or paste the text.");
    throw new ImportIssue("MALFORMED_PDF", "The PDF could not be read safely. Save a fresh, unencrypted PDF or paste its text.");
  } finally { await task.destroy(); }
}
