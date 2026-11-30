# Anonymized peer feedback and revision decisions

Source: feedback themes supplied by the project owner. These are anonymized summaries, not invented quotations, participant counts, interview transcripts, or a claim of a new usability study.

| Feedback theme | Decision for this revision | Evidence / boundary |
| --- | --- | --- |
| Arbitrary jobs were rejected; requests for live AI | Add an explicitly live job/background analysis mode, retaining a separately labeled prepared sample | Compare the exact optical baseline before/after in [revision evidence](revision-evidence.md). No prepared output is silently labeled live. |
| Restart was hard to find | Show Start over throughout, with confirmation before clearing work | Handler and static layout checks can verify implementation; human discoverability testing remains pending. |
| Interactive SPC, challenge routes, and feedback were strengths | Retain existing questions, chart data, explanations, answer-specific feedback, and retries | Only SPC is an implemented interactive topic. Other plan items are learning recommendations, not completed courses. |
| Requests for mobile and beginner usability | Preserve a readable single-column layout, wrap controls, clarify statuses and learning level, show actionable errors | Static desktop/mobile captures do not establish a mobile walkthrough or beginner usability. New human usability evaluation remains pending. |

## Concrete uncertainty/correction risk safeguard

**Risk:** a learner omits HPLC or ellipsometry from a short summary; AI labels the omission as incompetence and assigns unnecessary remedial work.

**Safeguards:** show verbatim job/background excerpts, distinguish required/preferred, label missing or ambiguous experience as **unknown**, and require review of every status before generating a plan. An explicit user choice of existing experience moves that item to strengths rather than learning-gap tasks. A rejected inference is excluded. Added evidence and level choices remain visible. The final plan is assembled by deterministic rules from the corrected choices, not a second unreviewable AI inference.

**Residual risk:** an AI interpretation can still be wrong despite real citations. A quotation proves text was supplied, not that the inferred skill mapping is correct. User review is not a substitute for an expert assessment.

## Draft AI-use disclosure for the assignment

Replit Agent assisted with implementing and documenting the prototype, including API contracts, interface/state changes, deterministic planning rules, and automated checks. Runtime live analysis uses OpenAI through Replit AI Integrations to suggest evidence-linked requirements, transferable experience, potential needs, uncertainty, and learning steps. Learner text is sent for that analysis only after consent. The learner reviews and corrects findings before local rules assemble a plan. Prepared SPC lessons, chart values, answer evaluation, and feedback remain deterministic and are labeled separately. AI output can be inaccurate and does not establish professional proficiency. User-reported manual tests are attributed separately from Agent-run API/logic checks. The project owner must review and adapt this draft to their institution's disclosure requirements.

## Pending human deliverables

- Demonstration video for this revision: **pending**.
- Human usability testing of this revision, including beginner/mobile tasks: **pending**.
- Expert validation of AI learning recommendations: **pending**.
