# oncall

中文在前，English below.

为 **Claude 桌面 App 的 Code 页** 做的 mod：输入框上方的栏和页脚状态行显示你的 PagerDuty 值班状态和分配给你的 incident，`/oncall` 打开面板。当前版本：**0.5.2**。

> 非官方项目，与 Anthropic、PagerDuty 无关。

## 功能

- **页脚状态行**：值班时在输入框下方的页脚显示 `oncall  ☎️ Linux 11h`（短排班名、级别大于 1 时加 `L2`、剩余时间（没有结束时间则省略）；同时有多个班次时全部列出，用 ` · ` 分隔，结束早的在前，如 `☎️ Windows 3d · Linux 6d`；短名去掉结尾的 Agent、Team、On-call 等通用词，但不会去掉整个名字；班次开始或结束时自动更新）；有 incident 时图标换成 🚨，再追加 `2 triggered  1 acked`（acked 为 0 不显示）；没值班但有 incident 就只显示 🚨 和数量；都没有时清空。
- **栏**：只在有分配给你的 incident（triggered 或 acknowledged）时显示，值班但无 incident 时只有页脚状态行。靠左一行：寻呼机图标（有 triggered 时变红）、短排班名、级别（大于 1 才显示）、还有 N 个进行中的班次时加 `+N`（此栏只详细显示最早结束的那个）、本班已过比例的细进度条、剩余时间（如 `18h left`）和结束的本地时间（`ends Sun 11:00`，超过 6 天带日期）；有 incident 时再显示 `● N triggered`（红色）和 `○ N acked`。窗口窄时先去掉进度条（小于 80 列），再去掉结束时间（小于 60 列）。点右侧 **Open** 或输入 `/oncall` 打开面板。
- **面板**：分配给你的 incident 列表（状态、优先级、服务、已过时间、标题链接到 PagerDuty），每条带 **Investigate** 按钮，会以你的名义发一条提示词，让 Claude 排查该 incident；下面是值班信息（每个进行中的班次一行 `On call: …`，用完整名称；没有则显示 `Not on call.`），最后是最近一次错误。**Refresh** 立即重新拉取。
- **弹提示**：每个新出现的 triggered incident 弹一次（标题和服务）；acknowledged 的不弹；多个会话之间不会重复弹。
- **轮询**：incident 约每 90 秒，值班约每 10 分钟。多个会话共用结果，别的会话刚拉过就跳过。
- **`/oncall investigate <incident 编号>`**：和 **Investigate** 按钮发同一条提示词（按钮重绘后点不中时用它）；编号不在分配给你的列表里就只回一句说明，不发送。
- 任何 MCP 失败都不会让 mod 报错：保留上次的数据，没有数据就隐藏栏，错误显示在面板里。
- 文字只有英文。

## 重要限制

只有在 Claude 会话开着的时候才会轮询，**不能替代 PagerDuty 自己的呼叫通知**（App 推送、电话）。会话关了，就不会有任何提示。

## 安装

在 Code 页的会话里：

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install oncall@claude-desktop-mods
```

然后 `/reload-plugins` 或新开会话。

## 设置与要求

- 需要已连接的 PagerDuty MCP 服务器（工具 `get_user_data`、`list_oncalls`、`list_incidents`）。
- **`server`**：服务器名，与 `/mcp` 里显示的一致，默认 `pagerduty`。
- 按钮偶尔会在重绘后点不中；点不动时用 `/oncall` 打开面板，或用 `/oncall investigate <编号>`。

## 读取、存储、发送

**读取**：通过引擎自己的 MCP 连接调用上面三个只读工具。**存储**：用户 id、最近的值班和 incident 结果与时间、已弹过提示的 incident id，存在 `$.store`（各会话共用）。**发送**：只有你按 **Investigate** 时才会向模型发一条提示词。

## 源码和许可

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT

---

# oncall (English)

For the **Code tab of Claude Desktop**: a footer status line and a band above the prompt show your PagerDuty on-call state and assigned incidents, and `/oncall` opens a pane. Current version: **0.5.2**.

> Unofficial fan project. Not affiliated with or endorsed by Anthropic or PagerDuty.

## What it does

- **Footer status line**: when on call, `oncall  ☎️ Linux 11h` (short schedule name, `L2` when the level is above 1, then the time left (omitted for a shift without an end); every live shift is listed, joined by ` · `, soonest end first, e.g. `☎️ Windows 3d · Linux 6d`; the short name drops trailing generic words (Agent, Team, On-call) but never the whole name; it updates as shifts start and end) under the prompt; with incidents, the icon becomes 🚨 and `2 triggered  1 acked` is appended (acked omitted at 0); not on call but with incidents, just the 🚨 and the counts; cleared when there is neither.
- **Band**: shown only while you have at least one assigned incident (triggered or acknowledged); on call with none, only the footer line shows. One left-aligned row: a pager icon (turns red while any incident is triggered), the short schedule name, the escalation level (only above 1), `+N` when N more shifts are live (the band details only the one ending soonest), a thin progress bar of the shift so far, the time left (e.g. `18h left`) and the local end time (`ends Sun 11:00`, with the date beyond 6 days); when you have incidents, `● N triggered` (red) and `○ N acked`. On a narrow window the bar goes first (under 80 columns), then the end time (under 60). **Open** on the right or `/oncall` opens the pane.
- **Pane**: your assigned incidents (status, priority, service, age, title linking to PagerDuty), each with an **Investigate** button that submits a prompt as you asking Claude to investigate that incident; then one `On call: …` line per live shift with its full name (`Not on call.` when there is none), then the last error if any. **Refresh** fetches now.
- **Toast**: once per newly seen triggered incident (title and service); not for acknowledged ones, and not repeated across sessions.
- **Polling**: incidents about every 90 s, on-call about every 10 min. Sessions share one result: a fetch another session did recently is skipped.
- **`/oncall investigate <incident number>`** submits the same prompt as the **Investigate** button (for when a button misses a click after a redraw). A number that is not in your assigned list gets a short text reply and nothing is submitted.
- No MCP failure throws out of a hook: the last good data stays, the band hides when there is none, and the error shows in the pane.
- The text is in English only.

## Important limit

It only polls while a Claude session is open and is **not a substitute for PagerDuty's own paging** (app push, phone). With no session open you get no alert at all.

## Install

In a Code tab session in Claude Desktop:

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install oncall@claude-desktop-mods
```

Then run `/reload-plugins` or start a new session.

## Settings and requirements

- A connected PagerDuty MCP server (tools `get_user_data`, `list_oncalls`, `list_incidents`).
- **`server`**: the server's name as `/mcp` lists it; default `pagerduty`.
- A button can miss a click right after a redraw; use `/oncall` to open the pane, or `/oncall investigate <number>`, then.

## What it reads, stores and sends

**Reads**: the three read-only tools above, through the engine's own MCP connection. **Stores**: your user id, the last on-call and incident results with their fetch time, and the ids of incidents already toasted, in `$.store` (shared by every session). **Sends**: a prompt to the model only when you press **Investigate**.

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT
