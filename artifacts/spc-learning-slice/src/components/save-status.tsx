import type { RunStatus } from "@/hooks/use-job-runner";

export function SaveStatus({ status, onRetry, testId = "status-save" }: { status: RunStatus; onRetry?: () => void; testId?: string }) {
  if (status.kind === "idle") return <p className="sr-only" aria-live="polite" data-testid={testId} />;
  const text = status.kind === "saving" ? `${status.label}…` : status.kind === "saved" ? `${status.label}: saved` : status.kind === "conflict" ? "Reloaded the latest version" : `${status.label} failed`;
  return (
    <div className={`savestat s-${status.kind}`} role={status.kind === "error" || status.kind === "conflict" ? "alert" : "status"} aria-live="polite" data-testid={testId}>
      <span className="savestat-dot" aria-hidden="true" />
      <span><strong>{text}</strong>{status.message ? ` ${status.message}` : ""}</span>
      {(status.kind === "error" || status.kind === "conflict") && onRetry && (
        <button type="button" className="btn alt sm" onClick={onRetry} data-testid={`${testId}-retry`}>{status.kind === "conflict" ? "Try again on latest version" : "Retry"}</button>
      )}
    </div>
  );
}
