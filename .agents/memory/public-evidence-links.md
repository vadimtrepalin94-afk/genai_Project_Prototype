---
name: Public evidence links
description: Why local evidence-link checks do not prove GitHub availability
---

Check public evidence links against the committed Git tree and public downloads, not only local filesystem existence.

**Why:** this environment's global Git ignore excludes `*.log`. A locally readable linked log can be omitted from a normal documentation commit, leaving a broken public link even though local validation passed.

**How to apply:** retain raw logs in ignored storage; publish sanitized essential results as tracked JSON summaries. Check target tracking before committing and public availability after pushing. Do not force-add unreviewed raw logs or assume adding a directory includes globally ignored files.
