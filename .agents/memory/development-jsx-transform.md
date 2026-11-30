---
name: Development JSX transform
description: Instrumented preview syntax differs from TypeScript and isolated component tests
---

Use inferred typed props or a typed component alias declared outside JSX rather than explicit type arguments in JSX tags in this workspace.

**Why:** the development metadata transform inserted attributes before a JSX type argument, producing invalid syntax although TypeScript and isolated component tests passed. This is a preview-transform constraint, not a reason to weaken type checking.

**How to apply:** keep component props strongly typed; where inference widens a union, specialize the generic in a component alias outside JSX. Verify the instrumented preview; isolated tests do not exercise this transform.
