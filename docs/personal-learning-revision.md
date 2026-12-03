# Personal learning revision — evaluation record

> **Historical stage record.** Results below apply to that version, including its actual failures and test-fixture boundaries. Use the [Prototype Revision submission](prototype-revision-submission.md) for current chronology, the later live-authoring blocker and shortlist verification. No older Pass is silently promoted to a current all-feature pass.

Earlier baseline and evaluation records remain unchanged. This revision adds real account-scoped saving and AI-generated interactive learning; it does not retroactively change earlier tests or their methods.

## Criteria declared before execution

The criteria below were recorded before execution; outcome columns were filled afterwards. Runner timestamps record **2026-11-30 UTC**. These are Agent-run checks, not the owner's October 16–17 manual tests.

| Test | Input or action | Success criterion | Actual outcome | Pass, partial, or fail |
| --- | --- | --- | --- | --- |
| Guest handoff | Synthetic imported job/background; review, sign in, explicitly save | Reviewed text/corrections retained without re-entry; no silent account attachment | Real Clerk cookie session, explicit database save; controlled first-save 503 retained draft and retry succeeded | Pass |
| Durable resume | Generate plan/module, attempt questions, reload and use another session | Same saved content and exact attempted/draft exercise state restored | Real saved lesson hash and progress matched after reload and an independently signed-in browser context | Pass |
| Corrections and uncertainty | Confirm experience, reject a finding, retain unknown/preferred | Actual AI plan uses only confirmed learning needs, no fabricated deficits | Python corrected to known and a finding rejected; real plan mapped only to retained SPC need, at chosen intermediate level. All-known source edit later produced zero modules | Pass |
| Interactive lesson | Wrong answer, hint, simpler explanation, retry, practical scenario, completion, optional harder work | Server evaluates real attempts; opening is not completion; user controls support | Actual AI lesson had required knowledge/scenario exercises plus optional harder question. Wrong answer, hint, simpler support and correct retries persisted; completion followed both required correct answers | Pass |
| Multiple jobs and deletion | Add second job, edit/reopen first, confirm deletion | Saved jobs remain independent; deleted job's nested learning removed | Real UI created/saved second prepared-SPC job, restored Step 4, deleted it after confirmation; subsequent GET 404, other job retained | Pass |
| Isolation | Signed-out caller and a different real test account access another owner's IDs | No viewing, generation, editing, progress changes or deletion allowed | Seven foreign-owner operations returned 404; signed-out operations/create returned 401; foreign-Origin cookie mutation returned 403 | Pass |
| Failure recovery | Controlled provider/save failures and conflicting revisions | Input/progress recoverable; no fabricated fallback; no lost saved content | Mocked HTTP 503 save recovered; mocked HTTP 502 generation retained old work and real retry/history assertions passed; stale update returned 409. Combined browser scenario later stalled on a report-panel selector | Partial |
| Stability/regeneration/reporting | Reopen generated material; explicitly regenerate or reject content | No automatic regeneration; old work archived; rejected content not counted complete | Stable reopen passed. Real regeneration archived completed work and reset new attempts. Separate actual UI report/reject mutation passed using an explicitly seeded observed lesson fixture; rejected attempts returned 409 | Partial |
| Regression/accessibility | Existing rules/import checks, desktop/mobile/keyboard | Prepared SPC/imports preserved; actual method/coverage stated | Final 62 local tests, 21 import API assertions and type checks passed; prepared intro/retry/challenge/Step-4 restore passed; 390px dashboard no overflow and deletion worked. Full keyboard/assistive-tech/physical-device walkthrough not run | Partial |

Only synthetic evaluation data may enter repository evidence. Credentials, session cookies/tokens and raw personal documents must never be recorded.

## What actually runs

