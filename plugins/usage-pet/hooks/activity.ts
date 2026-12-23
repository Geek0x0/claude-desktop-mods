import type { Activity, ActivityKind, ReactionKind, ToolIcon } from '../types'

export const ACTIVITY_PRIORITY: readonly ActivityKind[] = ['needs-you', 'reaction', 'compacting', 'working', 'done', 'sleep', 'idle']

const rank = (kind: ActivityKind) => ACTIVITY_PRIORITY.indexOf(kind)

export function canReplaceActivity(current: Activity, next: ActivityKind): boolean {
  return rank(current.kind) >= rank(next)
}

export function iconForTool(tool: string): ToolIcon {
  if (tool === 'Bash' || tool === 'PowerShell') return 'terminal'
  if (tool === 'Edit' || tool === 'Write' || tool === 'MultiEdit' || tool === 'NotebookEdit') return 'pencil'
  if (tool === 'Read' || tool === 'Grep' || tool === 'Glob') return 'magnifier'
  if (tool === 'WebFetch' || tool === 'WebSearch') return 'globe'
  if (tool === 'Agent' || tool === 'Task') return 'bolt'
  if (tool.startsWith('mcp__')) return 'mini'
  return 'spinner'
}

const TEST_CMD =
  /^(?:flutter\s+test|dart\s+test|npm\s+(?:run\s+)?test(?:[:.-][\w:.-]+)?|pnpm\s+(?:run\s+)?test(?:[:.-][\w:.-]+)?|yarn\s+test(?:[:.-][\w:.-]+)?|bun\s+test(?:[:.-][\w:.-]+)?|jest|vitest|pytest|go\s+test|cargo\s+test|(?:\.\/)?gradlew?(?:\s+\S+)*\s+test|mvn\s+test|dotnet\s+test|rspec|phpunit|deno\s+test)(?=\s|$)/i
