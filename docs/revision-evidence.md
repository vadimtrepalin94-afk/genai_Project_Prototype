# Revision evidence — live analysis, corrections, and navigation

> **Historical stage record.** Preserve these results and limitations as observed then. For the current Prototype Revision, later saved learning, shortlist behavior and submission status, start with the [written submission](prototype-revision-submission.md). Earlier “not pushed/published” statements are time-bound, not current Git status.

## Preserved pre-change baseline

This entry was persisted **before altering existing functionality**.

- Baseline commit: `783aff47e44f5937606659f1f3367897806bc819`.
- Method actually performed: Node.js execution of the existing `analyze()` function in `artifacts/spc-learning-slice/src/lib/spc.ts`. Interactive browser testing was unavailable.
- Expected current result: rejection as unsupported.
- Actual function output: `{"status":"unsupported"}`.
- Interpretation: **successful reproduction of the limitation**, not successful delivery of the intended product value of analyzing varied jobs and backgrounds.
- Screenshot: none captured.
- Input retention and staying on Step 1 were **source observations only**, not browser-verified.
- Existing UI text inspected in source, **not observed in a browser**:

> Unsupported content. This prototype has no live AI and cannot analyze text other than the two fictional samples. Your input has been kept, not interpreted.

### Exact job input

```text
Fictional role: Optical Instrumentation Engineer at Example Photonics. Develop automated instrument-control routines in Python, acquire and analyze optical measurements, use statistical process control to monitor measurement repeatability, and document calibration and troubleshooting procedures. Familiarity with spectroscopic ellipsometry is preferred.
```

### Exact background input

```text
Final-year chemistry PhD researching optical materials. I have hands-on spectroscopy, experimental design, optical alignment, and data analysis experience. I use Python to plot and fit data, but have not used it to control instruments. I have no formal statistical process control training. I have not stated whether I have experience with spectroscopic ellipsometry.
```

These strings must be reused verbatim for post-change evaluation.

## Evaluation criteria defined before execution

All scenarios below are fictional/de-identified. Results will identify whether they came from a live API, deterministic logic, or browser interactions. A supplied success criterion is not an observed pass.

| Case | Success criteria defined before execution | Planned method |
| --- | --- | --- |
| Optical instrumentation baseline | Accept the exact non-sample inputs above. Ground Python instrument-control and SPC potential needs in explicit statements. Recognize spectroscopy/data analysis. Ellipsometry is preferred and unknown, not a confirmed deficit. Three live repetitions if available; compare substantive differences. | Live API plus correction/plan logic |
| Semiconductor/SPC | Recognize explicit SPC learning need and transferable lab analysis. Supply sensible beginner steps and an optional implemented SPC activity. | Live API plus plan logic |
| Ambiguous transferable experience | Recognize relevant transferable work without equating it to manufacturing proficiency; omitted skills remain unknown and require clarification. | Live API plus plan logic |
| Empty/invalid input | Reject empty fields and obvious gibberish with helpful errors; no fabricated analysis. Also preserve input and expose retry on provider failure. | API/logic; UI only if browser available |
| Corrected omitted experience | A skill absent from the background starts as unknown. Adding experience and marking it as existing must remove it from learning-gap tasks; rejected inferences must not survive into the plan. | Live API plus deterministic correction/plan logic |

## Results

### Method, version and retained artifacts

Evaluation was executed against the **development API** and local planning functions, from uncommitted revision work based on `783aff47e44f5937606659f1f3367897806bc819`. Timestamps are retained in the JSON evidence. No commit, push or publish was performed for this revision. Managed OpenAI configuration and actual successful provider responses were verified; no secret values were read or recorded. No account balance, future availability, or pricing entitlement is inferred.

- [Exact inputs, predeclared criteria and full initial API responses](evidence/live-analysis.json) — includes all three optical requests; initial failures are retained.
- [Additional semiconductor/ambiguous rechecks](evidence/live-rechecks.json) — these supplement, not replace, initial results.
- [Executed corrected plans and assertion outcomes](evidence/corrected-plans.json) — includes before/after plan structures, added experience and rejected findings.
- [Reusable fictional case definitions](evaluation-cases.json).
- `node scripts/evaluate-skill-analysis.mjs` makes real provider calls; it is **not** part of the ordinary test command. It initially made three optical requests and four other distinct cases, plus gibberish and consent checks.
- `node scripts/evaluate-corrected-plans.mjs` replays saved responses through the actual deterministic plan helper. Its nonzero exit reflects retained historical failures, not an all-pass claim. It does not call AI.

