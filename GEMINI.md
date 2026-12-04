# MeritPrompts: Gemini (Antigravity) specifics

Read AGENTS.md for shared policy. This guide applies only to Antigravity sessions (both Gemini
and Claude model tracks).

## Model routing

**Do not use Orchestrator mode.** Select the lead model directly in Antigravity's model picker
or CLI (`agy`). Respect an explicit user model choice over these defaults.

### Gemini track (default when running Gemini models in Antigravity)

**Ceiling: Gemini 4 Neon (High).** Do not use `xhigh` (Extra) or Gemini 4 Carbon unless the user
asks for it.

| Role / Agent | Model | Effort | Assignments |
| --- | --- | --- | --- |
| Lead supervisor (active session) | Gemini 4 Neon | `high` | Planning, delegation, integration, final verification, and mutating git. |
| Sub-supervisor (`supervisor`) | Gemini 4 Neon | `high` | Owns one disjoint workstream with its own workers; verifies, integrates, returns one report. |
| Light / discovery (`worker-light` / `research`) | Gemini 4 Neon | `low` | Read-only searches, named commands, log/test summaries, fully specified mechanical edits. |
| Standard worker (`worker`) | Gemini 4 Neon | `medium` | Default. Bounded features, tests, known-cause fixes, refactors, docs, run-fix-rerun loops, first-pass review. |
| Heavy / critical (`worker-heavy`) | Gemini 4 Neon | `high` | Unknown-cause debugging, design, concurrency, security, data/migration integrity, cross-cutting changes, adversarial review, or retry after a Medium failure. |
| Browser / visual (`browser` built-in) | Gemini 4 Neon | `low` / `medium` | Live UI inspection (`low`) and multi-step interactive web workflows (`medium`). |

### Claude track (when running Claude models in Antigravity)

**Ceiling: Claude Opus 5.5 (`xhigh`) for supervisors, Opus 5.5 (`high`) for heavy workers.**
Never use Fable, for any role, fallback, or review.

| Role / Agent | Model | Effort | Assignments |
| --- | --- | --- | --- |
| Lead supervisor (active session) | Claude Opus 5.5 | `xhigh` | Planning, delegation, integration, final verification, and mutating git. |
| Sub-supervisor (`supervisor`) | Claude Opus 5.5 | `xhigh` | Owns one disjoint workstream with its own workers (or Sonnet 5.5 `medium` for routine workstreams when scoped in the brief). |
| Light / discovery (`worker-light` / `research`) | Claude Haiku 5.5 (fallback: Sonnet 5.5 `low`) | `low` | Read-only searches, named commands, log/test summaries, mechanical edits. |
| Standard worker (`worker`) | Claude Sonnet 5.5 | `medium` | Default. Bounded features, tests, known-cause fixes, refactors, docs, run-fix-rerun loops, first-pass review. |
| Heavy / critical (`worker-heavy`) | Claude Opus 5.5 | `high` | Unknown-cause debugging, design, concurrency, security, data/migration integrity, cross-cutting changes, adversarial review, or retry after a Sonnet failure. |
| Browser / visual (`browser` built-in) | Claude Sonnet 5.5 | `low` / `medium` | Live UI inspection and interactive web workflows. |

**Picking a difficulty tier.** Mechanical with exact instructions -> Light (`low` / Haiku).
Bounded implementation needing judgement -> Standard (`medium` / Sonnet). Unknown cause, high
stakes, or hard-to-detect failure -> Heavy (`high` / Opus `high`). Supervisors always run at the
supervisor tier (Gemini 4 Neon `high` or Claude Opus 5.5 `xhigh`).