const FRUSTRATED =
  /\b(wtf|wth|ffs|omg|ugh+|argh+|damn|dammit|shit|crap|still (not|broken|failing|wrong|doesn'?t)|doesn'?t work|not working|does not work|stupid|useless|what the|scheiss\w*|verdammt|gopf\w*|huere\w*|chabis|nid (gange|funktioniert)|geit nid|funktioniert (immer no |immer noch )?(nid|nicht)|isch kaputt)\b|!{3,}|\?{3,}|为什么又|还是不行|搞什么|气死|怎么又|怎么还是|一直不行|为什么还不/iu
const CODE_SPANS = /```[\s\S]*?(?:```|$)|`[^`\n]*`/g
const COMMON_ACRONYMS = new Set([
  'AI', 'API', 'CD', 'CI', 'CLI', 'CPU', 'CSS', 'CRUD', 'DB', 'DNS', 'GPU', 'HTML', 'HTTP', 'HTTPS', 'IDE', 'JSON', 'LLM', 'OS', 'PR', 'REST', 'SDK', 'SQL', 'SSH', 'TCP', 'UDP', 'UI', 'URL', 'UX', 'UUID', 'XML', 'YAML',
  'SELECT', 'FROM', 'WHERE', 'GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS', 'TODO', 'NOTE', 'README',
])

export function isFrustrated(text: string): boolean {
  const visibleText = text.replace(CODE_SPANS, ' ')
  if (FRUSTRATED.test(visibleText)) return true
  const shouty = (visibleText.match(/(?<![\p{L}\p{N}_])\p{Lu}{4,}(?![\p{L}\p{N}_])/gu) ?? []).filter(word => !COMMON_ACRONYMS.has(word))

  return shouty.length >= 3
}

export function isFrustratedPrompt(text: string, originKind: string): boolean {
  return originKind === 'composer' && isFrustrated(text)
}

export function updateTantrumWindow(
  timestamps: readonly number[],
  now: number,
  matched: boolean,
  windowMs = 20 * 60_000,
): { timestamps: number[]; trigger: boolean } {
  const active = timestamps.filter(at => now - at < windowMs)
  if (matched) active.push(now)
  if (active.length >= 3) return { timestamps: [], trigger: true }

  return { timestamps: active, trigger: false }
}

function exitCodeOf(result: unknown): number | undefined {
  if (!result || typeof result !== 'object') return undefined
  const record = result as { exitCode?: unknown; exit_code?: unknown }

  const code = [record.exitCode, record.exit_code].find(value => typeof value === 'number')

  return typeof code === 'number' ? code : undefined
}

function shellSegments(command: string): string[] {
  const segments: string[] = []
  const heredocs: string[] = []
  let quote: "'" | '"' | undefined
  let escaped = false
  let start = 0

  for (let i = 0; i < command.length; i++) {
    const char = command[i]
    if (escaped) {
      escaped = false
      continue
    }
    if (char === '\\' && quote !== "'") {
      escaped = true
      continue
    }
    if (quote) {
      if (char === quote) quote = undefined
      continue
    }
    if (char === "'" || char === '"') {
      quote = char
      continue
    }
    if (char === '<' && command[i + 1] === '<') {
      // `<<<` is a here-string; `<<EOF` starts a body that is skipped at the next line break
      const here = command[i + 2] === '<' ? undefined : /^<<-?\s*(?:'([^'\n]+)'|"([^"\n]+)"|\\?([\w.-]+))/.exec(command.slice(i))
      if (here) heredocs.push(here[1] ?? here[2] ?? here[3]!)
      i += (here ? here[0].length : command[i + 2] === '<' ? 3 : 2) - 1
      continue
    }
    if (char !== '&' && char !== '|' && char !== ';' && char !== '(' && char !== ')' && char !== '\n' && char !== '\r') continue

    const separator = (char === '&' || char === '|') && command[i + 1] === char ? 2 : 1
    segments.push(command.slice(start, i))
    i += separator - 1
    start = i + 1
    if (char === '\n') {
      for (const delimiter of heredocs.splice(0)) {
        while (start < command.length) {
          const end = command.indexOf('\n', start)
          const line = command.slice(start, end < 0 ? command.length : end).trim()
          start = end < 0 ? command.length : end + 1
          if (line === delimiter) break
        }
      }
      i = start - 1
    }
  }
  segments.push(command.slice(start))

  return segments
}

function stripCommandPrefixes(segment: string): string {
  let command = segment.trim()
  let changed = true

  while (changed) {
    changed = false
    const assignment = /^[A-Za-z_][A-Za-z0-9_]*=(?:"(?:\\.|[^"])*"|'[^']*'|[^\s;|&()]+)(?:\s+|$)/.exec(command)
    if (assignment) {
      command = command.slice(assignment[0].length).trimStart()
      changed = true
      continue
    }

    const wrapper = /^(?:env|command|exec|time|rtk(?:\s+proxy)?)\s+|^(?:npx|bunx)\s+(?:(?:--\S+)\s+)*(?:--\s+)?|^(?:pnpm|npm|yarn|bun)\s+(?:exec|dlx)\s+(?:--\s+)?|^uv\s+run(?:\s+--\S+)*\s+(?:--\s+)?/i.exec(command)
    if (wrapper) {
      command = command.slice(wrapper[0].length).trimStart()
      changed = true
    }
  }

  return command
}

function isTestCommand(command: string): boolean {
  return shellSegments(command).some(segment => TEST_CMD.test(stripCommandPrefixes(segment)))
}

const ARG = `(?:"[^"]*"|'[^']*'|\\S+)`
const GIT_PUSH = new RegExp(`^git(?:\\s+(?:-[Cc]\\s+${ARG}|--(?:git-dir|work-tree|namespace)\\s+${ARG}|--[\\w-]+(?:=${ARG})?))*\\s+push(?=\\s|$)(.*)`, 'i')
// -n and -d (also inside a cluster such as -fn), plus the long forms: nothing is sent, something is removed, or only help is printed
const NOT_A_PUSH = /^(?:--(?:dry-run|delete|help)|-[a-z]*[ndh][a-z]*)$/

// `:old` and `+:old` have an empty source and delete the remote branch; a bare `:` pushes the matching branches
const DELETE_REFSPEC = /^\+?:\S/

function isPushCommand(command: string): boolean {
  return shellSegments(command).some(segment => {
    const push = GIT_PUSH.exec(stripCommandPrefixes(segment))

    return push !== null && !push[1]!.split(/\s+/).some(token => NOT_A_PUSH.test(token) || DELETE_REFSPEC.test(token))
  })
}

const GH_PR_MERGE = new RegExp(`^gh(?:\\s+(?:(?:-R|--repo)(?:\\s+|=)${ARG}|--[\\w-]+=${ARG}))*\\s+pr\\s+merge(?=\\s|$)([\\s\\S]*)`, 'i')
// `--auto` only queues the merge and `--disable-auto` cancels it; `--auto=false` is a real merge
const NOT_A_MERGE = /^(?:--(?:auto(?:=(?:true|t|1))?|disable-auto|help)|-h)$/i

