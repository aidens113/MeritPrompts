# Changelog

## Unreleased

- The heavy-command gate holds a job to the memory its own command used before, in the same
  directory, instead of the highest peak any command of its kind ever reached. A declared
  `--need-gb` stands unless this same command used more. Two slots, FIFO order and the memory
  floors are unchanged. Bumped package version to `0.5.1`.
  Validation: `npm test` passed all 107 tests.

- Switched Gemini (Antigravity) off Orchestrator to direct **Gemini 4 Neon (High)** for lead
  and `supervisor` agents and **Gemini 4 Neon (`high` / `medium` / `low`)** for subagents by
  difficulty (`worker-heavy`, `worker`, `worker-light` / `research`). Added an equivalent
  Antigravity **Claude track** (**Claude Opus 5.5 `xhigh`** for supervisors, **Opus 5.5 `high`**
  for heavy workers, **Sonnet 5.5 `medium`** for standard workers, and **Haiku 5.5** or
  **Sonnet 5.5 `low`** for light/discovery work). Added `gemini-agents/*.md` definitions installed
  to `$GEMINI_HOME/agents/` by `install.mjs --gemini --apply` (with 60-line body budget checks)
  and bumped package version to `0.5.0`.
  Validation: `npm test` passed all 103 tests; `npm pack --dry-run` confirmed `gemini-agents/*.md`
  are packaged; `node install.mjs --gemini --apply` and `--check` passed against
  `~/.gemini/config` (`AGENTS.md` 12,680 bytes, `GEMINI.md` 14,742 bytes, plus 4 `agents/*.md`).

- Added Gemini (Antigravity) runtime support: `GEMINI.md`, `templates/GEMINI.md`, pointer in
  `AGENTS.md` and `templates/AGENTS.md`, `new-project` scaffolding, README documentation, and
  `install.mjs --gemini` (installing `AGENTS.md` and `GEMINI.md` into `$GEMINI_HOME` or
  `~/.gemini/config` with 24,000-byte per-file cap enforcement, backups, config preservation,
  and `--check` drift detection). Configured **Orchestrator** with **Gemini 4 Neon** as the
  lead/planner model and native subagent tiers (`inherit`, `flash`, `flash_lite`, `pro`) rather
  than hardcoded arbitrary Gemini model IDs. Bumped package version to `0.4.0`.
  Validation: `npm test` passed all 103 tests; `npm pack --dry-run` confirmed `GEMINI.md` and
  `templates/GEMINI.md` are packaged; `node install.mjs --gemini --apply` and `--check` passed
  against `~/.gemini/config` (`AGENTS.md` 12,687 bytes, `GEMINI.md` 12,959 bytes).

- Set the Codex ceiling to GPT-6.1 Sol Max. Lead and heavy work use Sol Max; escalation
  stays within Sol reasoning levels. Astra is prohibited for all roles and fallbacks.
  Validation: all 52 tests passed; installer assertions verify the Sol Max lead/heavy roles
  and reject the Astra model ID in installed instructions.

- Added concrete Codex model IDs, reasoning efforts, role assignments, selection commands,
  and escalation/availability rules, verified against official documentation on 2026-10-30.
  Validation: `npm test` passed all 52 tests after the routing update; no model calls were run.

- Separated runtime-neutral AGENTS.md policy from Claude routing, hooks, commands, and local
  memory in CLAUDE.md, and Codex tools and instruction loading in CODEX.md.
- Claude installation now imports its runtime guide explicitly; Codex snapshots exclude
  Claude model routing. Installer tests enforce that separation.

Validation: `npm test` passed 51 tests before the final policy regression check was added;
the focused installer suite then passed all 10 tests. Its first regression-check run matched
the shared lessons directory by mistake; the command-name matcher was corrected and rerun.

## 0.2.0 — 2026-10-30

- Renamed the GitHub repository, npm package, CLI, and internal branding to MeritPrompts.
  The local checkout directory may retain its previous name. The old npm package is unchanged.
- Added CODEX.md and a project template, with explicit pointers from shared AGENTS.md rules.
- Added `install --codex` for global Codex instruction snapshots, honoring CODEX_HOME and
  --home, with dry runs, backups, repeatable installation, and --check drift detection.
- Preserved Codex settings and overrides; documented Claude-only models, hooks, and telemetry.
- Updated project scaffolding and documentation for both runtimes.

Validation: all 51 tests passed with `npm test`; the focused installer suite passed all nine
tests after final link-resolution changes. `npm pack --dry-run` confirmed the new CLI,
CODEX.md, and Codex template are packaged. No live Codex model invocation was run.

Release status: merged and pushed to dev and main. Automatic npm publication failed with
EOTP because the registry requires interactive authentication. Version 0.2.0 is not published;
until authenticated publication succeeds, use this checkout's `node install.mjs --codex --apply`.
