# STEM Industry Skills — SPC Practice Prototype

A focused educational web prototype helping final-year laboratory STEM PhD students compare a target job with their background, correct AI suggestions, create a learning plan, and optionally practice SPC using fictional data.

**Working title only.** Created for the *Current State of Generative AI* semester project, **First Working Slice**. Not a certification or an assessment of workplace competence.

Repository: https://github.com/vadimtrepalin94-afk/genai_Project_Prototype .

- **Existing published prototype:** https://genai-VT-Project.replit.app — returned HTTP 200 during this revision. It is the earlier published slice, **not this unpublished live-AI revision**. No push or publish was performed for this revision.
- **Current revision:** open the Replit web preview at `/`. The development preview returned HTTP 200; it is not a durable submission link, and independent reviewer access has not been verified.
- [Revision evidence: exact baseline, five evaluation cases, outcomes and failures](docs/revision-evidence.md)
- [Anonymized peer feedback decisions, correction-risk safeguard, draft AI-use disclosure and pending human work](docs/peer-feedback-decisions.md)

## Open and use

1. Open the Replit web preview. Choose **Live AI analysis**, paste a meaningful job and background, read the privacy statement, and consent before submitting. Use fictional or de-identified text, not confidential or personal information.
2. Review the quoted evidence for each finding. Choose **Needs learning**, **I have experience**, **Unsure**, or **Reject this finding**; add experience and choose a level where appropriate. Confirm every finding.
3. Generate a prioritized plan. Unknowns remain questions, experience becomes strengths, and rejected items are excluded. If relevant, open the prepared SPC activity, answer the diagnostic, and choose introduction or challenge. Other skills offer recommendations only.
4. Review actual practice and feedback. Back/edit preserves appropriate work; changing source text clears stale findings, plan and exercises. **Start over** is visible throughout and asks before clearing entered work.

For a no-provider demonstration, choose **Prepared sample** and **Load fictional sample**. Only this mode requires the exact sample. It never silently falls back to live AI, and live failures never silently fall back to prepared output. Errors retain input and offer recovery. Reloading clears progress.

For developers: run `pnpm install` once; start both configured workflows, `artifacts/api-server: API Server` and `artifacts/spc-learning-slice: web`. The managed proxy routes `/api` to Express and `/` to Vite. Check types with `pnpm run typecheck`; run the 19 local checks with `pnpm --filter @workspace/spc-learning-slice test`. Build the frontend outside a managed workflow with `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice build`. This is a build, not publishing.

Live mode uses a Replit-managed OpenAI connection (`gpt-5.4-mini`), configured for this workspace and verified by successful API requests. Required server environment variable names are `AI_INTEGRATIONS_OPENAI_BASE_URL` and `AI_INTEGRATIONS_OPENAI_API_KEY`; never place their values in Git or client code. Configuration does not guarantee future provider availability or available account credits. No credits were purchased and no plan was upgraded. Live evaluation scripts make real provider calls and are **not** part of the ordinary test command.

## Functional versus simulated

- **Live AI:** the Express server sends the two consented text fields via Replit to OpenAI. It interprets varied job/background text into role requirements, relevant experience, potential learning needs and unknowns, with required/preferred labels and suggested objectives/steps. Schema and citation checks reject or exclude ungrounded output. Missing/ambiguous evidence is not proof of missing competence.
- **Functional local rules:** every finding must be confirmed or corrected. The final plan is built deterministically from those choices, prioritizing required items and honoring level, existing experience, uncertainty and rejection. New correction notes stay in tab memory; they are not sent in another model call.
- **Prepared / simulated:** the explicit sample mode uses prepared findings. The SPC chart, data, diagnostic, question evaluation, feedback and adaptive route recommendations are deterministic. No instrument is controlled or simulated. Only actual exercise attempts appear in the review.
- **Future intended AI role:** more reliable contextual recommendations and feedback across varied roles, subject to expert and human usability evaluation; broader interactive courses are not implemented.
- **Not included:** accounts, payments, database, permanent learner profiles, job-board integrations, scores, certifications or employment guarantees.

### Privacy and safety

Live input is sent externally for AI processing after consent. The app does not save learner text or progress to a database, browser storage or application logs; progress resets on reload. External services' data handling is governed by their policies, so do not submit confidential or identifying information. The development server has a small per-process request/concurrency limit, not a durable production abuse-control system.

**Concrete safeguard:** an omitted skill starts as unknown, not a confirmed gap. User confirmation of existing experience removes it from learning tasks, and rejecting an inference excludes it. See the executed [HPLC correction evidence](docs/evidence/corrected-plans.json). A genuine quote can still be interpreted incorrectly, so human review remains essential.

## Known Limitations

1. **Provisional AI / limited prepared mode:** live outputs vary and may be wrong or fail validation; sample mode still supports only its exact prepared inputs. The three optical trials included one 502 failure. Suggestions need review, not blind reliance.
2. **One educational topic / no practical certification:** only a displayed SPC beyond-limit rule and its distinction from specifications are practiced. This does not establish process stability, diagnose a fault, certify skills, or demonstrate manufacturing competence.
3. **No saved progress:** everything is held in memory and cleared after reload or restart.

## Educational data and references

Fictional film thickness readings (nm), observations 1–8: **100, 101, 99, 100, 102, 101, 105, 100**.

Supplied historical center line: **100 nm**; lower / upper control limits: **97 / 103 nm**. These illustrative limits come from a fictional prior baseline, not the eight readings. Challenge specification bounds are **94 / 106 nm**, representing fictional engineering requirements rather than process behavior.

Explanations are original concise teaching text. Background reading:

