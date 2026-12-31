# 🛠️ cem-agent-hub

I wanted Codex to work the way I do. So I walked GPT through how I build software, and we turned my habits into instructions, skills and checks for my AI agents.

[Set up the hub](GUIDE.md) · [Read my engineering rules](instructions/base/AGENTS.md) · [Browse the skills](skills/)

For .NET APIs, start with [Cem .NET Backend](https://github.com/ustuncem/cem-dotnet-backend). The [.NET profile](GUIDE.md#net-backends) points to the public template and its architecture tests on GitHub.

## 🧹 Why so many checks?

I’m a bit of a control freak and an obsessive cleaner. “I’ll just clean this up before lunch” is how I end up missing lunch.

By then, the code usually works. I’m just trying to make life a little easier for whoever has to change it in six months. Chances are it’ll be me, and I won’t remember a thing.

Most of the checks in this repo came from explaining to GPT what I do between “it works” and “I’m happy with it.”

## 🧠 Why I start with `$develop`

I’ve never sat down at my desk and thought, “Time to activate my debugging skill.”

I read the code, figure out what’s going on, sketch a solution, build it and test it. Then I test it again. If speed matters, I measure it before and after. Then I ship it.

That’s how I worked before AI, and unless I find a better way, that’s how I’ll work until I retire.

So I start almost every task with [`$develop`](skills/develop/SKILL.md). I tell it what I need. It picks the skills for the job.

## 🚀 Try it

After [setup](GUIDE.md), try this in a project that handles orders.

```text
$develop Why can I cancel an order after it ships?
```

It investigates without changing the code. Now ask for a fix.

```text
$develop Fix the bug that lets me cancel an order after it ships.
```

The agent reproduces the bug, fixes it and checks both cases. Cancellation should work before shipping and fail after.

Every step has a check. A [second agent](.codex/agents/reviewer.toml) even reviews the whole change. My agents are control freaks too.

Use it, extend it, criticize it. I’d love to hear what you’d do differently.

[MIT License](LICENSE)
