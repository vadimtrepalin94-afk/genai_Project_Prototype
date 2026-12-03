# Submission validation, versions and access

**December 3, 2026.** This record separates current checks from retained historical evaluations. No product code, authentication settings or user records changed while preparing the written submission. No new live-model evaluation, deployment, recording, purchase or Canvas action was performed.

## Version provenance

| Record | Verified version / meaning |
|---|---|
| Application inspected before documentation | `b2d31afb824f399656dc9375e803e132fd9c1cb7`; working tree initially clean |
| Latest shortlist implementation | `6a9f99097eabc3f445c2dc07442fc337c0080ab3`; all **22/22** recorded shortlist source SHA256 values match this commit and inspected HEAD |
| Reliability final-source snapshot | All **8/8** recorded fingerprints match `de4339d7cff9a1a9ca03561851e06d2336c41327`; current source matches **7/8**, with the learning domain subsequently changed for shortlist persistence. Analysis-provider fingerprint remains unchanged. |
| Original failed five-case run | `034bb44249fdc2ce1ec6afa63a55b21677291f00`; original Fail/Partial/Pass/Partial/Pass retained |
| Original exact-sample limitation | `783aff47e44f5937606659f1f3367897806bc819`; direct logic returned unsupported |

Historical evidence says “uncommitted” because it was captured before later commits. Fingerprint matching supplies the later mapping; it does not relabel intermediate tests or rerun them retrospectively.

## Fresh submission-only checks

Executed **04:35:49–04:36:10 UTC**, application source at inspected HEAD, with documentation edits only:

| Check | Actual result | Boundary |
|---|---|---|
| `pnpm --filter @workspace/spc-learning-slice test` | Exit 0; **7 Node + 100 Vitest = 107 checks**, 9 Vitest files | Local rules/DOM/contract checks; mocked responses are not live-model evaluation |
| `pnpm run typecheck` | Exit 0; shared references and workspace artifact/script checks passed | Static checks, not browser/auth proof |
| `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/spc-learning-slice build` | Exit 0 | Nonfatal >500 kB chunk advisory; no deployment |
| Source fingerprint comparison | 22/22 shortlist files match current app | Retained December 3 behavior evidence applies to these source files; older five-case suite remains versioned separately |
| Documentation links and required sections | **116 relative links**, zero missing files; 11 required-content presence checks passed | README and Markdown evidence/docs; external access checks are separate below |
| Public-safe file screening | Zero matched credential/token/private-key/cookie patterns; no tracked uploads, dependency trees, compiled bundles or generated-artifacts paths | Pattern screening cannot establish absence of every possible sensitive value |

Machine-readable essentials are in [submission validation evidence](evidence/submission-validation.json). Full new command outputs remain ignored under `generated-artifacts/submission-validation/`, not copied into public source as build artifacts.

## Read-only URL and repository checks

- https://genai-VT-Project.replit.app/ — anonymous HTTP **200**, expected product title. Deployment metadata reported public visibility and a successful build.
- https://genai-VT-Project.replit.app/api/analysis/status — HTTP **200**, configured Replit/OpenAI analysis, `gpt-5.4-mini`. No analysis/model request made.
- Delivered public frontend included **Review remaining skills** and **Use prioritized review** labels. Public JavaScript SHA256: `a2bba74a47adf96a678809146d0358e67fe977f3354546625239c49bd9949f3e`. It differs from the local build: environment/build differences or version differences are possible. **Exact deployed commit and end-to-end parity remain unverified**, not declared current or stale.
- Development preview: https://dc8e9dc8-d50c-46fb-911c-591a8ebcd75f-00-1dsmww861wey2.riker.replit.dev/ — HTTP **200**, expected title. Anonymous HTTP requests here do not establish every reviewer's browser access.
- GitHub public API returned HTTP **200**, `private: false`, exact repository `vadimtrepalin94-afk/genai_Project_Prototype`, default branch `main`.

These checks establish reachable entry resources, not deployed AI correctness, human signup, cross-user isolation or completion/resume. Existing functional evaluations were development-only. No runtime redeployment was requested or performed with this submission.

## Git delivery and public safety

Configured `origin` is the managed Git transport `https://github.replit.internal/vadimtrepalin94-afk/genai_Project_Prototype`, corresponding to the public repository above. Fetched remote main was `4c9fb149b15e3612c594dead8682e2619d37566b`; it was an ancestor of local HEAD, with **two local-only commits and no remote-only changes** at inspection.

The owner explicitly authorized a normal push of the completed documentation plus current prototype history. No force-push, repository replacement or remote overwrite is authorized. The submission commit is identifiable in the [history for this file](https://github.com/vadimtrepalin94-afk/genai_Project_Prototype/commits/main/docs/submission-validation.md); this pre-push validation record does not invent its own commit hash. The final handoff reports the actual verified remote SHA after delivery.

**Post-push correction:** initial submission commit `628394da551d64110170e757307263317a237afe` was successfully pushed and independently verified through public GitHub main/API and raw file downloads. The repository-visible link check then found **four missing targets**, despite the local 116-link check passing: `/etc/.gitignore` globally excludes `*.log`. The follow-up replaces those historical links with a [tracked sanitized check summary](evidence/check-summaries.json), leaving original ignored logs intact. This is a documentation-delivery defect and correction, not an application test rerun or erased historical failure. The follow-up is pushed normally; final remote/link verification is reported in the handoff.

Public-safe preparation includes only synthetic/de-identified evidence and selected existing screenshots. No original uploads, database dump, session/ticket/cookie values, secrets, dependency directories, compiled bundles or ignored raw traces are added. Pattern screening is an additional check, not a guarantee against every possible sensitive value. Historical sanitized test logs remain evidence, not a substitute for their method labels.

## Still pending

Full live-generated lesson completion remains **Partial**. Current signed-in shortlist browser resume, human signup, expert assessment, human beginner/accessibility and physical-device validation are not newly claimed. The **video, Drive access verification, README video link and actual Canvas upload remain pending**; see the [checklist](demo-video-checklist.md). A successful Git push does not complete those steps.
