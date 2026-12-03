# Focused skill-review usability revision

> **Captured December 3 before committing.** Its 22 source fingerprints subsequently matched `6a9f99097eabc3f445c2dc07442fc337c0080ab3` and `b2d31afb824f399656dc9375e803e132fd9c1cb7`. “No push” and uncommitted labels below preserve capture-time facts. See the [current submission/version record](submission-validation.md) for the later authorized documentation push.

## Feedback and purpose

**User-reported, not independently reproduced:** the user manually encountered **51 skill items**, including redundant/near-duplicate ones, and found verification overwhelming and the assignment demo too long. The exact job/background and encounter timestamp were not supplied. The synthetic 51-item fixture below is not their input; it tests the design, not a claimed reproduction or measured improvement in their completion time.

This revision reduces the first review, **not extraction coverage**. It preserves all original requirements, citations, stable IDs, corrections, lesson versions/progress and earlier evaluation history. No publishing, push, purchase, upgrade, accounts feature or new course was added.

## Decisions and implemented behavior

- Deduplicate before selecting, using conservative semantic whole-phrase aliases and job-context rules. For example SPC/“statistical process control” and SPC-specific monitoring paraphrases group together; Python fitting and Python instrument control, and SPC and specification interpretation remain distinct. Unfamiliar paraphrases can remain separate rather than being merged on fuzzy similarity. No additional AI deduplication request or silent truncation.
- Each group retains every original member ID, supporting excerpt and subskill name. Expand its evidence/individual-decisions area to inspect those records. Confirming applies only to unreviewed equivalent members; earlier confirmed decisions/notes are never silently overwritten. Conflicting older decisions remain visible and are excluded from deficits until reconciled.
- Initial maximums, calculated **within each distinct category**:
  - required/core: `min(total, ceil(total × 0.60), 10)`;
  - preferred: `min(total, ceil(total × 0.30), 6)`.
  - No invented quota fillers; empty categories show none. These are selection counts, not confidence or hiring-fit scores.
- Explicit requirements and responsibility-implied core competencies keep their provenance labels. Inferred core is explicitly **not** described as an explicit mandatory requirement. Explicitly unspecified items that cannot reasonably be categorized remain separately available; eligibility is non-training.
- Priority uses emphasized job wording, distinct supporting excerpts and posting order—not résumé mentions or random selection.
- Show source-entry/distinct/shown/deferred/reviewed counts and category totals. **Review remaining skills** opens six deferred competencies; individual prioritization opens one. **Review unconfirmed selection** revisits up to six pending selected items, excluding already-reviewed decisions. All prior decisions remain inspectable without reconfirmation.
- A plan can use confirmed initial decisions without requiring the whole inventory. Unreviewed/deferred items are neither deficits nor satisfied requirements. Only reviewed learning needs enter the AI plan/backlog.
- Review groups, selected IDs and the currently visible batch save with the job. Legacy saved analyses stay intact and offer **Use prioritized review — preserve all existing decisions**. Already-reviewed legacy items remain available as prior decisions, not a new confirmation obligation.
- Additive review saves append confirmed needs to the current backlog without replacing module content, attempts, progress or source version. Changing sources or an earlier confirmed correction still follows the existing stale-plan/version path. JSONB object-key reordering is normalized, not mistaken for a learner edit.

## Test Results

Executed December 3, 2026 UTC, **development only**. Base HEAD `4c9fb149b15e3612c594dead8682e2619d37566b`, plus uncommitted revision; [evidence JSON](evidence/skill-review/evaluation.json) includes exact synthetic inputs, criteria established before execution, timestamps, source fingerprints and actual output.

