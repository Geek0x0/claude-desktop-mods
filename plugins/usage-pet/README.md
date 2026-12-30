# usage-pet

[中文说明](#中文)

A usage band above the prompt in the **Code tab of Claude Desktop**: context, 5-hour limit, weekly limit and cache hit rate, plus an optional Fable weekly reading, in a slim 30px strip with Clawd, a pixel pet who keeps you company while Claude works. Current version: **2.19.0**.

![The usage-pet strip in light and dark mode: Clawd next to bottom-open gauge arcs with the value in the gap, a tick on Context, amber run-out times and a sweat drop on each side of Clawd near the limit, a muted grey Cost, and a terminal icon, purple dither and “×2” subagent badge while Claude works](https://raw.githubusercontent.com/Geek0x0/claude-desktop-mods/main/assets/usage-pet-preview.png)

> Unofficial fan project. Not affiliated with or endorsed by Anthropic. Clawd is Anthropic's mascot; the pixel version here is fan-made.

## What it does

### The strip

- **A single 30px strip**: context, 5-hour limit, weekly limit and cache hit rate (cumulative for the main conversation this session; subagents excluded), plus an optional Fable weekly reading. Each reading is a small gauge arc open at the bottom with its value in the opening; the label sits before it. Hover a reading for the details: tokens left before compaction (or "compacting soon" at or past the mark), reset time, or time left. Plans without a 5-hour limit (verified Ultra) don't show the 5-hour meter.
- **Arc colours**:
  - The 5-hour, Weekly and Fable weekly arcs shift colour smoothly with use: green up to 40%, then through gold and amber to orange around 90% and red at 97%; from 80% the number inside takes the same colour, and from 95% the arc pulses.
  - Context uses the same colours. With auto-compact on, they follow how close it is to the compaction mark (the tick): 80% of the way there the number takes the colour, and it stops at orange without pulsing, even past the mark. With auto-compact off they follow the plain percentage, like the limits.
  - Cache hit is neutral grey (higher is better) and turns amber below 50%.
- **Compaction mark**: the Context arc shows where auto-compaction kicks in as a notch cut through the arc (hidden when auto-compact is off).
- **Run-out time**: when a 5-hour, weekly or Fable weekly limit is on pace to run out before reset, the expected run-out time (for example `~14:30`, or `~Wed 16:21` for the weekly windows) appears next to the arc, in amber when it is close (within 1 hour for the 5-hour limit, 24 hours for Weekly and Fable weekly) and in muted grey otherwise; hover for the full sentence (hidden in the first 10% of a window). The 5-hour arc also shows when its limit resets, as `↻15:10` in muted grey until that time passes; when both times show, the run-out time sits above the reset time.
- **Reset notification**: when a 5-hour window whose last reading was 80% or more resets, you get one notification: `5-hour limit has reset` / `You can keep going`. On Linux it is a desktop notification sent with `notify-send`; elsewhere, or if `notify-send` fails, it is a toast inside Claude. At least one session must be open at the reset time, and with several open you should get only one.
- **Optional Fable weekly reading**: appears after Weekly when the account has that allowance, with percent used and reset time; its arc and number change colour the same way as the 5-hour and Weekly arcs. It appears only with an eligible first-party OAuth Claude subscription login. API keys, Bedrock/Vertex, gateways, no login or a failed request leave it hidden; a failed later refresh keeps the last good value.
- **Cache countdown**: hidden while Claude works; appears next to Cache hit after the first reply (about 1 hour on a subscription, 5 minutes on an API key). It sits next to the cache reading in muted grey, turns amber in the last 5 minutes and says "cold" once expired. All year, whatever `seasonal` says, once it has expired Clawd is frozen in ice (idle or asleep, with what he holds) until the next main turn starts and the ice shatters; he does not freeze while trick-or-treating on Halloween, and while charging (see Charging) the battery takes the place of the ice.
- **Session cost**: shown after Cache hit as `Cost $…` in muted grey, with `This session` in its hover; also shown in the terminal status line and as a `/clawd-card` tile. It matches `/cost`'s API-equivalent total; subscription amounts are estimates, not bills. Hidden when the host reports no cost.
- **Stays out of the way**: the band is always a 30px strip; there is nothing to expand. In narrow windows the reset time goes first, then the run-out time, then lower-priority readings are hidden in this order: Cost, Fable weekly, Cache hit, Weekly, so the rest keep their labels and arcs; only with two readings left do the arcs and labels shrink. Context and 5-hour stay visible (Context and Weekly on plans without a 5-hour limit).
- **Crisp at 100% and 120% zoom**: Clawd and the dither adapt to the app's zoom by themselves, so their pixels land on whole screen pixels at both, with nothing to configure. Other zoom levels can look slightly uneven.
- English and Chinese, light and dark appearance; macOS, Windows and Linux.

### Clawd

![A grid of Clawd's looks in the strip: idle, working with a terminal icon, needs you (!), question (?), done, sleep, compacting, tests pass, tests fail, oops, tantrum, morning coffee, nightcap, Christmas, New Year, Spring Festival, Dragon Boat, Mid-Autumn, Halloween, subagents ×2 with a ×2 badge and near the limit with a sweat drop on each side](https://raw.githubusercontent.com/Geek0x0/claude-desktop-mods/main/assets/usage-pet-looks.png)

- **Clawd's activity and moods**: matching tool icons while Claude works, or a lightbulb while Claude works and no tool is running (all year, not part of `seasonal`). Breathing, blinking and sleep after 10 idle minutes. Permission requests and plan approval (`ExitPlanMode`) show "!"; the mark clears when that tool finishes or is denied. `AskUserQuestion` shows "?". He reacts to test pass/fail (when the main conversation's tests pass after they last failed, a rainbow replaces the usual confetti for 6 seconds, all year), tool errors and frustration (three frustrated composer prompts in 20 minutes trigger a tantrum; `tantrums: off` disables it). Hover him for hearts, click for a twirl. He keeps his season, night, holiday or level hat in every state; held items and scenery show only while he is idle or asleep. In the scenes below where he is three-quarter size, he is the idle Clawd in that hat and his bow tie (Lv.3+), without a hat at Halloween; the Christmas sleigh has its own drawing, and while charging he keeps his full size.
- **Limits and cache**: Clawd sweats, a drop on each side, when any 5-hour, weekly or Fable limit reaches 90%; once the 5-hour reset time has passed, the old 5-hour reading no longer counts and the strip updates by itself at that moment. Sunglasses require cache hit ≥90% and no limit at 90%+.
- **This is fine**: when the 5-hour limit is at 98% or more and Clawd is idle or asleep, he sits calmly between flames, without sweat, holding a mug while awake (all year, not part of `seasonal`; not on Halloween). With an expired cache he is in the ice block and the flames burn outside it. The flames take the place of seasonal effects such as flowers, the snowman and the kite; his hat stays. While Claude works he sweats as before, and weekly and Fable limits never start a fire.
- **Charging**: when the 5-hour limit was at 90% or more and its reset time has passed, Clawd, idle or asleep at his full size, is plugged by a short cable into a battery that fills up, until the next reply brings a new reading (all year, not part of `seasonal`; not on Halloween). It takes the place of the ice block, and the 5-hour gauge keeps showing the last reading until then. With the weekly or Fable limit at 90% or more he sweats instead.
- **Dither**: a purple pixel dither across the band in dark mode while Claude works; turn it on with the `dither` setting (off by default; `sweep` adds a sweeping band of light).
- **Subagents**: while subagents run, a purple "×N" badge beside Clawd shows the count; hover Clawd to see each subagent's type and short description, with "99+" above 99 and no badge when none are running (desktop band only). While a subagent runs, Clawd keeps his working look even when the main conversation is idle; with two or more running, a three-quarter-size Clawd (slightly taller-bodied here) juggles three balls over his head (not at 90%+ of a limit; all year, not part of `seasonal`); it takes the place of the sleigh, skating and snowboarding, but not of the Halloween ghost.
- **Fishing**: when a Bash or PowerShell command of the main conversation has run for 1 minute, a three-quarter-size Clawd goes fishing until it ends: the float bobs, a fish bites and he holds it up (a 6 second loop), and the tool icon moves right to make room (all year, not part of `seasonal`; not on Halloween). Background commands, subagents' commands and other tools do not count. It takes the place of juggling, the sleigh, skating and snowboarding, but not of the red pen or the Halloween ghost, and does not show at 90%+ of a limit. A command that waited for your permission keeps showing "!" until it ends.
- **Push, merge and review**: three scenes that apply all year (`seasonal` does not control them) and are not drawn at 90%+ of a limit, where the full-size sweating Clawd shows and a push or a merge gets the usual confetti. When a `git push` in the main conversation really pushes something, a three-quarter-size Clawd presses a button and launches a rocket for 6 seconds (nothing to push, a dry run, deleting a branch and a push in the background do not count). When `gh pr merge` succeeds in the main conversation, he waves a purple merge flag for 6 seconds (`--auto` and joining a merge queue do not count, and merges made on the GitHub website are not seen). From when the main conversation runs `gh pr diff` or `gh pr review`, or uses a code review skill (also typed, such as `/code-review`), until that turn ends, he marks a sheet of code with a red pen; it takes the place of juggling, the sleigh, skating and snowboarding, but not of the Halloween ghost. The ideas for these three, for charging, and for the summer looks and the cake, come from [Clawd 400](https://github.com/khiqwq/clawd-400) by 风花叶 (CC BY 4.0); the pixels are drawn for this plugin, and the fire follows the "This is fine" meme.
- **Tool icons**: Bash/PowerShell → terminal; Edit/Write/MultiEdit/NotebookEdit → pencil; Read/Grep/Glob → magnifier; WebFetch/WebSearch → globe; Agent/Task → bolt; MCP tools → mini icon; other tools → spinner.

### Report card and growth

- **Growth**: Clawd earns 10 XP per turn (+5 at 90%+ cache hit, +20 for the first turn of the day), with a sprout at Lv.2, a bow tie at Lv.3 and a cap at Lv.5; from Lv.10 on he wears no level hat (seasonal hats still show). Hover Clawd for level, XP and streak. Of 8 achievements (Cache master, Night owl, Close call, Full week…), only those newly unlocked this session appear on `/clawd-card`; there are no pop-ups, and progress persists across sessions.
- **Level-up cake**: when a turn of the main conversation raises the level, a three-quarter-size Clawd blows out three candles on a two-tier cake for 6 seconds, in place of the done pose (all year, not part of `seasonal`). No cake for an aborted turn, for a subagent's turn, while another reaction such as a failed test still shows, or on Halloween with `seasonal` on, when the trick or treat follows; at 90%+ of a limit the usual confetti shows instead.
- **Report card**: `/clawd-card` makes a card of this session (duration, turns, tool calls, files edited, tokens, cache hit, cost when available, level, achievements unlocked this session), copies it to the clipboard and saves it to Pictures/Clawd Reports (keeps the latest 20; older ones go to the Trash), ready to paste into X (exported with Quick Look on macOS; on Windows with Edge, or Chrome, and older cards go to the Recycle Bin; on Linux with Chrome, Chromium or Edge, to the clipboard with wl-copy or xclip, and older cards go to the Trash).
- **Last 7 days**: the report card (`/clawd-card`) shows how many tokens you used in the last 7 days (the past 7×24 hours), all sessions together, subagents included. The plugin keeps its own hourly tally (Claude only reports the current session), so counting starts when you install 1.9.0, and until a full week has passed it says since when. Other sessions' counts are re-read at most once every five minutes; this session's turns count right away.

### Seasons and holidays

- **Seasonal moods**: northern-hemisphere seasons; coffee 06:00–10:00, nightcap 22:00–06:00, Christmas Dec 20–26 (Santa hat; idle Clawd rings a bell in place of the coffee and keeps the hat asleep, holds up a gift for about 6 seconds after a turn, and while Claude works rides a reindeer sleigh, or sweats as usual at 90%+ of a limit), New Year Dec 31–Jan 1 (top hat with a gold band), Spring Festival (lunar New Year's Eve to 1/7: a hat of the year's zodiac animal, 12 designs that change by themselves each year, and a lantern), Dragon Boat (lunar 5/4–5/6: zongzi), Mid-Autumn (lunar 8/14–8/16: mooncake). `seasonal: off` disables time-of-day, seasonal and holiday looks.
- **Winter** (Dec to Feb, local date; Christmas, New Year and Spring Festival keep their own looks): Clawd wears a knitted beanie with a pompom instead of the level hat (still the nightcap from 22:00 to 06:00). Idle 10:00–16:00 a snowman beside him melts and is built up again; idle 16:00–22:00 he holds a mug of hot cocoa (the 06:00–10:00 coffee is unchanged). While Claude works (outside the holidays), on odd days of the month he ice-skates back and forth, and on even days a three-quarter-size Clawd, with ski goggles pushed up on his beanie (from 22:00 to 06:00 the nightcap, without goggles), rides a snowboard, with a pine tree passing by behind him and snow falling (at 90%+ of a limit he skates instead, so the sweat drops stay visible). The tool icon and subagent badge still show. `seasonal: off` turns it off.
- **Autumn** (Sep to Nov, not on holidays or Halloween): idle from 10:00 to 16:00, Clawd flies a kite beside him. `seasonal: off` turns it off.
- **Spring** (Mar to May, not on holidays): idle from 10:00 to 22:00, two flowers grow on each side of Clawd; they sway, close almost to a bud and bloom again. `seasonal: off` turns it off.
- **Summer** (Jun to Aug, not on holidays): idle from 10:00 to 22:00, Clawd holds a two-scoop ice cream that melts in steps into a puddle and is a whole cone again (an 8 second loop). While Claude works, at any hour, a three-quarter-size Clawd in sunglasses and his hat surfs a board with a wave as tall as he is behind him, and a little palm island passes by; the red pen, fishing and juggling come first, and it does not show at 90%+ of a limit. `seasonal: off` turns it off.
- **Halloween** (Oct 25 to Nov 1): Clawd wears a witch hat and carries a pumpkin pail; while Claude works he turns into a bedsheet ghost and candy floats up instead of code. After each turn he holds out his pail for **trick or treat**: click him once to give candy (he's happy for 3 seconds), twice for a twirl, three times and he bounces for joy and throws candy. Ignore him for 12 seconds and he stomps in a huff until you click. Turn time-of-day, seasonal and holiday looks off with `seasonal: off` in `/config`.

## Install

In a Code tab session in Claude Desktop:

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install usage-pet@claude-desktop-mods
```

Then run `/reload-plugins` or start a new session.

## Requirements and known issues

- The **Code tab of Claude Desktop**, light or dark appearance. The terminal shows context, 5-hour, weekly and optional Fable readings plus session cost when the host provides it in the footer status line instead of a band, with no cache hit or Clawd; Remote Control, mobile and web show nothing.
- Mods are on by default from Claude Code **2.1.287**; tested by the author on 2.1.286 (macOS); Windows is supported from 1.6.0, and `/clawd-card` on Linux from 1.20.0.
- On Windows, exporting the report card needs Windows PowerShell 5.1 (built in) and Edge or Chrome.
- On Linux, exporting the report card needs Chrome, Chromium or Edge, and wl-copy or xclip to copy to the clipboard; older cards move to the Trash only when `gio` is installed.
- Desktop redraws every mod site on any state change ([anthropics/claude-code#99211](https://github.com/anthropics/claude-code/issues/99211)), which restarts animations.
- Where an organization manages Claude Code (a Team or Enterprise login, or a machine with managed settings), Claude Code does not run the `classic.*` and `session.compact` hooks of plugins you install, and `/plugin` shows a note saying so. There, permission requests show no "!" and compaction has no look of its own.

## What it runs, stores and sends

**Network**:

- Claude Code's plugin API exposes only the 5-hour and weekly windows, so the plugin fetches Fable's separate weekly allowance itself from Anthropic's usage endpoint (`https://api.anthropic.com/api/oauth/usage`).
- It uses `$.session.authorize()` and `$.http.fetch`; Claude Code adds the credential on the host side, and the plugin never sees the token.
- Fetches happen at session start, after `/clear`, `/resume` or `/branch`, and after replies, at most once every five minutes per session.
- The only request is that GET; no prompts, replies or telemetry are sent.
- `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` or an organization web-fetch policy can block the request.

**Reads**:

- Claude Code's current-session context, rate limits and token counts, plus session cost from `session.usage()` and `session.measure` when the host provides a cost ledger; cost matches the API-equivalent total shown by `/cost`, and subscription amounts are estimates, not bills.
- It also reads Fable's weekly limit from Anthropic when an eligible first-party OAuth subscription login is available, and the `LANG`, `LANGUAGE`, `LC_ALL`, `LC_MESSAGES`, `OS`, `TEMP` and `TMP` environment variables (language, platform and temp folder only).
- Every submitted prompt is checked for a leading `/` after trimming whitespace to distinguish slash commands from turns, and the first word of a typed slash command is compared with code review skills; when `tantrums` is on, composer text is also checked locally for frustration.
- Prompt text is never stored, sent or changed; `tantrums: off` disables only the frustration check.
- `classic.PermissionRequest` is observed only to show "!" and is never answered or changed; `ExitPlanMode` also shows "!".
- `tool.call` reads Bash/PowerShell commands and tool results of the main conversation to spot test runs, pushes, merges and reviews, and result/exit-code data for test and error reactions; nothing is stored or sent.
- The plugin never reads or receives credentials; Claude Code supplies authorization to the usage request on the host side.
- While a session runs it counts tool calls and keeps edited file paths in memory for the report card; paths are never written to disk or shown on the card.

**Stores** (in the plugin's local store on your machine):

- Clawd's XP, level, streak and achievements, whether your plan has no 5-hour limit (so a new session doesn't start with an empty reading), and token counts per session and hour for the "last 7 days" figure (four numbers per hour: uncached input, cache writes, cache reads, output; keyed by the session's id; a session's counts are deleted 8 days after its last turn).
- Which session last sent the reset notification and when (the session id and a timestamp, key `resetNotified`), so that several open sessions do not all send it.
- Recent frustration-hit timestamps are kept in process memory only for the 20-minute tantrum window.
- No prompt text, replies, tool output or file contents are stored.

**Runs**:

- Language detection when `language` is `auto`, at session start and again after `/clear`, `/resume` or `/branch`: `defaults read -g AppleLanguages` on macOS; on Windows: `powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Sta -Command (Get-UICulture).Name`.
- The reset notification, when a 5-hour window last read at 80% or more resets: `uname -s`, then on Linux `notify-send --app-name=Claude <title> <body>`.
- `/clawd-card` on macOS: `/bin/sh` with Quick Look (`qlmanage`) and `sips` to turn the card SVG into a PNG in a temporary folder, `osascript` to put it on the clipboard. It saves the PNG to `~/Pictures/Clawd Reports` and moves cards beyond the newest 20 (only files named `Clawd-report-*.png` in that folder) to the Trash.
- `/clawd-card` on Windows runs `powershell.exe -NoProfile -NonInteractive -ExecutionPolicy Bypass -Sta -File <plugin-root>\hooks\export-card.ps1 -Svg <svgPath> -Name <name> -Keep 20`. The script opens the local SVG in headless Edge, or Chrome if Edge is missing, takes a 1200×675 screenshot, copies it to the clipboard, saves it to `Pictures\Clawd Reports`, moves older matching cards to the Recycle Bin, and deletes temporary files.
- `/clawd-card` on Linux runs `uname -s` to pick the script, then `/bin/sh <plugin-root>/hooks/export-card.sh <name> 20` with the card SVG on stdin. The script looks up Chrome, Chromium or Edge on PATH (Flatpak browsers are not found), takes a 1200×675 headless screenshot under `timeout` in a temporary folder inside the pictures folder, copies it to the clipboard with wl-copy (Wayland) or xclip (X11) when available, saves the PNG to the `Clawd Reports` folder inside the pictures folder from `xdg-user-dir PICTURES`, moves older matching cards to the Trash with `gio trash`, and deletes temporary files.

## Hooks and commands

The mod is one hooks module, `hooks/register.tsx`. Its hooks on Claude Code's own events only watch them and pass them on unchanged; it answers only its own commands and draws only its own band and pane (apart from the reset notification):

- `session.start`: fetch Fable weekly usage (when eligible; throttled to once per five minutes), register `/clawd-card`, detect the language, and read Clawd's progress from the local store. Release notes remain in the project's `hooks/changelog.ts` record and are not shown as a pop-up.
- `prompt.submit`: first, if the session id changed since the data was loaded (`/clear`, `/resume` and `/branch` give the session a new id but reset the band's in-session state without firing `session.start`), the plugin repeats the `session.start` loading (Fable usage, language, Clawd's progress, saved choices, usage readings, last-7-days tally) without registering the commands again, so the band shows defaults from the `/clear` until the next prompt is submitted. This works in every environment, including managed ones. Then it passes the prompt through unchanged.
- `session.measure` and `turn.complete`: read the usage numbers to redraw the band; refresh Fable weekly usage after replies (when eligible; throttled to once per five minutes); add XP after each reply of the main conversation (not subagents), add each turn's token counts (main conversation and subagents) to the hourly tally for the "last 7 days" figure, note when that reply finished for the cache countdown (kept for the session only), and start the Halloween candy animation in season. These two and `session.start` also set a timer for the 5-hour reset time, which redraws the band and sends the reset notification.
- `classic.PermissionRequest`: shows "!" for permission requests and passes the request through unchanged; it never answers or changes it.
- `prompt.submit`: checks every prompt for a leading `/` after trimming whitespace; when `tantrums` is on, also checks composer text locally for frustration and keeps only hit timestamps in memory. It passes the prompt through unchanged.
- `tool.call`: shows the working look and tool icon; `AskUserQuestion` shows "?", `ExitPlanMode` shows "!". Clears a permission look when the requested tool finishes or is denied; counts non-denied calls and remembers edited paths. Reads Bash/PowerShell `command` to spot test runs and result/exit-code data for pass/fail and errors. It passes calls through unchanged and never denies them.
- `session.compact`: shows the compacting look for main-conversation compactions, not subagents or precompute, and passes the event through unchanged.
- `command.run` for `/clawd-card` (open the card pane and export the PNG).
- `ui.render` for the band above the prompt and the card pane.

The plugin never runs slash commands or tools by itself and never calls a model. It does not read conversation history; for tantrums, it checks submitted text locally for frustration only when `tantrums` is on. Files ending in `.test.tsx` are tests for `claude plugin test`; Claude Code does not load them when the plugin runs.

## Settings

Four options in the plugin's Settings panel (`/config`); changes apply to new sessions:

- `language`: lowercase `auto` (default), `zh` or `en`; anything else means `auto`.
- `seasonal`: `auto` (default) adds morning coffee, a nightcap, winter looks, summer looks, spring flowers, the autumn kite and holiday looks, Halloween included (dates are under [What it does](#what-it-does)); `off` turns them all off.
- `tantrums`: `on` (default) shows an angry stomp after 3 frustrated prompts in 20 minutes; `off` disables the check.
- `dither`: `off` (default); `on` draws a purple pixel dither across the band in dark mode while Claude works; `sweep` draws the same dither plus a band of light that sweeps across it (two bands, faster, while subagents run).

For `seasonal` and `tantrums`, `off` (case-insensitive, surrounding spaces ignored) disables the feature; any other value keeps it on. For `dither`, `on` and `sweep` (same matching) enable it; any other value keeps it off.

## 中文

### 功能

#### 信息栏

- **一条 30px 的细条**：上下文、5 小时额度、每周额度、缓存命中率（仅主对话本会话，排除子代理），以及可选的 Fable 每周额度。每项读数是一段底部开口的小仪表弧，数值放在开口里，前面是标签。悬停某项看详情：距压缩还剩多少 tokens（已到位置时显示「即将压缩」）、重置时间或剩余时间。没有 5 小时额度的套餐（已验证的 Ultra）不显示 5 小时额度
- **弧的颜色**：
  - 5 小时、每周和 Fable 每周的弧随用量平滑变色：40% 以内是绿色，之后经金色、琥珀色，到约 90% 变橙，97% 变红；80% 起弧内数字跟着变色，95% 起弧会脉动
  - 上下文用同一套颜色。开着自动压缩时，颜色看离压缩阈值（刻度）有多近：走到阈值的 80% 起数字跟着变色，最多到橙色、不脉动，超过阈值也一样。关掉自动压缩时按百分比本身变色，和额度弧一样
  - 缓存命中用中性灰（越高越好），低于 50% 变琥珀色
- **压缩位置**：上下文的弧上用一道切口标出自动压缩位置（关闭自动压缩时不显示）
- **预计用完时间**：5 小时、每周和 Fable 每周额度若可能在重置前用完，预计用完的时间（如 `~14:30`，每周类不在今天时如 `~周三 16:21`）会直接显示在弧旁边，临近时（5 小时额度 1 小时内，每周和 Fable 每周 24 小时内）用琥珀色，否则用灰色，悬停可看完整说明（窗口前 10% 不显示）。5 小时的弧旁还会用灰色显示重置时间（如 `↻15:10`），到点后消失；两个时间同时出现时，预计用完时间在上、重置时间在下
- **重置通知**：5 小时窗口重置时，如果它最后一次读数在 80% 或以上，会通知一次：`5 小时额度已重置` / `可以继续用了`。Linux 上用 `notify-send` 发桌面通知；其他系统或 `notify-send` 失败时，改为 Claude 里的弹出提示。到点时至少要有一个会话开着；开着多个会话时通常只通知一次
- **Fable 每周（可选第五项）**：有额度时显示在每周之后，弧和数字的变色方式与 5 小时、每周额度弧相同。仅当符合条件的 Claude 订阅 OAuth 登录有 Fable 每周额度时显示；API 密钥、Bedrock/Vertex、网关、未登录或请求失败时不显示，刷新失败保留上次读数。插件在会话开始、`/clear`、`/resume`、`/branch` 之后和回复后自行 GET Anthropic 用量接口（`https://api.anthropic.com/api/oauth/usage`），最多每 5 分钟一次；宿主添加凭据，插件看不到令牌，也不发送提示词、回复或遥测。策略 `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` 或组织网页请求限制可能会阻止获取
- **缓存倒计时**：Claude 工作时隐藏，首轮回复后才显示在缓存命中旁（订阅约 1 小时、API 密钥 5 分钟，每次回复重新计时），平时是灰色，剩 5 分钟变琥珀色，过期显示「已过期」。全年不受 `seasonal` 控制：过期后 Clawd（空闲或睡着，连同手里的东西）被冻进冰块，下一轮主对话开始时冰块碎开；万圣节讨糖时不会冻住，充电时（见「充电」）电池取代冰块。缓存过期后下一轮要把整段对话重新写入缓存，更耗额度
- **本会话费用**：在 Cache hit 后以柔和的灰色显示「费用 $…」，悬停可看「本会话」。终端在页脚状态行显示费用，`/clawd-card` 也显示费用。金额与 `/cost` 的 API 等价总额一致；订阅金额是估算，不是账单；宿主未提供费用时隐藏
- **始终是细条**：信息栏固定为 30px 的细条，没有展开 / 收起。窗口变窄时，先收掉重置时间，再收掉预计用完时间，然后依次隐藏费用、Fable 每周、缓存命中和每周额度，剩下的读数保留标签和弧；只剩两项时才缩小弧和标签。上下文与 5 小时额度始终保留（没有 5 小时额度的套餐保留上下文与每周额度）
- **缩放**：Clawd 和点阵会自己适应 App 的缩放，100% 和 120% 下像素都对齐，不用设置；其他缩放档位可能略有不齐
- **浅色 / 深色**：跟着 Claude App 的外观设置自动切换，背景始终透明
- **中英双语**：默认跟随系统语言（macOS 读系统首选语言，Windows 读显示语言）；`language` 只认小写 `auto` / `zh` / `en`，其他值按 `auto` 处理

#### Clawd

- **Clawd 的活动与心情**：工作时显示对应工具图标，没有工具在跑时是一个灯泡（全年有效，不受 `seasonal` 控制）。空闲时呼吸、眨眼、张望；10 分钟无活动后睡觉。权限请求和计划批准（`ExitPlanMode`）显示「!」，对应工具完成或被拒绝后清除；`AskUserQuestion` 显示「?」。测试通过/失败、工具报错和烦躁也有专属反应（20 分钟内 3 次后跺脚，`tantrums: off` 关闭）；主对话的测试在上次失败后通过时，用彩虹取代平时的彩带，持续 6 秒，全年有效。时段、节日和等级帽子在各个状态都戴着，手里的东西和布景只在空闲或睡着时出现。下面写明 3/4 大小的场景里，他就是发呆的样子，戴着同一顶帽子和领结（Lv.3 起），万圣节不戴帽子；圣诞雪橇用它自己的画法，充电时仍是原尺寸
- **额度与缓存**：任何 5 小时、每周或 Fable 额度达到 90% 都会冒汗，左右各一滴；5 小时重置时间一过，旧的 5 小时读数不再算，信息栏也在那一刻自动更新。仅当缓存命中 ≥90% 且没有额度达到 90% 才戴墨镜（点子来自 [@Joshua_WD](https://x.com/Joshua_WD)）
- **This is fine**：5 小时额度到 98% 以上、Clawd 空闲或睡着时，他安然坐在火焰之间，不冒汗，醒着时捧一个马克杯（全年有效，不受 `seasonal` 控制，万圣节不出现）。缓存过期时他仍在冰块里，火焰在冰块外烧。火焰取代花朵、雪人、风筝等季节效果，帽子保留。Claude 干活时照常冒汗；每周和 Fable 额度不会起火
- **充电**：5 小时额度曾到 90% 以上、重置时间已过时，空闲或睡着的 Clawd（原尺寸）用一根短线接上一块正在充满的电池，直到下一次回复带来新读数（全年有效，不受 `seasonal` 控制，万圣节不出现）。它取代冰块，5 小时的弧在此之前仍显示上一次的读数。每周或 Fable 额度到 90% 以上时则改为冒汗
- **点阵**：深色模式下 Claude 工作时信息栏有紫色像素点阵；点阵默认关闭，可在设置里把 `dither` 填成 `on` 开启，填 `sweep` 再加一道扫光
- **子代理**：子代理运行时，Clawd 旁会显示紫色「×N」徽章，悬停可查看各子代理的类型和简述；超过 99 显示「99+」，无人运行时隐藏（仅桌面信息栏）。只要有子代理在跑，即使主对话空闲，Clawd 也保持干活的样子；两个或以上在跑时，3/4 大小的 Clawd（这里身子略高一点）在头顶上方抛三个球（额度到 90% 以上时不抛；全年有效，不受 `seasonal` 控制），取代雪橇、滑冰和滑雪，但不取代万圣节的幽灵
- **钓鱼**：主对话里的 Bash 或 PowerShell 命令运行满 1 分钟时，3/4 大小的 Clawd 开始钓鱼，直到命令结束：浮漂点几下，鱼咬钩，他把鱼提起来（6 秒一轮），工具图标右移让出位置（全年有效，不受 `seasonal` 控制，万圣节不出现）。后台命令、子代理的命令和其他工具不算。它取代杂耍、雪橇、滑冰和滑雪，但不取代红笔和万圣节的幽灵，额度到 90% 以上时不出现。等你批准权限的命令一直显示「!」，直到结束
- **推送、合并与审阅**：三个场景，全年有效、不受 `seasonal` 控制；额度到 90% 以上时不出现，改画全尺寸、冒汗的 Clawd，推送和合并照常撒彩纸。主对话里 `git push` 真的推送了内容时，3/4 大小的 Clawd 按下按钮放一支火箭，持续 6 秒（没有可推的、试运行、删除分支和后台推送不算）。主对话里 `gh pr merge` 成功时，他挥起紫色的合并旗子，持续 6 秒（`--auto` 和加入合并队列不算，在 GitHub 网页上合并也看不到）。主对话运行 `gh pr diff`、`gh pr review`，或用了代码审阅技能（手打 `/code-review` 这类命令也算）起，到这一轮结束，他拿红笔批改一页代码；它取代杂耍、雪橇、滑冰和滑雪，但不取代万圣节的幽灵。这三个点子，以及充电、夏天和蛋糕的点子，都来自风花叶的 [Clawd 400](https://github.com/khiqwq/clawd-400)（CC BY 4.0），像素是为本插件重新画的，火焰参考「This is fine」梗图
- **工具图标**：Bash/PowerShell 是终端，Edit/Write/MultiEdit/NotebookEdit 是铅笔，Read/Grep/Glob 是放大镜，WebFetch/WebSearch 是地球，Agent/Task 是闪电，MCP 工具是小图标，其余是转圈图标
- **鼠标**：放到 Clawd 身上会冒爱心，点它会转两下身；放到某项读数上显示详细数值

#### 战报卡与养成

- **养成**：Claude 每答完一轮 Clawd 涨 10 点经验（缓存命中 ≥90% 再 +5，每天第一轮 +20）。Lv.2 长出小芽、Lv.3 戴红领结、Lv.5 戴帽子，Lv.10 起不再戴等级帽子（时段与节日帽子照常出现）。悬停可看等级、经验和连续天数。8 个成就中，缓存大师、夜猫子、极限操作、一周不停等只在 `/clawd-card` 列出本会话新解锁项，不弹出提示；数据跨会话保存
- **升级蛋糕**：主对话的一轮让等级升了一级时，3/4 大小的 Clawd 对着双层蛋糕吹灭三支蜡烛，持续 6 秒，取代完成的姿势（全年有效，不受 `seasonal` 控制）。中止的一轮、子代理的一轮、测试失败等其他反应还在显示时、以及开着 `seasonal` 的万圣节（紧接着要讨糖）都没有蛋糕；额度到 90% 以上时改为照常撒彩纸
- **战报卡**：输入 `/clawd-card`，生成本次会话的战报（时长、回合、工具调用、改动文件、Tokens、缓存命中、费用、等级、本次解锁的成就），复制到剪贴板、存到「图片/Clawd Reports」（只留最近 20 张，更早的自动移进废纸篓），直接粘贴到 X（macOS 用系统自带的 Quick Look 导出；Windows 用系统自带的 Edge，没有 Edge 时用 Chrome，旧图移进回收站；Linux 用 Chrome、Chromium 或 Edge，有 wl-copy 或 xclip 才复制到剪贴板，旧图移进回收站）
- **近 7 天用量**：战报卡（`/clawd-card`）上显示最近 7 天（从现在往回 7×24 小时）用了多少 tokens，所有会话合计、含子代理。插件自己按小时记账（Claude 只给当前会话的用量），所以从装上 1.9.0 起才开始记，不满 7 天时会写明从哪天开始；别的会话的用量最多每 5 分钟重读一次，本会话照常即时计入

#### 节日与时段

- **时段与季节装扮**：北半球季节；咖啡 06:00–10:00，夜帽 22:00–06:00，圣诞节 12 月 20–26 日（圣诞帽；空闲时摇铃铛、取代咖啡，睡着留帽子不摇铃，答完一轮约 6 秒举礼物，Claude 干活时坐驯鹿雪橇来回跑，任何额度达到 90% 则照常冒汗），新年 12 月 31 日至 1 月 1 日（金带礼帽），春节（除夕至正月初七：当年生肖的帽子，共 12 款、每年自动换，加灯笼）、端午（农历五月初四至初六：粽子）、中秋（农历八月十四至十六：月饼）。`seasonal: off` 关闭这些装扮
- **冬天**（12 月到 2 月，按本地日期；圣诞节、新年和春节保持各自的装扮）：Clawd 戴带绒球的针织帽，取代等级帽（22:00–06:00 仍是夜帽）。空闲的 10:00–16:00，身边的雪人会慢慢融化、又被重新堆起；16:00–22:00 他捧着一杯热可可（06:00–10:00 的咖啡不变）。Claude 干活时（节日除外），单日的日子他来回滑冰，双日则换成 3/4 大小的 Clawd，毛线帽上推着雪镜（22:00–06:00 是夜帽、不戴雪镜）踩单板滑雪，身后有松树经过、雪花飘落（额度到 90% 以上时改为滑冰，好看得见汗滴）。工具图标和子代理角标照常显示。`seasonal: off` 关闭
- **秋天**（9 月到 11 月，节日和万圣节除外）：空闲的 10:00–16:00，Clawd 身边放起一只风筝。`seasonal: off` 关闭
- **春天**（3 月到 5 月，节日除外）：空闲的 10:00–22:00，Clawd 两侧各长出两朵花，会摇摆、收成接近花苞，再重新开放。`seasonal: off` 关闭
- **夏天**（6 月到 8 月，节日除外）：空闲的 10:00–22:00，Clawd 手里拿一支两球冰淇淋，一步步化成一滩，再恢复成完整的甜筒，8 秒一轮。Claude 干活时不分时段，3/4 大小的 Clawd 戴着帽子和墨镜踩着冲浪板冲浪，身后是和他一样高的浪头，一座带棕榈树的小岛从身后经过；红笔、钓鱼和杂耍优先，额度到 90% 以上时不出现。`seasonal: off` 关闭
- **万圣节**（10 月 25 日到 11 月 1 日）：Clawd 戴巫师帽、拎南瓜桶；Claude 干活时披上床单变幽灵，旁边飘的代码换成糖果。每答完一轮他会举起桶**讨糖**：点他一下就是给糖（开心 3 秒），连点两下转身、三下蹦两下撒糖；12 秒没人理他就生气跺脚，点一下就消气。不想要时段、季节和节日装扮：`/config` 里把 `seasonal` 填成 `off`

#### 设置与隐私

- **配置**：插件设置面板（`/config`）里有四项，对新会话生效：`language`（`auto` / `zh` / `en`）、`seasonal`（`auto` 添加早晨咖啡、夜帽、冬天、夏天、春天的花、秋天的风筝和节日装扮，填 `off` 全部关闭）、`tantrums`（默认 `on`，填 `off` 关闭烦躁反应）、`dither`（默认 `off`，填 `on` 在深色模式下 Claude 工作时铺紫色像素点阵，填 `sweep` 再加一道扫过点阵的亮带（有子代理在跑时两道、更快））。`seasonal`、`tantrums` 填 `off`（不分大小写、忽略首尾空格）才会关闭，其他值保持开启；`dither` 填 `on` 或 `sweep` 才开启
- **隐私**：只读取 Claude Code 本会话的用量与费用（费用与 `/cost` 的 API 等价总额一致；订阅费用是估算，不是账单）；只观察 `classic.PermissionRequest` 来显示「!」，从不替你回答或修改请求；计划批准（`ExitPlanMode`）也显示「!」。每条提交文本只检查去掉首尾空格后是否以 `/` 开头，以区分斜杠命令和对话，手打的斜杠命令还会取第一个词来识别代码审阅技能；`tantrums` 开启时还会在 composer 本地检查烦躁词句。提示文本不保存、不发送、不改写；`tantrums: off` 只关闭烦躁检查。主对话的工具命令和结果也会被读取，用来识别测试通过/失败、工具错误、推送、合并和审阅；不保存、不发送

### 安装

在 Claude 桌面 App 的 Code 页会话里输入：

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install usage-pet@claude-desktop-mods
```

然后输入 `/reload-plugins`，或者新开一个会话。

### 需要什么 / 已知限制

- Claude 桌面 App 的 **Code 页**支持浅色和深色。终端不画信息栏，改在页脚状态行显示上下文、5 小时、每周（和 Fable）读数及宿主有提供时的本会话费用，没有缓存命中或 Clawd；Remote Control、手机和网页端不显示
- Claude Code **2.1.287 起**默认支持 mod；作者在 2.1.286（macOS）上实测，Windows 从 1.6.0 起支持，Linux 的 `/clawd-card` 从 1.20.0 起支持
- Windows 导出战报图片要用 Windows PowerShell 5.1（系统自带）和 Edge 或 Chrome
- Linux 导出战报图片要 Chrome、Chromium 或 Edge；复制到剪贴板还要 wl-copy 或 xclip；旧图移进回收站还要 gio
- 桌面 App 目前有一个重画 bug（[anthropics/claude-code#99211](https://github.com/anthropics/claude-code/issues/99211)）：状态变化时动画会从头播
- 由组织管理 Claude Code 的环境（Team / Enterprise 登录，或机器上有 managed settings）里，Claude Code 不会运行用户安装插件的 `classic.*` 和 `session.compact` 钩子，`/plugin` 里会有提示。这时权限请求不显示「!」，压缩没有专属动作。`/clear`、`/resume`、`/branch` 之后信息栏回到默认状态，到下一次提交提示词时重新读回数据（任何环境都一样）

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT

Some activity and reaction looks are inspired by [Revono/clawd-pet](https://github.com/Revono/clawd-pet) · MIT, redrawn for usage-pet's SVG grid and style.
