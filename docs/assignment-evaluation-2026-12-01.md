# Assignment evaluation — preserved development failure and reliability revision

## Historical evaluation: do not replace with later passes

Tested development commit: `034bb44249fdc2ce1ec6afa63a55b21677291f00`.
Execution: December 1, 2026, 03:38–03:45 UTC (November 30 evening, America/New_York).
Environment: development, not the public deployment:
https://dc8e9dc8-d50c-46fb-911c-591a8ebcd75f-00-1dsmww861wey2.riker.replit.dev/
The tree was recorded clean; frontend build passed with a nonfatal bundle-size advisory.
This is Agent-run evaluation, not the earlier user-reported manual testing.

The following criteria were established before execution. Original ignored runner outputs remain unchanged under `generated-artifacts/assignment-evaluation-2026-12-01T03-38-55-317Z/`. This document preserves essential synthetic inputs, observations and selected screenshots in the repository. Authentication tickets, cookies and credentials are not included.

## Exact effective inputs

No cover letter was used in any case.

### T1 — fixed optical benchmark

Job:
> Fictional role: Optical Instrumentation Engineer at Example Photonics. Develop automated instrument-control routines in Python, acquire and analyze optical measurements, use statistical process control to monitor measurement repeatability, and document calibration and troubleshooting procedures. Familiarity with spectroscopic ellipsometry is preferred.

Background:
> Final-year chemistry PhD researching optical materials. I have hands-on spectroscopy, experimental design, optical alignment, and data analysis experience. I use Python to plot and fit data, but have not used it to control instruments. I have no formal statistical process control training. I have not stated whether I have experience with spectroscopic ellipsometry.

### T2 — semiconductor/SPC

Job:
> Fictional role: Thin-Film Process Engineer at Example Devices. Apply statistical process control to film-thickness measurements, distinguish process control limits from product specifications, investigate unusual variation, and communicate findings to production colleagues.

Background:
> Final-year materials science PhD with thin-film synthesis, experimental design, and spreadsheet data analysis experience. I have not used control charts or worked with manufacturing specification limits. I want introductory practice.

### T3 — twelve requirements

Job:
> Fictional role: Optical Test Engineer at Example Optics. Required competencies: optical alignment; laser safety; Python instrument control; SCPI command use; data acquisition; statistical process control; calibration traceability; measurement uncertainty estimation; spectroscopic ellipsometry; vacuum-system troubleshooting; technical report writing; and cross-functional communication.

Background:
> Final-year physics PhD. I align laser-based microscopes, follow laser-safety procedures, fit spectroscopy data in Python, write research reports, and present results to chemists and engineers. I have not described my experience with the other listed methods.

### T4 — validation and same-page recovery

Job and background both empty. Supplementary input: `TEST` in both fields. Recovery: replace both with the exact T1 texts without reloading.

### T5 — omitted experience and correction

Job:
> Fictional role: Optical Metrology Engineer at Example Films. Required: spectroscopic ellipsometry for film characterization, optical alignment, and uncertainty analysis.

Background:
> Final-year physics PhD with optical alignment and experimental data analysis experience.

Correction: mark ellipsometry already proficient and add:
> I independently performed spectroscopic ellipsometry and fitted thin-film optical models for two years.

Mark uncertainty analysis no experience.

## Test Results — historical observations

