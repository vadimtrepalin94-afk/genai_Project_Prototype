# JoBridge

JoBridge helps STEM graduates moving into industry see how their experience fits a target job, confirm the gaps and practice what matters. The checkpoint prototype focused on laboratory STEM PhDs; the final pitch broadened the intended audience to STEM graduates.

Final project for ESTM 60244, Generative AI + Algorithmic Systems. Earlier materials refer to the same prototype as *STEM Industry Skills*.

## Final submission

- **[Final product requirements document](prd-final.md)** — audience, workflow, AI role, feature status and evaluation findings.
- **[Implementation and ethics reflection](implementation-ethics.md)** — product decisions, safeguards and what the evidence does and does not show.

### Checkpoint evidence

- **[Written Prototype Revision submission](docs/prototype-revision-submission.md)** — three improvements, anonymized feedback, five cases, repeats, same-input comparison, risk response, limitations and priorities.
- **[AI-use disclosure and final-project addendum](docs/ai-use-disclosure.md)** — actual tools/models, prompt excerpts, human decisions, corrected outputs and verification boundaries.
- **[Validation and version/access record](docs/submission-validation.md)**.
- **[Historical checkpoint demo checklist](docs/demo-video-checklist.md)**.
- Repository: https://github.com/vadimtrepalin94-afk/genai_Project_Prototype .

## Open the prototype

**Public entry:** https://genai-VT-Project.replit.app/

Read-only check on December 3, 2026 returned HTTP 200 without owner sign-in; its analysis-status endpoint reported the configured OpenAI connection, and its delivered JavaScript contained the new review controls. **This is not an end-to-end deployed evaluation or proof of an exact deployed source commit.** Functional evaluation evidence below is development-only. This submission push does not redeploy the application.

**Development-tested path:** https://dc8e9dc8-d50c-46fb-911c-591a8ebcd75f-00-1dsmww861wey2.riker.replit.dev/

This also returned HTTP 200. Development availability/access can depend on the running workspace; it is not a guaranteed permanent reviewer link. In the Replit project, start the configured web/API workflows and open Preview at `/`. A reviewer may try the guest flow without an app account; saving requires their own app sign-in. Human reviewer/signup access to the full saved-learning journey remains unverified.

1. Choose live analysis with consent, or **Prepared sample → Load fictional sample** for deterministic analysis.
2. Paste job/background text or import and review it. Job inputs support public links or PDF/DOCX/TXT; a résumé/CV upload or typed background is sufficient. Cover context is optional and separate.
3. Inspect evidence and correct experience. The first review selects 60% of distinct core skills (cap 10) and 30% of preferred skills (cap 6), rounded up separately. **Review remaining skills** exposes deferred items; full review is not required for an initial plan. Unknown/deferred items are not confirmed deficits.
4. Try the local guest plan/SPC practice, or explicitly **Sign in to save → Save job**. Dashboard jobs retain reviewed corrections, plans and learning progress. Starting a draft does not delete saved jobs.
5. Request a saved AI plan/module if desired. Generation can fail bounded quality checks; retry/error does not imply completion. Keep the prepared SPC option available when relevant. Start over and job deletion have separate confirmations.

## Functional versus simulated

| Capability | Actual implementation |
|---|---|
| Varied job/background analysis | Live Replit AI Integrations / OpenAI `gpt-5.4-mini`; evidence-linked job-first inventory, provisional interpretations and clarification. |
| Personalized saved plans/content | Live `gpt-5.4` authoring/critique, constrained by reviewed corrections. On-demand stable sections, examples, hints and activities. Full live lesson completion remains **Partial** in evaluation. |
| Review, imports and assessment | Deterministic extraction, shortlist, ownership, scope, grading and completion. Short explanations use disclosed keyword criteria, not semantic AI grading. |
| Guest/sample learning | Browser-assembled guest plan; prepared exact-sample analysis and reviewed SPC chart, diagnostic, intro/challenge, feedback and retry. No instrument operation. |
| Sign-in and saved learning | Real managed Clerk and owner-scoped PostgreSQL. Explicit saves; generated attempts persist. No fake account or browser-only durable-save claim. |

PDF/DOCX/TXT: **5 MiB/file**, PDF **20 pages**, extracted text **100,000 characters**, analysis fields **12,000 characters each**. No OCR. Blocked/login/anti-bot/unreadable job links require paste/upload recovery; no barrier bypass. Active reviewed sources are editable; inactive alternatives are not concatenated.