**Dispatch.** Use Antigravity's installed subagent definitions (`supervisor`, `worker-light`,
`worker`, `worker-heavy` in `$GEMINI_HOME/agents/`) and built-in `research` / `browser` via
`invoke_subagent`. Never load Claude Code's agent files. State the active track, role, target
model, and effort (`low` / `medium` / `high` / `xhigh`) in each brief and pass them through the
runtime's model/effort controls whenever exposed (CLI flags like `--model gemini-4-neon --effort high`,
agent definitions, or tool parameters). When `invoke_subagent` only exposes tier aliases
(`inherit`, `flash_lite`, `flash`, `pro`) rather than direct effort overrides, pass `inherit` for
`supervisor` / `worker` (or `flash` for lighter routine work), `flash` (or `flash_lite` for
trivial lookups) for `worker-light` / `research`, and `pro` (or `inherit` when the lead is
already at `high` / `xhigh`) for `worker-heavy`; never claim an effort override took effect if
the tool did not expose one. Use `Workspace: "share"` (or `branch.mjs start --worktree`) for
concurrent write subagents; keep `Workspace: "inherit"` for read-only or serial work. Do not
start `/swarm` unprompted; use `run_workflow` only for programmatic fan-out or staged pipelines.

**Escalation.** Fix a thin brief before retrying at the same tier. On a capability failure (wrong
fix, missed cause, looping), escalate one tier (`low` -> `medium` -> `high` on Gemini; Haiku /
Sonnet `low` -> Sonnet `medium` -> Opus `high` on Claude) with the failed report attached. Never
skip a tier and never repeat an unchanged failed brief at the same tier. The lead verifies
returned claims itself.

**Select the lead.** Select **Gemini 4 Neon (High)** directly (or **Claude Opus 5.5 (`xhigh`)**
on the Claude track) in Antigravity's model picker or CLI — do not select Orchestrator.
Installing rules and subagent files does not change the running model; runtime restrictions on
delegation or model overrides always take precedence.

## Runtime behavior

- The lead is the active Antigravity session. Sub-supervisors use `supervisor` and workers use
  `worker-light`, `worker`, or `worker-heavy` (installed to `$GEMINI_HOME/agents/`). Worker
  tool lists omit `invoke_subagent` so workers cannot spawn agents. Preserve shared roles, file
  ownership, 40-line briefs, return contracts, independent verification by the lead, and
  lead-only automatic git.
- `install.mjs --gemini` installs global rule snapshots (`AGENTS.md`, `GEMINI.md`) and
  Antigravity subagent definitions (`agents/*.md`) into `$GEMINI_HOME` (default
  `~/.gemini/config/`), with no Claude hooks, Claude skills, or telemetry, and preserves
  `config.json`, `mcp_config.json`, `plugins/`, `projects/`, and user-defined agents.
- Antigravity automatically discovers `AGENTS.md`, `GEMINI.md`, and `agents/*.md` globally in
  `$GEMINI_HOME` (and at workspace root / `.agents/`). Because Antigravity caps each individual
  rule file at 24,000 bytes (within a shared 20,000-token rules budget),
  `install.mjs --gemini --apply` writes two rule snapshots: `AGENTS.md` (shared policy) and
  `GEMINI.md` (this guide plus the global lesson index with resolved paths). Re-run after source
  edits and start a new conversation.
- Read relevant lesson files explicitly through their resolved paths (Antigravity does not expand
  Claude Code's `@file` imports). Read and update `docs/working/` handoffs and `Current State`
  directly. Record reusable lessons under `<MeritPrompts>/lessons/`, regenerate indexes with
  `node <MeritPrompts>/install.mjs --index`, and re-run `node <MeritPrompts>/install.mjs --gemini --apply`.
  Keep machine-local memory out of git.

## Maintaining MeritPrompts

- Hooks are dependency-free Node ESM, export decision functions for tests, and fail open.
- Validate with `npm test`; tests use throwaway homes and `MERIT_USAGE_LOG` paths.
- After Claude agent/skill edits run `node install.mjs --apply`; after shared, Gemini prompt, or
  `gemini-agents/` edits run `node install.mjs --gemini --apply` (and `--codex --apply` if Codex
  is configured).
- Merge with `node tools/branch.mjs finish --check "npm test"`; promote with
  `node tools/branch.mjs promote --check "npm test"`.
