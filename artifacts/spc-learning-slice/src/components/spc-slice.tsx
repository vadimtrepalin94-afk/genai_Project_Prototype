import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  analyzeSkills, useGetAnalysisStatus,
  type AnalysisError, type AnalysisInput, type ReviewedSnapshot, type SkillAnalysis, type SkillFinding, type SkillReviewScope,
} from "@workspace/api-client-react";
import { useAnalysisSources } from "@/hooks/use-analysis-sources";
import { SourceInputs } from "@/components/sources/source-inputs";
import { SourceSummary } from "@/components/sources/source-summary";
import { CoverLetterReview } from "@/components/cover-letter-review";
import { SkillReviewList } from "@/components/skill-review-list";
import { createReviewScope, confirmGroup } from "@/lib/review-inventory";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Quiz, emptyQ, type QState } from "@/components/quiz";
import { SpcChart } from "@/components/spc-chart";
import {
  CHAL, DIAG, INTRO_ACT, INTRO_OBS, SAMPLE_JOB, SAMPLE_SKILLS, initialRoute, isCorrect, recommend,
  type Experience, type Question, type Route,
} from "@/lib/spc";
import {
  EXPERIENCE, buildLearningPlan, categoryOf, experienceLabel, experiencePatch, initialCorrections, isEligibility,
  type Correction, type Corrections, type Level, type UserStatus,
} from "@/lib/learning-plan";

type Phase = "plan" | "setup" | "diagnostic" | Route;
type QS = Record<"diag" | "introObs" | "introAct" | "chal", QState>;
type Mode = "live" | "prepared";
type ReqErr = { message: string; code?: string; status?: number; fields?: { job?: string; background?: string; coverLetter?: string } };
const freshQ = (): QS => ({ diag: emptyQ, introObs: emptyQ, introAct: emptyQ, chal: emptyQ });
const STEPS = ["Target job and background", "Review and correct findings", "Learning plan", "Review practice"];
const routeName = (r: Route) => (r === "intro" ? "Introduction to control-chart signals" : "Challenge: control limits vs. specifications");
const IMP: Record<SkillFinding["importance"], string> = { required: "Required", preferred: "Preferred", unclear: "Importance unspecified" };
const AI_STATUS: Record<SkillFinding["status"], string> = { potential_gap: "Reported lack, awaiting your confirmation", transferable: "Partial / transferable evidence", unknown: "Experience not yet confirmed", demonstrated: "Demonstrated evidence (self-reported)" };
const USER_STATUS: [UserStatus, string, string][] = [
  ["needs_learning", "Needs learning", "Add to my learning plan"],
  ["have_experience", "I have experience", "Show as a transferable strength"],
  ["unsure", "Unsure", "Keep as a question to clarify, not a gap"],
  ["reject", "Reject this finding", "The AI inference is wrong or irrelevant"],
];

type Practice = { step: number; phase: Phase; exp: Experience | null; route: Route | null; started: Route[]; qs: QS; reconciled: Record<number, boolean> };
const PHASES: Phase[] = ["plan", "setup", "diagnostic", "intro", "challenge"];
const isQ = (v: unknown): v is QState => !!v && typeof v === "object" && typeof (v as QState).attempts === "number" && typeof (v as QState).submitted === "boolean";
/** Defensive read of the saved practice record; anything unrecognized falls back to a fresh value. */
function readPractice(p: Record<string, unknown> | undefined): Practice {
  const o = p ?? {};
  const rawQs = (o.qs ?? {}) as Record<string, unknown>;
  const qs = freshQ();
  (Object.keys(qs) as (keyof QS)[]).forEach((k) => { const v = rawQs[k]; if (isQ(v)) qs[k] = { selected: typeof v.selected === "string" ? v.selected : null, submitted: v.submitted, attempts: v.attempts }; });
  const route = o.route === "intro" || o.route === "challenge" ? o.route : null;
  const exp = o.exp === "new" || o.exp === "some" ? o.exp : null;
  const rec: Record<number, boolean> = {};
  if (o.reconciled && typeof o.reconciled === "object") Object.entries(o.reconciled as Record<string, unknown>).forEach(([k, v]) => { if (v === true) rec[Number(k)] = true; });
  return {
    step: typeof o.step === "number" && o.step >= 1 && o.step <= 4 ? o.step : 2,
    phase: PHASES.includes(o.phase as Phase) ? (o.phase as Phase) : "plan",
    exp, route, qs, reconciled: rec,
    started: Array.isArray(o.started) ? (o.started.filter((x) => x === "intro" || x === "challenge") as Route[]) : [],
  };
}

export type SpcSliceProps = {
  /** Hidden drafts retain inputs but must not intercept active-page history. */
  active?: boolean;
  /** Rehydrates a reviewed saved snapshot. Read once on mount; remount (key) to load another. */
  initialSnapshot?: ReviewedSnapshot;
  reviewRequest?: number;
  /** Called with the complete reviewed snapshot whenever it is valid, or null when it is not. */
  onSnapshotChange?: (snapshot: ReviewedSnapshot | null) => void;
  /** Save panel or other accessory rendered below the current step. */
  accessory?: ReactNode;
  /** Context line under the heading, e.g. "Editing saved job". */
  context?: ReactNode;
  /** "saved" adjusts wording for editing a saved job's snapshot. */
  variant?: "draft" | "saved";
};

