# commit-guard

For the **Code tab of Claude Desktop**: guards the git operations Claude runs through the Bash tool. Current version: **0.2.0**.

> Unofficial fan project. Not affiliated with or endorsed by Anthropic.

## What it does

Checks every git invocation in a Bash command, including compound ones (`&&`, `;`, `||`, `|`, newlines) and `git -C <dir>`:

- **Protected paths stay local**: `git add` or `git commit` naming a protected path, a path under it, or a path that would contain it (for `docs/superpowers/`: `docs`, `docs/`, `docs/*`, absolute paths ending in those) is denied. The model is told to add the path to `.git/info/exclude` instead. The mod writes no files.
- **No blanket staging**: `git add -A`, `--all`, `.`, `-u`, `--update`, and `git commit -a`, `-am`, any short-flag cluster with `a`, `--all` are denied; the model is told to stage files by explicit path.
- **Ask first**: `git push`, `gh pr create` and `gh pr merge` open a question naming the exact command, with Allow and Deny. Anything but Allow (including dismissing the question, or a `-p` run where nobody can answer) denies the call.
- Every other command passes through unchanged. If the guard itself fails, the command is denied.

No commands. One option, **Protected paths** (`protectedPaths`): a comma-separated list of repo-relative paths, default `docs/superpowers/`, for example `docs/superpowers/, secrets/, build/out`. Empty turns path protection off (blanket staging and push/PR asking stay on). Set it in the plugin config menu, or in settings:

```json
{ "pluginConfigs": { "commit-guard": { "options": { "protectedPaths": "docs/superpowers/, secrets/" } } } }
```

## Install

In a Code tab session in Claude Desktop:

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install commit-guard@claude-desktop-mods
```

Then start a new session.

## Limits

- The parser is a simple tokenizer: separators inside quotes are respected, but `sh -c '...'`, `eval`, shell variables, aliases and scripts are not inspected. Globs such as `git add docs/super*` are not expanded.
- It guards the model's Bash tool only, not commands you run yourself.

## What it reads, stores and sends

**Reads**: the command of each Bash call. **Stores**: nothing. **Sends**: nothing; no network, no model. The approval question is shown to you in the normal dialog.

## Hooks

- `tool.call` (Bash): denies, asks, or passes the command through as described above.

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT

---

## 中文

为 **Claude 桌面 App 的 Code 页** 做的 mod：守住 Claude 经 Bash 工具执行的 git 操作。当前版本 **0.2.0**。

### 功能

检查 Bash 命令里的每一处 git 调用，包括复合命令（`&&`、`;`、`||`、`|`、换行）和 `git -C <dir>`：

- **受保护路径只留本地**：`git add` 或 `git commit` 指到受保护路径、其下的路径，或会包含它的路径（以 `docs/superpowers/` 为例：`docs`、`docs/`、`docs/*`、以这些结尾的绝对路径）会被拒绝，并提示模型改为把该路径加进 `.git/info/exclude`；mod 本身不写任何文件
- **禁止一把梭暂存**：`git add -A`、`--all`、`.`、`-u`、`--update`，以及 `git commit -a`、`-am`、含 `a` 的短选项组合、`--all` 都会被拒绝，提示模型按明确路径暂存
- **先问你**：`git push`、`gh pr create`、`gh pr merge` 会弹出一个写明完整命令的问题，选项为 Allow 和 Deny；选 Allow 以外的任何结果（包括关掉问题，或 `-p` 模式下没人可答）都会拒绝
- 其他命令原样放行；如果守卫自己出错，命令会被拒绝

没有命令。有一个选项 **受保护路径**（`protectedPaths`）：用逗号分隔的仓库内相对路径，默认 `docs/superpowers/`，例如 `docs/superpowers/, secrets/, build/out`。留空则关闭路径保护（禁止一把梭暂存和 push/PR 先问你仍然生效）。在插件配置菜单里设置，或写进设置：

```json
{ "pluginConfigs": { "commit-guard": { "options": { "protectedPaths": "docs/superpowers/, secrets/" } } } }
```

### 安装

在 Claude 桌面 App 的 Code 页会话里输入：

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install commit-guard@claude-desktop-mods
```

然后新开一个会话。

### 限制

- 解析器只是简单的分词：引号里的分隔符会被尊重，但 `sh -c '...'`、`eval`、shell 变量、别名和脚本不会被检查；`git add docs/super*` 这类通配符不会展开
- 只管 Claude 的 Bash 工具，不管你自己敲的命令

### 读取、保存和发送什么

只读取每次 Bash 调用的命令；不保存任何内容；不联网、不调用模型。确认问题在普通对话框里展示给你。
