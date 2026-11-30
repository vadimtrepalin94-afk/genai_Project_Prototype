import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getGetLearningJobQueryKey, type LearningJob } from "@workspace/api-client-react";
import { describe, expect, it } from "vitest";
import type { ReactNode } from "react";
import { useJobRunner } from "../src/hooks/use-job-runner";

function deferred() {
  let resolve!: (value: LearningJob) => void;
  const promise = new Promise<LearningJob>(r => { resolve = r; });
  return { promise, resolve };
}
describe("late private mutation responses (mocked transport)", () => {
  it("cannot refill a cleared cache after the editor/session unmounts", async () => {
    const qc = new QueryClient();
    const key = getGetLearningJobQueryKey("old-job");
    const old = { id: "old-job", revision: 1 } as LearningJob;
    qc.setQueryData(key, old);
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const hook = renderHook(() => useJobRunner("old-job"), { wrapper });
    const request = deferred();
    let result!: Promise<LearningJob | null>;
    act(() => { result = hook.result.current.run("Saving", () => request.promise); });
    hook.unmount(); qc.clear();
    await act(async () => { request.resolve({ ...old, revision: 2 }); await result; });
    expect(await result).toBeNull();
    expect(qc.getQueryData(key)).toBeUndefined();
  });

  it("ignores an old job response after a mounted editor changes job identity", async () => {
    const qc = new QueryClient();
    qc.setQueryData(getGetLearningJobQueryKey("old"), { id: "old", revision: 1 });
    qc.setQueryData(getGetLearningJobQueryKey("new"), { id: "new", revision: 8 });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
    const hook = renderHook(({ id }) => useJobRunner(id), { initialProps: { id: "old" }, wrapper });
    const request = deferred();
    let result!: Promise<LearningJob | null>;
    act(() => { result = hook.result.current.run("Saving old", () => request.promise); });
    hook.rerender({ id: "new" });
    await act(async () => { request.resolve({ id: "old", revision: 2 } as LearningJob); await result; });
    expect(await result).toBeNull();
    expect(hook.result.current.pending).toBe(false);
    expect(hook.result.current.status.kind).toBe("idle");
    expect(qc.getQueryData(getGetLearningJobQueryKey("old"))).toMatchObject({ revision: 1 });
    hook.unmount(); qc.clear();
  });
});
