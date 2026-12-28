# Working on cem-agent-hub

Read and follow [the shared engineering defaults](instructions/base/AGENTS.md) before making changes. This repository stores the canonical skills in `skills/`. Read their `SKILL.md` files directly.

For every change, including instruction and hook edits, run [validate-implementation](skills/validate-implementation/SKILL.md). The primary agent must spawn a fresh independent `reviewer` for the final revision. Follow the skill's default-agent procedure if the named profile or its model is unavailable. Reviewers never delegate.

Run `node --test tests/validation.test.cjs` for hook changes. For .NET code, also follow [the .NET profile](instructions/dotnet/AGENTS.md) and [dotnet-quality](skills/dotnet-quality/SKILL.md).