- **Real identity:** Replit-managed Clerk was provisioned, not simulated. The app uses Clerk's sign-in/up widgets and cookie sessions through the supported proxy. Test accounts were created through Clerk's Backend API and genuine short-lived sign-in tickets exchanged by Clerk JS. This exercises real identity/session verification, **not** the human email-verification, password or OAuth-provider journey; those remain pending. No credentials were requested from the owner.
- **Real saving:** PostgreSQL via Drizzle; every job aggregate and nested plan/module/progress operation is scoped to the authenticated owner. Revisions reject conflicting or late writes. Original uploaded files remain transient. Only explicit saving stores reviewed active information; ordinary guest drafts are not durable.
- **Real generation:** the existing Replit OpenAI integration, `gpt-5.4-mini`, generated personalized plans and lessons in the actual-service runs. No purchase/upgrade was made. Structured checks constrain corrected skill IDs, levels, prerequisites and exercise shape; they do not prove pedagogical or factual correctness.
- **Rules, not new model calls:** guest plan preview, prepared SPC, answer checking, attempt-based support visibility, completion, scope validation and zero-learning-needs outcomes. Generated hints/feedback/simpler text originate in the saved AI lesson.
- **Stable versions:** normal reopen uses saved content. Explicit lesson regeneration preserves old content/progress in read-only history; plan regeneration retains previous versions. Reviewed source/correction changes invalidate the current-source plan without pretending historical completed work used the new inputs.

## Fixed non-sample baseline comparison

Exact job/background inputs and the original baseline commit `783aff47e44f5937606659f1f3367897806bc819` remain in [the original revision record](revision-evidence.md). Its unsupported result reproduced the old limitation, not intended product value.

This revision's **actual browser + managed-AI** run accepted those exact optical-instrumentation inputs and observed:

- Python instrument control and SPC repeatability monitoring: **required potential gaps**, supported by supplied evidence.
- Optical measurement acquisition: **transferable**; background spectroscopy/data analysis was cited.
- Calibration documentation and troubleshooting: **unknown**, not confirmed deficits.
- Ellipsometry: **unknown and preferred**, not a confirmed lack.
- After the test user marked Python known and reviewed the other findings, the actual plan contained only the retained SPC learning need at **intermediate** level. The real generated module had an explanation, hypothetical example, two required exercises and optional harder follow-up.

That output is in [the first actual-service browser record](evidence/personal-learning-browser-final.json). The later [current-layout recheck](evidence/personal-learning-browser-verified.json) **replayed only that recorded analysis response** to avoid repeating an unchanged model check; its auth, saving, AI plan/module generation and grading remained real. It is not a second independent analysis trial. Earlier three-run baseline variation evidence remains unchanged.

## Evidence and exact methods

