# 🛠️ cem-agent-hub

I wanted Codex to work the way I do. So I walked GPT through how I build software, and we turned my habits into instructions, skills and checks for my AI agents.

[Set up the hub](GUIDE.md) · [Read my engineering rules](instructions/base/AGENTS.md) · [Browse the skills](skills/)

## 🧹 Why I care where things go

I’m a bit of a control freak and an obsessive cleaner.

Most engineering books tell you to write code other people can understand. Here’s my test.

It’s your first day on the team. I ask you to change the rule for cancelling an order. You find it in the first place you look.

I probably missed lunch deciding where to put it.

To me, a masterpiece is a project that’s easy to understand on day one and still fun to work on years later.

## 🧠 Why I start with `$develop`

I’ve never sat down at my desk and thought, “Time to activate my debugging skill.”

I read the code, figure out what’s going on, sketch a solution, build it and test it. Then I test it again. If speed matters, I measure it before and after. Then I ship it.

That’s how I worked before AI and how I plan to work until I retire.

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

**Quality over quantity. Always.**

Use it, extend it, criticize it. I’d love to hear what you’d do differently.

[MIT License](LICENSE)
