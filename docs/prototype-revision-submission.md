# Project Prototype Revision — STEM Industry Skills

**Current written submission · December 3, 2026.** This is the entry point for the revision assignment, not a final PRD, final-project ethics memo, pitch or slide. The written materials are ready for review; **the overall submission is not complete until the video and Canvas steps are finished**.

## Product, user and problem

STEM Industry Skills is a provisional educational prototype for final-year laboratory STEM PhD students moving toward industry. It compares a target posting with reviewed background evidence, lets the learner correct uncertain skill interpretations, and turns confirmed learning needs into a manageable plan and practice. Research experience can be relevant without establishing manufacturing or instrument-control proficiency. Equally, a résumé omission is not evidence of incompetence.

The original peer-reviewed slice accepted exact fictional samples and offered deterministic SPC practice. It was transparent and interactive, but rejected meaningful external jobs. Later versions added live analysis, imports, saved learning and generated lessons. Testing then exposed unreliable requirement matching, fallible teaching content and an overwhelming first review. These findings shaped three improvement themes.

## Three priority improvements and decision history

| Theme | Revision and reason | Implemented boundary |
|---|---|---|
| **Varied inputs and job-first analysis** | Accept reviewed pasted text, PDF/DOCX/TXT, optional separate cover context and readable public job links. Inventory the posting's requirements **before** comparing learner evidence, including skills absent from the background. Show excerpts, importance and explicit/inferred basis; separate non-training eligibility. | Live OpenAI analysis; bounded deterministic extraction/validation. No OCR, access-control bypass or guarantee every job site imports. Cover-letter aspirations are not achieved skills. |
| **Corrected personalized learning and progress** | Learners confirm experience and level before learning needs become eligible. Real sign-in and owner-scoped saves support several jobs, plans and stable lessons. Generated sections add examples and varied activities; completion summaries distinguish first successes from retries and hints. Retain reviewed SPC practice. | AI authors plans/content; server rules enforce eligible scope, grading and actual-attempt progress. **Full live lesson generation remains Partial**, despite successful software-mechanics checks. Short practice is not workplace competence. |
| **Usable review and navigation** | Visible protected Start over, preserved edit/back state and a deduplicated first review reduce friction. Show `min(core, ceil(.60 × core), 10)` core and `min(preferred, ceil(.30 × preferred), 6)` preferred competencies, calculated separately. Keep unspecified items transparent and the entire remainder reachable in batches or individually. | Local conservative phrase/context grouping, not another AI request. Full evidence/IDs and decisions persist. Learners can plan from confirmed selections; later confirmed needs append to the backlog without erasing progress. Unfamiliar paraphrases may remain separate. |

**Decision sequence:** retain the successful sample/SPC experience → add live varied-input analysis and imports → add corrected saved learning → move from résumé-led selection to complete job-first coverage → repair analysis identity and audit teaching → reduce initial review overload without dropping the inventory. The owner directed these product judgments; this is not a claim that the owner independently reviewed every generated lesson.

The owner also independently reported a manual analysis failure after the failed evaluation. Their exact input, error details and timestamp were not supplied; the historical record does not invent them.

### Anonymized peer and user response

These are owner-supplied feedback summaries, not invented quotations, participant counts or a new study.

| Feedback or observed issue | Acted on / adapted / deferred | Change or reason |
|---|---|---|
| Arbitrary jobs rejected; request for live AI | Acted on | Live varied-text analysis and reviewed imports; exact optical comparison below. |
| SPC activities, challenge route, feedback and transparency were strengths | Acted on | Kept prepared chart practice, answer-specific feedback/retry and explicit live/prepared labels. |
| Restart hard to find | Acted on | Persistent Start over with confirmation; clearing a draft is separate from deleting saved jobs. |
| Résumé-mentioned skills dominated; omitted experience became misleading gaps | Acted on | Job-first inventory, evidence/unknown status and authoritative learner correction. |
| Shallow training, weak distractors and missing summaries | Adapted | Progressive sections, mixed activities, quality gates and actual-attempt summaries. Live authoring still fails some gates; do not present this as fully solved. |
| **51 partly redundant items** made review overwhelming and the demo too long | Acted on | Per-category shortlist, deduplication, counts and deferred review. Exact user input was not supplied; the synthetic fixture is not their case. |
| Beginner/mobile usability | Adapted; human testing deferred | Responsive controls and browser viewport checks; physical-device, accessibility and new beginner sessions remain pending. |

## Actual AI task, inputs, outputs and value

Runtime analysis uses **Replit AI Integrations / OpenAI `gpt-5.4-mini`**. Inputs are the active reviewed job and primary background plus optional reviewed cover context, after consent. Outputs are evidence-linked requirements, transferable experience, provisional needs and clarification questions. Saved plan/lesson authoring and a separate question critic use **`gpt-5.4`**, with reviewed corrections, chosen levels and role context.

The intended value is a relevant next learning step without rewriting research experience into invented industry competence. Actual benchmark evidence supports corrected analysis/planning; it does **not** yet establish dependable end-to-end AI course creation or learning gains.

