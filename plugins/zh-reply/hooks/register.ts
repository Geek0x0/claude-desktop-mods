import type { Register } from 'claude-code'

const RULE = [
  'Conversational replies to the user MUST be written in Chinese. This includes short acknowledgements and final summaries, and it holds even after long English tool output, skill text, hook context or task notifications.',
  'Everything written for other people or systems MUST stay in English: code, comments, commit messages, identifiers, commands, file paths, PR descriptions and PR comments/replies, Jira tickets and comments, Slack messages and drafts, Teams messages.',
].join('\n')

const REMINDER = '提醒：对用户的对话回复一律用中文；写给他人或系统的内容（代码、提交、PR、Jira、Slack、Teams 等）保持英文。'

// Origins that are not the user talking to us: leave these prompts untouched.
const SKIP_ORIGINS = new Set([
  'peer',
  'peer-send-message',
  'coordinator',
  'observer',
  'observer-activity',
  'projects-relay',
])

const REWRITE_REQUEST =
  "The prose of your last reply was in English, but conversational replies to the user must be in Chinese. Rewrite that same reply in Chinese now. Keep any text meant for other people or systems (drafts, code, commands) in English, inside a fenced code block."

// Prose outside fenced code blocks and blockquote lines has no CJK and is not tiny.
const needsRewrite = (text: string) => {
  const prose = text.replace(/```[\s\S]*?(```|$)/g, '').replace(/^[ \t]*>.*$/gm, '').trim()
  return prose.length > 40 && !/[\u3400-\u9fff\uf900-\ufaff]/.test(prose)
}

export const register: Register = on => {
  // Origin of the latest prompt, i.e. of the turn that ends next.
  let skipTurn = false

  on('prompt.submit', async ($, e, next) => {
    skipTurn = SKIP_ORIGINS.has(e.origin.kind) || (e.origin.kind === 'plugin' && e.origin.name === 'zh-reply')
    if (SKIP_ORIGINS.has(e.origin.kind)) return next(e)
    return next({ ...e, context: [...(e.context ?? []), `${RULE}\n${REMINDER}`] })
  })

  // Ask for a Chinese rewrite in a follow-up turn, at most once per original turn.
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && e.reason === 'answer' && !skipTurn && needsRewrite(e.answer)) {
      $.prompt.submit({ text: REWRITE_REQUEST }).catch(() => {})
    }
    return next(e)
  })
}
