# <Project>: Gemini (Antigravity) specifics

Read AGENTS.md for project rules and validation commands. Install global MeritPrompts rules and
subagents with `node <MeritPrompts>/install.mjs --gemini --apply` before starting the session.

Do not use Orchestrator mode. Use `<MeritPrompts>/GEMINI.md` for routing:
- **Gemini track:** **Gemini 4 Neon (High)** for lead and `supervisor`; `worker-heavy` (High),
  `worker` (Medium), and `worker-light` / `research` (Low) by difficulty.
- **Claude track (when running Claude models in Antigravity):** **Claude Opus 5.5 (`xhigh`)**
  for lead and `supervisor`; **Opus 5.5 (`high`)** for `worker-heavy`, **Sonnet 5.5 (`medium`)**
  for `worker`, and **Haiku 5.5** (or **Sonnet 5.5 `low`**) for `worker-light` / `research`.

Honor user selections and runtime availability; do not duplicate the routing tables here.

<!-- PROJECT: Gemini/Antigravity-specific environment, sandbox, or tool constraints. Remove if none apply. -->

Read relevant family lessons explicitly (for example `<MeritPrompts>/lessons/<family>/INDEX.md`);
Antigravity does not expand Claude Code's `@file` imports.
