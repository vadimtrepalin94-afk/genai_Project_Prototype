import type { GeneratedModuleVersion } from "@workspace/api-client-react";
import { fmtDate } from "@/lib/format";

export function ModuleHistory({ history }: { history: GeneratedModuleVersion[] }) {
  if (history.length === 0) return null;
  return (
    <section className="mhist" aria-labelledby="h-hist" data-testid="section-module-history">
      <h4 id="h-hist">Archived versions (read-only)</h4>
      {history.map((v, i) => {
        const ex = v.content.exercises;
        const right = ex.filter((e) => v.progress.exercises[e.id]?.correct).length;
        return (
          <details key={v.archivedAt + i} data-testid={`details-history-${i}`}>
            <summary>Archived {fmtDate(v.archivedAt)} · {right}/{ex.length} correct{v.progress.completed ? " · completed" : ""}{v.progress.rejected ? " · rejected" : ""}</summary>
            <p>{v.content.explanation}</p>
            <ul>
              {ex.map((e) => {
                const st = v.progress.exercises[e.id];
                const chosen = e.choices.find((c) => c.id === st?.selectedId)?.text;
                return (
                  <li key={e.id}>
                    <strong>{e.prompt}</strong>
                    <span className="sub"> {st ? `${st.attempts} attempt${st.attempts === 1 ? "" : "s"}, ${st.correct ? "correct" : "not correct"}, ${st.hintsUsed} hint${st.hintsUsed === 1 ? "" : "s"}` : "not attempted"}{chosen ? `. Last choice: ${chosen}` : ""}</span>
                  </li>
                );
              })}
            </ul>
          </details>
        );
      })}
    </section>
  );
}
