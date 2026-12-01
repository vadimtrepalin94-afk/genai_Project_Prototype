import { AnalyzeSkillsResponse } from "@workspace/api-zod";
import type { z } from "zod";

export type Analysis = z.infer<typeof AnalyzeSkillsResponse>;
export type Finding = Analysis["skills"][number];
export class GroundingFailure extends Error {
  constructor(category: string) { super(category); this.name = "GroundingFailure"; }
}

/** Recover the original continuous excerpt, tolerating only case/spacing/punctuation.
 * No missing, substituted, rearranged, or invented words are accepted.
 */
export function sourceExcerpt(source: string, quote: string): string | null {
  if (!quote.trim()) return "";
  const tokens = [...source.matchAll(/[\p{L}\p{N}]+/gu)];
  const wanted = (quote.match(/[\p{L}\p{N}]+/gu) ?? []).map(w => w.toLocaleLowerCase());
  if (wanted.length < 1) return null;
  const at = tokens.findIndex((_, i) => wanted.every((w, j) => tokens[i + j]?.[0].toLocaleLowerCase() === w));
  if (at < 0) return null;
  const first = tokens[at], last = tokens[at + wanted.length - 1];
  // Exact raw quotes are preserved, including punctuation, whenever present.
  return source.includes(quote) ? quote : source.slice(first.index, last.index! + last[0].length);
}

/** Cheap input gate. Semantic suitability is separately checked by the model. */
export function inputProblem(value: string, label: string): string | undefined {
  if (!value.trim()) return `Enter a ${label}. Your other input has been kept.`;
  if (value.length > 12000) return `Analysis has not started: the ${label} exceeds the 12,000-character processing limit. No text was truncated. Split the posting into labeled parts and analyze the next part separately to continue coverage; retain your full original text. This is not a complete-posting analysis.`;
  const words = value.match(/[\p{L}][\p{L}'’-]{1,}/gu) ?? [];
  if (words.length < 6 || new Set(words.map(w => w.toLowerCase())).size < 5 || /(.)\1{12}/u.test(value)) {
    return `Provide a meaningful ${label} with several words about a role or experience, or use the prepared sample.`;
  }
  return undefined;
}

/** Never show fabricated citations or turn omitted experience into a confirmed gap. */
export function groundFindings(skills: Finding[], job: string, background: string): Finding[] {
  if (skills.length < 1) throw new GroundingFailure("finding_count");
  const grounded = skills.flatMap((s, index): Finding[] => {
    const jobQuote = sourceExcerpt(job, s.jobQuote);
    const verifiedBackgroundQuote = sourceExcerpt(background, s.backgroundQuote);
    if (!s.name.trim() || !s.rationale.trim() || !jobQuote) {
      // Never display an invented requirement. Other independently grounded
      // findings may still be useful; the API notes disclose this filtering.
      return [];
    }
    const backgroundQuote = verifiedBackgroundQuote ?? "";
    if (s.requirementType !== "eligibility" && (s.beginnerObjectives.length < 1 || s.intermediateObjectives.length < 1 || s.nextSteps.length < 1)) {
      throw new GroundingFailure("missing_learning_steps");
    }
    let status = verifiedBackgroundQuote === null ? "unknown" as const : s.status;
    // A model-suggested gap requires explicit negative evidence, never just omission.
    const omission = /not (?:stated|described|mentioned|specified)|does not (?:say|state|explain)|unspecified|unclear/i.test(s.backgroundQuote);
    if (status === "potential_gap" &&
        (omission || !s.backgroundQuote || !/\b(no|not|never|lack|without|new to|beginner|learning)\b/i.test(s.backgroundQuote))) {
      status = "unknown";
    }
    if ((status === "transferable" || status === "demonstrated") && !s.backgroundQuote) status = "unknown";
    // A plan must not expose the SPC course for unrelated requirements.
    const activity = /\bSPC\b|statistical process control|control.chart/i.test(jobQuote)
      ? s.activity : "recommendation_only";
    return [{
      ...s, jobQuote, backgroundQuote, id: `skill-${index + 1}`, status, activity,
      rationale: status !== s.status
        ? "The supplied background does not explicitly establish this skill status. Treat it as information to clarify, not evidence of missing competence."
        : s.rationale,
      clarification: status === "unknown"
        ? s.clarification || `What relevant experience do you have with ${s.name}?`
        : s.clarification,
    }];
  });
  if (!grounded.length) throw new GroundingFailure("no_grounded_requirements");
  return grounded;
}