**Privacy:** original files are transient server extraction inputs, not persistent documents or AI attachments. After review/consent, active text and included cover context go via Replit to OpenAI. Explicit authenticated saving retains reviewed text, corrections, plans, content versions and attempts; confirmed job deletion removes associated learning. Ordinary guest work is tab-only except an opt-in, expiring, account-bound sign-in handoff. Use sample/de-identified information. See [risk/storage details](docs/prototype-revision-submission.md#concrete-risk-response-false-learning-deficits).

## Test Results

**Latest shortlist-source evidence:** [December 3 revision](docs/skill-review-usability-revision.md), **107 local checks**, type checks/build, synthetic guest Chromium, actual PostgreSQL round trips and one real optical API regression passed. The 51-entry synthetic fixture became **34 competencies: 15 initial / 19 deferred**; it is not the owner's unsupplied exact case. Current signed-in browser resume was **Not run**; earlier auth results do not prove the new controls.

**Five-case reliability retest:** **T1 Pass · T2 Partial · T3 Pass · T4 Pass · T5 Pass**. [Actual methods, outcomes and evidence](docs/reliability-retest-results.md). Three live optical runs gave 7/8/7 findings, with one confirmed plan. Seeded browser completion/save/resume passed but is not a complete live-authored course. These older five cases were not all rerun on the shortlist source.

**History retained:** [initial December 1 failures](docs/assignment-evaluation-2026-12-01.md), [exact original baseline/early revisions](docs/revision-evidence.md), [imports](docs/input-revision-evidence.md), [personal learning](docs/personal-learning-revision.md), [job-first/progressive training](docs/requirement-training-revision.md), [feedback decisions](docs/peer-feedback-decisions.md), and [original user-reported manual tests](docs/first-working-slice-tests.md). No historical failure was replaced by a later success.

## Known Limitations

1. **AI/content reliability:** output varies, citations can be misinterpreted and bounded generation can fail. Live T2 completion remains Partial; independent expert review and learning-effectiveness evidence are absent. Shortlist grouping is conservative, not general semantic equivalence.
2. **Educational scope:** neither generated lessons nor prepared SPC certify competence, industry readiness or hands-on experience. Keyword grading and model critique can miss misunderstanding. No employer procedures, hiring/ATS score or guarantee.
3. **Access/import/usability boundaries:** no OCR or universal job-site import; saving needs an account and has no offline merge. Human signup, current signed-in shortlist resume, broader beginner/accessibility and physical-device testing remain pending. A public HTTP 200 does not verify every deployed feature.

## Demo Video

[Watch the final JoBridge demo (MP4, 6:03) on Google Drive](https://drive.google.com/file/d/1-AE-X8w2dbyidopf4HgWsMTkW-qiMifZ/view?usp=drivesdk). The recording shows the JoBridge-branded development preview; the public deployment may look different.

For the final Canvas assignment, submit the repository URL and upload the same MP4 directly. The [checkpoint demo](https://drive.google.com/file/d/1yNiEcu_R-PCxoFfrFOkW1myS7K2sHXWd/view?usp=sharing) is retained for reference.

## Development setup and checks

Stack: pnpm workspace, React/Vite/TypeScript, Express, managed Clerk, PostgreSQL/Drizzle and managed OpenAI. Runtime configuration belongs in workspace secrets, never Git.

```sh
pnpm install
PORT=8080 pnpm --filter @workspace/api-server run dev
# Separate terminal / managed workflow:
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice run dev
```

Prefer the configured Replit workflows `artifacts/api-server: API Server` and `artifacts/spc-learning-slice: web`, which supply their managed ports; the workspace proxy routes `/api` and `/`. The terminal examples assume equivalent routing. A fresh environment needs supported auth, database and AI configuration; cloned source alone does not include those services or private records.

```sh
pnpm run typecheck
pnpm --filter @workspace/spc-learning-slice test
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice build
```

These checks do not publish and do not run the expensive live-AI evaluation suite.

## Learning references

Prepared fictional SPC readings (nm): 100, 101, 99, 100, 102, 101, 105, 100. Supplied historical center/limits: 100 / 97–103 nm, not estimated from these eight points; specification bounds 94–106 nm are separate.

Original concise explanations draw on [NIST process control](https://itl.nist.gov/div898/handbook/pmc/section1/pmc14.htm) and [NIST control charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm). The content audit links its additional NIST references and arithmetic evidence.
