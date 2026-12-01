import { useState } from "react";
import { useDocumentSource, type DocumentSource } from "@/hooks/use-document-source";
import { useJobLink } from "@/hooks/use-job-link";
import { MAX_ANALYSIS_CHARS as MAX } from "@/lib/upload";
import type { SourceLine } from "@/components/sources/source-summary";

export type JobMethod = "link" | "upload" | "text";
export type BgMethod = "upload" | "text";
export type SourceErrors = { job?: string; background?: string; coverLetter?: string };

const chars = (n: number) => `${n.toLocaleString()} characters`;

function docProblem(d: DocumentSource, noun: string): string | undefined {
  if (d.busy) return `Wait for the ${noun} file to finish extracting, or cancel it.`;
  if (!d.extracted) return `Upload a ${noun} file, or choose another input method.`;
  if (!d.extracted.text.trim()) return `The extracted ${noun} text is empty. Edit it, or choose another method.`;
  if (d.extracted.text.length > MAX) return `Analysis has not started. The extracted ${noun} exceeds ${MAX.toLocaleString()} characters (now ${d.extracted.text.length.toLocaleString()}); nothing was truncated. For a long posting, analyze labeled parts separately and continue with the next part as a separate target. Each result covers only its supplied part. Your extracted text is kept for editing.`;
  if (!d.reviewed) return `Review the extracted ${noun} text and tick the confirmation.`;
  return undefined;
}

/**
 * Owns every input alternative. Inactive alternatives are kept intact but never
 * sent; exactly one active job and one active background resolve to reviewed text.
 */
export type SourcesInit = { job: string; background: string; coverLetter?: string };

