import type { Analysis, Finding } from "./analysis-safety";
import { sourceExcerpt } from "./analysis-safety";
type CoverNote = NonNullable<Analysis["coverLetterReview"]>[number];
const aspiration = /\b(aspire|aspiring|eager|hope|want|wish|intend|interested in|would like|aim to|keen to)\b/i;
const negative = /\b(no|not|never|without|lack|lacking)\b/i;
const omitted = /\bnot (stated|described|mentioned|specified)\b|\b(unknown|unclear)\b/i;
const stop = new Set("i have has had a an the to of in my no not never without with and but it is am for on been do did any".split(" "));
function oppositeClaims(a: string, b: string): boolean {
  if (aspiration.test(a) || aspiration.test(b) || omitted.test(a) || omitted.test(b) || negative.test(a) === negative.test(b)) return false;
  const words = (s: string) => new Set((s.toLowerCase().match(/[a-z]+/g) ?? []).filter(w => !stop.has(w)));
  const wa = words(a), wb = words(b), shared = [...wa].filter(w => wb.has(w)).length;
  return shared >= 3 && shared / Math.min(wa.size, wb.size) >= 0.6;
}

export function groundCoverNotes(notes: CoverNote[], coverLetter: string, background: string): CoverNote[] {
  if (!coverLetter.trim()) return [];
  const grounded = notes.slice(0, 8).flatMap((note): CoverNote[] => {
    const quote = sourceExcerpt(coverLetter, note.coverLetterQuote);
    if (!quote) return [];
    const backgroundQuote = sourceExcerpt(background, note.backgroundQuote) ?? "";
    let kind = note.kind;
    if (kind === "experience_claim" && aspiration.test(quote)) kind = "aspiration";
    if (backgroundQuote && oppositeClaims(quote, backgroundQuote)) kind = "contradiction";
    if (kind === "contradiction" && !backgroundQuote) kind = "context";
    return [{
      ...note, kind, coverLetterQuote: quote, backgroundQuote,
      explanation: kind === "aspiration" && kind !== note.kind
        ? "This expresses an aspiration or interest, not demonstrated skill. Do not treat it as evidence of competence."
        : note.explanation,
    }];
  });
  // Conservatively flag direct, lexically parallel opposite claims even if
  // the model omitted/mislabeled the note. These are review prompts, not verdicts.
  const sentences = (s: string) => (s.match(/[^.!?\n]+[.!?]?/g) ?? []).slice(0, 80).map(x => x.trim()).filter(Boolean);
  for (const coverQuote of sentences(coverLetter)) {
    if (grounded.length >= 8) break;
    const primaryQuote = sentences(background).find(b => oppositeClaims(coverQuote, b));
    if (primaryQuote && !grounded.some(n => n.kind === "contradiction" && n.coverLetterQuote === coverQuote)) {
      grounded.push({ kind: "contradiction", coverLetterQuote: coverQuote, backgroundQuote: primaryQuote,
        explanation: "These sources contain closely related statements with opposite wording. This is a potential contradiction, not a conclusion. Review both quotes and correct the skill status." });
    }
  }
  return grounded;
}
export function reconcileContradictions(skills: Finding[], notes: CoverNote[]): Finding[] {
  return skills.map(skill => {
    const conflict = notes.find(n => n.kind === "contradiction" && skill.backgroundQuote &&
      (n.backgroundQuote.includes(skill.backgroundQuote) || skill.backgroundQuote.includes(n.backgroundQuote)));
    if (!conflict) return skill;
    return {
      ...skill, status: "unknown",
      rationale: "The primary background and supplemental cover letter appear to disagree. This status needs your review, not an automatic deficit or competence claim.",
      clarification: "Review the quoted contradiction below and choose the status that accurately reflects your experience.",
    };
  });
}
