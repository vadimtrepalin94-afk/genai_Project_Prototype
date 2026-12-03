import { useState, type ReactNode } from "react";
import type { SkillAnalysis, SkillFinding, SkillReviewScope } from "@workspace/api-client-react";
import type { Corrections } from "@/lib/learning-plan";
import { groupConflict } from "@/lib/review-inventory";

type Props = {
  analysis: SkillAnalysis; corrections: Corrections; scope: SkillReviewScope;
  onScope: (s: SkillReviewScope) => void;
  renderFinding: (f: SkillFinding, memberIds?: string[]) => ReactNode;
};
const labels = { core: "Required / core", preferred: "Preferred", unspecified: "Importance unspecified", eligibility: "Eligibility · not training" };
export function SkillReviewList({ analysis, corrections: c, scope, onScope, renderFinding }: Props) {
  const [extra, setExtra] = useState<string[]>([]);
  const groups = scope.groups, selected = new Set(scope.selectedIds);
  const done = (ids: string[]) => ids.every(id => c[id]?.reviewed);
  const deferred = groups.filter(g => !selected.has(g.id));
  const pending = groups.filter(g => selected.has(g.id) && !done(g.memberIds));
  const shown = groups.filter(g => (scope.visibleIds ?? scope.selectedIds).includes(g.id));
  const add = (ids: string[]) => {
    onScope({ ...scope, selectedIds: [...new Set([...scope.selectedIds, ...ids])], visibleIds: ids });
  };
  return <div data-testid="review-inventory">
    <p className="note">This is a prioritized first review, not a hiring-fit score. We start with up to 60% of distinct required/core skills (maximum 10) and 30% of preferred skills (maximum 6), rounding up within each category. Central/emphasized job responsibilities come first, independent of your résumé. Unspecified items and eligibility remain available below.</p>
    <p data-testid="text-scope-count">{analysis.skills.length} source entries → {groups.length} distinct competencies · {shown.length} shown now · {deferred.length} deferred · {groups.filter(g => done(g.memberIds)).length} reviewed</p>
    <p className="sub">Conservative synonym grouping reuses this analysis; no new AI request. Original IDs, excerpts and subskills are retained. Unreviewed/deferred items are neither gaps nor satisfied requirements. Existing confirmed decisions are not overwritten.</p>
    <div className="row">
      <button type="button" className="btn alt" disabled={!deferred.length} onClick={() => add(deferred.slice(0, 6).map(g => g.id))} data-testid="button-review-remaining">Review remaining skills ({deferred.length})</button>
      {!!pending.length && <button type="button" className="btn alt" onClick={() => onScope({ ...scope, visibleIds: pending.slice(0, 6).map(g => g.id) })} data-testid="button-review-pending">Review unconfirmed selection ({pending.length})</button>}
      <button type="button" className="btn alt" onClick={() => onScope({ ...scope, visibleIds: scope.selectedIds })} data-testid="button-review-all-selected">Show selected / previous decisions ({selected.size})</button>
    </div>
    {Object.entries(labels).map(([bucket, label]) => {
      const total = groups.filter(g => g.bucket === bucket), visible = shown.filter(g => g.bucket === bucket);
      if (!total.length) return null;
      return <section key={bucket} data-testid={`review-bucket-${bucket}`}>
        <h3>{label}</h3>
        <p className="sub" data-testid={`review-count-${bucket}`}>{visible.length} shown · {total.length} distinct total · {total.filter(g => !selected.has(g.id)).length} deferred · {total.filter(g => done(g.memberIds)).length} reviewed</p>
        {visible.map(g => {
          const members = g.memberIds.map(id => analysis.skills.find(f => f.id === id)!).filter(Boolean);
          const active = members.find(f => !c[f.id]?.reviewed) ?? members[0];
          return <div key={g.id} data-testid={`competency-${g.id}`}>
            <p><strong>{g.title}</strong>{g.bucket === "core" && <span className="sub"> · {members.some(f => f.importance === "required" && f.basis !== "inferred") ? "Explicitly required" : "Inferred core responsibility — not an explicit mandatory requirement"}</span>}</p>
            {groupConflict(g, c) && <p className="note warn">Earlier individual decisions differ. They are preserved; this competency will not become a learning deficit until you reconcile them using the individual decisions below.</p>}
            {members.length > 1 && <p className="sub">{members.length} synonymous source entries grouped. Confirming applies to unreviewed members only; prior confirmed decisions remain unchanged.</p>}
            {renderFinding(active, g.memberIds)}
            {members.length > 1 && <details><summary>Supporting excerpts, subskills and individual decisions ({members.length})</summary>
              {members.map(f => <div key={f.id}><strong>{f.name}</strong> · {f.importance} · {f.basis ?? "basis unspecified"}<blockquote>{f.jobQuote}</blockquote>
                {f.backgroundQuote && <blockquote>{f.backgroundQuote}</blockquote>}
                <p>{c[f.id]?.reviewed ? `Confirmed: ${c[f.id].experience ?? c[f.id].status}` : "Not yet confirmed"}{c[f.id]?.addedExperience && ` — ${c[f.id].addedExperience}`}</p>
                {f.id !== active.id && <button type="button" className="btn alt sm" onClick={() => setExtra([...new Set([...extra, f.id])])}>Inspect / edit this individual decision</button>}
                {f.id !== active.id && extra.includes(f.id) && renderFinding(f)}
              </div>)}
            </details>}
          </div>;
        })}
      </section>;
    })}
    <details data-testid="deferred-inventory"><summary>Choose a deferred competency to prioritize ({deferred.length})</summary>
      {deferred.map(g => <p key={g.id}><button type="button" className="btn alt sm" onClick={() => add([g.id])} data-testid={`button-prioritize-${g.id}`}>{g.title} · {labels[g.bucket]}</button></p>)}
      {!deferred.length && <p>All competencies are selected. Use previous decisions above; nothing was discarded.</p>}
    </details>
  </div>;
}
