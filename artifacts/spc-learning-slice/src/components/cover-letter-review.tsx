import type { CoverLetterNote } from "@workspace/api-client-react";

const KIND: Record<CoverLetterNote["kind"], [string, string]> = {
  contradiction: ["Contradiction", "The cover letter and your primary background disagree. Decide which is accurate and set the related finding status to match before confirming."],
  experience_claim: ["Experience claim", "Claimed in the cover letter. Count it only if your background or your own note supports it."],
  aspiration: ["Aspiration, not evidence", "Interest or intent. It is not proof of experience."],
  context: ["Context", "Background information that may help interpretation."],
};
const ORDER: CoverLetterNote["kind"][] = ["contradiction", "experience_claim", "aspiration", "context"];

type Props = { notes: CoverLetterNote[]; sent: boolean; reconciled: Record<number, boolean>; onReconcile: (i: number, v: boolean) => void };

export function CoverLetterReview({ notes, sent, reconciled, onReconcile }: Props) {
  const items = notes.map((n, i) => ({ n, i })).sort((a, b) => ORDER.indexOf(a.n.kind) - ORDER.indexOf(b.n.kind) || a.i - b.i);
  return (
    <section className="cl" aria-labelledby="h-cl" data-testid="section-cover-review">
      <h3 id="h-cl">Cover letter findings <span className="tag">Supplemental</span></h3>
      <p className="sub">The cover letter is read alongside, not instead of, your primary background. Every "Background says" quote below comes from the primary background.</p>
      {items.length === 0 ? (
        <p className="note" data-testid="text-no-cover-notes">{sent ? "No cover-letter notes were returned." : "No cover letter was included in this analysis."}</p>
      ) : items.map(({ n, i }) => (
        <article key={i} className={`cl-note k-${n.kind}`} data-testid={`card-cover-${i}`}>
          <p className="cl-kind"><strong>{KIND[n.kind][0]}</strong></p>
          <dl>
            <dt>Cover letter says</dt><dd><blockquote>{n.coverLetterQuote || "Not quoted"}</blockquote></dd>
            <dt>Background says</dt><dd>{n.backgroundQuote ? <blockquote>{n.backgroundQuote}</blockquote> : <span className="sub">Not stated in the primary background</span>}</dd>
            <dt>Why it matters</dt><dd>{n.explanation}</dd>
          </dl>
          <p className="sub">{KIND[n.kind][1]}</p>
          {n.kind === "contradiction" && (
            <label className="check">
              <input type="checkbox" checked={!!reconciled[i]} onChange={(e) => onReconcile(i, e.target.checked)} data-testid={`checkbox-reconcile-${i}`} />
              <span>I have reconciled this and will set the matching finding status to reflect what is actually true.</span>
            </label>
          )}
        </article>
      ))}
    </section>
  );
}
