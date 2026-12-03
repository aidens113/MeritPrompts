---
name: prune-only-own-docker-images
scope: global
description: Aiden wants agents to delete only the Docker images their own project created, never a global prune and never other images on the machine, in every project.
origin: FluxBotV2, 2026-11-30
---

# Prune only this project's own Docker images

Aiden asked the lead to clean up Docker images to manage disk space, then narrowed it the same day: "you may prune YOUR docker images only!" The machine's Docker Desktop holds many images that belong to other work (security labs, tools, other projects), and those are not the agent's to remove.

Remove only images the current project created: images named with the project's prefix or carrying the project's label (in FluxBotV2, `fbx-*` or `fluxbot.dev=true`), plus untagged leftovers that carry that label, and base images only when the project is known to have pulled them. Never run `docker image prune -a`, `docker system prune`, or a `builder prune` that clears build cache shared with other work. Give every image, container, network and volume a project label at creation so cleanup can select by label instead of guessing by name or age. Never remove an image a running build or test still uses: clean up at lane or milestone boundaries, and check `docker system df` before and after so the report states what was actually freed.

This matters because a global prune deletes images Aiden may need and cannot cheaply rebuild, and "unused" in Docker only means no container currently references the image, not that nobody needs it. When ownership of an image is unclear, leave it and say so rather than deleting it. A worker whose own removal request was denied by permissions must not have the lead remove the same images on its behalf; the lead acts only under Aiden's own instruction and these limits.
