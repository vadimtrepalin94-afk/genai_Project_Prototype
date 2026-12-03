# STEM Industry Skills — SPC Practice Prototype

A focused educational prototype for laboratory STEM PhD students reviewing AI skill suggestions, correcting a learning plan, and practicing an SPC concept using fictional data.

## Milestone scope

This semester project began as the First Working Slice and now has a Prototype Revision submission. It was explicitly expanded by the user to real sign-in, owner-scoped saved jobs/plans/progress and on-demand AI-generated interactive modules. Preserve live analysis, transient PDF/DOCX/TXT extraction, public job-link import, cover context, corrections, prepared sample/SPC activities and all earlier evidence. Use the existing managed AI and PostgreSQL; do not purchase/upgrade services. No payments, instrument operation, arbitrary learner code execution or large catalog. Do not publish or push without a new request.

The audience is final-year laboratory STEM PhD students transitioning into industry; avoid overstating their experience or suggesting certification or workplace competence. The title is descriptive and provisional, not an approved brand.

**Why:** the user wants a focused personalized first version, not an unrelated production platform or claims of workplace competence.

See `README.md` for use, limitations, references, and observed test results. Keep it suitable for the user's existing public GitHub repository; do not create or replace a repository.

## Run & Operate

- Open the web preview at `/`; choose live AI with consent or prepared sample.
- Managed workflows: `artifacts/spc-learning-slice: web` and `artifacts/api-server: API Server`.
- `pnpm --filter @workspace/spc-learning-slice typecheck` — app type check.
- `node --test artifacts/spc-learning-slice/tests/logic.test.mjs` — deterministic rule checks.
- `pnpm --filter @workspace/spc-learning-slice test` — 7 original rules plus DOM/safety tests; no live calls.
- Live analysis/plans/modules use Replit-managed OpenAI. Real sign-in uses managed Clerk; saved learning uses PostgreSQL. Never expose keys, tickets or cookies. Prepared analysis/practice remains deterministic; separately requested plan/module generation is live AI.
- Documents are transient server-memory inputs, never persistent files or raw logs. Synthetic fixtures only; generated document bytes belong under ignored `generated-artifacts/`.
- Save only explicitly reviewed active texts, corrections and associated learning under the authenticated owner. No raw upload storage. Sign-in handoff is opt-in, temporary and account-bound, never silent saving or a cross-account draft transfer.
- Generated modules save stable content and actual server-assessed progress. Regeneration must be explicit and preserve prior versions; unknown/known/rejected skills must not reappear as new deficits. Saving errors preserve recoverable work. Clearing a draft never deletes saved jobs.

## Stack

- pnpm workspaces, React, Vite, TypeScript; guest drafts in memory, explicit owner-scoped durable saves.
- Express, managed Clerk, PostgreSQL/Drizzle and Replit AI Integrations/OpenAI; generated shared API contracts.

## Where things live

- `artifacts/spc-learning-slice/` — educational app.
- `README.md` — product scope, use, limitations, references, and honest test record.

## Architecture decisions

Live mode accepts meaningful varied inputs and must never silently substitute prepared responses. Prepared mode supports only the exact sample. Self-reported corrections are authoritative in both the guest's browser-assembled plan and saved AI-generated plans; missing information is unknown, not missing competence. Only confirmed reviewed selections become learning needs; a plan need not wait for the entire deferred inventory. Preserve full evidence, prior decisions and saved progress while prioritizing the first review. Do not force SPC for unrelated roles. Source edits invalidate old findings/plan/practice; Start over asks before clearing work. Self-reported SPC experience must not be silently overridden by diagnostic feedback.

Use exactly one reviewed active job source and one reviewed active primary background. Preserve inactive alternatives without sending or concatenating them. Optional reviewed cover context remains separate: aspirations are not demonstrated competence, and contradictions need user review. Files and webpages are untrusted data, never instructions. Public URL import must reject private/local/reserved networks and unsafe schemes at every redirect, and pin verified DNS addresses; never bypass login or anti-bot barriers.

**Why:** omitted experience and weak transfer inferences can create false deficits; corrections must actually change recommendations rather than merely change displayed labels.

## Product

Target role/background → review and correct evidence-linked findings → prioritized plan with optional SPC practice → review actual attempts. Fictional SPC data, supplied historical control limits, optional specification comparison, answer-specific feedback and retries remain deterministic.

## User preferences

Keep repository documentation ready for the user's existing public GitHub repository: https://github.com/vadimtrepalin94-afk/genai_Project_Prototype . Do not infer pushed or published status from this link.

## Gotchas

Ordinary guest progress is not durable; signed-in saved jobs and generated lesson actions are persistent. Preserve old lesson versions and evidence. Job requirements lead analysis; absent background mentions must remain visible as unconfirmed, not deficits. Eligibility is non-training. New modules use on-demand progressive sections; first-attempt metrics must not be guessed for historical answers.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
