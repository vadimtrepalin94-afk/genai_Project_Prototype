# AI-use disclosure: Prototype Revision and JoBridge final project

**For owner review against course policy.** This describes recorded assistance, not a claim of unaided authorship, independent expert validation or completed human testing.

## Tools and division of work

**Replit Agent** assisted with implementation, interface/state design, API contracts, authentication/storage integration, import protection, tests, debugging, evidence organization and the written submission. The underlying model for the development assistant is not recorded/disclosed here; it should not be confused with the named models inside the product. This revision's written prose was drafted and edited with Agent assistance. The owner supplied the audience, assignment requirements, feedback, product decisions and permission to push. Owner review of the final writing is still necessary.

**Inside the application**, Replit AI Integrations provides OpenAI **`gpt-5.4-mini`** for job/background analysis and **`gpt-5.4`** for saved plan/lesson authoring and a separate question-quality critique. These names are verified in current code and retained runtime evidence, not inferred from the chat model. Provider access does not guarantee future credits, availability or correct output. No services were purchased or upgraded for this work.

**Verification tools** included Node tests, Vitest/React DOM, Playwright/Chromium, actual HTTP APIs, Clerk-issued synthetic test tickets and PostgreSQL round trips. Not all checks used live models: mocked responses, intercepted analysis and seeded lessons are identified in the evidence. These are software-test tools, not independent human evaluators.

## Representative actual prompts, outputs and human decisions

Excerpts below come from the owner's actual development requests. They are not reconstructed peer quotations or a transcript of every prompt.

| Actual prompt excerpt | Resulting AI-assisted output | Human decision or revision |
|---|---|---|
| “Make the job posting the primary source of the requirement inventory.” | Two-stage job inventory/learner comparison, excerpts, importance, unknown status and requirement references; twelve-competency evaluation. | The owner rejected résumé-led omissions and required all job requirements to surface. Missing mentions must remain uncertainty rather than incompetence. Agent implemented that directed change. |
| “For each selected skill create an outline covering its main beginner/intermediate objectives and prerequisites, then generate lesson sections as needed.” | Progressive saved outlines/sections, mixed activities, hints, actual-attempt summaries and authoring checks. | The owner judged earlier quiz-only training and distractors inadequate. New content remained fallible; the audit rejected subjective ordering and inadequate control-limit teaching rather than accepting model approval. This was AI-assisted checking, not owner/expert review of every lesson. |
| “Offer a concise prioritized initial shortlist after semantic deduplication: approximately 60 percent of the distinct required/core skills, at most 10; approximately 30 percent of the distinct preferred skills, at most 6.” | Local grouping and category-specific shortlist, deferred batches, saved review scope and additive backlog behavior. | After reporting 51 overwhelming items, the owner substantially revised the AI-assisted exhaustive-first-review design. Coverage was retained, but full confirmation stopped being a prerequisite to an initial plan. Exact user inputs were not supplied. |

### A corrected AI output and why it mattered

Actual generated SPC material used inadequately justified limits from current data and a subjective sequence for explaining chart concepts. The Agent-assisted audit, using NIST references, did not accept correct arithmetic or a model critic's approval as sufficient. Generation instructions and deterministic guards were revised to require defensible baseline/context and genuine ordering dependencies; saved learner content was not silently overwritten. Later bounded generation still failed. [Actual before/after examples and failures](reliability-retest-results.md#ai-assisted-content-audit--findings-and-safeguards) preserve that distinction.

Separately, the owner rejected the product's overwhelming review burden and its tendency to miss requirements absent from the background. These human judgments changed the design; they are not evidence that the owner personally verified all model-authored explanations or answer keys.

## What AI does and does not do in the product

AI interprets reviewed job/background/optional cover text, proposes evidence-linked interpretations and authors requested plans/content. It must distinguish transferable evidence, unknown experience, preferred skills and learner-confirmed needs. Model-generated examples are hypothetical, not employer procedures. Plans cannot map known/rejected/unreviewed skills to new deficits.

The prepared sample, SPC chart/questions, guest plan preview, shortlist and grading/progress rules are deterministic. Generated content is saved stably; assessment uses stored keys, sequence or disclosed qualitative keyword criteria, **not a new semantic AI judgment**. It does not operate instruments, validate hands-on experience, certify proficiency or issue a hiring score.

Original uploaded bytes are transient extraction inputs. After review/consent, active text and optional cover context go via Replit to OpenAI; saved generation sends relevant reviewed information/corrections. Explicitly saved learning persists under its authenticated owner and can be deleted with the job. Source documents are untrusted data, not instructions. Provider policy and AI/privacy limitations remain relevant.

## Verification and remaining checks

The [submission's evaluation](prototype-revision-submission.md#five-case-evaluation) preserves initial failures, three repeated live optical analyses, correction-risk evidence and the later shortlist regression. The original manual results are **user-reported**, not Agent-run. Clerk tickets provide real synthetic authentication, not a human signup study. A seeded twelve-activity completion validates save/summary/resume mechanics, not reliable full live course generation or learning effectiveness.

No new model calls were needed to write this submission. Public links were checked read-only; a successful entry page is not a deployed end-to-end evaluation. Complete live lesson authoring, independent expert review, new beginner/accessibility sessions, human signup and the demo video remain pending. The owner should review this disclosure and the writing before hand-in; no such final human approval is fabricated.

## Final-project addendum

Replit Agent assisted with a visual-only redesign request in the development preview. ChatGPT (Bob) helped brainstorm and revise the pitch, build the one-slide presentation, generate its bridge illustration, and edit the speaker notes and practice script. The project owner selected the name **JoBridge**, the slogan and visual metaphor, asked to broaden the pitch from STEM PhDs to STEM graduates, and reported presenting and submitting the slide.

ChatGPT also helped draft the final PRD and the implementation and ethics reflection, link them from the README, and update this disclosure. The drafts use the preserved tests, feedback and project decisions; they do not imply unaided writing or new testing. The project owner should review the reflection for accuracy and personal judgment before submitting. This documentation update did not change the application, run new model evaluations, or submit materials through Canvas.
