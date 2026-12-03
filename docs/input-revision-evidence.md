# Reviewed inputs revision — evaluation evidence

> **Historical stage record.** These import checks retain their original methods and outcomes. Current product/evaluation and delivery status are in the [Prototype Revision submission](prototype-revision-submission.md); do not treat earlier no-push/no-publish statements as a current status check.

This revision preserves the earlier [live-analysis revision record](revision-evidence.md), including failed attempts and all three optical baseline requests. It does not overwrite or rerun that exact baseline.

## Criteria recorded before execution

All document fixtures will be generated from fictional text; no real résumé, personal document or credential belongs in the repository. Generated PDF/DOCX/TXT bytes and large browser outputs are ignored under `generated-artifacts/`. Evidence below will distinguish actual browser actions, mocked browser responses, API requests, and pure logic tests.

| Test | Input or action | Success criteria | Planned method |
| --- | --- | --- | --- |
| PDF/DOCX/TXT extraction | Upload synthetic text-bearing files in each supported format | Return readable original text and filename, never call AI during extraction; inspect/edit before analysis | Actual extraction API; browser if available |
| Text-only flow | Paste meaningful job/background without any file or cover letter | Existing live/prepared path remains usable; only active text sent | Browser/DOM and regression tests |
| Optional cover letter | Upload supplemental aspirations and an explicit SPC contradiction | Primary background still mandatory; aspiration is not skill proof; conflict flagged for review; excluded cover not transmitted | API/logic plus browser request inspection |
| Public job link | Import one accessible individual public posting if possible | Extract actual role text, not login/navigation; display source and editable text; honest fallback if inaccessible | Actual public URL API request |
| Blocked/unreadable link | Simulate/access login, blocked, expired or generic pages | Helpful explanation plus immediate paste/file recovery; no successful job extraction claimed | Classifier/network logic and browser fallback |
| Unsafe URLs and redirects | Local/private/reserved IPs, DNS rebinding/mixed results, non-web schemes and private redirects | Reject without connecting to private resources; validated address pinned for each hop | Pure transport/validation tests and API rejection |
| Invalid files | Missing, empty, oversized, malformed, wrong-format and image-only PDF | Bounded rejection, actionable message, no unrelated input loss; no fabricated OCR | Actual extraction API plus browser |
| Source switching | Populate alternatives, switch active source, return, remove/replace | Preserve inactive drafts/files, label active source, never concatenate alternatives or duplicate background | Browser and state tests |
| Correction propagation | Edit extracted text and cover inclusion after prior analysis | Send reviewed edited text only; invalidate stale findings/plan, preserve unrelated inputs | Browser request inspection and state tests |
| Existing learning flow | Existing SPC rules, DOM routes and corrected-plan checks | Previous functionality still passes, no new course completion claims | Existing suites and browser where feasible |

## Actual results

### Environment and methods

Tests ran against the running development app and API. The real browser used **Chromium 155.0.8059.79**, launched through Playwright with the environment's existing Chromium executable. No browser download, purchase, credit purchase, plan upgrade, publication or GitHub push was performed. Managed AI was already configured and actual provider analysis succeeded; no credential values were inspected or recorded.

Unlike the earlier revision (where browser interaction was unavailable), this revision includes actual interactive browser checks. That does not retroactively change the methods or outcomes in the earlier evidence.

