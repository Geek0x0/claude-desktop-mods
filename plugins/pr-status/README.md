# pr-status

For the **Code tab of Claude Desktop**: a band above the prompt lists the GitHub PRs the session touched, and `/pr-status` opens a pane with the details. Current version: **1.6.0**.

> Unofficial fan project. Not affiliated with or endorsed by Anthropic or GitHub.

## What it does

- **Band above the prompt**: one row per PR the session touched, up to 3 rows, open PRs first. When more are visible, the last row ends with an inline **`+N`** button that expands the band in place to show them all, and a **`Less`** button that collapses it back to 3. Each row ends with a **×** that hides that PR from the band for the rest of the session; the pane still shows it, with a **Show in band** button that brings it back.
- Each row shows a branch icon, `#N` linking to the PR, the repo, the head branch, +additions / −deletions, the state with the merge state (for example `Open · blocked`), and `CI` with three colored counts: in progress (running + queued), successful, failing. The band adapts to width: under 100 columns the repo is dropped, under 80 the branch too, and under 60 the +additions / −deletions as well.
- **`/pr-status`** opens a pane with a summary header ("3 open, 1 merged"), the update time and a **Refresh** button. Each PR shows its title, state, repo, branch, +/- lines, review decision, and a CI progress bar with per-status counts.
- **Discovery**: `https://github.com/<owner>/<repo>/pull/<n>` URLs in the input and output of any tool call, plus the current branch's PR at session start (`gh pr view`). A PR number without a URL is not picked up. Up to 30 PRs are kept per session; past that the oldest drop off.
- **Refresh**: a PR is fetched when it is discovered, and every 60 s for PRs that are not merged or closed. The **Refresh** button refetches all of them.
- The text is in English only.

## Install

In a Code tab session in Claude Desktop:

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install pr-status@claude-desktop-mods
```

Then run `/reload-plugins` or start a new session.

## Requirements and known limits

- The GitHub CLI **`gh`**, installed and authenticated. Without it a PR row shows `err` or stays at `...`.
- A link that merely appears in a file or in output counts as a touched PR. Nothing checks that the session really worked on it.
- Column alignment on Desktop is approximate.

## What it reads, stores and sends

**Reads**: the inputs and outputs of tool calls, to find PR URLs. **Stores**: the PR list and each PR's status in the session state. **Sends**: it runs `gh pr view` for each PR, so requests go to GitHub through `gh`. It makes no model calls.

## Hooks and commands

- `session.start`: registers `/pr-status`, looks up the current branch's PR, and starts the 60 s refresh timer.
- `command.run` for `/pr-status`: opens the pane.
- `tool.call`: finds PR URLs in the call's input and output.
- `ui.render` for the band above the prompt and for the pane.

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT
