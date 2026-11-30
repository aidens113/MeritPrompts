---
name: offline-engine-never-left-out
scope: family
description: Hard rule: every FluxNode run that explores or repairs goes through the offline state engine against all of its Flow's recordings; nothing silently skips it, and replaced recordings are deleted.
origin: FluxIQWebExtension and FluxIQ Core, 2026-11-30
---

# The offline engine is never left out of a FluxNode run

The user said: "there is no situation where the offline engine should be silently excluded
from fluxnodes. Since fluxnodes are the ONLY way to utilize fluxiq from now on regardless
of client, every single test run will use that offline engine unless its just running a
already created flow successfully with no required repairs/exploration." Earlier the same
day: "ANY further exploration runs/repair runs should be added to the recordings for that
flow, and used in the offline engine ... run the flow in the offline engine with every
previous state recording, see results, fix problems seen in offline engine, and try agian
till it works or something else stops model", and "replaced recordings should be deleted".

Every FluxNode run that explores or repairs, on any client and environment, runs its Flow
through Core's offline state engine, which replays the recorded states with exactly the
recorded inputs and makes no live actions and no model calls of its own. Only a saved Flow
that runs to its end successfully with nothing to repair skips it. Every exploration and
repair run adds its recording to that Flow's set; the Flow is run against all of them, and
the model (which can call the engine as a tool) fixes what fails and retries until every
recording passes or the purse, the person or loop detection stops it, never a try count. A
recording replaced by a newer one of the same place is deleted, with the reason noted. No
setting, environment variable, mode, client or code path turns the engine off, and when it
cannot run the run reports that as a failure with its cause.

Why: the user built the product around one live exploration followed by offline
improvement, so a quiet skip removes the feature without anyone noticing, and the web
and every other client must improve Flows the same way.
