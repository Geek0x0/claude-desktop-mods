# pr-status

For the **Code tab of Claude Desktop**: a band above the prompt lists the GitHub PRs the session created, and `/pr-status` opens a pane with the details. Current version: **1.8.0**.

> Unofficial fan project. Not affiliated with or endorsed by Anthropic or GitHub.

## What it does

- **Band above the prompt**: one row per PR the session created, up to 3 rows, open PRs first. When more are visible, the last row ends with an inline **`+N`** button that expands the band in place to show them all, and a **`Less`** button that collapses it back to 3. Each row ends with a **×** that hides that PR from the band for the rest of the session; the pane still shows it, with a **Show in band** button that brings it back.
- Each row shows a branch icon, `#N` linking to the PR, the repo, the head branch, +additions / −deletions, the state with the merge state (for example `Open · blocked`), and `CI` with three colored counts: in progress (running + queued), successful, failing. The band adapts to width: under 100 columns the repo is dropped, under 80 the branch too, and under 60 the +additions / −deletions as well.
- **`/pr-status`** opens a pane with a summary header ("3 open, 1 merged"), the update time and a **Refresh** button. Each PR shows its title, state, repo, branch, +/- lines, review decision, and a CI progress bar with per-status counts.
- **Discovery**: only PRs the session creates, taken from the `https://github.com/<owner>/<repo>/pull/<n>` URL in the result of a `gh pr create` Bash call or of a create-PR MCP tool (for example `mcp__github__create_pull_request`), plus the URL in the input or result of Claude Desktop's `ccd_pr` `bind_pr` and `get_status` calls. If a `gh pr create` result has no URL (for example it was piped through `tail`), the PR is looked up with `gh pr view <head> --json url`, only when the command names `--head` (or `-H`), with `--repo` if given. URLs in other calls, or in the input of a create call, are ignored, and there is no current-branch lookup. Up to 30 PRs are kept per session; past that the oldest drop off.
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
- A PR the session did not create, such as one opened by hand or in another session, is not listed.
- Column alignment on Desktop is approximate.

## What it reads, stores and sends

**Reads**: the result of `gh pr create` and create-PR MCP tool calls, and the input and result of `ccd_pr` `bind_pr` / `get_status` calls, to find the PR's URL. **Stores**: the PR list and each PR's status in the session state. **Sends**: it runs `gh pr view` for each PR, and once more by `--head` when a `gh pr create` result has no URL, so requests go to GitHub through `gh`. It makes no model calls.

## Hooks and commands

- `session.start`: registers `/pr-status` and starts the 60 s refresh timer.
- `command.run` for `/pr-status`: opens the pane.
- `tool.call`: for `gh pr create` and create-PR MCP tools, finds the PR URL in the call's result; for `ccd_pr` `bind_pr` / `get_status`, in its input and result; when a `gh pr create` result has none, falls back to `gh pr view <head> --json url`.
- `ui.render` for the band above the prompt and for the pane.

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT
