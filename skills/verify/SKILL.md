---
name: verify
description: Verify integrated software behavior against acceptance scenarios on the actual API, UI, CLI, library or worker. Use to collect reproducible evidence and identify unverified outcomes.
---

# Verify behavior

Show whether a user can achieve the agreed outcome on the integrated revision. Start with the scenarios agreed before implementation. Keep expectations independent of the code under test.

## Prepare the environment

For each affected project, identify how to start the target, prepare the scenario, drive it, observe the result and reset it. Follow the applicable `AGENTS.md` first. Fill gaps from an optional `DEBUGGING.md` at that project's root, then existing scripts, test suites, CI and documentation. Use the available defaults below for anything still unspecified. If an essential detail remains unknown, ask for that detail.

Confirm the target and connected services before sending requests. Prefer a local or sandbox instance. Seed only the disposable data needed to reach the failing or expected state, including the right permissions. Establish how to restore that state between runs. Avoid production writes and external side effects without authorization. Keep secrets and personal data out of traces and reports.

## Exercise the relevant surface

- **API.** Run the service against its test data source. Use Postman or an HTTP test harness. Correlate the request with service logs or traces. Check the response, authorization and persisted effects, including retries or partial failures where relevant.
- **Web.** Drive the real interaction with Playwright or an available browser. Compare network traffic and console events with the rendered result.
- **Mobile.** Run the journey on a device or emulator with Maestro or the project's runner. Correlate device logs with screen transitions and application state.
- **Worker, CLI or library.** Send a representative message, run the command or invoke the public API as a consumer. Inspect resulting events, persisted state, output or return values as appropriate.

Include relevant error and recovery paths. For a full-stack journey, exercise the integrated service and confirm what survives a refresh or relaunch.

For each scenario record the target and revision, action, expected and actual outcome and reproducible evidence. Report passed, failed or unverified. A passing build, stubbed response or skipped run cannot prove a path it never exercised.

Clean up only data you created. Return failures to the implementer with a reproduction. If a required surface is inaccessible, try an equivalent authorized route, explain what remains unverified and leave validation incomplete. Recheck affected scenarios after fixes.