| Evidence | Actual coverage / boundary |
| --- | --- |
| [First browser attempt](evidence/personal-learning-browser.json) | Failed before input due to stale Vite React/ReactDOM prebundle mismatch; no auth/AI journey claimed |
| [Analysis assertion attempt](evidence/personal-learning-browser-recheck.json) | Analysis returned 200; an overly narrow skill-name assertion failed before full output capture. Do not infer that spectroscopy experience was absent from the model response |
| [Actual-service browser run](evidence/personal-learning-browser-final.json) | Six cases passed: exact baseline import/live analysis, real sign-in/save, real AI plan/module, assessed attempts, two-session resume, owner isolation. Later stopped because regeneration tools were inside a closed disclosure |
| [Current-layout recheck](evidence/personal-learning-browser-verified.json) | Same six core cases passed after draft/history fixes; initial analysis explicitly replayed. Later expected a literal mocked error instead of the app's normalized safe error |
| [Recovery continuation](evidence/personal-learning-continuation.json) | New real account/job, actual AI plan/lesson and API-assessed setup. Controlled generation failure preserved work; real UI retry generated new content and history assertions passed. Later report input was hidden after the regenerated view reset its disclosure. Entire scripted case remains recorded as failed |
| [Targeted continuation](evidence/personal-learning-targeted.json) | Four cases passed. Real auth/save; prior observed **public AI lesson and actual progress seeded as a synthetic database fixture**, not freshly generated/assessed in this run. Actual report/reject UI, unfinished draft/file SPA retention, complete prepared SPC intro/retry/challenge, durable Step-4 restore, multiple jobs, confirmed deletion, source corrections/409 conflict/zero-needs plan, mobile viewport and logout/different-account boundary |
| [Final local checks](evidence/personal-learning-checks.txt) | Workspace type checks and all 60 tests (7 Node + 53 Vitest) passed. Includes mocked-model scope tests, not real AI for these unit tests. The trailing first production build failed because shell `PORT` was unset |
| [Build recheck](evidence/personal-learning-build.txt) | `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice build` passed; non-fatal bundle-size advisory |
| [Final privacy checks/build](evidence/personal-learning-final-checks.txt) | After account-scoped provider/cache hardening: frontend type check, all **62 tests (7 Node + 55 Vitest)** and production build passed. Two new mocked-transport tests verified late private responses cannot refill a cleared/unmounted editor cache or overwrite a changed job editor |
| [Final handoff/save recheck](evidence/personal-learning-handoff-final.json) | First two browser cases passed with explicitly replayed initial analysis, real Clerk and real database saving/failure recovery after account-scope remounting. All later cases explicitly **Not run** in this focused run |
| [Final targeted account recheck](evidence/personal-learning-account-final.json) | Four targeted cases passed again after privacy changes: real auth/save, explicitly seeded observed lesson, actual reporting/rejection, draft retention/SPC/CRUD/source corrections, and logout/different account. No new model generation or assessment claimed for the seeded initial lesson |
| [Import API recheck](evidence/personal-input-api.json) | 21 existing import assertions passed against running API; original historical import evidence was preserved byte-for-byte |
| [Guest screenshot](evidence/personal-learning-guest.jpg), [generated lesson](evidence/personal-learning-lesson.jpg), [390px dashboard](evidence/personal-learning-mobile-dashboard.jpg) | Actual rendered views; dashboard screenshot includes the clearly identified synthetic fixture job |
| [Real sign-in widget](evidence/personal-learning-signin.jpg) | Final anonymous visual check showed Clerk's email/Google options and sign-up link. No email or OAuth login interaction performed in this screenshot check |

Reproduction runner: `artifacts/spc-learning-slice/tests/evaluate-personal-learning.mjs`. Ordinary `pnpm ... test` does not create accounts or call AI. The evaluation runner does, unless a documented replay/targeted fixture option is explicitly selected. It uses no browser bearer-token plumbing and records no keys, tickets or cookies.

Initial mocked unit tests also failed because a dynamic import resolved the actual SDK in jsdom; no provider call was made. Dependency injection for the test requester fixed that harness issue. Early development compile/runtime errors were fixed; final type checks, production build, current screenshots and actual-service cases passed. Remaining console warnings include development Clerk keys, its CSS-prefix detector, and the build size advisory; no production-readiness claim is made.

Final client privacy hardening replaced the shared account cache/draft scope with separate instances per identity. Old responses cannot populate the next account's cache. Editor mutations ignore completion after unmount/identity change; a late save also cannot discard newer edited source text. Mocked deferred-response tests exercise the race logic, while the focused real-Clerk rechecks cover the normal handoff/account transitions. A forced race with real auth/network timing was **not** run.

Cleanup was independently checked read-only at **2026-11-30T04:39:41.103Z**: Clerk user count **0**, PostgreSQL learning-job count **0**. Earlier runner cleanup counters were optimistic rather than per-deletion verified; the runner now counts only successful removals and records cleanup failures. No new feature rerun is claimed for that instrumentation-only correction.

## Privacy and remaining human work

Guest work is tab-only except an explicitly consented, account-bound 30-minute reviewed-snapshot sign-in handoff. Saved reviewed text, corrections, plan/module versions, attempts and private content concerns live in owner-scoped PostgreSQL. A confirmed job deletion removes its associated aggregate. Prepared SPC/input edits require explicit Save changes; generated lesson actions save automatically. Inactive alternatives and original files are never saved.

**Pending:** full human email/signup/OAuth journey; one uninterrupted recovery/reporting browser rerun without the harness-selector failures; full keyboard/screen-reader and physical-phone walkthroughs; domain-expert review of generated teaching; human usability study and demonstration video. No such results are fabricated. Development auth/data and temporary preview access do not validate production auth, storage or independent reviewer access.

No publish, GitHub push, purchase or plan-upgrade action was performed for this request. Existing public URL must not be treated as this revision.
