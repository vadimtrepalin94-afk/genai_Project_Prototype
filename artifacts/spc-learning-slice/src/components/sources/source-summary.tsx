export type SourceLine = { role: string; label: string; ready: boolean };

/** Shows exactly which reviewed text will be sent, and which kept drafts are excluded. */
export function SourceSummary({ active, excluded }: { active: SourceLine[]; excluded: string[] }) {
  return (
    <div className="srcsum" data-testid="text-active-sources">
      <p className="k">Sent for analysis (one source each, never combined)</p>
      <ul>
        {active.map((a) => (
          <li key={a.role}><span className={`dot${a.ready ? " on" : ""}`} aria-hidden="true" /><strong>{a.role}:</strong> {a.label}{!a.ready && <span className="sub"> — not ready</span>}</li>
        ))}
      </ul>
      {excluded.length > 0 && (
        <>
          <p className="k">Kept but excluded</p>
          <ul className="excl" data-testid="list-excluded-sources">{excluded.map((e) => <li key={e}>{e}</li>)}</ul>
        </>
      )}
    </div>
  );
}
