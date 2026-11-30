import type { JobLinkSource } from "@/hooks/use-job-link";
import { MAX_ANALYSIS_CHARS as MAX } from "@/lib/upload";

type Props = { link: JobLinkSource; onFallback: (m: "upload" | "text") => void };

export function JobLinkPanel({ link, onFallback }: Props) {
  const r = link.result;
  const over = !!r && r.text.length > MAX;
  return (
    <div className="src-panel" data-testid="panel-job-link">
      <p className="limits">Public pages only. The server fetches readable HTML once, with size and time limits, and does not log in or bypass access controls. LinkedIn, Indeed and some company sites often refuse; paste or upload instead if so.</p>
      <label htmlFor="job-url">Job posting link</label>
      <div className="url-row">
        <input id="job-url" type="url" inputMode="url" autoComplete="url" spellCheck={false} placeholder="https://"
          value={link.url} onChange={(e) => link.setUrl(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); if (!link.busy) link.importNow(); } }}
          data-testid="input-job-url" />
        {link.busy ? (
          <button type="button" className="btn alt" onClick={link.cancel} data-testid="button-cancel-import-link">Cancel</button>
        ) : (
          <button type="button" className="btn" onClick={link.importNow} data-testid="button-import-link">{r ? "Import again" : "Import"}</button>
        )}
      </div>
      {link.busy && <div role="status" data-testid="status-import-link"><p className="sub">Retrieving public page…</p><div className="bar ind"><span /></div></div>}

      {link.phase === "error" && link.error && (
        <div className="note warn" role="alert" data-testid="text-link-error">
          <strong>The link could not be imported.</strong> {link.error}
          {r && <> The earlier import from <strong>{r.sourceUrl}</strong> is kept below, labelled as retained.</>}
          <div className="row">
            <button type="button" className="btn alt sm" onClick={() => onFallback("text")} data-testid="button-link-fallback-paste">Paste the text instead</button>
            <button type="button" className="btn alt sm" onClick={() => onFallback("upload")} data-testid="button-link-fallback-upload">Upload a file instead</button>
          </div>
        </div>
      )}

      {r && (
        <div className={`extract${link.stale || link.phase === "error" ? " retained" : ""}`}>
          <div className="extract-h">
            <span className="chip">LINK</span>
            <span data-testid="text-import-source">{link.stale || link.phase === "error" ? "Retained from earlier import: " : "Imported from "}<a href={r.sourceUrl} target="_blank" rel="noreferrer">{r.sourceUrl}</a></span>
          </div>
          {r.title && <p className="sub" data-testid="text-import-title">{r.title}</p>}
          {link.stale && <p className="err" data-testid="text-link-stale">The link above changed after this import, so this text will not be used. Import the new link, or restore the original.</p>}
          {r.warnings.length > 0 && <ul className="warns">{r.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>}
          <label htmlFor="ext-link">Imported job text (editable)</label>
          <textarea id="ext-link" className="tall" value={r.text} onChange={(e) => link.edit(e.target.value)} aria-invalid={over} aria-describedby="ext-link-count" data-testid="input-extracted-link" />
          <p className={`count${over ? " over" : ""}`} id="ext-link-count">{r.text.length.toLocaleString()} / {MAX.toLocaleString()}{r.originalChars > MAX ? ` · imported ${r.originalChars.toLocaleString()}` : ""}</p>
          {over && <p className="err">Trim this to {MAX.toLocaleString()} characters before analysis. Nothing is cut automatically.</p>}
          <label className="check">
            <input type="checkbox" checked={link.reviewed} disabled={link.busy} onChange={(e) => link.setReviewed(e.target.checked)} data-testid="checkbox-review-link" />
            <span>I reviewed this imported text and want it used as the job description. Editing unticks this.</span>
          </label>
          <div className="row"><button type="button" className="btn alt sm" onClick={link.remove} data-testid="button-remove-link">Remove imported text</button></div>
        </div>
      )}
    </div>
  );
}
