---
name: settings-overridable-at-every-layer
scope: family
description: Every FluxIQ setting is declared once and resolves default < self-host config file (global values) < panel < client < FluxNode < run; overrides never change permissions.
origin: FluxIQWebExtension and FluxIQ Core, 2026-11-30
---

# Any setting can be overridden; self-hosters set global values in a file

The user said "clients/individual fluxnodes should be able to override any config setting"
and "people who self-host their panel should be able to change all config values via a
file", adding "global values that is". This sits beside their 2026-11-27 rule that the
panel owns configuration and projects for every client.

When adding or changing any setting in FluxIQ, declare it once in Core's settings registry
and read it only through the one resolution order, lowest first: Core's default, the
self-hoster's config file (global values), the panel (workspace, then project), the client,
the FluxNode, the single run. Never add a setting that only one layer can set, a separate
environment-variable switch, or a client-only copy of a panel setting. Each run records
the effective value and which layer set it. Overrides change behaviour only: sign-in, IAM,
tenant isolation and which keys and servers exist are permissions, not settings, and no
client or FluxNode can widen them (the lead's reading, which the user may refine).

Why: developers configure a FluxNode in code, people configure the panel, and self-hosters
configure their server, and all three must reach the same setting without forks; a run
whose behaviour cannot be traced to a layer cannot be debugged.
