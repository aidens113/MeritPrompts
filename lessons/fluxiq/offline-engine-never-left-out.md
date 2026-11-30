---
name: offline-engine-never-left-out
scope: family
description: Hard rule: recordings and the offline state engine are on by default for every FluxNode run that explores or repairs; only a person's setting turns them off, never a silent skip; live test runs always keep them on; replaced recordings are deleted.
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
recording replaced by a newer one of the same place is deleted, with the reason noted.

The user then refined it: "a run shouldnt fail just because agent couldnt use the offline
engine, unless it should have been able to", and "users SHOULD be able to turn off both
exploration/repair recordings & the offline engine if they want, but its ON by default, and
ALL test runs that we do live will use it". So both are on by default; only a person's
setting (or a FluxNode's own options) turns either off, never an environment variable, mode
or code path. A run that has its recordings and still cannot run the engine fails with the
cause; a run with the engine off, or with nothing to run it on, says so plainly and goes
on. Every live test run keeps it on.

Why: the user built the product around one live exploration followed by offline
improvement, so a quiet skip removes the feature without anyone noticing, and the web
and every other client must improve Flows the same way.