- [NIST: Process control](https://itl.nist.gov/div898/handbook/pmc/section1/pmc14.htm)
- [NIST: Control charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm)

## Test Results

### Current revision checks (Agent-run, not human usability)

| Test | Input or action | What happened | Pass, partial, or fail |
| --- | --- | --- | --- |
| Existing prepared SPC rules | Run original Node suite | 7 tests passed, including educational values, introductory/challenge choices and answer-specific feedback. | Pass |
| React DOM and safety safeguards | Run Vitest with jsdom and mocked API responses | 12 tests passed: corrected plan, actual component navigation, intro incorrect-answer retry and challenge, protected restart, stale-result handling, no-SPC plan, provider-error recovery and grounding rules. These are **not browser tests**. | Pass |
| TypeScript | `pnpm run typecheck` | Shared libraries, frontend, API, sandbox and scripts passed. | Pass |
| Production build (not publish) | Frontend build with documented PORT/BASE_PATH; API workflow build | Both built. An earlier bare frontend build failed because PORT was absent; supplying the required run environment succeeded without changing configuration. | Pass |
| Five distinct live/logic evaluation cases | Execute fictional fixtures and corrected-plan function | Optical: 2 successful analyses out of 3 requests; 1 safe 502. Semiconductor and ambiguous cases initially failed checks; later rechecks passed. Empty/invalid and omitted-experience correction passed. All historical failures are retained, not overwritten. | Partial |
| Static responsive preview | Capture initial page at 1280×950 and 390×844 (mobile full-page) | Readable initial layout, labels, consent and Start over were visible. No interaction or complete mobile walkthrough was performed in these captures. | Pass |
| Human usability and demo video | Evaluate this revision with people; record submission video | **Pending / Not run.** Earlier user tests below are not a substitute. | Not run |

Detailed predeclared criteria, actual observations, next steps, raw API responses, before/after baseline comparison and screenshot links: [revision evidence](docs/revision-evidence.md). The evidence replay intentionally reports historical failures; do not present it as an all-pass suite.

### Earlier user-reported manual tests

The user reported completing these manual tests on **October 16–17, 2026 (America/New_York)** on the earlier slice. Replit Agent documented the results but did **not** independently perform these manual tests. Results below reflect only the actions and outcomes the user reported; they do not establish human usability of this revision.

| Test | Input or action | What happened | Pass, partial, or fail |
| --- | --- | --- | --- |
| Typical case: introductory flow, incorrect-answer recovery, and restart | Complete the introductory flow and all four questions; deliberately select an incorrect answer, retry and correct it; select Restart | The user completed the flow and all four questions. The incorrect answer produced incorrect-answer feedback and a retry, and the user corrected it successfully. No crash occurred. Restart cleared all inputs and started over. | Pass |
| Challenge case: existing SPC experience | Select existing SPC experience and use the harder exercise | The user reported that the app adjusted the experience level and provided a harder exercise, and reported “Test 2 passed.” | Pass |
| Invalid/empty case: both fields empty | Submit with both fields empty, then fill them | The user reported a warning that both fields were empty and could continue by filling them. Exact warning text was not recorded. This does not establish that a complete post-validation learning flow was retested. | Pass |

### Previously recorded automated checks

These historical checks were recorded on **2026-10-17**. The original seven-test rule suite was rerun for the current revision (see below); its `analyze()` remains the prepared-only function and does not test the live endpoint.

| Test | Input or action | What happened | Pass, partial, or fail |
| --- | --- | --- | --- |
| Beginner route rules | Sample validation, beginner initial route, introductory recommendation, correct point and next-action answers | Deterministic rule checks passed; no automated browser completion through review was run. | Pass |
| Challenge route rules | Experienced initial route, correct diagnostic, challenge answer; wrong diagnostic also checked | Experience selects challenge; diagnostic recommendation is separately calculated; correct challenge answer accepted. | Pass |
| Empty-field validation rules | Empty/whitespace fields, one empty field, then valid sample | Field-specific recovery messages returned; valid sample accepted. | Pass |
| Unsupported input | Change either sample; also try harmless outer whitespace | Changed content rejected as unsupported; trimmed sample accepted. | Pass |
| Educational data and rule | Compare supplied readings, limits, specification bounds, beyond-limit result | Exact values match; only observation 7 signals; 105 nm remains inside specifications; points exactly on limits do not signal. | Pass |
| Prepared feedback | Evaluate all question options and diagnostic branches | Each question has one correct answer and distinct feedback for every option; diagnostic branches match requirements. | Pass |
| Automated logic suite | `node --test artifacts/spc-learning-slice/tests/logic.test.mjs` (Node 24) | 7 tests passed, 0 failed. These are rule checks, not end-to-end browser tests. | Pass |
| TypeScript check | `pnpm --filter @workspace/spc-learning-slice typecheck` | Exited successfully with no TypeScript errors. | Pass |

### Previously recorded Agent preview inspection and remaining coverage

| Test | Input or action | What happened | Pass, partial, or fail |
| --- | --- | --- | --- |
| Initial desktop preview | Open root page during the initial build | Replit Agent observed Step 1, progress, disclosure, sample button and labeled textareas rendered. An initial missing-icon 404 was observed; an embedded favicon was subsequently added. | Pass |
| Additional browser coverage | Back-navigation, unsupported-skill recovery, reload clearing, and mobile walkthrough | **Not run** by Replit Agent and not covered by the supplied user-reported results. Practice-chart rendering was not separately verified or specifically reported. | Not run |

No automated end-to-end suite or code review was run for the first build. The user-reported manual results above add coverage for the reported introductory flow, incorrect-answer feedback and retry, restart, harder exercise, and empty-field recovery; they do not imply that every route or edge case has been independently verified.
