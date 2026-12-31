# Set up and use cem-agent-hub

Use this guide to give Codex the same working habits across your projects. Pick the tools your project uses, then enable the review checks.

[Install](#install-with-the-cli) · [Enable checks](#enable-in-local-codex) · [Try a task](#start-with-a-goal) · [Update](#update-a-cli-installation) · [Manual setup](#setup-from-a-checkout)

## Install with the CLI

Use Git, Node.js 22 or newer and npm. Run the CLI at the root of the target Git worktree. Choose a profile for the whole repository or [assign profiles by directory](#install-in-a-multi-project-repository). Available profiles are `dotnet`, `go`, `typescript`, `react` and `react-native`.

To try a build before publication, run `npm pack` in the hub checkout. From the target repository, pass the resulting tarball to `npx`. Use the actual path and filename printed by npm.

```sh
npx ../cem-agent-hub/cem-agent-hub-0.3.0.tgz init dotnet --dry-run
npx ../cem-agent-hub/cem-agent-hub-0.3.0.tgz init dotnet
```

Once published, use the package name directly. For an ASP.NET project, run

```sh
npx cem-agent-hub init dotnet
```

Review the generated files, [enable the hooks](#enable-in-local-codex) and commit the installation alongside the project. The CLI leaves application code and dependencies alone.

| Project path | Contents |
| --- | --- |
| `AGENTS.md` | Engineering defaults followed by the selected profile |
| `.agents/skills/` | Shared skills, flows and only the wizards named by the profile |
| `.agents/vendor/` | Pinned sources, licenses and supporting files for those wizards, when needed |
| `.codex/agents/reviewer.toml`, `.codex/hooks.json`, `hooks/` | Independent reviewer and validation hooks |
| `.codex/cem-agent-hub.json` | Installed version, scope, profile and file checksums for updates |
| `.codex/issue-tracking.json` | Editable issue tracker and optional destination for this Git worktree |

For example, `react-native` also installs the React and TypeScript wizards and their Cursor references. The Go profile needs no vendor files. The package bundles all profiles so installation can verify and copy the selected references offline.

### Choose where to track issues

On the first interactive `init` or manual `setup.cjs project`, pick a tracker and optionally enter a destination. Press Enter to use GitHub Issues with GitHub Projects. You can also choose `jira`, `linear`, `slack`, `markdown` or `other`. Supply a project identifier, channel, repository-relative Markdown folder or the name and target of another service. Keep credentials in the integration.

To skip the prompts, pass the settings at setup time. For example, run

```sh
npx cem-agent-hub init go --tracker jira --destination OPS
node setup.cjs project go ../orders --tracker markdown --destination docs/issues
```

Non-interactive setup defaults to `github`. Previews and updates never prompt. Setup only saves the preference. It makes no tracker requests. All directories in a worktree share `.codex/issue-tracking.json`, even with `--global`. Edit this file to change the choice. Repeating setup preserves it and rejects conflicting options. For an older installation, rerun the original `init` or manual project setup to add the file.

### Install in a multi-project repository

When projects use different technologies, run `init` once per directory from the same Git root. For an Identity service in .NET and a Business service in Go, run

```sh
npx cem-agent-hub init dotnet --path identity
npx cem-agent-hub init go --path business
```

The root `AGENTS.md` contains the engineering defaults. Each directory gets its own profile in `identity/AGENTS.md` or `business/AGENTS.md`. The projects share one set of hooks, a reviewer and the skills and references needed by both profiles. With `--global`, defaults and skills live in your user directories and the CLI leaves the root `AGENTS.md` alone.

Use existing directories relative to the Git root, matching their spelling on disk. Paths can span several levels. The CLI rejects links, nested Git repositories and paths outside the worktree. Choose either a root profile or `--path` projects for a worktree. Each path keeps its assigned profile.

Add `--dry-run` to preview either command. A conflicting `AGENTS.md` stops installation before any writes. The CLI saves the directory assignments in `.codex/cem-agent-hub.json`. Run `update` once at the root to refresh every registered project.

### Share skills across projects

Use `npx cem-agent-hub init dotnet --global` to share the defaults in `$CODEX_HOME/AGENTS.md` (normally `~/.codex/AGENTS.md`) and the skills and vendors under `~/.agents/`. The profile, reviewer, hooks and project installation record stay in the repository. Each developer using this mode needs to initialize their own shared files.

Adding another project with `--global` keeps previously selected profiles available. The shared record at `~/.agents/cem-agent-hub.json` tracks them together. Changes to shared files affect every project that uses them.

### Update a CLI installation

Run the new package from the same Git root. The CLI reads the saved profiles and applies the contents of the version you run. For a published release, use

```sh
npx cem-agent-hub@latest update --dry-run
npx cem-agent-hub@latest update
```

For shared installs, add `--global` to both commands. This updates the shared files and the current project's files. Run it in each additional project to refresh its own hooks, reviewer and profile. For a local build, substitute the path to the new tarball for `cem-agent-hub@latest`.

Both commands check for conflicts before writing. Repeating `init` with the same profile and scope also reconciles the installation. Missing files are restored. Unmodified files can be refreshed and retired assets removed. If a managed file has local edits, back it up outside the managed paths, move it aside, retry and review the differences. An active `AGENTS.override.md` takes priority and blocks installation. After an interruption, retry with the same package version.

## Start with a goal

You choose when a hub skill starts. `Fix duplicate invoices on retries.` uses the standing project instructions and review checks. Add `$develop` to request the bug fix workflow. That one request covers its documented supporting skills and relevant wizards for the task. You can also ask for any installed skill directly.

To prepare work for implementers, try [`$business-analyst`](skills/business-analyst/SKILL.md) at `xhigh`. For example, `$business-analyst Let branch managers browse orders for their own branch. Prepare the backlog.` The analyst checks the domain vocabulary, walks through the successful journey and asks about unresolved rules and exceptions. Complex requests can use parallel investigators at `high`.

An independent business reviewer at `xhigh` checks the requirements, acceptance criteria and priorities. Small features stay in one issue. Larger requests get a parent and linked tasks in dependency order. Review the proposed issues and [tracking destination](#choose-where-to-track-issues) before approving publication. The analyst verifies the published work and stops. You decide when to start implementation.

To challenge a plan before building it, try `$grill-me Stress-test my account invitation design.` The [interview](skills/grill-me/SKILL.md) groups independent questions into rounds, recommends an answer for each and waits for your decisions. It ends with a summary for you to confirm. Every profile includes this standalone adaptation of Matt Pocock's [MIT-licensed interview](skills/grill-me/LICENSE.md).

To decide what to keep or rebuild, try [`$deslop`](skills/deslop/SKILL.md) with a specific target. `$deslop Assess the auth feature.` scores auth alone, even when it shares code with other features. For a repository-wide score, ask for `$deslop Assess the entire repository.` Both examples stop after the assessment.

For a cleanup, try `$deslop Help me improve auth.` The agent checks whether a new graduate could find, understand, change and verify a rule without learning unrelated features. You see the evidence and score first. The architecture rating caps the score, even if the implementation is polished. Below 5/10, the agent asks you to seriously consider a rewrite of the requested scope. It then asks about your technical, architectural and business goals and hands the work to `$develop` once you approve implementation.

Start `$deslop` with GPT-6.3 Astra at `high` to evaluate the findings directly. Two GPT-6.2 Sol agents work independently in parallel at `medium`. One predicts where the rule belongs and the other traces what the code does. Astra checks important disagreements and decides the score and recommendation. These settings apply only to the assessment.

Use [`$develop`](skills/develop/SKILL.md) when you want Codex to choose a flow and coordinate the work. In a checkout without installed skills, ask the agent to follow `skills/develop/SKILL.md` directly.

| Request | Flow |
| --- | --- |
| `$develop Allow customers to cancel orders before shipment.` | [Feature](skills/develop/flows/feature.md) |
| `$develop Fix duplicate invoices on retries.` | [Bug fix](skills/develop/flows/bug-fix.md) |
| `$develop Simplify the payment handler without changing its behavior.` | [Refactoring](skills/develop/flows/refactoring.md) |
| `$develop Reduce checkout latency for large baskets.` | [Performance](skills/develop/flows/performance.md) |
| `$develop Why does checkout load the customer twice?` | [Investigation](skills/develop/flows/investigation.md), read-only |

For a complex feature, agree on acceptance scenarios first. Before splitting work, the supervisor [traces a complete use case](skills/architect/SKILL.md#check-one-complete-use-case) and identifies who makes each decision. The plan cites established examples and fills gaps from the project's wizard. Workers receive the relevant decisions and the reviewer checks them against the implementation. A routine local change can follow a single proven example.

Before each piece starts, the supervisor decides how to check it. Use test-first development when a focused test can reliably expose missing behavior or reproduce a bug.

The supervisor runs independent pieces in parallel when available. Before each commit, the supervisor or a read-only agent reviews the piece. The architecture check looks at where rules live and which components depend on each other, without rerunning tests. The supervisor commits verified work locally in dependency order, verifies the complete journey and requests an independent review. The [engineering defaults](instructions/base/AGENTS.md) specify when work needs explicit approval, including before generalizing existing code or migrating its callers.

Start `$develop` at `xhigh` to let the supervisor make design and coverage decisions directly. It assigns [reasoning effort by responsibility](skills/develop/SKILL.md#reasoning-effort) so routine implementation can use a lower setting while complex work gets closer review.

For complex investigations, [research](skills/research/SKILL.md) delegates local and web questions as needed. For example, one researcher can trace how an order is saved while another checks the documented concurrency guarantees for the project's database provider. The supervisor reconciles the evidence before deciding how to proceed. Routine lookups stay local to the supervisor.

## Debug a failure

Use `$develop Fix duplicate invoices on retries.` for the whole [bug-fix flow](skills/develop/flows/bug-fix.md). The supervisor reproduces the problem, ranks explanations and keeps a short record of what each experiment ruled out. A fresh investigator tests each runtime hypothesis and returns evidence and code locations. Raw logs stay out of the main conversation. Experiments sharing a sandbox run one at a time.

To test just one explanation, try `$debug Check whether retrying checkout sends two requests for the same order.` The [debug skill](skills/debug/SKILL.md) can use temporary probes within the permitted scope, removes them and returns its findings without applying a fix. For a read-only diagnosis, use `$develop Why does retrying checkout create two invoices?`

For a fix, the supervisor checks that the evidence explains the failure, stabilizes the affected path and plans any broader correction in stages. It keeps a regression case and replays both the retry and a normal checkout end to end.

### Project debugging tools

Give the agent enough information to reproduce a problem and check the result. The [verification skill](skills/verify/SKILL.md#prepare-the-environment) follows the project's `AGENTS.md` first. If the CLI manages that file, put local details in an optional `DEBUGGING.md` at the affected project's root. For a project installed with `--path services/identity`, use `services/identity/DEBUGGING.md`. The hub leaves that file under your control during updates.

For example, an API project with a test tenant might include these notes in `DEBUGGING.md`.

```markdown
# Reproducing checkout issues

- Start the local API and database with `docker compose up api db`.
- Run `npm run seed:checkout` to create a disposable tenant with an unpaid order.
- Run the retry case in the Checkout Postman collection against the local API.
- Match the request ID in `docker compose logs api` to the invoice saved for the order.
- Run `npm run reset:checkout` to remove only that tenant.
```

Include only details your project needs. The agent checks existing scripts, tests, CI and documentation for missing steps, then uses available tools such as Postman for APIs, Playwright for web journeys or Maestro for mobile.

## Flows, skills and wizards

When adding guidance, give each rule one home. Keep standing rules such as making atomic commits in `AGENTS.md` so every flow inherits them. For each new skill, set `policy.allow_implicit_invocation` to `false` in its [agents/openai.yaml](skills/develop/agents/openai.yaml).

| Where it belongs | Responsibility | Example |
| --- | --- | --- |
| Flow | Defines the steps for a type of task across technologies, including when to use each skill. | The Feature Flow sets acceptance criteria before design and verifies them after integration. |
| Skill | Explains how to perform a reusable engineering activity on its own or within a flow. | `architect` guides decisions about component boundaries, responsibilities and contracts. |
| Wizard | A specialized skill whose sole purpose is to check generated code for recurring quality problems specific to one technology. | `dotnet-wizard` prompts reviewers to check for blocking calls in asynchronous code and repeated enumeration of LINQ queries. |

You can also use skills directly. [Investigate](skills/investigate/SKILL.md) a question, [design boundaries](skills/architect/SKILL.md), [split the work](skills/decompose/SKILL.md) or [implement a piece](skills/implement-slice/SKILL.md). Use [testing](skills/testing/SKILL.md) to decide which regressions need automated coverage and [verify](skills/verify/SKILL.md) to exercise real behavior, such as a Postman scenario or a browser journey.

For test-first development, [tdd](skills/tdd/SKILL.md) exercises one behavior at a time. If cancellation incorrectly succeeds after shipment, write a test expecting rejection and an unchanged order. Confirm it fails because the order was cancelled, fix the rule and rerun the same test.

## Setup from a checkout

The original [setup.cjs](setup.cjs) remains available for manual installations from a checkout. It installs all skills and vendors for the user and does not create CLI update records. Use Git and Node.js 22 or newer. Preview either command with `--dry-run`.

### Once per user

```sh
node setup.cjs user --dry-run
node setup.cjs user
```

This copies the [engineering defaults](instructions/base/AGENTS.md) to `~/.codex/AGENTS.md` (or `$CODEX_HOME/AGENTS.md`) and the skills, including flow documents, to [the user skills directory](https://developers.openai.com/codex/skills/) at `~/.agents/skills`. The defaults apply across projects. Each developer who uses the hub needs this step.

If you already have standalone `grill-me`, `research` or `tdd` skills, move those directories out of `~/.agents/skills` before installing the hub versions. Setup preserves conflicting files and reports their paths.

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

The [.NET profile](instructions/dotnet/AGENTS.md) includes [`$dotnet-wizard`](skills/dotnet-wizard/SKILL.md) for design, implementation, debugging and review. Call it directly or use it through a requested workflow such as `$develop`. The wizard checks the project's SDK, targets, analyzers, formatting and test execution. It combines [C#](vendor/aaronontheweb/csharp-coding-standards/SKILL.md), [ASP.NET Core](vendor/openai/aspnet-core/SKILL.md) and [EF Core](vendor/dotnet/optimizing-ef-core-queries/SKILL.md) guidance as needed.

### .NET backends

Use [Cem .NET Backend](https://github.com/ustuncem/cem-dotnet-backend) to start a .NET 10 service with working command and query examples. The .NET profile installs a pinned [local copy](vendor/ustuncem/README.md) with the architecture tests, GitHub Actions workflow and MIT license. Setup leaves your application untouched.

To create a separate solution from the installed profile, run these commands at the worktree root. For a global installation, substitute `~/.agents/vendor/ustuncem` in the first command.

```sh
dotnet new install ./.agents/vendor/ustuncem
dotnet new cem-backend -n Inventory -o Inventory
cd Inventory
dotnet restore
dotnet test
```

Generation works offline. Restore needs a populated NuGet cache or package source. Set `TEST_DATABASE` to a disposable PostgreSQL connection string for the database test. The template's CI supplies one. For a nested service, integrate the generated workflow into the repository's root CI and set the service working directory.

The architecture tests check compiled dependencies, command registration, validation, controller dispatch and Dapper projections. They run in the generated solution. Hub installation and the review hook never run the vendored application.

For existing services, follow the [backend guide](skills/dotnet-wizard/references/backend-architecture.md) for each affected responsibility. The wizard uses the template even when the project only has a health controller. It preserves explicit project decisions and asks before adopting a conflicting pattern or migrating callers. Review checks the implementation against the template and approved exceptions. Updating the hub refreshes the reference copy. Generated code belongs to your project.

### Other profiles

To add a technology, start with an existing skill if it covers the checks you need. Keep the entry point in `skills/<technology>-wizard/SKILL.md` and describe its scope in the relevant `instructions/<type>/AGENTS.md`. A profile can name several optional wizards. The installer uses those names to select the files to copy.

The [Go](instructions/go/AGENTS.md) and [TypeScript](instructions/typescript/AGENTS.md) profiles include their respective wizards. [React](instructions/react/AGENTS.md) includes both React and TypeScript wizards. [React Native](instructions/react-native/AGENTS.md) adds a wizard for native platform checks.

The [TypeScript wizard](skills/typescript-wizard/SKILL.md) checks the project's compiler version, settings and verification commands. It uses [pstack](vendor/cursor/typescript-best-practices/SKILL.md) for type design and runtime validation.

### Maintaining vendor references

Keep project-specific checks and overrides in the wizard. The [manifest](vendor/versions.json) records each GitHub repository, commit, skill root, selected directories or companion files, license and snapshot checksum. Files under `vendor/<owner>/` preserve upstream bytes. npm omits `.gitignore`, so the backend snapshot stores it as `template-ignore.txt` and the template restores its name during generation. The [OpenAI skills repository](https://github.com/openai/skills) is deprecated, so check ASP.NET Core release guidance against the project's target.

The [weekly workflow](.github/workflows/vendor-updates.yml) checks the default branch every Monday at 06:23 UTC and can also run manually. After tests pass, it opens or refreshes a single review PR for vendor changes. It never merges or updates installed copies. Reserve `automation/vendor-updates` for the workflow. Enable Actions and [allow GitHub Actions to create pull requests](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/enabling-features-for-your-repository/managing-github-actions-settings-for-a-repository#preventing-github-actions-from-creating-or-approving-pull-requests) on the repository.

- Run `node scripts/sync-vendor.cjs` to verify the pins against GitHub or rebuild missing owner directories. The sync refuses to replace locally edited snapshots.
- Run `node scripts/sync-vendor.cjs --update` to propose changes from upstream default branches in your checkout. Only changes to selected files or licenses advance a pin. Review the template’s build and CI files before adopting a new revision. Inspect `git diff -- vendor` and new files, check the guidance against both wizards and run `node --test` before accepting updates.
- For [CLI installations](#update-a-cli-installation), run `update` from the desired release. For installations made with `setup.cjs`, compare the checkout with the installed files and back up local edits. Move changed wizard folders, affected `~/.agents/vendor/<owner>/` folders and the old `~/.agents/vendor/versions.json` aside if present. Rerun `node setup.cjs user` and reconcile any customizations. See [existing files and retries](#existing-files-and-retries) if you maintain merged defaults.

## Before a coding task finishes

For ordinary documentation alone, Codex reviews the wording, links and examples. It skips builds, automated tests and independent review unless you ask for them. Changes to code, configuration, agent instructions, skills or hooks still require validation, including when they accompany a documentation edit.

An [independent reviewer](.codex/agents/reviewer.toml) checks the final change and its evidence against each affected project's instructions, even when you use no skill. It assesses structure, code quality, existing tests and the value of changed tests. Its instructions require read-only work. It inherits the session's permissions. To use the detailed [validation checklist](skills/validate-implementation/SKILL.md), request `$validate-implementation` directly or run a workflow that includes it.

### Enable in local Codex

1. Open the configured repository as a trusted project in a local Codex client that supports command hooks and subagents.
2. Review [the hook commands](.codex/hooks.json) and [their implementation](hooks/validation.cjs). In the Codex CLI, use `/hooks` to trust all four project hooks. Start a new conversation. Repeat the trust review when a hook definition changes.
3. In the new conversation, confirm `$develop` is available. Try the read-only investigation example first. Check that the project hooks are trusted and the reviewer is available before your first change.

This hub's [AGENTS.md](AGENTS.md) describes how to use the canonical skills in this checkout. The independent final reviewer requests GPT-6.3 Astra with `xhigh` reasoning effort. The [engineering defaults](instructions/base/AGENTS.md#validate-before-completing) describe the fallback when named profiles or that model are unavailable.

Run `npm test` from the hub to check flow links, wizard selection, installation and hook behavior in temporary repositories. The suite also runs `npx` offline against a freshly packed tarball. These checks run independently of your client's trust settings.

### What the hooks enforce

- `UserPromptSubmit` records the initial Git state. Unchanged work, including existing dirty files, needs no review. Each session stores only identifiers, fingerprints and decision state under the worktree's Git directory in `cem-validation/`.
- `SubagentStart` and `SubagentStop` bind the review to a fresh subagent and the exact state it inspected. The default-agent fallback must also return the review ID supplied at startup. The hook checks the verdict and four evidence fields. The reviewer judges the evidence.
- `Stop` compares pending and committed changes with the initial state. The [hook](hooks/worktree.cjs) recognizes ordinary README, GUIDE, CHANGELOG and CONTRIBUTING files and Markdown or reStructuredText pages under `docs/` or `guides/`. It keeps agent instructions, skills, hooks and executable files subject to review. Unrecognized paths require review.
- For mixed changes, approval covers the entire change, including documentation. Fixes, staging and commits can invalidate approval. Finish other work and commit before requesting the final review. A genuine blocker may end a retry with an explicit `VALIDATION BLOCKED: <reason>` report. This never records a pass.

The hooks cover one Git worktree. Ignored files and the contents of nested repositories need separate review. Disabled, untrusted or unsupported hooks cannot enforce the loop. See the Codex [hook contract](https://developers.openai.com/codex/hooks/) and [subagent configuration](https://developers.openai.com/codex/subagents/).