| Test | Input or action | What happened | Pass, partial, or fail |
|---|---|---|---|
| Category-specific examples | Distinct 8 core/5 preferred; 30/21; 1/0; 0/0; 0/4 | Logic checks returned 5+2; 10+6; 1+0; 0+0; 0+2. Counts are per category and respect totals/caps. | Pass |
| Synthetic 51-entry inventory | 30 core source entries (20 distinct), 21 preferred (14 distinct), including 17 synonymous duplicates | Retained all 51 references/excerpts; 34 distinct competencies. Initial **10 core + 5 preferred = 15**, with **19 deferred**. Actual Chromium and React DOM counts agreed. This is not the user's original input. | Pass |
| No preferred / ambiguous importance / missing background | Unspecified explicit skill, responsibility-inferred core, non-training degree, required skills absent from background | Logic kept unspecified items separate, inferred core labeled rather than mandatory, degree non-training. All omitted evidence remained unknown until confirmation. Empty preferred category selected zero. | Pass |
| Near-related skills | Python fitting vs control; SPC vs specification interpretation; actual optical SPC paraphrases | Distinct capabilities stayed separate. SPC-specific paraphrases grouped while retaining all member IDs. Actual optical monitoring goal grouped only when its job excerpt explicitly tied it to SPC. | Pass |
| Continuation and initial plan | Actual guest Chromium with intercepted synthetic analysis; confirm one grouped SPC need; create fixed-rule plan; review remainder, revisit pending, select one deferred item | Actual UI: 15/19 initially, six shown/13 deferred, six/7, then one/6. Initial reviewed-only plan contained the confirmed SPC need; 49 raw entries remained unreviewed, not deficits. Earlier correction persisted; pending batch did not re-ask it. Analysis request count stayed **one intercepted request**, zero live AI during this UI flow. | Pass |
| Corrections, legacy adoption and scope remount | React DOM and logic: preserve older explicit decisions, conflict, opt in, remount saved six-item batch | Corrections/notes survived. Conflicts did not become gaps. Visible six/13 scope survived remount. Old all-reviewed twelve-item analysis showed eight initially, with other already-reviewed items accessible as prior decisions, not mandatory re-review. | Pass |
| Real persistence and additional needs | Actual store functions/PostgreSQL; create one synthetic owner/job; add six-item scope and a newly confirmed need; fresh reads | Full 51 entries/34 groups persisted, six visible/13 deferred on reload. Prior correction, module/attempt state and source revision unchanged; newly confirmed need entered existing backlog. Source edits failed the additive-review check. Only this test job was deleted. No Clerk account or existing learner record was modified. | Pass — direct storage integration, not browser auth |
| AI plan scope | Mocked plan provider through actual plan validation and backlog functions | Only reviewed eligible IDs allowed; duplicate group needs collapsed; known/rejected/unreviewed items not invented as deficits. Additive backlog test preserved existing completed-module fixture. No claim of new live plan/lesson generation. | Pass — mocked provider/logic |
| Original twelve-competency case | Reused the retained **actual T3 analysis** from the earlier live evaluation, applying current projection logic | All twelve original IDs remained represented. Fresh review now expects **8 initially shown + 4 deferred**, not all twelve expanded. The original full-coverage **Pass** is preserved, not rewritten as a new live extraction result. | Pass — retained-output logic |
| Original optical benchmark | Exact historical T1 texts, no cover; one valid real AI analysis request | HTTP 200, ten raw findings. Python control/SPC potential needs, optical acquisition/data strengths and preferred/unconfirmed ellipsometry recognized; unique original IDs. Local semantic projection preserves all ten references in **8 distinct groups, 6 initially selected and 2 deferred**, reducing repeated SPC entries. [Full output](evidence/skill-review/evaluation.json). No new three-run comparison or end-to-end lesson success claimed. | Pass — live API plus local projection |
| Current signed-in UI save/reload/resume | Attempted supported testing helper | Helper returned `Unknown config kind: testing`; supported Clerk browser sign-in unavailable in that tool path. No alternative auth bypass or invented success. PostgreSQL and React remount results above are not presented as signed-in browser proof. Earlier auth evidence remains historical. | Not run |

**107 local checks passed**: 7 original Node checks + 100 Vitest tests, including the six mocked identifier-contract regressions. [Tracked sanitized test summary](evidence/check-summaries.json). Backend/frontend type checks and frontend production build passed; the [tracked build summary](evidence/check-summaries.json) retains the nonfatal bundle-size advisory. Original local logs are globally Git-ignored, not publicly linked artifacts.

Actual guest review at **390 × 844 Chromium emulation** had no horizontal overflow. [Initial shortlist](evidence/skill-review/initial-shortlist.jpg) · [Mobile review](evidence/skill-review/mobile-review.jpg). This is not physical-device, full keyboard/screen-reader or human usability validation.

### Before/after interaction counts

For the **synthetic fixture**, the previous full-inventory display would present 51 source-entry cards for confirmation; the new first display presents **15 competency cards**, 36 fewer (about 71% fewer initially), with 19 distinct competencies deferred. Full deduplicated coverage has 34 competencies, not 15. A learner can plan from fewer confirmed items. These are interface/card counts—not measured time savings, learning gains, or the user's actual 51-item outcome.

The smaller examples reduce initial review to 7 of 13, 16 of 51, and 1 of 1 distinct skills, respectively. The twelve-item test changes **display expectation only**: 8 initially visible, 4 deferred; all 12 remain covered.

### Harness failures retained, not product failures disguised

Initial new tests used an unavailable jest-dom matcher and a cross-realm URL for a filesystem operation; these were corrected before the final passing suite. An initial optical harness request omitted required `mode`, returning 400 **before AI analysis**. The corrected live request returned 200; then its harness incorrectly called the standard Fetch `Response.ok` property as a function. The raw successful response was retained and checked locally after fixing that processing error, without another live call. Both errors are recorded in the evidence; the one valid live result is not counted twice.

## Interpretation, limitations and assignment continuity

This directly addresses first-review overload without discarding job-first coverage or turning omissions into deficits. The exact reported 51-item case cannot be reproduced without its original inputs; grouping is intentionally conservative and may miss unfamiliar paraphrases. An existing completed course is not regenerated merely because more needs were reviewed.

The historical **T1 Fail / T2 Partial / T3 Pass / T4 Partial / T5 Pass**, subsequent reliability retests and screenshots remain in [the preserved evaluation](assignment-evaluation-2026-12-01.md) and [reliability results](reliability-retest-results.md). **Live lesson authoring remains Partial/blocked** as previously documented; this work made no new lesson-generation claims. No publish, push or public-version test occurred.

Next validation priorities: current signed-in UI save/reload/continuation when the supported test login path is available; de-identified human review of the actual overload case; separate resolution and expert review of the pre-existing lesson-authoring blocker. Human usability timing, independent subject-expert review and demo video remain pending.

## Draft AI-use disclosure addendum

Replit Agent assisted with the review-scope implementation, conservative semantic grouping rules, tests and documentation. One valid live OpenAI analysis request used the unchanged historical fictional optical inputs; its output is preserved. The 51-item browser flow used an explicitly intercepted synthetic response; plan-provider tests were mocked and storage checks used a deterministic fixture. No new AI lessons were generated, no independent expert validation is claimed, and earlier failures remain part of the assignment evidence.
