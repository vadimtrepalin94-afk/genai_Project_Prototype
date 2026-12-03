# First Working Slice — historical test attribution

This preserves the original README's manual-test record separately from the current revision. It does not establish human usability of later AI, authentication or shortlist features. The [pre-submission README snapshot](https://github.com/vadimtrepalin94-afk/genai_Project_Prototype/blob/b2d31afb824f399656dc9375e803e132fd9c1cb7/README.md) retains the complete earlier automated tables and chronology.

## User-reported manual results

Testing occurred **October 16–17, 2026, America/New_York**. Replit Agent documented these results but did **not** independently perform the manual tests.

| Test | Input or action | What happened | Pass, partial, or fail |
|---|---|---|---|
| Typical case: introductory flow, incorrect-answer recovery and restart | Complete the introductory flow and all four questions; deliberately select an incorrect answer, retry and correct it; select Restart | The user completed the flow and all four questions. The incorrect answer produced incorrect-answer feedback and a retry, and the user corrected it successfully. No crash occurred. Restart cleared all inputs and started over. | Pass |
| Challenge case: existing SPC experience | Select existing SPC experience and use the harder exercise | The user reported that the app adjusted the experience level and provided a harder exercise, and reported “Test 2 passed.” | Pass |
| Invalid/empty case: both fields empty | Submit with both fields empty, then fill them | The user reported a warning that both fields were empty and could continue by filling them. Exact warning text was not recorded. This does not establish that a complete post-validation learning flow was retested. | Pass |

## Earlier automated and preview checks

The October 17 record separately reported seven deterministic rule checks, a passing frontend type check/build, inline validation/unsupported-input and route logic checks, and a static preview capture. It did not establish a complete Agent browser walkthrough, chart verification, physical-device testing or a new human study. Later live-model/browser/authentication checks have their own dates, source fingerprints and limitations.

See the [current submission](prototype-revision-submission.md) rather than treating older Pass labels as current all-feature certification.