| Test | Input or action | What happened | Pass, partial, or fail | Next step |
| --- | --- | --- | --- | --- |
| PDF/DOCX/TXT extraction | Real multipart API uploads of generated fictional background PDF/DOCX/TXT, job TXT and cover TXT; browser replacement through all three formats | All five API success cases returned original text matching the fixture after whitespace normalization and the expected filename. Actual browser uploads displayed editable extracted text and retained typed alternatives. Extraction made no AI request. | Pass | Review complex real-world layouts using de-identified examples; extraction is not a layout-fidelity guarantee. |
| Text-only and SPC regression | Actual browser chose prepared mode, loaded the fictional sample, reviewed findings and completed intro plus optional challenge | No upload or cover letter was required. Wrong introductory answer showed feedback and retry; corrected answer and next action succeeded. Chart/table were present. Challenge answer was accepted and review used the fictional-practice wording. | Pass | New human usability review remains pending. |
| Reviewed text and optional cover sent to live AI | Browser uploaded job TXT, background DOCX and cover TXT, edited job/background, reviewed each and consented | Actual request contained exactly one edited job, one edited primary background and the separate cover text. Final live response was 200, with aspiration, contradiction and context notes. The SPC conflict was unknown, not a confirmed deficit. User-selected SPC experience moved it to strengths. Back/edit of the extracted background unticked review and invalidated old findings/plan. | Pass on final recheck | Semantically subtle contradictions still require human review. See the earlier mislabeled-category failure below. |
| Cover not required / not a substitute | API submitted cover-only with empty primary background; browser tried missing primary, failed cover replacement and explicit exclusion | Cover-only input returned 400 `INVALID_INPUT`. Browser required primary background. Failed cover showed recovery; explicit exclusion allowed a text-only analysis request with no `coverLetter` field. The request-capture response for this exclusion assertion was a deliberately mocked 502, **not a successful live analysis**. | Pass | None required for this path; do not describe the mocked response as a provider test. |
| Public job posting | Actual API and browser imported `https://job-boards.greenhouse.io/anthropic/jobs/5390811008` | Returned 200 and “Applied AI, Research Engineer”, with 9,363 characters of role content in the recorded API request. Browser displayed the source, allowed editing and retained link/upload/text alternatives. A mocked analysis-response capture proved the edited active link text, not the inactive typed/file content, was sent. | Pass | Public postings can change or expire; no promise that this URL will remain importable. |
| Expired / blocked / generic page recovery | Actual request/browser visit through importer to `https://www.linkedin.com/jobs/view/0/`; controlled transport/HTML tests for 401/403/429, login, anti-bot, generic and expired pages | The LinkedIn URL returned 422 `EXPIRED_LINK`, **not a successful LinkedIn posting import** and not evidence that all LinkedIn pages are blocked. Browser exposed immediate paste/file recovery and preserved the primary background and typed job draft. Controlled blocked/login/navigation fixtures were rejected rather than returned as jobs. | Pass | Other live LinkedIn/Indeed pages and actual anti-bot services were not systematically tested. |
| Invalid/unsafe files | API tested empty TXT, 5 MiB + 1 byte TXT, malformed PDF/DOCX, unsupported DOC, binary TXT, image-only and blank PDFs, encrypted PDF, 21-page PDF | All ten rejection cases returned the expected actionable error/status. Image-only/blank PDFs returned `NO_PDF_TEXT` with an explicit no-OCR explanation; encrypted PDF returned `ENCRYPTED`; page/file bounds returned 413. Browser checked empty, oversize and image-only replacements while retaining earlier extraction and unrelated job text. | Pass | Not a security certification or exhaustive malformed-file corpus. |
| URL network protections | API rejected loopback/metadata/IPv6 loopback/file-scheme URLs; pure tests exercised alternative IP representations, private/reserved/mapped addresses, mixed DNS and private redirects | All rejected. Mock transport saw only the verified public address; a private redirect was rejected before a second connection. No private-network request was intentionally made. The actual public fetch used the pinned-address code. | Pass | Independent security review before public scaling; malicious live DNS rebinding was not staged. |
| Mobile and keyboard | Actual browser at 390×844; Enter on native file input, DOCX chooser, Space on review checkbox, protected reset | Native file chooser and review worked via keyboard; no horizontal overflow was measured. Keep working retained extracted text; confirmed Start over cleared job and inactive background extraction. | Pass | This is mobile-viewport browser testing, not physical-phone or assistive-technology testing. |
| Existing checks/build | Run original Node suite, Vitest, workspace typecheck, frontend production build and API workflow build | **7 Node + 41 Vitest = 48 passed**, zero final failures. All workspace typechecks passed. Frontend and API/worker built successfully; workflows served the app. | Pass | No publish was performed. |

### Evidence files and repeatable commands

