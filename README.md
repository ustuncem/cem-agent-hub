# cem-agent-hub

Use the same engineering defaults across projects and add project-specific guidance where needed.

## Start with a goal

Use [`$develop`](skills/develop/SKILL.md) as the entry point for work across projects. In a checkout without installed skills, ask the agent to read `skills/develop/SKILL.md` directly.

| Request | Flow |
| --- | --- |
| `$develop Allow customers to cancel orders before shipment.` | [Feature](skills/develop/flows/feature.md) |
| `$develop Fix duplicate invoices on retries.` | [Bug fix](skills/develop/flows/bug-fix.md) |
| `$develop Simplify the payment handler without changing its behavior.` | [Refactoring](skills/develop/flows/refactoring.md) |
| `$develop Reduce checkout latency for large baskets.` | [Performance](skills/develop/flows/performance.md) |
| `$develop Why does checkout load the customer twice?` | [Investigation](skills/develop/flows/investigation.md), read-only |

For a complex feature, agree on acceptance scenarios first. Before each piece starts, the supervisor decides how to check it. Use test-first development when a focused test can reliably expose missing behavior or reproduce a bug. The supervisor runs independent pieces in parallel when available, reviews each piece and commits verified work locally in dependency order. It then verifies the complete journey and requests an independent review. The [engineering defaults](instructions/base/AGENTS.md) specify when work needs explicit approval, including before generalizing existing code or migrating its callers.

