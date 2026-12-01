import { useState } from "react";
import type { ExerciseAttemptState, GeneratedExercise } from "@workspace/api-client-react";

export type Answer = { choiceId?: string; responseText?: string };
type Props = {
  ex: GeneratedExercise; n: number; state?: ExerciseAttemptState; objectives: string[];
  editable: boolean; pending: boolean; current: boolean; simplerShown: boolean;
  onSelect: (choiceId: string) => void; onAnswer: (a: Answer) => void; onHint: () => void; onSimpler: () => void;
  onFlag?: () => void;
};
const MAX_TEXT = 3000;
const KIND: Record<string, string> = { single_choice: "Choose one", sequencing: "Put in order", short_explanation: "Short explanation" };

function initialOrder(ex: GeneratedExercise, saved?: string): string[] {
  const ids = ex.choices.map((c) => c.id);
  const got = (saved ?? "").split(",").map((s) => s.trim()).filter((s) => ids.includes(s));
  return got.length === ids.length && new Set(got).size === ids.length ? got : ids;
}

export function ExerciseCard({ ex, n, state, objectives, editable, pending, current, simplerShown, onSelect, onAnswer, onHint, onSimpler, onFlag }: Props) {
  const interaction = ex.interaction ?? "single_choice";
  // Local input is kept even if saving fails, so nothing the learner did is lost.
  const [sel, setSel] = useState<string | null>(state?.selectedId ?? null);
  const [order, setOrder] = useState<string[]>(() => initialOrder(ex, state?.responseText));
  const [text, setText] = useState(state?.responseText ?? "");
  const [moved, setMoved] = useState("");
  const correct = !!state?.correct;
  const answered = !!state && state.attempts > 0 && !!state.feedback;
  const hintsUsed = state?.hintsUsed ?? 0;
  const lock = !editable || correct;
  const byId = (id: string) => ex.choices.find((c) => c.id === id);
  const optFb = answered ? state?.optionFeedback ?? [] : [];

  const move = (i: number, d: -1 | 1) => {
    const j = i + d; if (j < 0 || j >= order.length) return;
    const nx = [...order]; [nx[i], nx[j]] = [nx[j], nx[i]]; setOrder(nx);
    setMoved(`${byId(nx[j])?.text ?? "Step"} moved to position ${j + 1} of ${nx.length}.`);
    setTimeout(() => document.getElementById(`mv-${ex.id}-${nx[j]}-${d < 0 ? "up" : "down"}`)?.focus(), 0);
  };
  const canSubmit = interaction === "sequencing" ? order.length > 0 : interaction === "short_explanation" ? text.trim().length > 0 : !!sel;
  const submit = () => {
    if (interaction === "sequencing") onAnswer({ responseText: order.join(",") });
    else if (interaction === "short_explanation") onAnswer({ responseText: text.trim().slice(0, MAX_TEXT) });
    else if (sel) onAnswer({ choiceId: sel });
  };

  return (
    <article className={`exercise${current ? " current" : ""}${correct ? " ok" : ""}`} aria-labelledby={`ex-${ex.id}`} data-testid={`card-exercise-${ex.id}`}>
      <header className="ex-h">
        <span className="ex-n mono">{ex.optional ? "Optional" : `Q${n}`}</span>
        <span className="chip">{ex.kind === "scenario" ? "Scenario" : "Knowledge check"}</span>
        <span className="chip mono">{KIND[interaction]}</span>
        {correct && <span className="chip done" data-testid={`text-correct-${ex.id}`}>Answered correctly</span>}
        {state && state.attempts > 0 && <span className="sub mono">{state.attempts} attempt{state.attempts === 1 ? "" : "s"}</span>}
      </header>
      {onFlag && <button type="button" className="btn ghost sm" onClick={onFlag} data-testid={`button-flag-${ex.id}`}>Flag this question</button>}

      {interaction === "single_choice" && (
        <fieldset disabled={lock}>
          <legend id={`ex-${ex.id}`} className="ex-prompt">{ex.prompt}</legend>
          {ex.choices.map((c, i) => (
            <div key={c.id}>
              <label className={`opt${sel === c.id ? " sel" : ""}`}>
                <input type="radio" name={`ex-${ex.id}`} checked={sel === c.id} data-testid={`radio-choice-${ex.id}-${c.id}`}
                  onChange={() => { setSel(c.id); onSelect(c.id); }} />
                <span>{c.text}</span>
              </label>
              {optFb[i] && <p className="optfb" data-testid={`text-option-feedback-${ex.id}-${c.id}`}><span className="k">About this option:</span> {optFb[i]}</p>}
            </div>
          ))}
        </fieldset>
      )}

      {interaction === "sequencing" && (
        <fieldset disabled={lock}>
          <legend id={`ex-${ex.id}`} className="ex-prompt">{ex.prompt}</legend>
          <p className="sub">Use the Up and Down buttons to order the steps, first at the top.</p>
          <ol className="seq" data-testid={`list-sequence-${ex.id}`}>
            {order.map((id, i) => {
              const ci = ex.choices.findIndex((c) => c.id === id);
              return (
                <li key={id} className="seq-item" data-testid={`item-step-${ex.id}-${id}`}>
                  <span className="mono seq-n">{i + 1}</span>
                  <span className="seq-t">{byId(id)?.text}{optFb[ci] && <span className="optfb block">{optFb[ci]}</span>}</span>
                  <span className="seq-b">
                    <button type="button" id={`mv-${ex.id}-${id}-up`} className="btn ghost sm" disabled={i === 0} aria-label={`Move "${byId(id)?.text}" up`} onClick={() => move(i, -1)} data-testid={`button-up-${ex.id}-${id}`}>Up</button>
                    <button type="button" id={`mv-${ex.id}-${id}-down`} className="btn ghost sm" disabled={i === order.length - 1} aria-label={`Move "${byId(id)?.text}" down`} onClick={() => move(i, 1)} data-testid={`button-down-${ex.id}-${id}`}>Down</button>
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="sr-only" aria-live="polite">{moved}</p>
        </fieldset>
      )}

      {interaction === "short_explanation" && (
        <fieldset disabled={lock}>
          <legend id={`ex-${ex.id}`} className="ex-prompt">{ex.prompt}</legend>
          {(ex.assessmentCriteria?.length ?? 0) > 0 && (
            <div className="criteria" data-testid={`list-criteria-${ex.id}`}>
              <p className="k">What the check looks for</p>
              <ul>{ex.assessmentCriteria!.map((c, i) => <li key={i}>{c}</li>)}</ul>
              <p className="sub small">Checked transparently against these rubric points by matching key terms. It is not a semantic grade of your reasoning; a well-reasoned answer in other words may still be marked incomplete.</p>
            </div>
          )}
          <label htmlFor={`txt-${ex.id}`} className="sr-only">Your explanation</label>
          <textarea id={`txt-${ex.id}`} className="small" maxLength={MAX_TEXT} value={text} onChange={(e) => setText(e.target.value)} data-testid={`input-response-${ex.id}`} />
          <p className="count">{text.length} / 3,000</p>
        </fieldset>
      )}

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
          <button type="button" className="btn sm" disabled={!canSubmit || pending} onClick={submit} data-testid={`button-check-${ex.id}`}>{answered ? "Check again" : "Check answer"}</button>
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
