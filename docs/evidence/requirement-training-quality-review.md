# Agent inspection of generated question quality

## Final stronger-model sample: improved, still partial

Method: Agent read the actual public questions/options and section structure from `requirement-training-validation.json`, after all eight real API/auth/resume runner cases passed. This is a source/content inspection, not a human learner study, independent scientific certification or a full browser answer walkthrough.

- Intermediate Python workflow module: four sections, twelve activities; section explanations were 257, 253, 259 and 256 words, plus worked examples, hints and feedback. Activities cover status polling, ordering, traceability, a concrete `2.6 mA` versus `0.010 A` unit mismatch, batch workflow design and troubleshooting handoff. Beginner SPC: four sections/twelve activities; explanations 256, 243, 252 and 248 words, with worked examples and consistent-context/limit/follow-up activities. Both mix single choice, ordering and written responses.
- Displayed correct-option positions, observed only after synthetic keyed answers: intermediate **3, 2, 2**; beginner **1, 3, 3**. These are not all the same position, and saved display-order hashes survived reopen. The tester used known synthetic keys, so these pass rates say nothing about real learner understanding.
- More defensible intermediate distractors contrast immediate reads, repeated triggers, fixed delays without validation and status polling with units/header validation. The concrete unit-mismatch written example supplies current values and units. Beginner daily-thickness question supplies `100.1 → 100.4 nm`, center `100.0 nm`, limits `98.8–101.2 nm` and no recorded context changes; the reasonable answer continues monitoring rather than declaring a fault or recalculating limits.
- **Remaining ambiguity found despite critic acceptance:** intermediate section 3 ordering asks for recording only after an instrument is “ready,” but lists starting acquisition before checking readiness and does not explicitly list reading/parsing before saving. “Ready to acquire” and “acquisition complete/ready to read” are different states. The intended order is inferable from the surrounding lesson, but the standalone activity does not make the state meaning sufficiently explicit. This keeps the quality result **Partial**. It is not silently counted as expert-approved.
- **Further review caution:** beginner section 2 mentions six of seven points above the center line without specifying consecutiveness or a named run rule. Its answer cautiously recommends reviewing context, not proving drift, but this must not be represented as a formal validated control-chart signal. The established reviewed SPC activity still evaluates only its explicitly displayed beyond-limit rule.
- Written grading remains transparent keyword matching, with the model's own correct example required to pass the same rubric. This guards inconsistent keys, not actual reasoning quality. Repeated themes and simplistic options may remain. Each question now has an explicit **Flag this question** action that opens the existing report flow with its ID; learners can report/reject the module or explicitly regenerate rather than accepting it as authoritative. DOM-tested, not a claimed human/browser report submission.

Outcome: **Pass for the final generated-content mechanics and persistence; Partial for instructional/question quality.** A stronger authoring/critic model and additional validators improved observed output but did not eliminate ambiguity. Keep actual content inspection and expert/human review in the next validation round.

## Initial smaller-model sample and resulting safeguards

Method: inspection of actual saved public content in `requirement-training-recheck.json`, separate from the runner's structural/API assertions. This is not human usability testing or domain-expert certification.

## Observed failures despite structural checks

- The job inventory represented the seeded skills, but returned 15 different category names for 15 records. This failed the intended *grouped* review even though the original runner only checked a minimum of three categories. Fix: constrain inventory categories to five reusable broad groups; strengthen the evaluation to reject more than six groups.
- The beginner module failed the runner's interaction-variety assertion: all generated activities used the same interaction. Its content was actually generated and assessed via API, but the runner did not preserve that module under `generatedModules` after the final assertion failed. Do not infer unseen detailed question content from this failure.
- The intermediate module passed the initial structural/API test (four sections, twelve activities, single choice plus sequencing), but manual inspection found near-duplicate workflow/readiness/metadata questions across sections.
- `section-1-exercise-1` and `section-2-exercise-1` stated the workflow in the prompt and asked the learner to select that same order; alternatives put saving before measurement or scanning before connection.
- `section-3-exercise-2` listed an intended five-step flow, then provided only four reorderable steps. The prompt also exposed the intended ordering.
- `section-1-exercise-2` used the distractor “It guarantees the measurement will always succeed.” The correct answer was longer/more specific than the competing options. `section-4-exercise-2` similarly contrasted a long complete metadata list with short “Only…” options.

## Changes made in response

Add cross-section prompt-similarity rejection, required rubric-based explained response in guided practice, sequencing-permutation checks, numbered-order-leak rejection, duplicate-option checks, absolute-word clue rejection and a correct-option length check. Strengthen generation instructions for real intermediate evidence/tradeoffs and plausible near-correct alternatives. Give the separate model quality reviewer the target section and previous prompts, explicitly checking these failure modes. Retry rejected sections rather than overwriting saved work.

These safeguards are fallible and can also reject reasonable questions. Later execution evidence records whether revised generation passed; implementation alone is not a successful quality evaluation.
