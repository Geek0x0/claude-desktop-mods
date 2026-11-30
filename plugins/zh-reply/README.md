# zh-reply

For the **Code tab of Claude Desktop**: keeps Claude's conversational replies in Chinese, while everything written for other people or systems stays in English. Current version: **1.1.0**.

> Unofficial fan project. Not affiliated with or endorsed by Anthropic.

## What it does

- On each prompt you submit, appends a hidden rule to the prompt context (plus a short Chinese reminder) saying that replies to you must be in Chinese, including short acknowledgements and final summaries, even after long English tool output. There is no system-prompt section, so it also works where an organization's plugin skips user-level `prompt.compose` hooks. Prompts that are not from you (peer, coordinator, observer and similar origins) are left untouched.
- When a main-loop turn ends with an answer whose prose (outside fenced code blocks and `>` quote lines) is English only and longer than about 40 characters, it submits one follow-up prompt asking the model to rewrite the reply in Chinese. The English reply stays visible; the rewrite arrives as a following turn. English drafts inside a code block or quote are fine. Skipped for the non-user origins above, for subagents, aborted turns, and for the follow-up turn itself, so it asks at most once. It does not use `classic.Stop`, because organization plugins can send that event past user-level plugins.
- Stays English: code, comments, commit messages, identifiers, commands, file paths, PR descriptions and comments, Jira tickets and comments, Slack messages and drafts, Teams messages.
- No commands and no settings.

## Install

In a Code tab session in Claude Desktop:

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install zh-reply@claude-desktop-mods
```

Then start a new session.

## Limits

- The rule is a prompt-level nudge; the end-of-turn check only catches replies with no Chinese at all, and asks for a rewrite at most once per turn, and the English reply is not removed.

## What it reads, stores and sends

**Reads**: the origin of each submitted prompt and the text of the final answer at turn end. **Stores**: nothing. **Sends**: nothing on its own; it calls no network and no model. The rule and the reminder are added to the normal prompt of the conversation, and the rewrite request is submitted as a normal prompt.

## Hooks

- `prompt.submit`: appends the rule and the reminder to the prompt context unless the origin is peer-like.
- `turn.complete`: if the main loop's answer is English-only prose, submits one follow-up prompt asking for a Chinese rewrite; the answer itself passes through unchanged.

## Source and license

[github.com/Geek0x0/claude-desktop-mods](https://github.com/Geek0x0/claude-desktop-mods) · MIT

---

## 中文

为 **Claude 桌面 App 的 Code 页** 做的 mod：让 Claude 对你的对话回复一律用中文，写给他人或系统的内容保持英文。当前版本 **1.1.0**。

### 功能

- 你每次提交提示时，在提示上下文里追加一条隐藏的规则（外加一句中文提醒）：对你的回复必须用中文，包括简短确认和最终总结，即使前面有很长的英文工具输出；不再使用系统提示段，所以在组织插件跳过用户级 `prompt.compose` 钩子的环境里也有效
- 来自 peer、coordinator、observer 等非本人来源的提示不改动
- 一轮即将结束时，如果最终回复在代码块和 `>` 引用行之外的正文没有任何中文且超过约 40 个字符，就再提交一条后续提示，要求模型用中文重写；英文回复仍然可见，重写作为随后的一轮出现；代码块或引用里的英文草稿不受影响；非本人来源、子代理、被中断的轮次以及这条后续提示本身都不会触发，所以最多要求一次；不使用 `classic.Stop`，因为组织插件可能让该事件绕过用户级插件
- 保持英文：代码、注释、提交信息、标识符、命令、文件路径、PR 描述和评论、Jira 工单和评论、Slack 消息和草稿、Teams 消息
- 没有命令，也没有设置项

### 安装

在 Claude 桌面 App 的 Code 页会话里输入：

```text
/plugin marketplace add Geek0x0/claude-desktop-mods
/plugin install zh-reply@claude-desktop-mods
```

然后新开一个会话。

### 限制

- 规则只是提示层面的约束；轮末检查只能发现完全没有中文的回复，最多要求重写一次，英文回复不会被撤掉

### 读取、保存和发送什么

只读取每条提交提示的来源和一轮结束时最终回答的文本；不保存任何内容；自身不联网、不调用模型。规则和提醒随对话的普通提示一起发送，重写请求作为普通提示提交。
