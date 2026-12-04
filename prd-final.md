# JoBridge: Final product requirements document

**Vadim Trepalin | ESTM 60244, Generative AI + Algorithmic Systems**

## Problem and primary user

JoBridge helps STEM graduates moving into industry understand where their experience fits a specific job and what to practice before applying. Job postings describe skills in industry terms that may differ from the language graduates use for coursework or research. Conversely, a familiar term can hide a real difference: using Python to analyze data is not the same as using Python to control instruments. A résumé alone rarely makes either distinction clear.

The prototype began with final-year laboratory STEM PhDs, whose transition I know firsthand. The final product positioning includes bachelor's, master's and PhD graduates with STEM backgrounds. The retained evaluation is concentrated in lab-to-industry cases, especially optical instrumentation and manufacturing quality. It does not validate the product for every degree or industry role. The intended outcome is a clearer, evidence-backed account of the learner's fit and a short list of real skill gaps worth working on, not a hiring score or a promise of an interview.

## Central user journey

1. **Bring a role and a background.** The learner provides a job posting and résumé or typed background. They can paste text, review supported imports or load the fictional prepared sample. They check the extracted text and consent before requesting live analysis.
2. **See where the experience fits.** The app inventories requirements from the posting first. It then compares those requirements with the learner's evidence, shows relevant excerpts, and distinguishes core from preferred requirements. It also separates items like eligibility requirements from skills someone can practice.
3. **Confirm what is actually missing.** The learner reviews a prioritized set, corrects interpretations, adds omitted experience, or marks a skill as known or irrelevant. They can open the remaining inventory without rerunning analysis. Unreviewed or unsupported items stay unconfirmed.
4. **Build a plan and practice.** Confirmed needs guide the initial plan. A guest can try the prepared statistical process control (SPC) exercise when relevant. Signed-in learners can explicitly save jobs, corrections, plans and progress and request later lessons. A failed generation stays visible as incomplete rather than counting as completed work.

## Features and status

| Status | What the submitted prototype does |
|---|---|
| Functional, live AI | Compares varied job and background text and produces an evidence-linked review. Saved plan generation is available for confirmed needs. |
| Functional, deterministic | Supports reviewed text imports, a prioritized editable skills review, saved-job ownership and progress tracking. Some job sites require manual paste or upload; scanned documents are not OCR'd. |
| Prepared rather than live | The fictional sample and reviewed SPC practice use prepared content. Guest plan assembly and stored answer keys, sequences and disclosed keyword grading do not require live AI. |
| Manual | The learner chooses what to share, checks extracted text, corrects interpretations, confirms needs and chooses whether to save. |
| Partial or planned | Live lesson authoring exists but is not consistently reliable through completion. Wider role coverage, independent content review and learning-outcome validation are future work. |

## AI role and implementation

The web interface (React) sends reviewed job and primary background text, and optional separately reviewed cover context, to an Express backend. Via Replit AI Integrations, OpenAI `gpt-5.4-mini` extracts a job-first inventory and proposes evidence-linked matches, possible needs and clarifications. OpenAI `gpt-5.4` supports requested saved plans and lesson authoring, including a separate question-quality critique. A matching rule can recognize the word “Python,” but framing, context and different descriptions of the same skill make keyword matching alone a poor fit. AI is useful for interpreting those differences, while the app uses deterministic checks where rules can reliably enforce eligibility, grading and persistence.

The learner can see the underlying evidence and override an interpretation. Only confirmed, eligible needs can drive the plan. Clerk handles sign-in, and PostgreSQL keeps the records the learner explicitly saves. Original upload files are transient extraction inputs; reviewed text goes to the model only on the live flow after consent. The prepared path is separate and can be tried without a model call.

## Evaluation and decisions

1. **Use the job posting as the starting point.** The original exact-sample prototype rejected a non-sample optical instrumentation case. The revision accepted the same input in three live analyses. Findings still varied in count and classification, so the result supports varied inputs, not identical or reliably correct interpretations. See the [same-input comparison](docs/prototype-revision-submission.md#same-input-beforeafter-and-repeat-variability).
2. **Let learners correct and defer.** Feedback showed that an exhaustive first review was hard to get through. A later synthetic browser check reduced 51 source entries to 34 distinct competencies, with 15 shown initially and 19 still available. In a separate live correction case, adding ellipsometry experience removed it from the plan while keeping the confirmed uncertainty-analysis need. See the [feedback decisions](docs/peer-feedback-decisions.md) and [shortlist evidence](docs/skill-review-usability-revision.md).
3. **Treat lesson reliability as unfinished.** The retained five-case development retest recorded four passes and one partial. The first live lesson section worked in the partial case, but the next section failed quality checks. A seeded exercise confirmed software mechanics separately, not end-to-end live lesson quality. See the [test table](docs/reliability-retest-results.md#test-results).

## Limitations and next priority

JoBridge is for exploration and preparation. Evidence excerpts do not prove that the AI interpreted the experience correctly. Exercises do not establish workplace proficiency or replace supervised practice. The most valuable next step is to complete a full live lesson journey and have a subject specialist check its explanations, tasks and scoring. Then test the review with STEM graduates across degree levels and observe whether they can find deferred requirements and describe their fit accurately. The retained functional tests were development checks; they do not establish public deployment parity.
