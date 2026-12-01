# <Project>: Gemini (Antigravity) specifics

Read AGENTS.md for project rules and validation commands. Install global MeritPrompts rules
with `node <MeritPrompts>/install.mjs --gemini --apply` before starting the session.

Use Antigravity **Orchestrator** with **Gemini 4 Neon** as the lead/planner model rather than
pinning arbitrary Gemini model IDs, and use native subagent tiers (`inherit` by default,
`flash`/`flash_lite` for light discovery or mechanical work, `pro` for heavy or escalated work)
per `<MeritPrompts>/GEMINI.md`. Honor user selections and runtime availability; do not duplicate
the routing table here.

<!-- PROJECT: Gemini/Antigravity-specific environment, sandbox, or tool constraints. Remove if none apply. -->

Read relevant family lessons explicitly (for example `<MeritPrompts>/lessons/<family>/INDEX.md`);
Antigravity does not expand Claude's `@file` imports.
