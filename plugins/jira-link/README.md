# jira-link

For the **Code tab of Claude Desktop**: `/jira` links Jira tickets to the session, lists them in a **Jira Tickets** pane. Current version: **1.2.0**.

> Unofficial fan project. Not affiliated with or endorsed by Anthropic or Atlassian.

## What it does

- **`/jira show`** opens the **Jira Tickets** pane: one row per linked ticket, newest first, with a button to remove it and one to clear them all. Where no pane is drawn, it replies with the list as text instead.
- **`/jira`** on its own lists the linked tickets as text.
- **`/jira link <KEY|URL>`** links a ticket by key (`FF-1`) or by a Jira URL. **`/jira KEY`** is an alias.
- **`/jira unlink <KEY>`** removes one ticket; **`/jira clear`** removes all of them.
- **Auto-link**: Jira keys, and `/browse/KEY` or `selectedIssue=KEY` URLs, found in the prompts **you** submit are linked and a toast says so. Model output and tool output are never scanned.
- Auto-link ignores code spans and code blocks, lowercase or odd forms, numbers with a leading zero (`FF-01`), and common non-ticket prefixes (`UTF`, `SHA`, `MD`, `HTTP`, `HTTPS`, `TLS`, `SSL`, `ISO`, `AES`, `RSA`, `IPV`, `RFC`, `CVE`). `/jira link` is explicit, so it only takes a well-formed key or URL.
- **Clickable keys**: set `JIRA_BASE_URL` (for example `https://your-company.atlassian.net`) under `env` in `~/.claude/settings.json` and each key in the pane opens `<base>/browse/<KEY>` in the browser. Only `http(s)` URLs count; trailing slashes are trimmed. Without it the keys are plain text and the pane shows a hint.
- **Status and summary**: each card also shows the ticket's status (colored by category: to do, in progress, done) and its summary. They are fetched through the session's own Atlassian MCP connection, when keys are added, when the pane is opened with `/jira show`, and every 5 minutes while keys are linked. A key the server does not return shows "未找到". If the fetch fails, the last details stay and one short error line shows. With `JIRA_BASE_URL` unset, the link comes from the fetched ticket and the hint is hidden.
- **`server` option**: the name of the Atlassian MCP server as `/mcp` lists it; default `claude.ai Atlassian MCP`.
- Up to 20 tickets are kept per session; past that the oldest drop off. The pane text is in Chinese only.

## Install

In a Code tab session in Claude Desktop:

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install jira-link@claude-desktop-mods
```

Then run `/reload-plugins` or start a new session.

## Requirements and known limits

- Pasted prose can mis-link: a stray `AB-12` in a log or a paragraph counts as a ticket. Remove it with `/jira unlink <KEY>`.
- Details need the Atlassian MCP server to be connected; without it the cards show keys only, plus an error line.

## What it reads, stores and sends

**Reads**: the text of the prompts you submit, the arguments of `/jira`, and the `JIRA_BASE_URL` env var. **Stores**: the list of linked ticket keys (at most 20), their fetched status and summary in the session state, and the Atlassian cloud id. **Sends**: the linked keys, as one JQL search, to your Atlassian MCP server (and a site lookup when `JIRA_BASE_URL` is unset). No model calls, and no other network calls.

## Hooks and commands

- `session.start`: registers `/jira`.
- `command.run` for `/jira`, `/jira show`, `/jira link`, `/jira unlink` and `/jira clear`.
- `prompt.submit`: auto-links keys found in your prompt.
- `clock.every` (5 minutes): refreshes the details.
- `ui.render` for the pane.

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT

---

## 中文

为 **Claude 桌面 App 的 Code 页** 做的 mod：`/jira` 把 Jira Ticket 关联到会话，在「Jira Tickets」面板里列出。当前版本 **1.2.0**。

### 功能

- **`/jira show`** 打开「Jira Tickets」面板：每个已关联的 Ticket 一行，最新的在上，可单个移除或一键清空；没有面板可画的地方改为文字回复列表
- 单独输入 **`/jira`** 以文字列出已关联的 Ticket
- **`/jira link <KEY|URL>`** 按编号（`FF-1`）或 Jira 链接关联 Ticket；**`/jira KEY`** 是同样的简写
- **`/jira unlink <KEY>`** 移除一个；**`/jira clear`** 全部移除
- **自动关联**：**你**提交的提示词里的 Jira 编号，以及 `/browse/KEY`、`selectedIssue=KEY` 形式的链接，会被自动关联并弹出提示；模型输出和工具输出不会被扫描
- 自动关联会忽略代码片段和代码块、小写或奇怪的写法、带前导零的数字（`FF-01`），以及常见的非 Ticket 前缀（`UTF`、`SHA`、`MD`、`HTTP`、`HTTPS`、`TLS`、`SSL`、`ISO`、`AES`、`RSA`、`IPV`、`RFC`、`CVE`）；`/jira link` 是明确指定，只接受格式正确的编号或链接
- **可点击的编号**：在 `~/.claude/settings.json` 的 `env` 里设置 `JIRA_BASE_URL`（如 `https://your-company.atlassian.net`），面板里的编号点击后会在浏览器打开 `<base>/browse/<KEY>`；只接受 `http(s)` 地址，末尾的斜杠会被去掉。未设置时编号是纯文本，面板会给出提示
- **状态与摘要**：每张卡片还显示 Ticket 的状态（按类别着色：待办、进行中、完成）和摘要，通过会话自己的 Atlassian MCP 连接获取；新增 Ticket、用 `/jira show` 打开面板、以及有关联 Ticket 时每 5 分钟刷新一次。服务器没返回的编号显示「未找到」；获取失败时保留上次的详情，并显示一行简短的错误。未设置 `JIRA_BASE_URL` 时，链接取自获取到的 Ticket，并隐藏设置提示
- **`server` 选项**：Atlassian MCP 服务器在 `/mcp` 里显示的名字，默认 `claude.ai Atlassian MCP`
- 每个会话最多保存 20 个 Ticket，超出后最早的被丢弃；面板文字只有中文

### 安装

在 Claude 桌面 App 的 Code 页会话里输入：

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install jira-link@claude-desktop-mods
```

然后输入 `/reload-plugins`，或者新开一个会话。

### 需要什么 / 已知限制

- 粘贴的大段文字可能误关联：日志或段落里一个 `AB-12` 也会被当成 Ticket。用 `/jira unlink <KEY>` 移除
- 详情需要 Atlassian MCP 服务器已连接；未连接时卡片只显示编号和一行错误

### 读取、保存和发送什么

读取你提交的提示词文本、`/jira` 的参数和环境变量 `JIRA_BASE_URL`；在会话状态里保存已关联的 Ticket 编号（最多 20 个）、获取到的状态和摘要，以及 Atlassian cloud id；把已关联的编号以一条 JQL 查询发给你的 Atlassian MCP 服务器（未设置 `JIRA_BASE_URL` 时另有一次站点查询）。不调用模型，也没有其他网络请求。