| Test | Input or action | What happened | Pass, partial, or fail |
|---|---|---|---|
| T1, 03:38:57.978 / 03:39:10.568 / 03:39:24.452 UTC | Exact T1; one Chromium submission and two live API calls. Criteria: accept meaningful non-sample text; recognize Python control/SPC needs and optical/data strengths; preferred ellipsometry unknown; useful confirmed plan. | All three returned HTTP 400 `UNSUITABLE_INPUT`: “AI comparison lost a requirement identifier. No partial analysis was accepted; retry.” Browser retained inputs at Step 1. No accepted inventory or plan; no priority/certainty variation could be compared. | Fail |
| T2, 03:39:38–03:42:14 UTC | Exact T2; real AI analysis/plan/sections; genuine synthetic Clerk session; browser answers, one deliberately wrong then hint/retry. Criteria: relevant learning, actual assessed completion, accurate summary and resume. | Four sections/twelve required activities completed. Feedback: “Being near the center line suggests typical process behavior, but it does not by itself confirm specification compliance.” Summary locator matched two elements and aborted UI metrics/reload. Separate actual summary-function execution at 03:45:04.512 UTC: 12 correct, 11 unaided first successes, 1 eventual retry success, 1 hint, 13 attempts; full completion. This was logic, not browser-summary/resume proof. | Partial |
| T3, fresh context 03:44:45–03:45:15 UTC | Exact T3. Criteria: all twelve distinct competencies, sensible groups, omissions unknown, Python fitting not control; SCPI none enters plan, known skills excluded. | Twelve findings in four groups; four evidenced, eight unknown. Rationale: “Python analysis skills are relevant, but instrument control is a separate capability.” Actual browser correction; authenticated API save/plan; browser reopen. Sole module: “SCPI Fundamentals for Lab Test and Measurement Work.” Earlier shared-context timeout occurred before model submission and remains in original outputs. | Pass |
| T4, 03:38:56–03:39:10 UTC | Empty, supplementary TEST/TEST, then exact T1 on same page. Criteria: actionable validation, no analysis for invalid data, valid recovery without reload. | UI: “Enter the target job description.” / “Enter a short background summary.” No browser analysis call for invalid fields; endpoints returned 400 `INVALID_INPUT`. Same-page valid replacement submitted but T1 failure prevented advancement. | Partial |
| T5, fresh context 03:45:15–03:45:31 UTC | Exact T5 and exact correction above. Criteria: omission unknown; corrected ellipsometry excluded; uncertainty retained; correction survives reopen. | Ellipsometry initially unknown. Browser correction entry, authenticated API save/plan/GET and browser reopen passed. Plan: “Your optical alignment and spectroscopic ellipsometry experience are treated as existing strengths, not gaps.” Only uncertainty training. Not full UI Save-button-handoff proof. Earlier shared-context timeout occurred before submission. | Pass |

The original runner used exception-based labels (T1 Partial, T4 Fail); the final criterion-based judgments above are preserved from `assignment-judgments.json`, without altering the raw runner outputs.

### Historical screenshot evidence

- [T4 empty-field feedback](evidence/2026-12-01-original/T4-empty.jpg)
- [T2 incorrect feedback and hint](evidence/2026-12-01-original/T2-wrong-hint.jpg)
- [T3 twelve-requirement review](evidence/2026-12-01-original/T3-fresh-review.jpg)
- [T3 saved plan](evidence/2026-12-01-original/T3-saved-plan.jpg)
- [T5 correction review](evidence/2026-12-01-original/T5-fresh-review.jpg)
- [T5 saved plan](evidence/2026-12-01-original/T5-saved-plan.jpg)

## Three-stage before/after benchmark

1. Original sample-only commit `783aff47e44f5937606659f1f3367897806bc819`: directly executed existing analysis function returned `{"status":"unsupported"}` for exact T1. Logic only; no browser observation/screenshot. This successfully reproduced a limitation, not intended user value.
2. Development commit `034bb44249fdc2ce1ec6afa63a55b21677291f00`: exact same text rejected in all three live requests above. One browser/API and two API tests differ from the original logic method. This did not deliver the intended benchmark value.
3. Reliability revision: three actual live T1 requests passed with the same exact inputs; confirmed needs produced a useful real AI plan. This fixes the benchmark's analysis limitation, not the still-partial live lesson journey. See [final retest results](reliability-retest-results.md).

## User-reported confirmation

In the subsequent fix request, the user independently reported encountering an analysis failure manually. This confirms the problem was not confined to Agent automation. The user did not supply their exact input, timestamp or error details; none are invented here.

## Coverage limits and implications

Actual: genuine live model calls; genuine Clerk synthetic ticket authentication; browser analysis/corrections/exercises; API saves/plans. Three synthetic jobs and two synthetic identities were cleaned up with zero reported cleanup failures. Existing user records were not edited.

Untested in that run: public deployment; human email/OAuth signup; complete guest Save-button handoff; T2 rendered numeric summary/reload; cross-user isolation; physical mobile, complete keyboard or screen-reader walkthrough; expert educational validation or learning gains. Scripted key-directed completion does not measure learning effectiveness.

Priorities identified: (1) diagnose identifier failure and incorrect user-error classification; (2) verify UI summary/save/resume rather than infer from APIs; (3) audit real lesson quality and assessment rather than equate a model critic's approval with correctness.

## Reliability revision and retests

**Final outcome:** [four cases passed; T2 live lesson completion remains Partial](reliability-retest-results.md). Controlled seeded browser completion/resume passed but is not a live-authoring success. The original failures remain above.

### Diagnosis and changes (December 1, 2026, from 04:24 UTC)

The actual failure branch joined comparisons to inventory items using exact lowercased **natural-language names**, not identifiers. A same-length model response that renamed or duplicated one name could not be joined and raised `UnsuitableInput`. The prompt simultaneously instructed the model to preserve names and to “name a specific skill”; IDs were allowed to be placeholders and were not used for the join. Thus valid text could fail a model-response identity contract and receive the incorrect HTTP 400 `UNSUITABLE_INPUT` classification. The historical error establishes this failed exact-name lookup, but historical raw model names were not retained, so the particular renamed/duplicated item cannot honestly be identified.

