---
name: verify
description: Verify integrated software behavior against acceptance scenarios on the actual API, UI, CLI, library or worker. Use to collect reproducible evidence and identify unverified outcomes.
---

# Verify behavior

Show whether a user can achieve the agreed outcome on the integrated revision. Start with the scenarios agreed before implementation. Keep expectations independent of the code under test.

Find project verification instructions, startup commands, fixtures and supported environments. Prefer an isolated local or test instance with disposable data. Confirm the target before making requests. Avoid production writes and external side effects without authorization. Keep credentials and personal data out of reports.

## Exercise the relevant surface

- **API.** Run applicable Postman cases with the intended environment or use the project's equivalent HTTP harness. Inspect the response, authorization behavior and observable state. Check duplicate requests and partial failures where relevant.
- **Frontend.** Drive the real interaction with the project's end-to-end runner, browser or device. Check the resulting state, including relevant error and recovery paths. For a full-stack feature, exercise the integrated service and confirm what survives a refresh.
- **Worker, CLI or library.** Send a representative message, run the command or invoke the public API as a consumer. Inspect resulting events, persisted state, output or return values as appropriate.

For each scenario record the target and revision, action, expected and actual outcome and reproducible evidence. Report passed, failed or unverified. A passing build, stubbed response or skipped run cannot prove a path it never exercised.

Clean up only data you created. Return failures to the implementer with a reproduction. If a required surface is inaccessible, try an equivalent authorized route, explain what remains unverified and leave validation incomplete. Recheck affected scenarios after fixes.