/** `init` rehydrates saved reviewed text as typed text (the original files were never kept). Read once on mount. */
export function useAnalysisSources(init?: SourcesInit) {
  const [jobMethod, setJobMethod] = useState<JobMethod>("text");
  const [bgMethod, setBgMethod] = useState<BgMethod>("text");
  const [job, setJob] = useState(init?.job ?? "");
  const [bg, setBg] = useState(init?.background ?? "");
  const jobDoc = useDocumentSource();
  const bgDoc = useDocumentSource();
  const cover = useDocumentSource(init?.coverLetter ? { text: init.coverLetter, label: "Saved reviewed cover-letter text (original file not kept)" } : undefined);
  const link = useJobLink();
  const [coverIncluded, setCoverIncluded] = useState(true);

  const effJob = jobMethod === "text" ? job : jobMethod === "upload" ? jobDoc.effective : link.effective;
  const effBg = bgMethod === "text" ? bg : bgDoc.effective;
  const coverActive = coverIncluded && cover.hasWork;
  const effCover = coverActive ? cover.effective : null;
  /** Changes whenever what would be sent changes. Used to invalidate stale analysis. */
  const key = JSON.stringify([jobMethod, effJob, bgMethod, effBg, coverActive ? effCover ?? "\u0000pending" : null]);

  const jobLabel = jobMethod === "text" ? `Typed or pasted text (${chars(job.length)})`
    : jobMethod === "upload" ? (jobDoc.extracted ? `File: ${jobDoc.extracted.filename}${jobDoc.reviewed ? ", reviewed" : ", not reviewed"}` : "File: none uploaded")
    : link.result ? `Link: ${link.result.sourceUrl}${link.stale ? " (link changed since import)" : link.reviewed ? ", reviewed" : ", not reviewed"}` : "Link: not imported";
  const bgLabel = bgMethod === "text" ? `Typed or pasted text (${chars(bg.length)})`
    : bgDoc.extracted ? `Résumé/CV file: ${bgDoc.extracted.filename}${bgDoc.reviewed ? ", reviewed" : ", not reviewed"}` : "Résumé/CV: none uploaded";

  const active: SourceLine[] = [
    { role: "Job", label: jobLabel, ready: effJob !== null && !!effJob.trim() },
    { role: "Background", label: bgLabel, ready: effBg !== null && !!effBg.trim() },
  ];
  if (coverActive) active.push({ role: "Cover letter (supplemental)", label: cover.extracted ? `${cover.extracted.filename}${cover.reviewed ? ", reviewed" : ", not reviewed"}` : cover.busy ? "extracting" : "No usable extraction; exclude or replace this file", ready: effCover !== null });

  const excluded: string[] = [];
  if (jobMethod !== "text" && job.trim()) excluded.push(`Job typed draft (${chars(job.length)})`);
  if (jobMethod !== "upload" && jobDoc.hasWork) excluded.push(`Job file ${jobDoc.extracted?.filename ?? jobDoc.file?.name ?? ""}`.trim());
  if (jobMethod !== "link" && link.hasWork) excluded.push(link.result ? `Job link import ${link.result.sourceUrl}` : `Job link draft ${link.url.trim()}`);
  if (bgMethod !== "text" && bg.trim()) excluded.push(`Background typed draft (${chars(bg.length)})`);
  if (bgMethod !== "upload" && bgDoc.hasWork) excluded.push(`Résumé/CV file ${bgDoc.extracted?.filename ?? bgDoc.file?.name ?? ""}`.trim());
  if (!coverIncluded && cover.hasWork) excluded.push(`Cover letter ${cover.extracted?.filename ?? cover.file?.name ?? ""} (excluded by you)`.trim());

  const validate = (prepared: boolean): SourceErrors => {
    const e: SourceErrors = {};
    if (jobMethod === "text") {
      if (!job.trim()) e.job = "Enter the target job description.";
      else if (job.length > MAX) e.job = `Analysis has not started; the full posting exceeds ${MAX.toLocaleString()} characters. No text was truncated. Continue by analyzing labeled parts separately (each within the limit), then add the next part as a separate target. Each result covers only that part, not the complete posting. Keep your full original text.`;
    } else if (jobMethod === "upload") e.job = docProblem(jobDoc, "job description");
    else if (link.busy) e.job = "Wait for the link import to finish, or cancel it.";
    else if (!link.result) e.job = "Import the job link, or paste or upload the job description instead.";
    else if (link.stale) e.job = "The link changed after import. Import it again before analysis.";
    else if (!link.result.text.trim()) e.job = "The imported job text is empty. Paste or upload instead.";
    else if (link.result.text.length > MAX) e.job = `The complete imported posting exceeds ${MAX.toLocaleString()} characters; no analysis has run or text been truncated. Analyze labeled parts separately within the limit and continue with the next part as a separate target. Each result covers that part only. Your import is kept.`;
    else if (!link.reviewed) e.job = "Review the imported job text and tick the confirmation.";
    if (bgMethod === "text") {
      if (!bg.trim()) e.background = "Enter a short background summary.";
      else if (bg.length > MAX) e.background = `Shorten the background to ${MAX.toLocaleString()} characters or fewer.`;
    } else e.background = docProblem(bgDoc, "résumé/CV");
    if (coverActive) {
      if (prepared) e.coverLetter = "Prepared mode cannot use a cover letter. Exclude it below, or switch to live AI analysis.";
      else e.coverLetter = docProblem(cover, "cover letter");
    }
    (Object.keys(e) as (keyof SourceErrors)[]).forEach((k) => e[k] === undefined && delete e[k]);
    return e;
  };

  const isSample = (sj: string, sb: string) => jobMethod === "text" && bgMethod === "text" && job.trim() === sj && bg.trim() === sb;
  /** Switches active sources to text; keeps files, link and cover drafts, but excludes the cover. */
  const loadSample = (sj: string, sb: string) => { setJobMethod("text"); setBgMethod("text"); setJob(sj); setBg(sb); setCoverIncluded(false); };
  const reset = () => {
    jobDoc.reset(); bgDoc.reset(); cover.reset(); link.reset();
    setJob(""); setBg(""); setJobMethod("text"); setBgMethod("text"); setCoverIncluded(true);
  };
  const hasWork = !!(job || bg || jobDoc.hasWork || bgDoc.hasWork || cover.hasWork || link.hasWork);
  const importing = jobDoc.busy || bgDoc.busy || cover.busy || link.busy;

  return {
    jobMethod, setJobMethod, bgMethod, setBgMethod, job, setJob, bg, setBg,
    jobDoc, bgDoc, cover, link, coverIncluded, setCoverIncluded, coverActive,
    effJob, effBg, effCover, key, active, excluded, validate, isSample, loadSample, reset, hasWork, importing,
    labels: { job: jobLabel, bg: bgLabel, cover: coverActive ? active[2]?.label ?? null : null },
  };
}
export type AnalysisSources = ReturnType<typeof useAnalysisSources>;
