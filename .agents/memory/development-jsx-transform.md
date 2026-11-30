---
name: Development preview quirks
description: Instrumented JSX and dependency prebundles can fail despite passing type and isolated checks
---

Use inferred typed props or a typed component alias declared outside JSX rather than explicit type arguments in JSX tags in this workspace.

**Why:** the development metadata transform inserted attributes before a JSX type argument, producing invalid syntax although TypeScript and isolated component tests passed. This is a preview-transform constraint, not a reason to weaken type checking.

**How to apply:** keep component props strongly typed; where inference widens a union, specialize the generic in a component alias outside JSX. Verify the instrumented preview; isolated tests do not exercise this transform.

## Dependency prebundles

Treat the browser's optimized dependency bundle as separate evidence from the installed package versions after React dependency changes.

**Why:** Vite retained an older ReactDOM prebundle after the installed React and ReactDOM versions were aligned. Type checks and package resolution passed while the actual preview was blank with a version-mismatch exception.

**How to apply:** diagnose the version actually served to the browser before changing working source or weakening SDK peer requirements. Regenerate stale optimizer output when appropriate, then verify the real preview.