// Flags are read outside quotes, so a message such as --subject "enable --auto" does not count
function isMergeCommand(command: string): boolean {
  return shellSegments(command).some(segment => {
    const merge = GH_PR_MERGE.exec(stripCommandPrefixes(segment))

    return merge !== null && !merge[1]!.replace(/"(?:\\.|[^"])*"|'[^']*'/g, '""').split(/\s+/).some(token => NOT_A_MERGE.test(token))
  })
}

const GH_PR_REVIEW = new RegExp(`^gh(?:\\s+(?:(?:-R|--repo)(?:\\s+|=)${ARG}|--[\\w-]+=${ARG}))*\\s+pr\\s+(?:diff|review)(?=\\s|$)([\\s\\S]*)`, 'i')

// `gh pr diff` and `gh pr review` read or judge a pull request; --help only prints usage
export function isReviewCommand(command: string): boolean {
  return shellSegments(command).some(segment => {
    const review = GH_PR_REVIEW.exec(stripCommandPrefixes(segment))

    return review !== null && !review[1]!.replace(/"(?:\\.|[^"])*"|'[^']*'/g, '""').split(/\s+/).some(token => /^(?:--help|-h)$/i.test(token))
  })
}

// The part after the last `:` is the skill itself (`code-review:code-review`); asking for a review or receiving one is not reviewing
export function isReviewSkill(name: string): boolean {
  const skill = name.trim().replace(/^\//, '').split(':').pop()!.toLowerCase()

  return /^(?:.*-)?review(?:er)?$/.test(skill) && skill !== 'reviewer' && !/^(?:request|receiv)/.test(skill)
}

function isBenignProbeCommand(command: string): boolean {
  const segment = [...shellSegments(command)].reverse().find(part => part.trim())
  if (!segment) return false
  const normalized = stripCommandPrefixes(segment)

  return /^(?:grep|rg|egrep|fgrep)(?:\s|$)/i.test(normalized) ||
    /^git\s+diff\s+--quiet(?:\s|$)/i.test(normalized) ||
    /^(?:test|\[)(?:\s|$)/i.test(normalized) ||
    /^(?:cmp|diff)(?:\s|$)/i.test(normalized)
}

function outputOf(outcome: { result?: unknown; text?: string }): string {
  let result = ''
  try {
    result = JSON.stringify(outcome.result ?? '') ?? ''
  } catch {
    // A malformed tool result must not interfere with passing the tool call through.
  }

  return `${outcome.text ?? ''}\n${result}`
}

function reportsFailedTests(output: string): boolean {
  const failed = /(\d+)\s+(tests?\s+)?(failed|failing|failures?)/i.exec(output)

  return (failed !== null && Number(failed[1]) > 0) || /Some tests failed/i.test(output)
}

// Nothing was pushed, or it failed; git writes this progress to stderr, and a line break arrives as \n inside the JSON text
const NOT_PUSHED = /Everything up-to-date|ok \(up-to-date\)|failed to push|\[(?:remote )?rejected\]|(?:^|["\n\r]|\\[nr])\s*fatal:/i

// The merge only joined a queue or was refused
const NOT_MERGED = /merge queue|auto-merge|not mergeable|GraphQL:|failed to/i

function wasBackground(result: unknown): boolean {
  return typeof result === 'object' && result !== null && (result as { backgroundTaskId?: unknown }).backgroundTaskId !== undefined
}

export function reactionForToolResult(
  tool: string,
  command: string,
  outcome: { deny?: string; isError?: boolean; result?: unknown; text?: string },
  agentId?: string,
): ReactionKind | undefined {
  if (outcome.deny !== undefined || agentId !== undefined) return undefined

  const isTest = (tool === 'Bash' || tool === 'PowerShell') && isTestCommand(command)
  const exitCode = exitCodeOf(outcome.result)
  const benignProbeExit = exitCode === 1 && isBenignProbeCommand(command)
  const isError = !benignProbeExit && (outcome.isError === true || (exitCode !== undefined && exitCode !== 0))
  if (isTest) return isError || reportsFailedTests(outputOf(outcome)) ? 'test-fail' : 'test-pass'

  if (isError) return 'oops'
  if (!(tool === 'Bash' || tool === 'PowerShell') || wasBackground(outcome.result)) return undefined

  // gh prints nothing when a merge succeeds without a terminal; each kind reads only its own output rules, so one never hides the other
  const output = outputOf(outcome)
  if (isMergeCommand(command) && !NOT_MERGED.test(output)) return 'merged'

  return isPushCommand(command) && !NOT_PUSHED.test(output) ? 'pushed' : undefined
}
