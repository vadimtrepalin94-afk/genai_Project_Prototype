---
name: Grounded AI suggestions
description: Why structured AI skill analysis still needs evidence validation and explicit uncertainty
---

Treat schema-valid model output as untrusted evidence, not verified analysis. Validate each finding independently; exclude unverifiable job requirements and downgrade unverifiable background evidence to unknown, with a visible note. Do not silently replace live failures with prepared analysis.

**Why:** live evaluation produced both useful interpretations and failures despite structured output. One invalid citation should not invalidate unrelated grounded findings, and missing background evidence must not become a learner deficit.

**How to apply:** keep continuous original-source excerpts visible. Tolerating punctuation/case during matching is acceptable only when displaying the actual source excerpt, not a rewritten quotation. Preserve failed attempts in evaluation records; a later successful retry does not erase them.

Structured lesson output and a separate model critique are not sufficient evidence of instructional quality.

**Why:** live sections passed structural/API checks but repeated questions across sections, exposed sequencing answers and used implausible distractors. An interaction-variety assertion also caught a beginner module composed entirely of one question type.

**How to apply:** distinguish execution/structure passes from content-quality review. Inspect actual beginner and intermediate questions, including distractors, context, order and grading; retain failed attempts rather than describing a successful API response as validated training.

Quality-review prompts must describe the actual grading mechanism and learner level, with irrelevant compatibility metadata removed.

**Why:** the stronger critic rejected ordering activities because it mistook an unused single-choice compatibility field for their key; it also applied intermediate expectations to beginner content. A capable model can produce confident false positives when given misleading assessment metadata.

**How to apply:** review only fields relevant to the interaction, and mechanically test that the model's own example answer passes the same rubric as the learner's response. Materialize globally indexed objective text for reviewers rather than expecting them to distinguish global indices from section-local objective lists.

Separate failures of generated teaching from failures of the model critic; preserve both rather than treating every rejection as an independently verified content defect.

**Why:** actual review runs rejected useful-looking sections while describing objective indices against the wrong list. Other rejections identified genuine assessment-scope problems, such as asking for several numerical outputs while grading only some keyword values. A model's diagnostic is evidence that a gate rejected output, not independent proof of its allegation.

**How to apply:** keep accepted synthetic content and exact rejection diagnostics in evaluation evidence. Bound authoring attempts; preserve existing content/progress on failure. Written keyword rubrics are suitable only for a few disclosed qualitative concepts, not exact-number or semantic grading.