### Five distinct evaluation cases

Success criteria were recorded above and in the fixtures before execution. “Pass” on a recheck is not a statement that every attempt passed.

| Test | Input or action | What happened | Pass, partial, or fail | Next step |
| --- | --- | --- | --- | --- |
| Optical instrumentation, exact baseline | Submit the exact job/background above through live API three times total; review returned quotations and execute correction/plan logic | Requests 1 and 2 returned 200 live analyses: Python instrument control and SPC were potential gaps; optical measurements/spectroscopy/data analysis were transferable; ellipsometry was preferred and unknown. Request 3 returned 502 `AI_FAILED`, with no prepared substitution. Changing Python to existing experience moved it out of learning priorities and into strengths, with the added note. | Partial | Human review of suggestions and continued reliability evaluation; do not describe this as three successful runs. |
| Semiconductor/SPC | Fictional thin-film process role; materials PhD with Python/data analysis, deposition experience, no formal SPC | Initial request returned 502. Recheck returned 200 with SPC potential need, Python/thin-film/communication strengths, deposition preferred and transferable, and investigation experience unknown. Plan logic produced objectives/steps and optional SPC practice. | Pass on recheck; initial Fail retained | Human review of relevance; distinguish lab deposition from manufacturing competence. |
| Ambiguous transferable experience | Fictional lab data scientist; learner used a shared pipeline but authorship/deployment unstated | Initial live output made scripting and deployment unknown, but described pipeline exposure as transferable toward validation. It explicitly did not prove validation responsibility; the stricter ambiguity assertion failed. Next request returned 502. After uncertainty/citation safeguards were refined, the final request returned 200: scripting, pipeline validation and preferred production deployment unknown; uncertainty communication and collaboration transferable. No SPC offered. | Pass on final recheck; earlier Partial/Fail retained | Human usability/expert review of whether uncertainty wording is understood. |
| Empty/invalid input and recovery | Empty strings, repeated `asdf`, missing consent; mocked provider error in real React DOM | API returned 400 with field-specific guidance for empty/gibberish and `CONSENT_REQUIRED` for missing consent. No analysis/plan was fabricated. DOM tests verified no request for empty fields and a 502 message/retry with exact text retained. DOM provider failure was mocked, not an actual provider-failure browser test. | Pass | Real browser/network-failure walkthrough remains pending. |
| Risk: omitted experience corrected | Fictional analytical development role; HPLC experience not described; add “I developed and validated HPLC methods during a collaborative project” and choose existing experience | Live API returned both HPLC development and validation as unknown, not deficits. Actual plan helper kept them in clarification. A synthetic review first marked them needs learning, then corrected both to existing experience: learning tasks disappeared and the added evidence appeared in strengths. Rejecting a finding excluded it from all three plan lists. No SPC was forced. | Pass | Human-check correction discoverability and understanding. |

### Exact-baseline before/after interpretation and variation

**Before:** the actual prepared-only `analyze()` function returned unsupported. This reproduced the old product limitation but did not deliver useful analysis. Retention/navigation were source observations only.

**After:** two of three live API requests accepted the exact non-sample inputs and delivered evidence-linked findings meeting the content criteria. Both successful responses consistently identified:

1. Python plotting/fitting is relevant, but not the instrument-control experience expressly denied in the background.
2. No formal SPC training is a potential learning need, not proof of no informal experience.
3. Existing optical/spectroscopy/data-analysis experience is relevant and transferable.
4. Ellipsometry is **preferred and unknown**, not a confirmed gap.
5. Calibration/troubleshooting documentation experience needs clarification.

Material variation: names and quote lengths differed (one response cited whole role sentences); objectives and practical step wording varied. Core skill statuses and required/preferred distinctions agreed in the two successful responses. The third produced no usable findings because it returned 502. It cannot be counted as agreement or a pass.

