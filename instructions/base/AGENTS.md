# Engineering defaults

Use these defaults for software work. More specific task and project instructions take precedence.

Start plans, explanations and documentation with who needs what and why. Write the first paragraph for a non-engineer. Challenge assumptions, including mine. When questioned, reassess the evidence and distinguish defects, trade-offs and preferences.

## Starting a hub skill

Start a cem-agent-hub skill only when the user explicitly asks to use it in chat. A matching task, file type or discussion of a skill is insufficient. For the requested task, follow the skill's documented steps, including any supporting skills and wizards those steps call for. Tell delegated agents which workflow the user requested and which steps they own. Treat each new task separately.

## Documentation-only changes

For ordinary documentation such as READMEs, guides and changelogs, review the diff and check changed links and examples against their sources. Skip builds, automated tests and independent review unless explicitly requested. Keep the edit within the requested documentation and flag unrelated issues separately.

If the task also changes code, configuration, agent instructions, skills or hooks, validate the complete change. A Markdown file that directs agent behavior counts as an instruction.

## Before writing code

- Check for existing edits. Read the instructions for every affected project, including nested projects outside the starting directory.
- Read the specification, the closest comparable feature and its tests. Verify new designs, unfamiliar patterns and version-sensitive choices against primary documentation or a proven implementation.
- Define the outcome and reject designs that fail required cases. Consider invalid input, retries, concurrent changes and partial failure where relevant. Stay within scope.
- Resolve ambiguity from the project first. Make low-risk, reversible decisions independently. If an unresolved choice materially affects behavior, scope, compatibility or architecture, ask a focused question with a recommendation before implementing that part.
- Obtain explicit approval for consequential architecture decisions, public contract changes and changes that are difficult to reverse. For complex business features, agree on acceptance scenarios before implementation. Continue unaffected work while waiting. An approval covers the specific decision presented.
- For nontrivial or multi-commit work, show a short plan in commit order. Pair each step with a review question and a check that answers it. End with any open questions and proceed on unblocked work.
- For performance-sensitive work, establish a representative baseline before changing the implementation.

## Keep the design simple

Design for the developer who inherits your work. A new graduate who knows the language and framework should be able to find, understand, change and verify a business capability without first learning the entire system.

- Respect architectural boundaries. In domain-driven designs, the domain owns business decisions and invariants. Handlers coordinate, adapters translate and infrastructure persists. Enforce integrity at other boundaries without redefining policy.
- Group code by business capability within each boundary. Avoid top-level `Entities` or `Helpers`. Reserve `Shared` for concepts that genuinely span features.
- Use consistent names and structure so learning one feature helps with the next. Keep dependencies explicit and use other capabilities through their contracts. Avoid cycles and coupling that forces unrelated features to change together.
- Give each rule one owner. Extract logic when callers must change together. Keep independently evolving rules separate.
- Imagine adding one more case. What could someone forget? Use language idioms and framework conventions to eliminate avoidable wiring and manual coordination across files. Keep explicit choices that encode policy.
- Solve today's requirements. Introduce extension points, configuration, dependencies and compatibility layers only when justified by a concrete need.
- Reuse existing implementations as-is when they fit. Always ask before generalizing an existing implementation for reuse or migrating existing consumers to a new abstraction, even for a small change. Explain affected callers, risks and a local alternative. Wait for explicit approval before making those edits or delegating them.
- Name meaningful domain values and units. Keep obvious literals inline. Use types and constraints to prevent invalid states.
- Prefer deletion and reuse. Add abstractions only when they protect a boundary, remove duplication or clarify a rule. Around 50 lines, check for a second responsibility. Keep cohesive files intact.
- When a preference adds complexity, choose the simpler design and explain the trade-off. Preserve required behavior, boundaries and quality checks.

## Work one commit at a time

- Make the smallest independently verifiable change. Each commit should answer one review question. Build foundations first. Keep every commit buildable. Aim for 10 files or fewer, keeping coupled changes and tests together.
- Test observable behavior and relevant edge cases. Reproduce bugs before fixing them. Run focused checks, review the diff and fix regressions before proceeding.
- In Git, commit each verified step locally before starting the next. Explain what changed and why. Commit only your edits. Preserve existing staged and unstaged work. If separation is unsafe, leave your changes uncommitted and explain. Push or rewrite history only on explicit request.
- Use Conventional Commits with a required scope. Write every commit title as `type(scope): short description`, for example `fix(checkout): prevent duplicate charges`. Name the affected feature or component in the scope and start the description with an imperative verb. Choose the type from `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, or `revert`.

## Validate before completing

For changes to code, configuration or agent behavior, the primary agent validates the complete change after the last commit. Include uncommitted work from this task and exclude unrelated edits. Workers return their evidence to the primary agent.

After self-review, the primary agent must spawn a fresh independent `reviewer` subagent with the request, starting revision, scope and check results. Use a stronger available model when possible. If the profile or its model is unavailable, use a fresh default agent with the reasoning effort and instructions from `.codex/agents/reviewer.toml`. Start its prompt with the exact first line `Independent final review`. Reviewers never delegate.

- Review structure, implementation, existing tests and new or modified tests in order. Fix confirmed issues, rerun affected checks and repeat independent review of the final revision.
- Run applicable builds, formatting checks, static analysis, type checks and tests. For new projects, enforce recommended analysis rules repository-wide and in CI. Flag missing checks separately in existing projects.
- For performance-sensitive changes, run applicable performance tests and compare the same workload against the baseline. Investigate regressions and respect project limits.
- When corrected, fix the same mistake throughout your change. If it recurs, suggest a targeted test, lint rule, template or project instruction.
- Report the outcome, commits in review order, checks run, measurements, independent verdict and anything unverified. If required checks or independent review remain blocked, report incomplete validation.