| Status | What it means here |
|---|---|
| Live | Analysis, explicitly requested saved plans, lesson authoring and model critique. Output can vary or fail bounded checks; no silent prepared fallback. |
| Deterministic / prepared | Imports, shortlist rules, guest plan preview, prepared sample/SPC, saved-key/sequence/keyword grading, progress and ownership checks. |
| Manual | Learner source review, experience corrections, consent, explicit saving and content concerns; earlier human tests are separately attributed. |
| Planned / pending | Reliable complete live lessons, independent subject-expert and human usability validation, human signup walkthrough, video/Canvas hand-in. No hiring score or certification is planned for this slice. |

## Five-case evaluation

**Provenance:** criteria were established before the retained runs, not inferred from successful outputs. Exact job/background/correction texts, timestamps and screenshots are in the [historical evaluation](assignment-evaluation-2026-12-01.md#exact-effective-inputs), [retest report](reliability-retest-results.md) and [sanitized raw evidence](evidence/reliability/evaluation.json). No cover letter was used.

The December 1 initial development run at `034bb44249fdc2ce1ec6afa63a55b21677291f00` ended **Fail / Partial / Pass / Partial / Pass**. The reliability retest ended **Pass / Partial / Pass / Pass / Pass**. Its final eight-file fingerprint maps exactly to subsequent commit `de4339d7cff9a1a9ca03561851e06d2336c41327`; intermediate run hashes remain in the evidence. These are **not five newly rerun cases on the later shortlist source**.

| Test and input/action | Expected success criterion, set before testing | Actual outcome and method | Pass / partial / fail | Implication / next step |
|---|---|---|---|---|
| **T1 Typical:** exact optical instrumentation benchmark; confirm Python control/SPC needs | Accept non-sample text; recognize optical/data evidence; ellipsometry preferred and unconfirmed; useful confirmed plan | Dec 1, 04:28–04:35 UTC: three live analyses accepted; one browser submission, two API repetitions. Confirmed plan by authenticated API: “Beginner foundations for Python-based instrument control workflows” and “Beginner statistical process control for measurement repeatability.” | **Pass** | Benchmark analysis/planning works; classification still requires review. Not a full T1 UI-save journey. |
| **T2 Typical:** thin-film/SPC role; beginner background; wrong answer → hint → retry | Relevant learning, meaningful attempts, honest partial/full summary and resume | Latest Dec 1 live attempt, 04:46–04:48: actual guest handoff, UI Save job and first section worked; partial summary stayed partial. Section two failed bounded quality checks. Earlier attempt reached four sections/twelve activities, but does not repair this failure. | **Partial** | Complete live authoring remains the technical blocker. Separate seeded mechanics below are not a substitute. |
| **T3 Challenge:** twelve named optical-test competencies; subset background; SCPI no experience | All twelve traceable/grouped, omissions unconfirmed, Python fitting not instrument control; SCPI in plan, known skills excluded | Dec 1, 04:34: browser review/save and live plan passed; SCPI module produced. Dec 3 retained-output projection separately verifies **12 full inventory / 8 initial / 4 deferred**. | **Pass** in reliability run; later display regression passed | Full coverage does not mean every item must initially expand. Deferred continuation must remain reachable. |
| **T4 Invalid:** empty fields, supplementary TEST/TEST, then valid text without reload | Actionable validation, no invalid model analysis, preserved inputs and same-page recovery | Dec 1, 04:30–04:31: UI guidance and HTTP 400 `INVALID_INPUT`; TEST rejected before analysis. Exact valid T2 then reached review on the same page. Initial run's T1 recovery had failed with the analysis defect. | **Pass** in retest | Invalid input is distinct from internal/provider failure. No sixth case is claimed for TEST. |
| **T5 Risk:** ellipsometry omitted; add exact two-year experience, mark uncertainty no experience | Omission unknown; corrected ellipsometry excluded; uncertainty retained; correction survives reopen | Dec 1, 04:34–04:35: live analysis, UI corrections/save/plan, reload and authenticated GET retained correction. Sole module: “Foundations of Uncertainty Analysis for Optical Measurements.” Reload image was a loading skeleton, not visual proof; saved response/GET provides persistence evidence. | **Pass** | Supports the false-gap safeguard, not truth of self-report or general semantic accuracy. |

### Software completion, authentication and content audit

A **separate deterministic seeded lesson** used real Chromium, synthetic Clerk ticket authentication, PostgreSQL and grading at 04:49–04:50 UTC on December 1. The rendered summary and stored actions agreed: **12 correct, 11 unaided first successes, 1 eventual retry success, 1 hint, 13 attempts**. Partial work was not complete; reload, dashboard reopen, logout/ticket login and another browser context retained content/progress. These verify software mechanics, **not** a live-authored complete course, human signup or educational effectiveness.

The AI-assisted audit checked actual beginner/intermediate content against NIST references. It found unjustified baseline/limit teaching, subjective sequencing and unclear individual-versus-subgroup specification scope. Prompt/validation/rubric changes addressed concrete defects, but later sections still failed and the critic missed an ordering ambiguity. [Representative before/after examples, arithmetic checks and residual failures](reliability-retest-results.md#ai-assisted-content-audit--findings-and-safeguards) are preserved. This was not independent expert review.

## Same-input before/after and repeat variability

The **identical T1 job/background** is retained verbatim, not reconstructed:

| Stage | Actual result | Method and interpretation |
|---|---|---|
| Original sample-only `783aff47e44f5937606659f1f3367897806bc819` | `{"status":"unsupported"}` | Direct analysis-function logic test; no browser observation or screenshot. Successful reproduction of a limitation, not user value. |
| Initial development `034bb44249fdc2ce1ec6afa63a55b21677291f00` | All three rejected: “AI comparison lost a requirement identifier. No partial analysis was accepted; retry.” Misclassified `UNSUITABLE_INPUT`. | One browser/API plus two API calls. Comparison joined model-written names; valid input could fail when names did not match. Historical raw mismatched names were not retained, so none are invented. |
| Reliability revision | **Three live successes, 7 / 8 / 7 requirements**; one confirmed plan | Server-owned immutable references and exact coverage/consistency checks replaced name matching. Internal/model errors are recoverable system failures, not invalid learner input. |
| Latest shortlist revision, Dec 3, 03:25 UTC | One live API success: **10 raw findings → 8 local competency groups → 6 initial, 2 deferred** | All ten references retained. Additional regression, **not** another three-run suite or a new browser/plan test. |

Across the three reliability repetitions, Python-control/SPC needs, optical/data experience and preferred/unconfirmed ellipsometry were consistent. One run split repeatability monitoring from SPC; documentation and optical evidence varied between unknown/transferable/demonstrated. These are meaningful granularity/certainty differences requiring review. **Only one confirmed plan was generated**, so no three-plan priority comparison is claimed.

## Latest-source verification and evidence interpretation

The shortlist source was committed as `6a9f99097eabc3f445c2dc07442fc337c0080ab3`; inspected application HEAD was `b2d31afb824f399656dc9375e803e132fd9c1cb7`. All **22 source fingerprints** in the [December 3 record](evidence/skill-review/evaluation.json) match both commits. This submission changes documentation only, not product behavior.

Latest retained checks: **107 local checks**, type checks and build passed. Actual guest Chromium used an **explicitly intercepted synthetic analysis**, not live AI: 51 source entries became 34 competencies, **15 initial / 19 deferred**, then six-item batches and individual prioritization worked without regenerating analysis or re-asking prior decisions. Direct PostgreSQL round trips retained scope, corrections, attempts and additive backlog changes. Current signed-in browser resume was **Not run** because the supported helper was unavailable; do not extend earlier signed-in results to new controls. Full evidence and limitations: [shortlist revision](skill-review-usability-revision.md).

The evidence supports reducing first-review burden while retaining coverage and corrected recommendations. It does not measure time saved on the owner's unsupplied 51-item case, learning gains or industry readiness. Public/development access checks and submission-only validation are recorded [separately](submission-validation.md); functional evaluation was on development, not the public deployment.

## Concrete risk response: false learning deficits

**Affected people:** PhD learners whose concise backgrounds omit real skills. An AI inference could mislabel them as incompetent, waste study time or encourage over-reliance on a misleading plan. The implemented response is not just a disclaimer: job excerpts remain visible; missing evidence starts **unconfirmed**; learners can add experience, mark proficient or reject relevance; server plan eligibility excludes known/rejected/unreviewed items. T5 exercised the correction and persistent exclusion of ellipsometry while retaining a confirmed uncertainty need. The shortlist preserves deferred unknowns rather than quietly treating them as gaps or satisfied requirements.

**Residual risk and course connection:** citations establish provenance, not correct interpretation; self-reports can be inaccurate, and grouping or generated teaching can still be wrong. This illustrates over-reliance and human agency: AI proposes, the learner controls the relevant status, and system constraints make that control consequential. It is not a validated competence assessment.

Privacy is a second boundary: documents are transient extraction inputs; only reviewed active text/context is sent through Replit to OpenAI. Explicit authenticated saves retain reviewed inputs, plans, versions and attempts in owner-scoped PostgreSQL; confirmed job deletion removes associated learning. Guest work is ordinarily tab-only, except an opt-in expiring sign-in handoff. Use synthetic/de-identified data; no claim is made about overriding providers' retention policies.

## Remaining limitations and next priorities

1. **Reliability and teaching quality:** resolve bounded live section-generation failures, then complete one genuine generated browser journey; have a subject expert review representative beginner/intermediate teaching and assessment.
2. **Human usability and correction:** test the shorter review with the owner's actual case and beginner learners; check deferred discovery, ambiguity, keyboard/screen-reader and physical mobile use. Reverify signed-in scope/resume on the latest controls.
3. **Access and hand-in:** verify the intended reviewer path and human signup; record the pending video and complete Canvas delivery. Do not equate a pushed repository or HTTP 200 with a fully verified deployed learning journey.

See the complete [draft AI-use disclosure](ai-use-disclosure.md), [demo outline and delivery checklist](demo-video-checklist.md), and [original user-reported manual tests](first-working-slice-tests.md). The video and external submission remain explicitly pending.