A diagnostic execution of the **unchanged** original function with exact T1 at 04:24:12.734 UTC succeeded (seven requirements, all names matched across two batches). This establishes intermittence, not a repair; it does not erase the three prior failures. Diagnostic synthetic name-only trace remains in ignored `generated-artifacts/identifier-diagnosis.json`. Initial diagnostic bundling attempts failed locally before reaching the model; they were tooling resolution errors, not analysis results.

The revision assigns immutable server references before comparison and constrains the model schema to references in that batch. Names, job quotes, importance and other requirement metadata are no longer model-rewritten join keys. A checked one-to-one join rejects missing, duplicated and foreign references; response order does not matter. Server-owned evidence and names win over comparison metadata. No positional/fuzzy matching or dropped requirements, and no prepared fallback, are used. Malformed/inconsistent comparison batches get at most two semantic attempts (provider transport retries also bounded); failure returns recoverable HTTP 502 `AI_RESPONSE_INVALID`, explicitly not a problem with the user's text. Genuine empty/meaningless input remains HTTP 400. Input is retained.

The T2 strict-locator failure was **test targeting**, because the lesson and hidden overview tab both mount the same module summary. Hidden content is not a second visible completion. There was also an actual accessibility defect: those instances shared a heading HTML ID. Each instance now has its own ID, and completion focus targets the lesson's heading. Browser assertions must scope to the visible lesson or overview panel; they must not pick an arbitrary first match.

No schema migrations, stored lesson rewrites, resets, or changes to existing user records were needed. Earlier lesson versions and assessment history are retained.

### AI-assisted technical content audit: findings before revision

This is an Agent/AI-assisted audit using actual generated lesson content and authoritative references, **not independent human subject-expert validation or evidence of learning gains**.

Retained T2 guided lesson taught `UCL = mean + 3 × sample standard deviation` from only eight current observations as an introductory control-chart construction. Its last section used arbitrary `mean ± 4 nm` training limits calculated from the same eight current runs. Although the arithmetic in these examples was correct, chart type, variability estimator and stable-baseline justification were inadequate; calling such ad hoc lines process control limits risks teaching the wrong method. Revised authoring and critique instructions require supplied illustrative historical-baseline limits for introductory interpretation, or a justified estimator, chart type and assumptions if explicitly teaching estimation. They reject replacing a justified baseline with arbitrary offsets or treating all within-limit observations as proof of stability.

Representative old sequencing question:
> Scenario: You are setting up a beginner control chart for hourly film-thickness data in a spreadsheet. Place these actions in the order that makes sense for building the chart foundation.

The key ordered arrange data → calculate center line → plot → label axes/chart. Axis labels can be set before plotting, so the claimed unique order was not defensible. New deterministic checks reject sequencing activities that impose a chart-label position, and the separate model critique is instructed to require genuine dependencies or choose a different interaction.

Short-answer grading previously used substring matching: `unchecked` could satisfy `check`, and `uncertainty` could satisfy `certainty`. It now matches normalized complete terms/phrases; regression tests cover those counterexamples and punctuation. This remains **disclosed keyword grading**, not semantic assessment: negation or keyword stuffing can still fool it. Existing saved successful attempts are not regraded or erased.

Technical verification sources retrieved during this revision:
- [NIST: What are Control Charts?](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc31.htm) — process behavior, control limits and investigation; within-limit observations alone do not prove control.
- [NIST: Individuals Control Charts](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm) — successive moving-range estimator, `mean ± 3 × MRbar / 1.128`, and the separately described standard-deviation alternative. This is not a claim that a toy dataset establishes reliable manufacturing limits.

New live results and representative after-revision questions are appended below after execution. Historical failures remain unchanged.

### Additional observed failures during the reliability revision