export function SpcSlice({ initialSnapshot, onSnapshotChange, accessory, context, variant = "draft", active = true, reviewRequest = 0 }: SpcSliceProps = {}) {
  const status = useGetAnalysisStatus();
  const init = useRef(initialSnapshot).current;
  const initP = useMemo(() => (init ? readPractice(init.practice) : null), [init]);
  const src = useAnalysisSources(init ? { job: init.job, background: init.background, coverLetter: init.coverLetter } : undefined);
  const [step, setStep] = useState(initP?.step ?? 1);
  const [mode, setMode] = useState<Mode>(init?.mode ?? "live");
  const [consent, setConsent] = useState(false);
  const [localErr, setLocalErr] = useState<{ job?: string; background?: string; coverLetter?: string; consent?: string; mode?: string }>({});
  const [loading, setLoading] = useState(false);
  const [reqErr, setReqErr] = useState<ReqErr | null>(null);
  const [analysis, setAnalysis] = useState<SkillAnalysis | null>(init?.analysis ?? null);
  const [reviewScope, setReviewScope] = useState<SkillReviewScope | undefined>(init?.reviewScope);
  // Rehydration: the analyzed key is the key of the rehydrated sources, so nothing is treated as stale.
  const [analyzedKey, setAnalyzedKey] = useState<string | null>(init ? src.key : null);
  const [analyzedLabels, setAnalyzedLabels] = useState<{ job: string; bg: string; cover: string | null } | null>(
    init ? { job: "saved reviewed text", bg: "saved reviewed text", cover: init.coverLetter ? "saved reviewed text" : null } : null);
  const [reconciled, setReconciled] = useState<Record<number, boolean>>(initP?.reconciled ?? {});
  const [staleNotice, setStaleNotice] = useState(false);
  const [corr, setCorr] = useState<Corrections>(() => (init ? (init.corrections as Corrections) : {}));
  const [phase, setPhase] = useState<Phase>(initP?.phase ?? "plan");
  const [exp, setExp] = useState<Experience | null>(initP?.exp ?? null);
  const [route, setRoute] = useState<Route | null>(initP?.route ?? null);
  const [started, setStarted] = useState<Route[]>(initP?.started ?? []);
  const [qs, setQs] = useState<QS>(() => initP?.qs ?? freshQ());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [announce, setAnnounce] = useState("");
  const top = useRef<HTMLHeadingElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const genRef = useRef(0);
  const sentKeyRef = useRef<string | null>(null);

  const plan = useMemo(() => (analysis ? buildLearningPlan(analysis, corr, reviewScope) : null), [analysis, corr, reviewScope]);

  // Legacy snapshots require full review; scoped snapshots save reviewed
  // decisions plus the intact deferred inventory, never inferred deficits.
  const snapCbRef = useRef(onSnapshotChange); snapCbRef.current = onSnapshotChange;
  const snapshot = useMemo<ReviewedSnapshot | null>(() => {
    if (!analysis || !plan?.ready || analyzedKey !== src.key || !src.effJob || !src.effBg) return null;
    if (!reviewScope && analysis.skills.some((f) => !corr[f.id]?.reviewed)) return null;
    const practice: Practice = { step, phase, exp, route, started, qs, reconciled };
    const out: ReviewedSnapshot = { job: src.effJob, background: src.effBg, mode: analysis.source, analysis, corrections: corr, practice: practice as unknown as Record<string, unknown>, ...(reviewScope ? { reviewScope } : {}) };
    if (src.effCover) out.coverLetter = src.effCover;
    return out;
  }, [analysis, plan?.ready, analyzedKey, src.key, src.effJob, src.effBg, src.effCover, corr, step, phase, exp, route, started, qs, reconciled, reviewScope]);
  const lastSent = useRef<string | undefined>(undefined);
  useEffect(() => {
    const k = snapshot ? JSON.stringify(snapshot) : "null";
    if (k === lastSent.current) return;
    lastSent.current = k;
    snapCbRef.current?.(snapshot);
  }, [snapshot]);
  const spcFinding = analysis?.skills.find((f) => f.activity === "spc") ?? null;
  const spcCorr = spcFinding ? corr[spcFinding.id] : undefined;
  const spcLearn = !!(plan?.ready && spcCorr?.reviewed && spcCorr.status === "needs_learning");
  const spcOptional = !!(plan?.ready && spcCorr?.reviewed && spcCorr.status === "have_experience");
  const spcAllowed = spcLearn || spcOptional;
  const coverNotes = analysis?.coverLetterReview ?? [];
  const unreconciled = coverNotes.filter((n, i) => n.kind === "contradiction" && !reconciled[i]).length;

  const focusTop = () => setTimeout(() => top.current?.focus(), 0);
  const canReach = (s: number) => s === 1 || (s === 2 && !!analysis) || (s >= 3 && !!plan?.ready);
  const go = (s: number, push = true) => {
    if (!canReach(s)) return;
    setStep(s);
    if (push) window.history.pushState({ spcStep: s }, "");
    focusTop();
  };
  const goRef = useRef(go); goRef.current = go;
  useEffect(() => {
    if (!active) return;
    window.history.replaceState({ ...(window.history.state ?? {}), spcStep: step }, "");
    const onPop = (e: PopStateEvent) => {
      const s = (e.state as { spcStep?: number } | null)?.spcStep;
      if (typeof s === "number") goRef.current(s, false);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [active]);
  // If plan becomes unready (correction un-confirmed), drop back to review.
  useEffect(() => { if (step >= 3 && !plan?.ready) setStep(analysis ? 2 : 1); }, [step, plan?.ready, analysis]);

  const resetPractice = () => { setQs(freshQ()); setStarted([]); setPhase("plan"); setExp(null); setRoute(null); };
  const cancelPending = () => { genRef.current++; abortRef.current?.abort(); abortRef.current = null; sentKeyRef.current = null; setLoading(false); };
  const clearAnalysis = () => { setAnalysis(null); setReviewScope(undefined); setAnalyzedKey(null); setAnalyzedLabels(null); setReconciled({}); setCorr({}); resetPractice(); };
  useEffect(() => { if (reviewRequest && analysis) go(2); }, [reviewRequest]);

  // Any change to what would be sent (method switch, edit, review untick, cover include)
  // cancels a pending request and clears results built from the old sources.
  const lastKey = useRef(src.key);
  useEffect(() => {
    if (lastKey.current === src.key) return;
    lastKey.current = src.key;
    setLocalErr((e) => ({ ...e, job: undefined, background: undefined, coverLetter: undefined, mode: undefined }));
    setReqErr((r) => (r?.fields ? null : r));
    if (sentKeyRef.current !== null && src.key !== sentKeyRef.current) { cancelPending(); setAnnounce("Analysis cancelled because a source changed."); }
    if (analyzedKey !== null && src.key !== analyzedKey) { clearAnalysis(); setStaleNotice(true); }
  });

  const hasWork = !!(src.hasWork || consent || analysis || loading);
  const startOver = () => {
    cancelPending();
    src.reset();
    setConsent(false); setMode("live"); setLocalErr({}); setReqErr(null);
    setStaleNotice(false); clearAnalysis(); setStep(1);
    window.history.pushState({ spcStep: 1 }, "");
    setAnnounce("Everything was cleared."); focusTop();
  };
  const requestStartOver = () => (hasWork ? setConfirmOpen(true) : startOver());

  const isSample = src.isSample(SAMPLE_JOB, SAMPLE_SKILLS);
  const configured = !!status.data?.configured;
  const loadSample = () => { src.loadSample(SAMPLE_JOB, SAMPLE_SKILLS); setLocalErr({}); setReqErr(null); };

  const submit = async () => {
    const e: typeof localErr = { ...src.validate(mode === "prepared") };
    if (mode === "live" && !consent) e.consent = "Confirm the consent statement to send this text for live AI analysis.";
    if (mode === "prepared" && !isSample && !e.job && !e.background) e.mode = "Prepared mode only supports the exact fictional sample as typed text. Load the sample, or switch to live AI analysis.";
    setLocalErr(e); setReqErr(null);
    if (Object.keys(e).length) { setAnnounce("Please fix the highlighted fields."); return; }
    cancelPending();
    const gen = ++genRef.current;
    const ctrl = new AbortController(); abortRef.current = ctrl;
    const sentKey = src.key, labels = src.labels;
    sentKeyRef.current = sentKey;
    setLoading(true); setAnnounce(mode === "live" ? "Sending to live AI analysis." : "Loading prepared sample analysis.");
    const input: AnalysisInput = { job: src.effJob ?? "", background: src.effBg ?? "", mode, consent: mode === "live" ? consent : false };
    if (src.effCover !== null) input.coverLetter = src.effCover;
    try {
      const res = await analyzeSkills(input, { signal: ctrl.signal });
      if (gen !== genRef.current) return;
      sentKeyRef.current = null;
      setAnalysis(res); setReviewScope(createReviewScope(res, src.effJob ?? "")); setAnalyzedKey(sentKey); setAnalyzedLabels(labels); setReconciled({}); setCorr(initialCorrections(res));
      resetPractice(); setStaleNotice(false); setLoading(false);
      setAnnounce(`Analysis ready with ${res.skills.length} findings.`);
      // The current render still has the previous analysis, so canReach(2)
      // cannot be used until these state updates commit.
      setStep(2);
      window.history.pushState({ spcStep: 2 }, "");
      focusTop();
    } catch (err) {
      if (gen !== genRef.current || ctrl.signal.aborted) return;
      sentKeyRef.current = null;
      setLoading(false);
      const ae = err as { status?: number; data?: AnalysisError | null; message?: string };
      const d = ae.data && typeof ae.data === "object" ? ae.data : null;
      setReqErr({ message: d?.error ?? ae.message ?? "The request failed.", code: d?.code, status: ae.status, fields: d?.fields });
      setAnnounce("Analysis failed. Your text was kept.");
    }
  };

  // Corrections
  const setC = (id: string, p: Partial<Correction>) => {
    const f = analysis?.skills.find((x) => x.id === id);
    if (f?.activity === "spc" && ((p.status && p.status !== corr[id]?.status) || (p.practiceRequested !== undefined && p.practiceRequested !== corr[id]?.practiceRequested))) resetPractice();
    setCorr((c) => ({ ...c, [id]: { ...c[id], ...p } }));
  };

  // Practice (original logic preserved)
  const patch = (k: keyof QS, v: Partial<QState>) => setQs((p) => ({ ...p, [k]: { ...p[k], ...v } }));
  const props = (q: Question, k: keyof QS) => ({
    q, state: qs[k],
    onSelect: (id: string) => patch(k, { selected: id }),
    onSubmit: () => patch(k, { submitted: true, attempts: qs[k].attempts + 1 }),
    onRetry: () => {
      if (k === "diag") { setQs({ ...freshQ(), diag: { ...emptyQ, attempts: qs.diag.attempts } }); setStarted([]); }
      else if (k === "introObs") setQs((p) => ({ ...p, introObs: { ...emptyQ, attempts: p.introObs.attempts }, introAct: emptyQ }));
      else patch(k, { selected: null, submitted: false });
    },
  });
  const diagDone = qs.diag.submitted;
  const rec = diagDone ? recommend(qs.diag.selected) : null;
  const startRoute = (r: Route) => { setRoute(r); setPhase(r); setStarted((s) => (s.includes(r) ? s : [...s, r])); focusTop(); };
  const openPractice = (r: Route, reset: (keyof QS)[]) => {
    setQs((p) => { const n = { ...p }; reset.forEach((k) => (n[k] = { ...emptyQ, attempts: p[k].attempts })); return n; });
    setStarted((s) => (s.includes(r) ? s : [...s, r]));
    setRoute(r); setPhase(r); go(3);
  };
  const introObsOk = isCorrect(INTRO_OBS, qs.introObs.selected) && qs.introObs.submitted;
  const introActOk = isCorrect(INTRO_ACT, qs.introAct.selected) && qs.introAct.submitted;
  const chalOk = isCorrect(CHAL, qs.chal.selected) && qs.chal.submitted;
  const introTried = qs.introObs.submitted || qs.introAct.submitted;
  const chalTried = qs.chal.submitted;

  const Selections = () => (
    <div className="sel-strip" data-testid="strip-selections" aria-label="Your selections">
      <span>Experience: <strong data-testid="text-experience">{exp === "new" ? "New to this" : exp === "some" ? "I have some experience" : "not chosen"}</strong></span>
      {diagDone && <span>Recommended: <strong data-testid="text-recommended">{rec === "intro" ? "Introduction" : "Challenge"}</strong></span>}
      {route && <span>Chosen route: <strong data-testid="text-route">{route === "intro" ? "Introduction" : "Challenge"}</strong></span>}
    </div>
  );

  const reviewedCount = analysis ? analysis.skills.filter((f) => corr[f.id]?.reviewed).length : 0;
  const groups = useMemo(() => {
    const m = new Map<string, SkillFinding[]>();
    (analysis?.skills ?? []).forEach((f) => { const k = categoryOf(f); m.set(k, [...(m.get(k) ?? []), f]); });
    return [...m.entries()].sort((a, b) => (a[0] === "Other" ? 1 : b[0] === "Other" ? -1 : 0));
  }, [analysis]);
  const confirmedLabel = (c: Correction) => {
    const e = experienceLabel(c.experience);
    if (!e) return USER_STATUS.find((s) => s[0] === c.status)?.[1];
    return c.experience === "some" && c.practiceRequested ? `${e}, practice requested` : e;
  };

  const renderFinding = (f: SkillFinding, memberIds?: string[]) => {
    const c = corr[f.id]; if (!c) return null;
    const elig = isEligibility(f);
    const legacy = !c.experience;
    const showLevel = !elig && (c.status === "needs_learning" || (c.experience === "some" && c.practiceRequested));
    return (
      <article key={f.id} className={`finding${c.reviewed ? " done" : ""}${c.status === "reject" ? " rejected" : ""}${elig ? " elig" : ""}`} aria-labelledby={`fn-${f.id}`} data-testid={`card-finding-${f.id}`}>
        <header>
          <h3 id={`fn-${f.id}`}>{f.name}</h3>
          {elig && <span className="chip eligchip" data-testid={`text-eligibility-${f.id}`}>Eligibility requirement · not trainable here</span>}
          <span className={`chip imp-${f.importance}`}>{IMP[f.importance]}</span>
          {f.basis && <span className={`chip basis-${f.basis}`} data-testid={`text-basis-${f.id}`}>{f.basis === "explicit" ? "Explicit in posting" : "Inferred by analysis"}</span>}
          <span className="chip">{analysis?.source === "live" ? "AI" : "Prepared"}: {AI_STATUS[f.status]}</span>
          {f.activity === "spc" && !elig && <span className="chip spc">Interactive SPC practice available</span>}
        </header>
        <dl>
          <dt>Job says</dt><dd><blockquote>{f.jobQuote || "Not stated"}</blockquote></dd>
          <dt>Background says</dt><dd>{f.backgroundQuote ? <blockquote>{f.backgroundQuote}</blockquote> : <span className="sub" data-testid={`text-not-stated-${f.id}`}>Not stated</span>}</dd>
          <dt>Rationale</dt><dd>{f.rationale}</dd>
          {f.clarification && <><dt>To clarify</dt><dd>{f.clarification}</dd></>}
        </dl>
        {elig && <p className="sub">Eligibility items (such as authorization, clearance or a degree) are listed separately and never become training modules.</p>}
        <fieldset disabled={c.reviewed}>
          <legend>Your experience with {f.name}</legend>
          {legacy && <p className="sub" data-testid={`text-legacy-status-${f.id}`}>Saved before experience levels existed: currently "{USER_STATUS.find((s) => s[0] === c.status)?.[1]}". Choosing a level below is optional and refines it.</p>}
          <div className="seg seg5">
            {EXPERIENCE.map(([v, l, d]) => (
              <label key={v} className={`opt${c.experience === v ? " sel" : ""}`}>
                <input type="radio" name={`xp-${f.id}`} checked={c.experience === v} onChange={() => setC(f.id, experiencePatch(v, c))} data-testid={`radio-experience-${f.id}-${v}`} />
                <span><strong>{l}</strong><br /><span className="sub">{elig && v === "none" ? "Recorded as unmet; not a learning module" : d}</span></span>
              </label>
            ))}
          </div>
          {c.experience === "some" && !elig && (
            <label className="check practice" data-testid={`label-practice-${f.id}`}>
              <input type="checkbox" checked={!!c.practiceRequested} onChange={(e) => setC(f.id, { practiceRequested: e.target.checked })} data-testid={`checkbox-practice-${f.id}`} />
              <span>I would like practice on this anyway. It stays recorded as experience I have, not as a gap.</span>
            </label>
          )}
          {showLevel && (
            <div className="inline-choice">
              <span className="lbl-inline">Learning level</span>
              {(["beginner", "intermediate"] as Level[]).map((lv) => (
                <label key={lv} className={`pill${c.level === lv ? " sel" : ""}`}>
                  <input type="radio" name={`lv-${f.id}`} checked={c.level === lv} onChange={() => setC(f.id, { level: lv })} data-testid={`radio-level-${f.id}-${lv}`} />
                  {lv === "beginner" ? "Beginner" : "Intermediate"}
                </label>
              ))}
            </div>
          )}
          {(
            <>
              <label htmlFor={`add-${f.id}`}>Explain this correction or add experience (optional; saved only if you save this job)</label>
              <textarea id={`add-${f.id}`} className="small" value={c.addedExperience} onChange={(e) => setC(f.id, { addedExperience: e.target.value })} data-testid={`input-added-${f.id}`} />
              {c.status === "needs_learning" && c.addedExperience.trim() && <p className="sub">If this shows you already have the experience, choose "Some experience" or "Already proficient" so it is not treated as a learning gap.</p>}
            </>
          )}
        </fieldset>
        <div className="row">
          {c.reviewed ? (
            <><span className="ok" data-testid={`text-confirmed-${f.id}`}>Confirmed: {confirmedLabel(c)}{!elig && c.experience === "none" ? " · learner-confirmed learning gap" : ""}</span>
              <button type="button" className="btn alt sm" onClick={() => setC(f.id, { reviewed: false })} data-testid={`button-edit-${f.id}`}>Change</button></>
          ) : (
            <button type="button" className="btn sm" disabled={unreconciled > 0} onClick={() => memberIds ? setCorr(prev => confirmGroup(prev, memberIds, f.id)) : setC(f.id, { reviewed: true })} data-testid={`button-confirm-${f.id}`}>Confirm this {memberIds ? "competency" : "finding"}</button>
          )}
        </div>
      </article>
    );
  };
  const errFieldJob = localErr.job ?? reqErr?.fields?.job;
  const errFieldBg = localErr.background ?? reqErr?.fields?.background;
  const errFieldCover = localErr.coverLetter ?? reqErr?.fields?.coverLetter;
  const retryable = reqErr && (reqErr.status === undefined || reqErr.status === 429 || reqErr.status >= 500);

  return (
    <>
      <div className="shell">
        <div className="slice-head">
          <h1>STEM Industry Skills — SPC Practice Prototype</h1>
          <button type="button" className="btn ghost" onClick={requestStartOver} data-testid="button-start-over">{variant === "saved" ? "Clear editor draft" : "Start over"}</button>
        </div>
        {context}
        <p className="sub">For laboratory STEM PhD researchers: connect honest, transferable lab experience to what a target industry role asks for. It suggests learning needs; it does not measure or certify workplace proficiency.</p>
        <ol className="steps" aria-label="Progress" data-testid="progress">
          {STEPS.map((s, i) => (
            <li key={s} className={i + 1 < step ? "done" : ""} aria-current={i + 1 === step ? "step" : undefined}>
              <span className="n">{i + 1}</span> <span className="lbl">{s}</span>
            </li>
          ))}
        </ol>
        <p className="sr-only" aria-live="polite" data-testid="text-announce">{announce}</p>

        {step === 1 && (
          <section className="card" aria-labelledby="h-1">
            <h2 id="h-1" ref={top} tabIndex={-1}>Step 1. Target job and background</h2>
            <p>Give one job posting you are considering and one honest account of your background. Any field is fine; the analysis looks for evidence, not keywords.</p>
            <p className="note" data-testid="text-import-privacy"><strong>About files and links.</strong> Uploaded files go to this app's server, are held in memory only long enough to extract text, are not stored, and are never sent to the AI. Links are fetched by the server as public pages. Only the text you review below is sent via Replit to OpenAI, and only after you consent. Use sample or de-identified documents; remove names, contact details and confidential employer information.</p>

            <fieldset className="mode">
              <legend>How should this be analyzed?</legend>
              <label className={`opt${mode === "live" ? " sel" : ""}`}>
                <input type="radio" name="mode" checked={mode === "live"} onChange={() => { setMode("live"); setLocalErr({}); }} data-testid="radio-mode-live" />
                <span><strong>Live AI analysis</strong> <span className="tag ai">AI, may be wrong</span><br /><span className="sub">Your text is interpreted by a language model. Review a prioritized selection, then continue with remaining skills when useful.</span></span>
              </label>
              <label className={`opt${mode === "prepared" ? " sel" : ""}`}>
                <input type="radio" name="mode" checked={mode === "prepared"} onChange={() => { setMode("prepared"); setLocalErr({}); }} data-testid="radio-mode-prepared" />
                <span><strong>Prepared sample</strong> <span className="tag">No AI call</span><br /><span className="sub">Only the exact fictional sample below is supported. Nothing is sent to an AI provider.</span></span>
              </label>
            </fieldset>

            {mode === "live" && status.isLoading && <p className="sub" data-testid="status-checking">Checking whether live AI is configured…</p>}
            {mode === "live" && (status.isError || (status.data && !configured)) && (
              <div className="note warn" role="alert" data-testid="text-unconfigured">
                <strong>{status.isError ? "Live AI configuration could not be checked." : "Live AI is not configured on this server."}</strong> {status.isError ? "You may retry analysis, or choose the prepared sample." : "Analysis requests will fail until it is configured."} The app will not switch modes for you.
                <div className="row"><button type="button" className="btn alt" onClick={() => { cancelPending(); clearAnalysis(); setMode("prepared"); loadSample(); }} data-testid="button-use-prepared">Use prepared sample instead</button></div>
              </div>
            )}
            {mode === "live" && configured && (
              <p className="sub" data-testid="text-provider">Configured: {status.data?.provider} · {status.data?.model}. Configuration does not guarantee availability.</p>
            )}

            <div className="row" style={{ marginTop: ".4rem" }}>
              <button type="button" className="btn alt" data-testid="button-load-sample"
                onClick={loadSample}>
                Load fictional sample
              </button>
              <span className="tag">Fictional posting and learner</span>
              <span className="sub">Switches both sources to typed text. Your files, link and cover letter are kept, and the cover letter is excluded.</span>
            </div>

            {staleNotice && <p className="note" role="status" data-testid="text-stale">Your sources changed, so the previous findings and plan were cleared. Analyze again to continue.</p>}

            <form noValidate onSubmit={(e) => { e.preventDefault(); void submit(); }}>
              <SourceInputs src={src} prepared={mode === "prepared"} errJob={errFieldJob} errBg={errFieldBg} errCover={errFieldCover} />
              <SourceSummary active={src.active} excluded={src.excluded} />

              {mode === "live" ? (
                <div className="privacy" data-testid="text-privacy">
                  <p><strong>Before you send.</strong> Live analysis sends only the reviewed text listed above (job, background and any included cover letter) via Replit to OpenAI. File bytes and links are not sent to the AI. Use sample or de-identified text. Do not include confidential employer details, names, contact details or other personal information.</p>
                  <label className="check">
                    <input type="checkbox" checked={consent} onChange={(e) => { setConsent(e.target.checked); setLocalErr((x) => ({ ...x, consent: undefined })); }}
                      aria-invalid={!!localErr.consent} aria-describedby={localErr.consent ? "consent-err" : undefined} data-testid="checkbox-consent" />
                    <span>I understand the reviewed text is sent via Replit to OpenAI for AI analysis, and it contains no confidential or personal information.</span>
                  </label>
                  {localErr.consent && <p className="err" id="consent-err" data-testid="error-consent">{localErr.consent}</p>}
                </div>
              ) : (
                <p className="note" data-testid="text-prepared-mode">Prepared mode: no provider call, and no cover letter. If the text is not the exact fictional sample, it will not be analyzed, and live AI will not be used as a fallback.</p>
              )}
              {localErr.mode && <p className="err" data-testid="error-mode">{localErr.mode}</p>}

              {reqErr && (
                <div className="note warn" role="alert" data-testid="text-request-error">
                  <strong>{reqErr.status === 400 ? "The text could not be analyzed." : reqErr.status === 429 ? "Too many requests." : reqErr.status === 503 ? "Live AI is unavailable right now." : "The analysis did not complete."}</strong>{" "}
                  {reqErr.message} Your text has been kept.{reqErr.status !== 400 && " Nothing was switched to prepared mode."}
                  {retryable && <div className="row"><button type="button" className="btn alt" onClick={() => void submit()} data-testid="button-retry-analysis">Retry</button></div>}
                </div>
              )}

              <div className="row">
                {loading ? (
                  <>
                    <button className="btn" type="button" disabled aria-busy="true" data-testid="button-submit-target"><span className="pulse" aria-hidden="true" /> Analyzing…</button>
                    <button className="btn alt" type="button" onClick={() => { cancelPending(); setAnnounce("Analysis cancelled."); }} data-testid="button-cancel-analysis">Cancel</button>
                  </>
                ) : (
                  <button className="btn" type="submit" disabled={src.importing} data-testid="button-submit-target">{mode === "live" ? "Analyze with AI" : "Load prepared analysis"}</button>
                )}
                {src.importing && !loading && <span className="sub" data-testid="text-wait-import">Waiting for an import to finish.</span>}
                {analysis && !loading && <button type="button" className="btn alt" onClick={() => go(2)} data-testid="button-forward-2">Return to findings</button>}
              </div>
              {loading && (
                <div className="skel" aria-hidden="true"><span /><span /><span /></div>
              )}
            </form>
          </section>
        )}

        {step === 2 && analysis && (
          <section className="card" aria-labelledby="h-2">
            <h2 id="h-2" ref={top} tabIndex={-1}>Step 2. Review and correct findings</h2>
            <p className={`source ${analysis.source}`} data-testid="text-source">
              {analysis.source === "live" ? <>Live AI interpretation ({analysis.model}). It may be wrong; you decide every status below.</> : <>Prepared sample analysis. No AI provider was called.</>}
            </p>
            {analyzedLabels && (
              <p className="sub" data-testid="text-analyzed-sources">Analyzed: job from {analyzedLabels.job.replace(/, reviewed$/, "")}; background from {analyzedLabels.bg.replace(/, reviewed$/, "")}{analyzedLabels.cover ? `; cover letter ${analyzedLabels.cover.replace(/, reviewed$/, "")} (supplemental)` : ""}.</p>
            )}
            <h3>Role summary</h3>
            <p data-testid="text-role-summary">{analysis.roleSummary}</p>
            {analysis.notes.length > 0 && <ul className="sub" data-testid="list-notes">{analysis.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
            <p className="note">Missing information is not a deficit. "Not stated" means the background did not mention it. Your corrections and anything you add below are not sent anywhere while you review. They stay in this tab unless you sign in and explicitly save this job. Once saved, they are part of the reviewed snapshot that is sent to AI <strong>only when you explicitly ask it to generate a plan or a lesson</strong>.</p>
            {(coverNotes.length > 0 || analyzedLabels?.cover) && (
              <CoverLetterReview notes={coverNotes} sent={!!analyzedLabels?.cover} reconciled={reconciled} onReconcile={(i, v) => setReconciled((r) => ({ ...r, [i]: v }))} />
            )}
            {unreconciled > 0 && <p className="note warn" role="status" data-testid="text-reconcile-needed">{unreconciled} cover-letter contradiction{unreconciled > 1 ? "s" : ""} to reconcile before you confirm findings.</p>}
            <p className="progress-line" data-testid="text-reviewed-count">{reviewedCount} of {analysis.skills.length} original evidence-entry decisions confirmed{!reviewScope && ` · ${analysis.skills.length - reviewedCount} still to review`}</p>
            <p className="sub">Choose as many findings as you need to; nothing limits how many you mark as learning needs. A manageable first plan is built later, and the rest stay visible as a backlog.</p>

            {analysis.skills.length === 0 && <p className="note" data-testid="text-no-findings">No skill findings were returned. Edit your sources and analyze again.</p>}
            {!reviewScope && <p><button type="button" className="btn" onClick={() => setReviewScope(createReviewScope(analysis, src.effJob ?? "", corr))} data-testid="button-use-prioritized">Use prioritized review — preserve all existing decisions</button></p>}
            {reviewScope ? <SkillReviewList analysis={analysis} corrections={corr} scope={reviewScope} onScope={setReviewScope} renderFinding={renderFinding} /> : groups.map(([cat, list]) => {
              const done = list.filter((f) => corr[f.id]?.reviewed).length;
              return (
                <details key={cat} className="inv-group" open={done < list.length || undefined} data-testid={`group-category-${cat}`}>
                  <summary>
                    <span className="inv-cat">{cat}</span>
                    <span className="inv-count mono" data-testid={`text-group-count-${cat}`}>{done} reviewed · {list.length - done} unreviewed</span>
                    <span className="inv-bar" aria-hidden="true"><span style={{ transform: `scaleX(${list.length ? done / list.length : 0})` }} /></span>
                  </summary>
                  {list.map((f) => renderFinding(f))}
                </details>
              );
            })}
            <div className="row">
              <button type="button" className="btn alt" onClick={() => go(1)} data-testid="button-back-1">Edit sources</button>
              <button type="button" className="btn" disabled={!plan?.ready} onClick={() => { setPhase("plan"); go(3); }} data-testid="button-generate-plan">Generate learning plan</button>
            </div>
            {!plan?.ready && analysis.skills.length > 0 && <p className="sub" data-testid="text-confirm-needed">{reviewScope ? "Confirm at least one competency to create a plan from reviewed decisions only." : "Confirm every finding, or switch to prioritized review, to generate the plan."}</p>}
            {reviewScope && plan?.ready && <p className="sub">Your plan uses reviewed decisions only. {plan.unreviewedIds.length} source entries are unreviewed, not confirmed deficits. Return to review and save later decisions to add needs without erasing earlier learning.</p>}
          </section>
        )}

        {step === 3 && analysis && plan?.ready && (
          <section className="card" aria-labelledby="h-3">
            <h2 id="h-3" ref={top} tabIndex={-1}>Step 3. {phase === "plan" ? "Your learning plan" : phase === "setup" ? "SPC practice: your experience" : phase === "diagnostic" ? "One-question diagnostic" : routeName(phase)}</h2>

            {phase === "plan" && (
              <div data-testid="panel-plan">
                <p className="note">Built by fixed rules from your confirmed corrections, reusing the objectives the analysis suggested. Required items come first. It is a set of recommendations, not completed courses.</p>
                {reviewScope && <p className="sub" data-testid="text-plan-review-scope">Only reviewed competencies are assessed here; {plan.unreviewedIds.length} source entries remain unreviewed. Deferred items are neither confirmed gaps nor assumed strengths.</p>}
                <h3>Learning priorities</h3>
                {plan.learning.length === 0 ? <p className="sub" data-testid="text-no-learning">No confirmed learning needs.</p> : (
                  <ol className="plan">
                    {plan.learning.map((it) => (
                      <li key={it.id} data-testid={`plan-learning-${it.id}`}>
                        <div className="plan-h"><strong>{it.name}</strong> <span className={`chip imp-${it.importance}`}>{IMP[it.importance]}</span> <span className="chip">{it.level === "beginner" ? "Beginner" : "Intermediate"}</span>{it.voluntary && <span className="chip vol" data-testid={`text-voluntary-${it.id}`}>Voluntary practice · you have some experience</span>}</div>
                        <p><span className="k">Why it matters:</span> {it.relevance}</p>
                        {it.objectives.length > 0 && <><p className="k">Objectives</p><ul>{it.objectives.map((o, i) => <li key={i}>{o}</li>)}</ul></>}
                        {it.nextSteps.length > 0 && <><p className="k">Next steps</p><ul>{it.nextSteps.map((o, i) => <li key={i}>{o}</li>)}</ul></>}
                        {it.addedExperience && <p className="sub">Your note: {it.addedExperience}</p>}
                        {it.offersSpcPractice ? (
                          <div className="row"><button type="button" className="btn" onClick={() => { setPhase("setup"); focusTop(); }} data-testid="button-open-spc">Open interactive SPC practice</button></div>
                        ) : <p className="sub">Recommendation only. No interactive exercise in this prototype.</p>}
                      </li>
                    ))}
                  </ol>
                )}
                {plan.clarification.length > 0 && (<>
                  <h3>To clarify (not counted as gaps)</h3>
                  <ul className="plan-plain">{plan.clarification.map((c) => (
                    <li key={c.id} data-testid={`plan-clarify-${c.id}`}><strong>{c.name}</strong> <span className={`chip imp-${c.importance}`}>{IMP[c.importance]}</span><p>{c.question || "Check whether this is needed and whether your experience covers it."}</p>{c.addedExperience && <p className="sub">Your note: {c.addedExperience}</p>}</li>
                  ))}</ul>
                </>)}
                {plan.strengths.length > 0 && (<>
                  <h3>Transferable strengths</h3>
                  <ul className="plan-plain">{plan.strengths.map((s) => (
                    <li key={s.id} data-testid={`plan-strength-${s.id}`}><strong>{s.name}</strong> <span className={`chip imp-${s.importance}`}>{IMP[s.importance]}</span>{s.proficient && <span className="chip">Already proficient</span>}
                      {s.backgroundQuote && <p className="sub">From your background: "{s.backgroundQuote}"</p>}
                      {s.addedExperience && <p>Your evidence: {s.addedExperience}</p>}
                      {s.optionalSpcChallenge && <div className="row"><button type="button" className="btn alt sm" onClick={() => { setPhase("setup"); focusTop(); }} data-testid="button-optional-spc">Optional: try the SPC practice</button></div>}
                    </li>
                  ))}</ul>
                </>)}
                {plan.eligibility.length > 0 && (<>
                  <h3>Eligibility requirements (not training)</h3>
                  <p className="sub">These are conditions of the role, not skills this app can teach. They are never added as modules.</p>
                  <ul className="plan-plain">{plan.eligibility.map((e) => (
                    <li key={e.id} data-testid={`plan-eligibility-${e.id}`}><strong>{e.name}</strong> <span className={`chip imp-${e.importance}`}>{IMP[e.importance]}</span> <span className="chip eligchip">{e.status === "have_experience" ? "You meet this" : e.status === "needs_learning" ? "Not met" : "To confirm"}</span>{e.jobQuote && <p className="sub">"{e.jobQuote}"</p>}</li>
                  ))}</ul>
                </>)}
                {plan.rejectedIds.length > 0 && <p className="sub" data-testid="text-rejected">{plan.rejectedIds.length} rejected finding{plan.rejectedIds.length > 1 ? "s" : ""} excluded.</p>}
                <div className="row">
                  <button type="button" className="btn alt" onClick={() => go(2)} data-testid="button-back-2">Revise corrections</button>
                  <button type="button" className="btn" onClick={() => go(4)} data-testid="button-to-review">Continue to review</button>
                </div>
              </div>
            )}

            {phase !== "plan" && spcAllowed && (
              <>
                {phase === "setup" && (
                  <form onSubmit={(e) => { e.preventDefault(); if (exp) { if (!route) setRoute(initialRoute(exp)); setPhase("diagnostic"); focusTop(); } }}>
                    <p>Prepared SPC exercise using fictional thin-film data. Feedback is fixed, not AI-generated.</p>
                    <fieldset>
                      <legend>Your experience with SPC (required)</legend>
                      {([["new", "New to this"], ["some", "I have some experience"]] as const).map(([v, l]) => (
                        <label key={v} className={`opt${exp === v ? " sel" : ""}`}>
                          <input type="radio" name="exp" checked={exp === v} data-testid={`radio-exp-${v}`}
                            onChange={() => { if (exp !== v) { setQs(freshQ()); setStarted([]); setExp(v); setRoute(initialRoute(v)); } }} />
                          <span>{l}</span>
                        </label>
                      ))}
                      <p className="sub">This sets your starting route: new goes to the introduction, some experience goes to the challenge. A diagnostic comes first, and you stay in control of the route.</p>
                    </fieldset>
                    {exp && <Selections />}
                    <div className="row">
                      <button type="button" className="btn alt" onClick={() => setPhase("plan")} data-testid="button-back-plan">Back to plan</button>
                      <button type="submit" className="btn" disabled={!exp} data-testid="button-continue-2">Continue to diagnostic</button>
                    </div>
                  </form>
                )}
                {phase !== "setup" && exp && route && (<>
                  <Selections />
                  <p className="tag" style={{ marginTop: ".8rem" }}>Fictional data only</p>
                </>)}
                {phase === "diagnostic" && exp && route && (
                  <>
                    <Quiz {...props(DIAG, "diag")} />
                    {diagDone && rec && (
                      <div data-testid="panel-route">
                        <h3>Choose your route</h3>
                        {rec !== route ? (
                          <p className="note" data-testid="text-route-differs">
                            Your starting route was <strong>{route === "intro" ? "Introduction" : "Challenge"}</strong> based on your stated experience ({exp === "new" ? "new to this" : "some experience"}). The diagnostic suggests <strong>{rec === "intro" ? "Introduction" : "Challenge"}</strong>. Your choice is kept until you accept the suggestion or pick the other route.
                          </p>
                        ) : (
                          <p className="note" data-testid="text-route-same">The diagnostic recommendation matches your starting route: <strong>{rec === "intro" ? "Introduction" : "Challenge"}</strong>.</p>
                        )}
                        <fieldset>
                          <legend>Route</legend>
                          {(["intro", "challenge"] as Route[]).map((r) => (
                            <label key={r} className={`opt${route === r ? " sel" : ""}`}>
                              <input type="radio" name="route" checked={route === r} onChange={() => setRoute(r)} data-testid={`radio-route-${r}`} />
                              <span><strong>{r === "intro" ? "Introduction" : "Challenge"}</strong>{r === rec ? " (recommended)" : ""}<br /><span className="sub">{r === "intro" ? "Learn what a control chart shows and find the signal." : "Separate control limits from engineering specifications."}</span></span>
                            </label>
                          ))}
                        </fieldset>
                        <div className="row">
                          {rec !== route && <button type="button" className="btn alt" onClick={() => setRoute(rec)} data-testid="button-accept-recommendation">Accept recommendation</button>}
                          <button type="button" className="btn" onClick={() => startRoute(route)} data-testid="button-start-route">Start {route === "intro" ? "introduction" : "challenge"}</button>
                        </div>
                      </div>
                    )}
                    <div className="row"><button type="button" className="btn alt" onClick={() => setPhase("setup")} data-testid="button-back-exp">Back to experience</button></div>
                  </>
                )}
                {phase === "intro" && (
                  <>
                    <p>A control chart plots measurements over time against limits established for the process. A point outside the limits warrants investigation. By itself, it does not identify the cause.</p>
                    <p>The limits below are illustrative values from a fictional prior baseline. They are not calculated from these eight readings.</p>
                    <p className="sub">This activity checks only the displayed beyond-limit rule. Points inside the limits alone do not prove process stability.</p>
                    <SpcChart />
                    <Quiz {...props(INTRO_OBS, "introObs")} />
                    {introObsOk && <Quiz {...props(INTRO_ACT, "introAct")} />}
                    {introActOk && <div className="note" data-testid="panel-intro-success">Introduction attempted and completed correctly. Next: try the optional challenge, or go to the review.</div>}
                    <div className="row">
                      {introActOk && <button className="btn alt" onClick={() => openPractice("challenge", ["chal"])} data-testid="button-optional-challenge">Try optional challenge</button>}
                      <button className="btn" onClick={() => go(4)} data-testid="button-to-review">{introActOk ? "Continue to review" : "Review progress"}</button>
                      <button className="btn alt" onClick={() => setPhase("diagnostic")} data-testid="button-back-route">Back to route choice</button>
                    </div>
                  </>
                )}
                {phase === "challenge" && (
                  <>
                    <p>Same fictional measurements and control limits, now with fictional engineering specifications of 94 and 106 nm. Control limits come from process behavior; specifications come from requirements.</p>
                    <SpcChart showSpecs />
                    <Quiz {...props(CHAL, "chal")} />
                    <div className="row">
                      <button className="btn" onClick={() => go(4)} data-testid="button-to-review">{chalOk ? "Continue to review" : "Review progress"}</button>
                      <button className="btn alt" onClick={() => setPhase("diagnostic")} data-testid="button-back-route">Back to route choice</button>
                    </div>
                  </>
                )}
                {phase !== "setup" && <div className="row"><button type="button" className="btn ghost" onClick={() => setPhase("plan")} data-testid="button-plan-from-practice">Back to learning plan</button></div>}
              </>
            )}
            {phase !== "plan" && !spcAllowed && (
              <p className="note" role="status">SPC practice is not part of your corrected plan. <button type="button" className="btn alt sm" onClick={() => setPhase("plan")}>Back to plan</button></p>
            )}
          </section>
        )}

        {step === 4 && analysis && plan?.ready && (
          <section className="card" aria-labelledby="h-4">
            <h2 id="h-4" ref={top} tabIndex={-1}>Step 4. Review</h2>
            <p className="sub" data-testid="text-plan-summary">Plan: {plan.learning.length} learning priorit{plan.learning.length === 1 ? "y" : "ies"}, {plan.clarification.length} to clarify, {plan.strengths.length} transferable strength{plan.strengths.length === 1 ? "" : "s"}. Recommendations only; none are marked complete.</p>
            <h3>Interactive practice attempted</h3>
            {!introTried && !chalTried ? (
              <p data-testid="text-nothing-attempted">No interactive practice was attempted. Nothing is recorded as practiced.</p>
            ) : (
              <>
                <Selections />
                <p data-testid="text-practiced">Practiced recognizing a control-chart signal using fictional data only, for the attempted practice listed below. This is not a measure of workplace competence.</p>
                <p className="sub">Routes started: {started.length ? started.map((r) => (r === "intro" ? "Introduction" : "Challenge")).join(", ") : "none"}.</p>
                <ul>
                  {([
                    ["introObs", INTRO_OBS, "Introduction: find the beyond-limit point"],
                    ["introAct", INTRO_ACT, "Introduction: next action after a signal"],
                    ["chal", CHAL, "Challenge: control limits vs. specifications"],
                  ] as const).map(([k, q, label]) => {
                    const s = qs[k];
                    if (!s.submitted) return null;
                    const o = q.options.find((x) => x.id === s.selected)!;
                    return <li key={k} data-testid={`review-${k}`}><strong>{label}.</strong> {o.correct ? "Latest answer correct." : "Latest answer not correct."} Attempts: {s.attempts}. Feedback shown: {o.feedback}</li>;
                  })}
                </ul>
              </>
            )}
            {diagDone && <p className="sub">Diagnostic feedback shown: {DIAG.options.find((o) => o.id === qs.diag.selected)?.feedback}</p>}
            <div className="row">
              {spcAllowed && exp && introTried && !chalTried && <button className="btn" onClick={() => openPractice("challenge", ["chal"])} data-testid="button-next-challenge">Try the challenge</button>}
              {spcAllowed && exp && chalTried && !introTried && <button className="btn" onClick={() => openPractice("intro", ["introObs", "introAct"])} data-testid="button-next-intro">Try the introduction</button>}
              {spcAllowed && exp && introTried && <button className="btn alt" onClick={() => openPractice("intro", ["introObs", "introAct"])} data-testid="button-retry-intro">Retry introduction</button>}
              {spcAllowed && exp && chalTried && <button className="btn alt" onClick={() => openPractice("challenge", ["chal"])} data-testid="button-retry-challenge">Retry challenge</button>}
              <button className="btn alt" onClick={() => { setPhase("plan"); go(3); }} data-testid="button-back-practice">Back to plan</button>
            </div>
          </section>
        )}

        {accessory}

        <details data-testid="section-about">
          <summary>About and limits</summary>
          <p>Live mode sends your reviewed job, background and any included cover-letter text via Replit to OpenAI. Uploaded files and links are processed by this app's server only to extract text, held transiently, not stored, and not sent to AI as attachments. Every finding has quotes and needs your confirmation. Prepared mode uses one fictional sample and makes no AI call. The guest reviewed-plan preview is assembled locally by fixed rules; the reviewed SPC exercises and feedback are also prepared. Saved personalized plans and modules instead use real AI after you explicitly request generation.</p>
          <p>Ordinary guest work stays in tab memory and clears on reload. If you choose Sign in to save, only the reviewed snapshot is temporarily held in same-tab session storage for up to 30 minutes to survive sign-in; it is then removed. Saving requires a separate confirmation. Signed-in saved jobs store reviewed job/background text, included cover context, corrections, plans, generated lessons and attempts in owner-scoped PostgreSQL. Original files and inactive alternatives are not saved. Delete a saved job to remove its associated learning data. Generated material may be wrong and does not establish workplace competence. External processing follows the services' policies; use sample or de-identified information.</p>
          <p>This is the First Working Slice of the Current State of Generative AI semester project.</p>
          <ul>
            <li><a href="https://itl.nist.gov/div898/handbook/pmc/section1/pmc14.htm" target="_blank" rel="noreferrer">NIST Handbook: How are control charts used? (pmc14)</a></li>
            <li><a href="https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm" target="_blank" rel="noreferrer">NIST Handbook: Control charts (pmc31)</a></li>
          </ul>
        </details>
      </div>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="dlg" data-testid="dialog-start-over">
          <AlertDialogHeader>
            <AlertDialogTitle>{variant === "saved" ? "Clear this editor draft?" : "Clear everything and start over?"}</AlertDialogTitle>
            <AlertDialogDescription>This clears every source, including inactive drafts, uploaded files, extracted text, the job link and the cover letter, plus the analysis, your corrections, the plan and any practice answers.{loading ? " The pending analysis will be cancelled." : ""}{src.importing ? " Imports in progress will be cancelled." : ""} It cannot be undone. Saved jobs are never deleted by this; deleting a saved job is separate.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="btn alt" data-testid="button-keep-working">Keep working</AlertDialogCancel>
            <AlertDialogAction className="btn danger" onClick={startOver} data-testid="button-confirm-start-over">Clear and start over</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
