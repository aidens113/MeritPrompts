---
name: fluxnodes-only-way-to-use-core
scope: family
description: Hard rule: FluxNodes are the only way any client uses FluxIQ Core; clients and the chat UI package wrap FluxNode runs, and no other entry into the build or run engine may exist.
origin: FluxIQWebExtension and FluxIQ Core, 2026-11-30
---

# FluxNodes are the only way to use FluxIQ Core

The user set this as a hard rule: "FLUXNODES ARE THE ONLY WAY TO USE FLUXIQ CORE PERIOD.
Clients simply wrap that, there is NO alternative pathway." They added that "all clients
share the same unified sdk core system which is fluxnodes", whatever the client, and that
the chat widget should be a wrapper over FluxNodes that carries all the chat UI components
in TypeScript, so every client reuses that one package.

Every client (the web extension, an SDK program, a FluxNode host, the Testing Lab, the
panel when it builds or runs something, and any future mobile, desktop or custom client)
builds, runs, tests and repairs automation only by running FluxNodes. A chat message
becomes a FluxNode run. Building, testing, offline simulation, saving and replay therefore
behave identically for every client and environment. Never add, keep or route around a
second entry into Core's build or run engine (a chat-only build endpoint, a panel-only run
path, a Lab shortcut). When existing code has one, migrate it onto FluxNode runs rather
than extending it, and keep the structure-audit rule that lets only the FluxNode service
call the engine entry passing. The panel's configuration, keys and project management are
not a way to automate and stay panel APIs.

The user added: "regardless of what client is connecting to (local or hosted server or
cloud server), the client uses the fluxnode sdk which should take in params for connecting
to any type of server". So `@fluxiq/sdk` is the one client library. Its connection settings
reach any server (local, hosted, self-hosted, cloud) with the matching credential, it runs
in a browser and in Node, and no client hand-writes its own connection to Core.

Why: one path means a capability built or fixed once works for every client, and parity
between the web and other environments holds by construction instead of by testing two
code paths against each other. A second door drifts: the chat and the SDK had already
diverged on task keys, permissions, persistence and where Flows were saved.
