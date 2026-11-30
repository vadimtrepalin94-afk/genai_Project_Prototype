import { useState } from "react";
import type { ExerciseAttemptState, GeneratedExercise } from "@workspace/api-client-react";

type Props = {
  ex: GeneratedExercise; n: number; state?: ExerciseAttemptState; objectives: string[];
  editable: boolean; pending: boolean; current: boolean; simplerShown: boolean;
  onSelect: (choiceId: string) => void; onAnswer: (choiceId: string) => void; onHint: () => void; onSimpler: () => void;
};

export function ExerciseCard({ ex, n, state, objectives, editable, pending, current, simplerShown, onSelect, onAnswer, onHint, onSimpler }: Props) {
  // Local selection is kept even if saving it fails, so nothing the learner chose is lost.
  const [sel, setSel] = useState<string | null>(state?.selectedId ?? null);
  const correct = !!state?.correct;
  const answered = !!state && state.attempts > 0 && !!state.feedback;
  const hintsUsed = state?.hintsUsed ?? 0;
  const lock = !editable || correct;
  return (
    <article className={`exercise${current ? " current" : ""}${correct ? " ok" : ""}`} aria-labelledby={`ex-${ex.id}`} data-testid={`card-exercise-${ex.id}`}>
      <header className="ex-h">
        <span className="ex-n mono">{ex.optional ? "Optional" : `Q${n}`}</span>
        <span className="chip">{ex.kind === "scenario" ? "Scenario" : "Knowledge check"}</span>
        {correct && <span className="chip done" data-testid={`text-correct-${ex.id}`}>Answered correctly</span>}
        {state && state.attempts > 0 && <span className="sub mono">{state.attempts} attempt{state.attempts === 1 ? "" : "s"}</span>}
      </header>
      <fieldset disabled={lock}>
        <legend id={`ex-${ex.id}`} className="ex-prompt">{ex.prompt}</legend>
        {ex.choices.map((c) => (
          <label key={c.id} className={`opt${sel === c.id ? " sel" : ""}`}>
            <input type="radio" name={`ex-${ex.id}`} checked={sel === c.id} data-testid={`radio-choice-${ex.id}-${c.id}`}
              onChange={() => { setSel(c.id); onSelect(c.id); }} />
            <span>{c.text}</span>
          </label>
        ))}
      </fieldset>
      {ex.objectiveIndexes.length > 0 && (
        <p className="sub small">Practices: {ex.objectiveIndexes.map((i) => objectives[i]).filter(Boolean).join("; ")}</p>
      )}
      {answered && (
        <div className={`fb${state!.correct ? "" : " bad"}`} role="status" data-testid={`text-feedback-${ex.id}`}>
          <strong>{state!.correct ? "Correct." : "Not quite."}</strong> {state!.feedback}
        </div>
      )}
      {hintsUsed > 0 && (
        <ol className="hints" data-testid={`list-hints-${ex.id}`}>
          {ex.hints.slice(0, hintsUsed).map((h, i) => <li key={i}><span className="k">Hint {i + 1}.</span> {h}</li>)}
        </ol>
      )}
      {!lock && (
        <div className="row">
          <button type="button" className="btn sm" disabled={!sel || pending} onClick={() => sel && onAnswer(sel)} data-testid={`button-check-${ex.id}`}>{answered ? "Check again" : "Check answer"}</button>
          {ex.hints.length > 0 && (
            <button type="button" className="btn alt sm" disabled={pending || hintsUsed >= ex.hints.length} onClick={onHint} data-testid={`button-hint-${ex.id}`}>
              {hintsUsed >= ex.hints.length ? "No more hints" : `Show a hint (${ex.hints.length - hintsUsed} left)`}
            </button>
          )}
          {answered && !state!.correct && !simplerShown && (
            <button type="button" className="btn ghost sm" disabled={pending} onClick={onSimpler} data-testid={`button-simpler-${ex.id}`}>Read a simpler explanation</button>
          )}
        </div>
      )}
    </article>
  );
}
