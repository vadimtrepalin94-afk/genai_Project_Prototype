import { load } from "cheerio";
import { ImportIssue } from "./errors";
const recovery = " Paste the job description or upload a PDF, DOCX or TXT; other inputs are kept.";
const textOf = (html: string) => {
  const $ = load(html);
  $("script, style, nav, header, footer, aside, form, noscript, svg").remove();
  $("p,div,li,section,h1,h2,h3,br").append("\n");
  return $.root().text().replace(/[ \t]+/g, " ").replace(/\n\s*\n/g, "\n").trim();
};
function isPostingText(text: string) {
  return text.length >= 250 && text.split(/\s+/).length >= 35 &&
    /responsibilit|qualifications|requirements|required|experience|skills|duties|you will|you.ll|about the role/i.test(text);
}
export function jobContent(html: string, sourceUrl: string) {
  const $ = load(html);
  const pageTitle = $("title").first().text().trim();
  if (/sign.?in|log.?in|just a moment|access denied|captcha|security check|verify (you|human)|page not found/i.test(pageTitle) ||
      $("#challenge-running, #cf-challenge-running").length ||
      $("input[type='password']").length && textOf($("body").html() ?? "").length < 800) {
    throw new ImportIssue("BLOCKED_LINK", "The page is a login, access barrier or verification screen, not an imported job posting. No bypass was attempted." + recovery, 422);
  }
  const postings: Record<string, unknown>[] = [];
  const walk = (obj: unknown, depth = 0) => {
    if (depth > 12 || obj === null || typeof obj !== "object") return;
    if (Array.isArray(obj)) { obj.slice(0, 100).forEach(o => walk(o, depth + 1)); return; }
    const record = obj as Record<string, unknown>;
    if ([record["@type"]].flat().includes("JobPosting")) postings.push(record);
    for (const [key, value] of Object.entries(record)) if (key !== "description") walk(value, depth + 1);
  };
  $("script[type='application/ld+json']").each((_, node) => {
    try { const raw = $(node).text(); if (raw.length < 500000) walk(JSON.parse(raw)); } catch { /* Not a valid job posting script. */ }
  });
  if (postings.length > 1) throw new ImportIssue("MULTIPLE_JOBS", "This page lists several jobs. Open one specific posting, or paste/upload that job's text." + recovery, 422);
  if (postings.length === 1) {
    const post = postings[0];
    if (typeof post.validThrough === "string" && Number.isFinite(Date.parse(post.validThrough)) && Date.parse(post.validThrough) < Date.now()) {
      throw new ImportIssue("EXPIRED_LINK", "This posting is marked as expired by the source." + recovery, 422);
    }
    const title = typeof post.title === "string" ? textOf(post.title) : "";
    const fields = ["description", "responsibilities", "qualifications", "skills", "experienceRequirements", "educationRequirements"];
    const text = [title, ...fields.flatMap(k => typeof post[k] === "string" ? [textOf(post[k] as string)] : [])].join("\n\n");
    if (title && isPostingText(text) && text.length <= 100000) return {
      text, sourceUrl, title, warnings: ["Imported public JobPosting content. Inspect and edit it; extraction is not a verification of the employer or current vacancy."],
    };
  }
  const h1 = $("h1").first().text().trim();
  const generic = /^(careers?|jobs?|job search|search (for )?jobs|open (roles|positions)|join (our|the) team|welcome|home|sign in|log in)(?:\b.*)?$/i;
  const candidates = $("main, article, [role='main'], .job-description, #job-description, [data-job-description]").toArray();
  const texts = candidates.map(n => textOf($.html(n))).sort((a, b) => b.length - a.length);
  const text = texts[0] ?? "";
  if (!h1 || generic.test(h1) || !isPostingText(text) || text.length > 100000 ||
      /this (job|position|posting) (is no longer|has expired|has been filled)|no longer accepting applications/i.test(text) ||
      $("input[type='password']").length) {
    throw new ImportIssue("NOT_JOB_CONTENT", "A readable individual job description could not be identified. The page may be expired, login-only, generic navigation or require JavaScript. Nothing was imported as a job." + recovery, 422);
  }
  return { text, sourceUrl, title: h1 || pageTitle, warnings: ["Extracted public page text using a heuristic. Review carefully for missing sections or navigation before using it."] };
}
