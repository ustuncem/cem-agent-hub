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

For a complex feature, agree on acceptance scenarios first. The supervisor runs independent pieces in parallel when available, reviews each piece before releasing dependent work and decides what regression coverage adds value. It then verifies the complete journey and requests an independent review. The [engineering defaults](instructions/base/AGENTS.md) specify when work needs explicit approval, including before generalizing existing code or migrating its callers.

## Flows, skills and wizards

When adding guidance, give each rule one home. Keep standing rules such as making atomic commits in `AGENTS.md` so every flow inherits them.

| Where it belongs | Responsibility | Example |
| --- | --- | --- |
| Flow | Defines the steps for a type of task across technologies, including when to use each skill. | The Feature Flow sets acceptance criteria before design and verifies them after integration. |
| Skill | Explains how to perform a reusable engineering activity on its own or within a flow. | `architect` guides decisions about component boundaries, responsibilities and contracts. |
| Wizard | A specialized skill whose sole purpose is to check generated code for recurring quality problems specific to one technology. | `dotnet-wizard` prompts reviewers to check for blocking calls in asynchronous code and repeated enumeration of LINQ queries. |

You can also use skills directly. [Investigate](skills/investigate/SKILL.md) a question, [design boundaries](skills/architect/SKILL.md), [split the work](skills/decompose/SKILL.md) or [implement a piece](skills/implement-slice/SKILL.md). Use [testing](skills/testing/SKILL.md) to decide which regressions need automated coverage and [verify](skills/verify/SKILL.md) to exercise real behavior, such as a Postman scenario or a browser journey.

## Setup model

You choose the project type once during setup. The coding agent and reviewer can then follow the same instructions on every task without having to detect the project's technology stack.

1. **Once per user**, setup will install the [base instructions](instructions/base/AGENTS.md) at `~/.codex/AGENTS.md`. These defaults for design, testing, verification and Git apply across all projects.
2. **For each project**, setup will copy the selected profile from `instructions/<type>/AGENTS.md` to `AGENTS.md` at the project root. This file names the code quality wizards to use and when each applies.

For a full-stack application, set up the backend and frontend separately. For example, a .NET backend gets its profile at `backend/AGENTS.md` and a React frontend gets its own at `frontend/AGENTS.md`. Both share the global defaults.

The installer is planned. Cloning this repository leaves your Codex configuration and projects unchanged.

## Project profiles and wizards

The [.NET profile](instructions/dotnet/AGENTS.md) selects [`dotnet-wizard`](skills/dotnet-wizard/SKILL.md) for code quality checks during design, implementation, debugging and review. The author and the independent reviewer use the same guidance on compatibility, C# idioms, analyzers, formatting and test execution.

To add a technology, write a standalone skill in `skills/<technology>-wizard/SKILL.md` and declare when to use it in the relevant `instructions/<type>/AGENTS.md`. A profile can name several wizards. Agents apply each relevant wizard alongside the shared review process. The validation skill, reviewer and hooks stay unchanged.

The [Go](instructions/go/AGENTS.md) and [TypeScript](instructions/typescript/AGENTS.md) profiles select their respective wizards. [React](instructions/react/AGENTS.md) also applies TypeScript checks to typed code. [React Native](instructions/react-native/AGENTS.md) adds native platform checks alongside the applicable React and TypeScript checks.

## Before a coding task finishes

The [implementation review](skills/validate-implementation/SKILL.md) checks structure, code quality, existing tests and the value of changed tests. An [independent reviewer](.codex/agents/reviewer.toml) checks the final change and its evidence against each affected project's instructions. Its instructions require read-only work. It inherits the session's permissions.

### Enable in local Codex

1. Use Git and Node.js 22 or newer on your PATH. Open this checkout as a trusted project in a local Codex client that supports command hooks and subagents.
2. Review [the hook commands](.codex/hooks.json) and [their implementation](hooks/validation.cjs). In the Codex CLI, use `/hooks` to trust all four project hooks. Start a new conversation. Repeat the trust review when a hook definition changes.
3. Run `node --test tests/validation.test.cjs` to exercise the commands in temporary repositories. This checks the implementation independently of your client trust settings.

The root [AGENTS.md](AGENTS.md) points directly to the skills in this checkout. To use the same loop in another repository, integrate those instructions and the `instructions/`, `skills/`, `hooks/`, `.codex/agents/reviewer.toml` and `.codex/hooks.json` paths. Merge existing configuration and trust the hooks in that project. The reviewer requests GPT-6.3 Astra with high reasoning effort. The skill describes the fallback when named profiles or that model are unavailable.

### What the hooks enforce

- `UserPromptSubmit` records the initial Git state. Unchanged work, including existing dirty files, needs no review. All Git-visible changes count here because Markdown files also control agent behavior. Each session stores only identifiers, fingerprints and decision state under the worktree's Git directory in `cem-validation/`.
- `SubagentStart` and `SubagentStop` bind the review to a fresh subagent and the exact state it inspected. The default-agent fallback must also return the review ID supplied at startup. The hook checks the verdict and four evidence fields. The reviewer judges the evidence.
- `Stop` requests another pass when the task changed the repository without matching approval. Fixes, staging and commits can invalidate approval. Finish other work and commit before requesting the final review. A genuine blocker may end a retry with an explicit `VALIDATION BLOCKED: <reason>` report. This never records a pass.

The hooks cover one Git worktree. Ignored files and the contents of nested repositories need separate review. Disabled, untrusted or unsupported hooks cannot enforce the loop. See the Codex [hook contract](https://developers.openai.com/codex/hooks/) and [subagent configuration](https://developers.openai.com/codex/subagents/).

## License

[MIT](LICENSE)