Start `$develop` at `xhigh` to let the supervisor make design and coverage decisions directly. It assigns [reasoning effort by responsibility](skills/develop/SKILL.md#reasoning-effort) so routine implementation can use a lower setting while complex work gets closer review.

For complex investigations, [research](skills/research/SKILL.md) delegates local and web questions as needed. For example, one researcher can trace how an order is saved while another checks the documented concurrency guarantees for the project's database provider. The supervisor reconciles the evidence before deciding how to proceed. Routine lookups stay local to the supervisor.

## Flows, skills and wizards

When adding guidance, give each rule one home. Keep standing rules such as making atomic commits in `AGENTS.md` so every flow inherits them.

| Where it belongs | Responsibility | Example |
| --- | --- | --- |
| Flow | Defines the steps for a type of task across technologies, including when to use each skill. | The Feature Flow sets acceptance criteria before design and verifies them after integration. |
| Skill | Explains how to perform a reusable engineering activity on its own or within a flow. | `architect` guides decisions about component boundaries, responsibilities and contracts. |
| Wizard | A specialized skill whose sole purpose is to check generated code for recurring quality problems specific to one technology. | `dotnet-wizard` prompts reviewers to check for blocking calls in asynchronous code and repeated enumeration of LINQ queries. |

You can also use skills directly. [Investigate](skills/investigate/SKILL.md) a question, [design boundaries](skills/architect/SKILL.md), [split the work](skills/decompose/SKILL.md) or [implement a piece](skills/implement-slice/SKILL.md). Use [testing](skills/testing/SKILL.md) to decide which regressions need automated coverage and [verify](skills/verify/SKILL.md) to exercise real behavior, such as a Postman scenario or a browser journey.

For test-first development, [tdd](skills/tdd/SKILL.md) exercises one behavior at a time. If cancellation incorrectly succeeds after shipment, write a test expecting rejection and an unchanged order. Confirm it fails because the order was cancelled, fix the rule and rerun the same test.

## Setup

Run [setup.cjs](setup.cjs) from this checkout with Git and Node.js 22 or newer. Cloning alone changes nothing. Preview either command with `--dry-run`.

### Once per user

```sh
node setup.cjs user --dry-run
node setup.cjs user
```

This copies the [engineering defaults](instructions/base/AGENTS.md) to `~/.codex/AGENTS.md` (or `$CODEX_HOME/AGENTS.md`) and the skills, including flow documents, to [the user skills directory](https://developers.openai.com/codex/skills/) at `~/.agents/skills`. The defaults apply across projects. Each developer who uses the hub needs this step.

If you already have standalone `research` or `tdd` skills, move those directories out of `~/.agents/skills` before installing the hub versions. Setup preserves conflicting files and reports their paths.

Setup verifies and copies the [pinned vendor files](vendor/versions.json), including licenses and supporting documents, to `~/.agents/vendor`. The wizards can read them offline. Keeping them alongside `skills/` avoids registering additional skills.

### Once per project

Choose the profile at setup time. Pass an existing project directory inside a Git worktree. For a single .NET repository, use `node setup.cjs project dotnet ../my-api`. For a full-stack repository, select a profile for each project separately.

```sh
node setup.cjs project dotnet ../shop/backend
node setup.cjs project react ../shop/frontend
```

Setup copies the selected profile to the specified directory's `AGENTS.md`. Projects in one worktree share `hooks/validation.cjs`, `hooks/worktree.cjs`, `.codex/agents/reviewer.toml` and `.codex/hooks.json` at the Git root. Review these files and [enable the hooks](#enable-in-local-codex) before relying on enforcement.

### Existing files and retries

Setup skips identical files and checks for conflicts before copying. It never overwrites existing files. If you already have [Codex instructions](https://developers.openai.com/codex/guides/agents-md/), merge the relevant defaults or profile into the active instructions, accounting for `AGENTS.override.md`. Then repeat that command with `--keep-instructions` to leave those instructions alone. This option assumes you completed the merge.

For other conflicts, compare the source and destination before proceeding. If you need custom versions, integrate those files and copy the remaining files manually. Rerunning setup after an interrupted copy fills in missing files. Installed files are copies, so review differences again when updating.

## Project profiles and wizards

The [.NET profile](instructions/dotnet/AGENTS.md) selects [`dotnet-wizard`](skills/dotnet-wizard/SKILL.md) for design, implementation, debugging and review. The wizard checks the project's SDK, targets, analyzers, formatting and test execution. It combines [C#](vendor/aaronontheweb/csharp-coding-standards/SKILL.md), [ASP.NET Core](vendor/openai/aspnet-core/SKILL.md) and [EF Core](vendor/dotnet/optimizing-ef-core-queries/SKILL.md) guidance as needed.

To add a technology, start with an existing skill if it covers the checks you need. Keep the entry point in `skills/<technology>-wizard/SKILL.md` and declare when to use it in the relevant `instructions/<type>/AGENTS.md`. A profile can name several wizards. Agents apply each relevant wizard alongside the shared review process. The validation skill, reviewer and hooks stay unchanged.

The [Go](instructions/go/AGENTS.md) and [TypeScript](instructions/typescript/AGENTS.md) profiles select their respective wizards. [React](instructions/react/AGENTS.md) also applies TypeScript checks to typed code. [React Native](instructions/react-native/AGENTS.md) adds native platform checks alongside the applicable React and TypeScript checks.

The [TypeScript wizard](skills/typescript-wizard/SKILL.md) checks the project's compiler version, settings and verification commands. It uses [pstack](vendor/cursor/typescript-best-practices/SKILL.md) for type design and runtime validation.

### Maintaining vendor references

Keep project-specific checks and overrides in the wizard. The [manifest](vendor/versions.json) records each GitHub repository, commit, skill root, selected directories or companion files, license and snapshot checksum. Files under `vendor/<owner>/` are unmodified upstream copies. The [OpenAI skills repository](https://github.com/openai/skills) is deprecated, so check ASP.NET Core release guidance against the project's target.

The [weekly workflow](.github/workflows/vendor-updates.yml) checks the default branch every Monday at 06:23 UTC and can also run manually. After tests pass, it opens or refreshes a single review PR for vendor changes. It never merges or updates installed copies. Reserve `automation/vendor-updates` for the workflow. Enable Actions and [allow GitHub Actions to create pull requests](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests) on the repository.

- Run `node scripts/sync-vendor.cjs` to verify the pins against GitHub or rebuild missing owner directories. The sync refuses to replace locally edited snapshots.
- Run `node scripts/sync-vendor.cjs --update` to propose changes from upstream default branches in your checkout. Only changes to selected files or licenses advance a pin. Inspect `git diff -- vendor` and new files, check the guidance against both wizards and run `node --test` before accepting updates.
- To update an existing installation, compare the checkout with the installed files and back up local edits. Move changed wizard folders, affected `~/.agents/vendor/<owner>/` folders and the old `~/.agents/vendor/versions.json` aside if present. Rerun `node setup.cjs user` and reconcile any customizations. See [existing files and retries](#existing-files-and-retries) if you maintain merged defaults.

## Before a coding task finishes

The [implementation review](skills/validate-implementation/SKILL.md) checks structure, code quality, existing tests and the value of changed tests. An [independent reviewer](.codex/agents/reviewer.toml) checks the final change and its evidence against each affected project's instructions. Its instructions require read-only work. It inherits the session's permissions.

### Enable in local Codex

1. Open the configured repository as a trusted project in a local Codex client that supports command hooks and subagents.
2. Review [the hook commands](.codex/hooks.json) and [their implementation](hooks/validation.cjs). In the Codex CLI, use `/hooks` to trust all four project hooks. Start a new conversation. Repeat the trust review when a hook definition changes.
3. In the new conversation, confirm `$develop` is available. Try the read-only investigation example first. Check that the project hooks are trusted and the reviewer is available before your first change.

This hub's [AGENTS.md](AGENTS.md) points directly to the canonical skills in this checkout. The independent final reviewer requests GPT-6.3 Astra with `xhigh` reasoning effort. The validation skill describes the fallback when named profiles or that model are unavailable.

Run `node --test` from the hub to check flow links, wizard selection, installation and hook behavior in temporary repositories. These checks run independently of your client's trust settings.

### What the hooks enforce

- `UserPromptSubmit` records the initial Git state. Unchanged work, including existing dirty files, needs no review. All Git-visible changes count here because Markdown files also control agent behavior. Each session stores only identifiers, fingerprints and decision state under the worktree's Git directory in `cem-validation/`.
- `SubagentStart` and `SubagentStop` bind the review to a fresh subagent and the exact state it inspected. The default-agent fallback must also return the review ID supplied at startup. The hook checks the verdict and four evidence fields. The reviewer judges the evidence.
- `Stop` requests another pass when the task changed the repository without matching approval. Fixes, staging and commits can invalidate approval. Finish other work and commit before requesting the final review. A genuine blocker may end a retry with an explicit `VALIDATION BLOCKED: <reason>` report. This never records a pass.

The hooks cover one Git worktree. Ignored files and the contents of nested repositories need separate review. Disabled, untrusted or unsupported hooks cannot enforce the loop. See the Codex [hook contract](https://developers.openai.com/codex/hooks/) and [subagent configuration](https://developers.openai.com/codex/subagents/).

## License

[MIT](LICENSE)
