# Publish and verify issues

Give the user the exact backlog and destination to approve before making any changes.

1. Read `.codex/issue-tracking.json` at the target Git root, including for shared skills. Treat `tracker` and optional `destination` as preferences only. If the file is absent, propose GitHub Issues with GitHub Projects. Resolve missing, ambiguous or invalid settings with the user. Never infer permission from setup.
2. Check available integrations, target identity, access, existing items and supported fields read-only. Use the selected destination below. When access is unavailable, offer the reviewed issues as local Markdown. Keep drafts in chat until the user approves a destination.
3. Show which issues you would create or update, their content, links, priorities and any limitations. Ask for explicit approval to publish this version to this destination and wait. If requirements change, repeat the affected analysis and review. Obtain approval for any changed publication plan.
4. Recheck existing items before writing. Match stable IDs or previously returned links first. Search the destination for the same work before creating anything. Resolve uncertain matches and concurrent edits with the user. Preserve unrelated content. Create or update the single issue or the parent first, then its children and dependencies. Record each returned ID or path as you go.
5. Read back each item. Compare counts, content, priority, destination membership, parent links and dependencies with the approved plan. Report verified links or paths, discrepancies and incomplete operations. After a partial failure or timeout, reconcile actual state before retrying. Retry only confirmed missing operations within the approval. Stop on an uncertain result or repeated failure.

## Destination

- **`github`.** Confirm both the repository and GitHub Project. Create or update repository issues and add them to the project.
- **`jira` or `linear`.** Use the selected project or team and its issue types, hierarchy and priority mapping.
- **`slack`.** Confirm the workspace and channel. Use one message for a small issue or a parent message with threaded tasks. Include priority, dependencies and permalinks.
- **`markdown`.** Use one file per issue with relative links in the approved repository folder. Check that paths stay inside the worktree and refuse redirects or unrelated file collisions.
- **`other`.** Agree on the service, target and equivalent operations before proceeding.

Use native relationships and fields where available. When unsupported, propose explicit references and priorities in the issue text. Disclose any differences before approval and verify the agreed representation.