Citation/uncertainty handling was hardened afterwards using other cases: only continuous original-source excerpts are displayed; harmless punctuation/case differences can be matched back to the original text. Unverifiable job findings are excluded with a note; unverifiable background evidence becomes unknown. Missing learning content or wholly invalid output still fails safely. These are validation rules, not a prepared live-response fallback. The exact optical input was **not run again beyond the requested three total attempts**, so no claim is made that the final hardening eliminates its observed failure.

**Overall:** the product can now deliver the intended analysis/learning-plan value on varied inputs, but the initial live evaluation was not uniformly successful. Server/provider/schema/grounding failures remain possible and recoverable. Do not turn the results into a reliability percentage or proficiency score.

### Regression checks and failures actually observed

| Test | Input or action | What happened | Pass, partial, or fail |
| --- | --- | --- | --- |
| Prepared SPC regression | Original `node --test artifacts/spc-learning-slice/tests/logic.test.mjs` | 7 passed, 0 failed. Original measurements, supplied limits, answer-specific feedback, experience route and recommendations retained. The old prepared-only `analyze()` is not the live API. | Pass |
| React state/DOM integration | Vitest/jsdom, real `SpcSlice`, mocked API | 7 passed: finding review/correction, intro wrong-answer retry and optional challenge, protected restart, edit invalidation, no forced SPC, provider-error retention/retry, late response after reset, and empty fields (some grouped). | Pass |
| Safety/planning unit cases | Vitest, actual server grounding and plan functions | 5 passed: omissions, fabricated quotes, original-excerpt recovery, authoritative corrections/levels/priorities/rejection, and invalid input. | Pass |
| Type checks | `pnpm run typecheck` | All configured library/artifact/script checks passed. | Pass |
| API and frontend builds | API managed workflow; frontend Vite production build | API built and started. Bare frontend build initially failed because PORT was not set; `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice build` succeeded. No publish occurred. | Pass after run-environment correction |
| Navigation defect found during revision | Initial DOM integration run | 4 tests failed because analysis success used a stale render's reachability check and stayed at Step 1. Fixed the transition; subsequent 7 DOM tests passed. This was not a browser observation. | Initial Fail; fixed and rechecked Pass |
| Live reliability/ambiguity failures | Initial/recheck API calls and evidence replay | Initial optical #3 and semiconductor #1, plus ambiguous #2 returned 502; ambiguity assertion failed on initial ambiguous output. Preserved in raw evidence and replay output. Later semiconductor/ambiguous rechecks passed; optical remains 2/3 successful. | Partial |

Repository hygiene check: `git diff --check` reported extra blank lines at EOF in generated API files. This is a generated-formatting warning, not a type/build/test failure; it was not used as an all-clear check.

### Static screenshots and unexecuted coverage

- [Desktop Step 1, 1280×950](evidence/desktop-step1.jpg).
- [Mobile Step 1, 390×844 full-page](evidence/mobile-step1.jpg).
- Initial page showed readable fields, mode labels, Start over and disclosure; mobile full-page capture also showed consent and submit controls without obvious horizontal overflow.
- These are **after-revision static browser captures**, not baseline screenshots and not interactive browser tests. No browser interaction interface was available to complete the requested flows here.
- Full live browser walkthrough, real-device mobile interaction, reload/back-button walkthrough, assistive-technology testing and new human usability testing: **Not run / pending**.
- The successful DOM exercise tests do not independently establish chart visual rendering during an interactive session. The chart source/data and existing rule tests were retained.

### Access and submission status

- Existing public deployment: https://genai-VT-Project.replit.app — deployment metadata reports public/successful and an unauthenticated HTTP request returned 200. It remains the **earlier published slice**, not this revision.
- Current development preview: https://dc8e9dc8-d50c-46fb-911c-591a8ebcd75f-00-1dsmww861wey2.riker.replit.dev/ — returned 200 from the workspace; current static captures used the managed preview.
- Access by a separate reviewer without the owner's account has **not** been verified. A 200 or a screenshot is not a completed reviewer-access walkthrough.
- No GitHub push or publication was performed. This revision must not be represented as already available at the published URL.

## Human evaluation and demo

- Demo video: **pending**.
- New human usability testing of this revision: **pending**.
- Earlier user-reported First Working Slice tests remain documented separately in the README.
