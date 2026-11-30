import fs from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { zipSync, strToU8 } from "fflate";
import { createHash } from "node:crypto";

export const JOB = "Synthetic role: Optical Process Engineer. Responsibilities include developing Python instrument-control routines, measuring optical film properties, using statistical process control to monitor repeatability, and communicating investigation findings. Requirements include experimental design and data analysis. Spectroscopic ellipsometry familiarity is preferred.";
export const BACKGROUND = "Synthetic learner: final-year materials chemistry PhD with hands-on spectroscopy, experimental design, optical alignment and Python data analysis experience. I use Python for plotting and fitting, but have not controlled instruments with Python. I have no formal statistical process control training. I have not described ellipsometry experience.";
export const COVER = "Synthetic supplemental cover letter. I aspire to learn Python instrument control. I have formal statistical process control training and have used control charts. I am interested in applying spectroscopy and data analysis to industry. This letter is fictional evaluation material.";

// A genuine Standard Security R2 encrypted PDF, used ONLY as a synthetic
// rejection fixture. No uploaded document or real password is stored here.
function encryptedSyntheticPdf() {
  const hash = b => createHash("md5").update(b).digest();
  const rc4 = (key, bytes) => {
    const s = Array.from({ length: 256 }, (_, i) => i);
    let j = 0;
    for (let i = 0; i < 256; i++) { j = (j + s[i] + key[i % key.length]) & 255; [s[i], s[j]] = [s[j], s[i]]; }
    let i = 0; j = 0;
    return Buffer.from([...bytes].map(b => { i = (i + 1) & 255; j = (j + s[i]) & 255; [s[i], s[j]] = [s[j], s[i]]; return b ^ s[(s[i] + s[j]) & 255]; }));
  };
  const padding = Buffer.from("28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a", "hex");
  const pad = s => Buffer.concat([Buffer.from(s), padding]).subarray(0, 32);
  const id = hash(Buffer.from("synthetic fixture only"));
  const owner = rc4(hash(pad("synthetic-owner")).subarray(0, 5), pad("synthetic-test-only"));
  const permission = Buffer.alloc(4); permission.writeInt32LE(-4);
  const key = hash(Buffer.concat([pad("synthetic-test-only"), owner, permission, id])).subarray(0, 5);
  const user = rc4(key, padding);
  const streamKey = hash(Buffer.concat([key, Buffer.from([4, 0, 0, 0, 0])])).subarray(0, 10);
  const stream = rc4(streamKey, Buffer.from("BT /F1 12 Tf 50 700 Td (Synthetic protected PDF) Tj ET"));
  const objects = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from("<< /Type /Pages /Kids [3 0 R] /Count 1 >>"),
    Buffer.from("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>"),
    Buffer.concat([Buffer.from(`<< /Length ${stream.length} >>\nstream\n`), stream, Buffer.from("\nendstream")]),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"),
    Buffer.from(`<< /Filter /Standard /V 1 /R 2 /O <${owner.toString("hex")}> /U <${user.toString("hex")}> /P -4 >>`),
  ];
  let bytes = Buffer.from("%PDF-1.3\n");
  const offsets = [0];
  for (const [i, obj] of objects.entries()) { offsets.push(bytes.length); bytes = Buffer.concat([bytes, Buffer.from(`${i + 1} 0 obj\n`), obj, Buffer.from("\nendobj\n")]); }
  const xref = bytes.length;
  return Buffer.concat([bytes, Buffer.from(`xref\n0 7\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size 7 /Root 1 0 R /Encrypt 6 0 R /ID [<${id.toString("hex")}> <${id.toString("hex")}>] >>\nstartxref\n${xref}\n%%EOF\n`)]);
}

export async function createFixtures(directory) {
  await fs.mkdir(directory, { recursive: true });
  const write = (name, bytes) => fs.writeFile(path.join(directory, name), bytes);
  const pdf = await PDFDocument.create();
  const page = pdf.addPage();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const lines = BACKGROUND.match(/.{1,85}(?:\s|$)/g) ?? [BACKGROUND];
  page.drawText(lines.join("\n"), { x: 40, y: 760, size: 11, font, lineHeight: 18 });
  await write("synthetic-background.pdf", await pdf.save());
  await write("synthetic-background.txt", BACKGROUND);
  await write("synthetic-job.txt", JOB);
  await write("synthetic-cover.txt", COVER);
  const xml = `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>${BACKGROUND.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</w:t></w:r></w:p></w:body></w:document>`;
  await write("synthetic-background.docx", zipSync({
    "[Content_Types].xml": strToU8('<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    "_rels/.rels": strToU8('<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    "word/document.xml": strToU8(xml),
  }));
  const imageOnly = await PDFDocument.create();
  const imagePage = imageOnly.addPage();
  const pixel = await imageOnly.embedPng(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3XcAAAAASUVORK5CYII=", "base64"));
  imagePage.drawImage(pixel, { x: 30, y: 30, width: 300, height: 500 });
  await write("synthetic-image-only.pdf", await imageOnly.save());
  const manyPages = await PDFDocument.create();
  for (let i = 0; i < 21; i++) manyPages.addPage().drawText("Synthetic test page");
  await write("synthetic-21-pages.pdf", await manyPages.save());
  await write("empty.txt", "");
  await write("oversized.txt", Buffer.alloc(5 * 1024 * 1024 + 1, 65));
  await write("malformed.pdf", "%PDF-1.7\nnot a valid document\n");
  await write("malformed.docx", "PKbroken zip data");
  await write("unsupported.doc", BACKGROUND);
  await write("binary.txt", Buffer.from([0, 1, 2, 255]));
  await write("synthetic-encrypted.pdf", encryptedSyntheticPdf());
  await write("empty-text.pdf", await PDFDocument.create().then(p => { p.addPage(); return p.save(); }));
  return { directory, JOB, BACKGROUND, COVER };
}
