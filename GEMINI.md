# MeritPrompts: Gemini (Antigravity) specifics

Read AGENTS.md for shared policy. This guide applies only to Gemini / Antigravity sessions.

## Model routing

These are MeritPrompts defaults for Gemini / Antigravity sessions. Respect an explicit user
model choice over these defaults.

**Lead & Orchestrator:** Select **Orchestrator** with **Gemini 4 Neon** as the lead / planning
model in the Antigravity model picker (`Settings > Models > Orchestrator Settings`). Do **not**
pin arbitrary hardcoded Gemini model IDs across worker roles. Let Orchestrator handle the
planner/executor split automatically: Gemini 4 Neon owns intent, read-only investigation,
architecture, concrete execution plans (with re-plan triggers), review, and final approval, while
the Orchestrator execution model carries out bounded edits, builds, and tests from the plan and
hands back on friction or scheduled review.

When parallel work, isolated context, or workstreams warrant subagents (per `AGENTS.md`), use
Antigravity's native subagent tools and native `Model` tier aliases:

| Role / Subagent | `Model` parameter | Assignments |
| --- | --- | --- |
| Lead supervisor | Active session (**Orchestrator** with **Gemini 4 Neon** lead) | Planning, delegation, integration, final verification, and mutating git. |
| Read-only discovery (`research` built-in) | `flash` (or `flash_lite` for trivial high-volume lookups) | Broad multi-file read-only searches; read only its conclusion. |
| Bounded worker (`define_subagent` with write tools) | `inherit` (default; uses Orchestrator / session routing) or `flash` for routine mechanical edits/commands | Features, tests, known-cause fixes, refactors, run-fix-rerun loops, and partitioned file edits. |
| Heavy / critical worker | `pro` (or `inherit` when lead is Neon) | Unknown-cause debugging, concurrency, security, migrations, cross-cutting design, or retry after a lighter tier fails. |
| Sub-supervisor (`define_subagent` with subagent tools) | `inherit` (or `pro`) | Owning a large disjoint workstream with its own workers (only when >3 briefs or a long fix loop). |
| Browser / visual (`browser` built-in) | `inherit` (default) | Live UI inspection and interactive web workflows. |

**Dispatch.** Use Antigravity's native subagent tools (`invoke_subagent`, `define_subagent`,
`send_message`, `manage_subagents`) and native `Model` tier values (`inherit`, `flash_lite`,
`flash`, `pro`) — never arbitrary model strings and never Claude agent definitions
(`agents/*.md`). Use `Workspace: "share"` (or `branch.mjs start --worktree`) for concurrent
write subagents; keep `Workspace: "inherit"` for read-only or serial work. Do not start `/swarm`
unprompted; use `run_workflow` only for programmatic fan-out or staged pipelines over many
independent items.

**Escalation.** Fix a thin brief before retrying at the same tier. On a capability failure (wrong
fix, missed cause, looping), escalate one tier (`flash_lite` -> `flash` -> `inherit` / `pro` ->
lead Neon review) with the failed report attached. Never repeat an unchanged failed brief at the
same tier. The lead verifies returned claims itself.

**Select the lead.** Choose **Orchestrator** with **Gemini 4 Neon** in Antigravity's model
selector or `Settings > Models > Orchestrator Settings`. Installing instructions writes global
rule files only and does not change the running model; runtime restrictions on delegation or
model overrides always take precedence.

## Runtime behavior

- The lead is the current Antigravity session. In Orchestrator mode, the planning and execution
  phases together act as the lead carrying out and verifying the lead's plan; only spawned
  subagents are workers or sub-supervisors. Preserve shared roles, file ownership, 40-line
  briefs, return contracts, independent verification by the lead, and lead-only automatic git.
  Workers never commit and never spawn agents; sub-supervisors never commit or spawn other
  supervisors.
- Shared policy is followed through native Antigravity tools; `install.mjs --gemini` installs
  global rule files only (no enforcement hooks, Claude skills, Claude agent definitions, or usage
  telemetry) and preserves `config.json`, `mcp_config.json`, `plugins/`, and `projects/`.
- Antigravity automatically discovers `AGENTS.md` and `GEMINI.md` at the workspace root (walking
  up to the repository root) and globally in `$GEMINI_HOME` (default `~/.gemini/config/`).
  Because Antigravity caps each individual rule file at 24,000 bytes (within a shared
  20,000-token global/always-on rules budget), `install.mjs --gemini --apply` writes two
  snapshots: `AGENTS.md` (shared policy) and `GEMINI.md` (this guide plus the global lesson index
  with resolved paths). Re-run after source edits and start a new conversation.
- Read relevant lesson files explicitly through their resolved paths (Antigravity does not expand
  Claude's `@file` imports). Read and update `docs/working/` handoffs and `Current State`
  directly. Record reusable lessons under `<MeritPrompts>/lessons/`, regenerate indexes with
  `node <MeritPrompts>/install.mjs --index`, and re-run `node <MeritPrompts>/install.mjs --gemini --apply`.
  Keep machine-local memory out of git.

## Maintaining MeritPrompts

- Hooks are dependency-free Node ESM, export decision functions for tests, and fail open.
- Validate with `npm test`; tests use throwaway homes and `MERIT_USAGE_LOG` paths.
- After agent/skill edits run `node install.mjs --apply`; after shared/Gemini prompt edits run
  `node install.mjs --gemini --apply` (and `--codex --apply` if Codex is configured).
- Merge with `node tools/branch.mjs finish --check "npm test"`; promote with
  `node tools/branch.mjs promote --check "npm test"`.
