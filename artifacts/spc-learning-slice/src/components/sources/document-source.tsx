import type { DocumentSource } from "@/hooks/use-document-source";
import { ACCEPT_DOCS, LIMITS_TEXT, MAX_ANALYSIS_CHARS as MAX } from "@/lib/upload";

type Props = { id: "bg" | "job" | "cover"; noun: string; doc: DocumentSource; error?: string };

export function DocumentSourcePanel({ id, noun, doc, error }: Props) {
  const x = doc.extracted;
  const over = !!x && x.text.length > MAX;
  return (
    <div className="src-panel" data-testid={`panel-doc-${id}`}>
      <p className="limits">{LIMITS_TEXT}</p>
      {!doc.busy && (
        <div className="file-row">
          <label htmlFor={`file-${id}`} className="file-lbl">{x || doc.file ? `Replace ${noun} file` : `Choose ${noun} file`}</label>
          <input id={`file-${id}`} type="file" accept={ACCEPT_DOCS} data-testid={`input-file-${id}`}
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) doc.pick(f); }} />
        </div>
      )}

      {doc.busy && (
        <div className="upl" role="status" data-testid={`status-upload-${id}`}>
          <p><strong>{doc.phase === "uploading" ? (doc.percent !== null ? `Uploading ${doc.file?.name} — ${doc.percent}%` : `Uploading ${doc.file?.name}…`) : `Extracting document…`}</strong></p>
          {doc.phase === "uploading" && doc.percent !== null ? (
            <div className="bar" role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={doc.percent} data-testid={`progress-upload-${id}`}>
              <span style={{ transform: `scaleX(${doc.percent / 100})` }} />
            </div>
          ) : (
            <div className="bar ind" role="progressbar" aria-label={doc.phase === "uploading" ? "Uploading" : "Extracting document"} data-testid={`progress-upload-${id}`}><span /></div>
          )}
          <div className="row"><button type="button" className="btn alt sm" onClick={doc.cancel} data-testid={`button-cancel-upload-${id}`}>Cancel</button></div>
        </div>
      )}

      {doc.phase === "error" && doc.error && (
        <div className="note warn" role="alert" data-testid={`text-extract-error-${id}`}>
          <strong>{doc.file?.name ?? "The file"} could not be used.</strong> {doc.error}
          {x && <> The earlier extraction from <strong>{x.filename}</strong> is kept below, labelled as retained. It is not from the new file.</>}
        </div>
      )}

      {x && (
        <div className={`extract${doc.retained ? " retained" : ""}`}>
          <div className="extract-h">
            <span className="chip">{x.kind.toUpperCase()}</span>
            <span data-testid={`text-filename-${id}`}>{doc.retained ? "Retained from previous file: " : "Extracted from "}<strong>{x.filename}</strong></span>
            {x.pages !== undefined && <span className="sub">{x.pages} page{x.pages === 1 ? "" : "s"}</span>}
          </div>
          {x.warnings.length > 0 && <ul className="warns" data-testid={`list-warnings-${id}`}>{x.warnings.map((w, i) => <li key={i}>{w}</li>)}</ul>}
          <label htmlFor={`ext-${id}`}>Extracted {noun} text (editable)</label>
          <textarea id={`ext-${id}`} className="tall" value={x.text} onChange={(e) => doc.edit(e.target.value)}
            aria-invalid={over || !!error} aria-describedby={`ext-${id}-count`} data-testid={`input-extracted-${id}`} />
          <p className={`count${over ? " over" : ""}`} id={`ext-${id}-count`}>{x.text.length.toLocaleString()} / {MAX.toLocaleString()}{x.originalChars > MAX ? ` · extracted ${x.originalChars.toLocaleString()}` : ""}</p>
          {over && <p className="err" data-testid={`text-trim-${id}`}>Trim this to {MAX.toLocaleString()} characters before analysis. Nothing is cut automatically, so choose what to keep.</p>}
          <label className="check">
            <input type="checkbox" checked={doc.reviewed} onChange={(e) => doc.setReviewed(e.target.checked)} disabled={doc.busy} data-testid={`checkbox-review-${id}`} />
            <span>I reviewed this extracted text{doc.retained ? ` from ${x.filename}` : ""}, removed anything confidential or personal, and want it used. Editing unticks this.</span>
          </label>
          <div className="row"><button type="button" className="btn alt sm" onClick={doc.remove} data-testid={`button-remove-${id}`}>Remove file and text</button></div>
        </div>
      )}
      {!x && doc.file && doc.phase === "error" && (
        <div className="row"><button type="button" className="btn alt sm" onClick={doc.remove} data-testid={`button-remove-${id}`}>Clear</button></div>
      )}
    </div>
  );
}