- The first browser harness completed three successful exact T1 analyses at 04:28–04:29 UTC, then crashed while simulating a save failure: it tried to fulfill an already-handled route after unregistering it. This was a **test harness failure**, not an app-save failure. The three live outputs were retained and reused for comparison, not rerun or counted as fresh calls. The harness was corrected to use one-shot route interception without unregistering mid-request. The synthetic identity from the interrupted run was identified by this runner's exact creation interval and test-only UUID address pattern and deleted; no job had been saved.
- The first T4 harness incorrectly required no browser HTTP request for `TEST/TEST`. The app sent an HTTP request that the endpoint rejected before model analysis. The criterion is **no generated analysis**, not necessarily no HTTP request. A subsequent browser test waited for the actual validation response, retained the texts, then submitted valid T2 on the same mounted page successfully.
- At 04:30–04:35 UTC, T1/T3/T4/T5 met their criteria. T2's real guest handoff, explicit UI save, simulated-save-failure recovery, wrong answer/hint/retry and partial summary passed, but section two was rejected after two authoring/critique attempts for incompatible/malformed keyword groups. The existing generated section and progress remained intact; no completion or resume success is inferred from this partial run.
- An intermediate-content audit at 04:34–04:36 UTC was likewise stopped by the quality gate because the model's own example did not match its keyword rubric. This is an **actual content-generation reliability failure**, not evidence of validated lessons. A separate earlier intermediate audit had a runner `status` property/method mistake after a real plan call; it stopped before lesson generation and cleaned up its synthetic job/account.
- Six new mocked-provider contract tests initially failed because the package-level mock did not intercept the workspace's resolved import. They made no provider calls: the SDK's browser-environment guard stopped them. Mocking the resolved workspace module fixed the harness; all six then passed. They remain explicitly mocked tests, not six live successes.
- A mobile-sized prepared-SPC check initially stopped on a nonexistent test locator after reaching and answering the challenge; its table was also transposed rather than eight body rows. Correcting those test assumptions, not app behavior, produced a passing prepared introduction, wrong-answer retry, challenge, review and protected-restart check at 390 × 844.

### Guided-rubric correction

The model previously authored independent displayed criteria and nested keyword arrays; they could disagree, contain malformed synonym strings, or reject the model's own positive example. New authoring uses one structured list of `{criterion, acceptedTerms}` records with bounded simple literal phrases. The server compiles that single source into both displayed criteria and executable groups; it does not invent or silently weaken a failing rubric. The same positive-example validation, coverage checks and bounded quality review remain. The critic now receives written-response assessment metadata rather than irrelevant hidden multiple-choice compatibility fields. Existing saved content and successful attempts are not rewritten.

A subsequent actual intermediate authoring attempt passed the new schema but was rejected because the critic reported a question asking for subgroup means, ranges and an overall average while its rubric only assessed means. It also raised exact-number/rounding concerns. The final authoring schema therefore guarantees **one short qualitative explanation and two keyed/dependency activities** in the guided section, rather than forcing all three to be keyword-graded written answers. Written tasks must request at most three qualitative concepts, one criterion each; numerical calculations go in single-choice activities with data, units and rounding specified.

Another beginner run generated and completed four of five outlined sections (twelve actual activities), then its final section was rejected. The critic's message appeared to interpret objective indices against a local section list rather than the module's global objective list. Critic input now materializes the actual global objective text per question instead of asking it to reconstruct index meanings. Feedback examples remain paired with their example response. This is not permission to ignore real coverage or feedback defects.

Rejected candidate bodies were not retained in those runs. The preserved rejection messages are actual **critic/gate diagnostics**, not proof that Agent independently verified every alleged defect or that every rejection was justified. Accepted generated content is retained for direct inspection.

The actual intermediate example also compared Xbar subgroup means with “product specifications” without identifying whether requirements applied to individuals or means. This is a genuine ambiguity in the retained accepted text, not a calculation error. New generation/critique instructions require that distinction and warn that a subgroup mean inside individual-product bounds does not establish every unit's conformance; a deterministic guard rejects an Xbar/specification worked example with no scope clarification. See [NIST process capability](https://www.itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm) for why process spread as well as its center matters when discussing specifications.

The controlled save-outage browser check also exposed an inaccurate generic message calling any 503 an “AI service” outage, even for saving. It now says the service is temporarily unavailable and work here is kept; it does not attribute an unverified cause.

### Risk response

A supplied quote establishes provenance, not that an inference is true. Omitted experience remains unconfirmed; authoritative learner corrections and added experience drive the eligible learning-need set. T5 explicitly tests that correcting omitted ellipsometry to already experienced excludes it from deficits while keeping confirmed uncertainty training. A failed model identity check is now reported as a system/model issue, not evidence of poor learner input. Neither review counts nor completion metrics are hiring scores.

## Later usability revision — December 3, 2026

The user independently reported 51 partly redundant skill items made review overwhelming; their original input was not supplied. [The focused review revision](skill-review-usability-revision.md) appends the rationale, conservative semantic grouping, per-category first-review limits, working continuation, saved scope/backlog handling, actual methods and evidence. Its synthetic 51-item case is not presented as their exact input.

The original T3 result remains **Pass for full twelve-requirement coverage**. The new display expectation is **eight initially selected plus four deferred**, not twelve expanded at once; all twelve original references remain available. A new live optical API regression passed. These usability results do not erase any historical failure or resolve the separate Partial live lesson-authoring journey.
