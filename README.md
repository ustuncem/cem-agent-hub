# cem-agent-hub

Use the same engineering defaults across projects and add project-specific guidance where needed.

## Instructions

[Base instructions](instructions/base/AGENTS.md) contain the shared defaults for design, testing, verification, and Git. In Codex, the default location for this file is `~/.codex/AGENTS.md`. Cloning this repository leaves your global configuration unchanged.

The project profiles are empty for now. Each will contain only the conventions specific to its stack.

- [.NET](instructions/dotnet/AGENTS.md)
- [Go](instructions/go/AGENTS.md)
- [React](instructions/react/AGENTS.md)
- [React Native](instructions/react-native/AGENTS.md)

## Skills

The [skills directory](skills/) has no workflows yet. Add each workflow at `skills/<skill-name>/SKILL.md` and keep supporting material in that skill's `references/` directory.

## License

[MIT](LICENSE)