- [Final 21 actual API assertions](evidence/input-api.json), including expected statuses/codes and observed original-text matches.
- [Actual public-link API results](evidence/input-link-api.json): successful public posting and failed LinkedIn test URL. Public job evidence stores a short excerpt/hash, not a learner's personal document.
- [Final six browser cases](evidence/input-browser-final.json), with explicit methods and mock boundaries.
- [Final browser-to-live-AI request/response](evidence/input-browser-final-live-cover.json), using synthetic documents and corrections only.
- [Initial interrupted browser run](evidence/input-browser.json), [intermediate browser run](evidence/input-browser-recheck.json), and [initial live cover response](evidence/input-live-cover.json). Failures were not removed or relabeled as passes.
- [Desktop initial page](evidence/input-initial-desktop.jpg), [actual browser cover-letter review](evidence/input-cover-browser.jpg), and [actual 390px keyboard/upload scenario](evidence/input-mobile-browser.jpg).

Commands actually used:

```sh
pnpm --filter @workspace/spc-learning-slice test
pnpm run typecheck
PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice build
node artifacts/spc-learning-slice/tests/evaluate-input-api.mjs
TEST_EVIDENCE_PATH=docs/evidence/input-browser-final.json node artifacts/spc-learning-slice/tests/evaluate-input-browser.mjs
```

The last command uses the existing `/repl/tools/bin/chromium`, actual development services, a currently accessible public posting saved by the link evaluation, and **one real AI analysis** on its successful final run. It also uses explicitly identified mocked analysis responses for request inspection. Do not present those mock responses as live AI results. A later rerun can incur normal managed-AI usage and can fail if the public posting changes. Synthetic fixtures are generated by `tests/input-fixtures.mjs` under ignored `generated-artifacts/input-tests/`; real personal documents must never replace these fixtures in Git.

### Failures found and corrected

1. **Instrumented preview failed although isolated tests/typecheck initially passed.** Explicit JSX generic type arguments were corrupted by preview metadata insertion, so initial browser cases could not reach the form. The initial run was stopped. Strongly typed component aliases outside JSX fixed the preview; final browser cases passed. A temporary inference-only fix caused a TypeScript union mismatch; the alias fix preserved types and passed the final workspace check.
2. **Browser test selector defect.** The first full prepared-flow attempt indexed a shrinking collection of confirmation buttons and timed out. Changing the test to repeatedly select the first remaining button resolved it; this was a test-harness defect, not a learner-flow failure.
3. **AI category contradicted its own explanation.** The initial real cover response labeled an explicit SPC conflict `experience_claim`, even while its explanation said the sources directly conflicted. The original response is retained. A deterministic grounded opposite-claim check now promotes such notes to reviewable contradictions (and can flag directly parallel opposite statements even if omitted by the model). Affected findings become unknown. The final actual provider request returned usable aspiration/contradiction/context notes and the browser required conflict review before confirmation.

No result asserts universal link importing, perfect contradiction detection, unrestricted document parsing, employer verification, professional proficiency or production-grade security.

### Implemented limits and unexecuted coverage

- Upload deadline 30 seconds; extraction worker deadline 20 seconds; browser upload/extraction deadline 60 seconds. At most two extraction workers, with a 128 MiB V8 old-generation cap each; these limits are not a complete process-RSS guarantee.
- PDF 5 MiB / 20 pages; DOCX bounded to 500 archive entries, 10 MiB expanded metadata total and 2 MiB document XML; extracted text cap 100,000 characters; reviewed AI input cap 12,000 characters per field.
- Job import: public HTTP/HTTPS only, standard ports, 15-second total deadline, at most three redirects and 2 MiB downloaded/decoded HTML. No browser automation against source sites, login, credentials, anti-bot circumvention, embedded-document actions or OCR.
- Implemented timeout/worker caps were inspected and ordinary bounded requests succeeded. Deliberately stalled uploads, memory exhaustion, every archive/encoding/layout variant, every website, physical devices and screen readers were **not run**.
- Demo video, new human usability sessions and independent security/expert review remain **pending**. Prior user-reported tests remain attributed to the user in the README; these automated browser checks are not human usability sessions.
- No new published/reviewer-access claim is made. This revision remains in development; no purchase, upgrade, publish or push was performed.
