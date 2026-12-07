import type { Register } from 'claude-code'

type Seg = { raw: string; words: string[] }

// ponytail: quote-aware split on ; & | newline ( ) and backtick. Separators inside a quoted
// string are not split (right), but `sh -c '...'`, `eval`, variables and aliases are not inspected.
const split = (cmd: string): Seg[] => {
  const segs: Seg[] = []
  let words: string[] = []
  let cur = ''
  let has = false
  let quote = ''
  let start = 0
  const word = () => {
    if (has) words.push(cur)
    cur = ''
    has = false
  }
  const seg = (end: number) => {
    word()
    if (words.length) segs.push({ raw: cmd.slice(start, end).trim(), words })
    words = []
    start = end + 1
  }
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i]!
    if (quote) {
      if (c === quote) quote = ''
      else if (c === '\\' && quote === '"') cur += cmd[++i] ?? ''
      else cur += c
    } else if (c === '\\') {
      if (cmd[i + 1] === '\n') i++
      else {
        cur += cmd[++i] ?? ''
        has = true
      }
    } else if (c === "'" || c === '"') {
      quote = c
      has = true
    } else if (c === '&' && (cmd[i - 1] === '>' || cmd[i - 1] === '<' || cmd[i + 1] === '>')) {
      cur += c // 2>&1, &>
      has = true
    } else if (';&|\n()`'.includes(c)) seg(i)
    else if (/\s/.test(c)) word()
    else {
      cur += c
      has = true
    }
  }
  seg(cmd.length)
  return segs
}

const WRAPPERS = new Set(['{', '!', 'then', 'do', 'else', 'time', 'sudo', 'command', 'exec', 'env'])
const GIT_OPT_ARG = new Set(['-C', '-c'])
// Options of `git commit` that take the next word as a value (not a path).
const COMMIT_OPT_ARG = new Set(['-m', '-F', '-C', '-c', '-t', '--message', '--file', '--reuse-message', '--reedit-message', '--template', '--author', '--date', '--cleanup', '--fixup', '--squash', '--pathspec-from-file'])
const SHORT_ARG = 'mFCct' // short commit options that take a value

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const norm = (p: string) => p.replace(/^(\.\/)+/, '').replace(/\/+$/, '')

// For each protected path: the pathspec is it, lies under it, or is an ancestor (`docs`, `docs/*`) that would contain it.
const protect = (list: string): ((p: string) => string | undefined) => {
  const rules = list.split(',').map(s => norm(s.trim())).filter(Boolean).map(path => {
    const parts = path.split('/')
    const anc = parts.slice(0, -1).map((_, i) => esc(parts.slice(0, i + 1).join('/')))
    const re = new RegExp(`(^|/)(${esc(path)}(/|$)${anc.map(a => `|${a}(/\\*)?$`).join('')})`)
    return { path, re }
  })
  return p => {
    const n = norm(p)
    return rules.find(r => r.re.test(n))?.path
  }
}

// First deny reason for one git invocation, or undefined.
const checkGit = (sub: string, args: string[], hit: (p: string) => string | undefined): string | undefined => {
  if (sub !== 'add' && sub !== 'commit') return undefined
  const isCommit = sub === 'commit'
  const paths: string[] = []
  let blanket = false
  let rest = false
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!
    if (rest || !a.startsWith('-')) paths.push(a)
    else if (a === '--') rest = true
    else if (a === '--all' || (!isCommit && a === '--update')) blanket = true
    else if (isCommit && COMMIT_OPT_ARG.has(a)) i++
    else if (!a.startsWith('--')) {
      for (const ch of a.slice(1)) {
        if (isCommit && SHORT_ARG.includes(ch)) {
          if (a.endsWith(ch)) i++ // the value is the next word
          break
        }
        if (ch === 'a' && isCommit) blanket = true
        if (!isCommit && (ch === 'A' || ch === 'u')) blanket = true
      }
    }
  }
  if (!isCommit && paths.some(p => p === '.' || p === './')) blanket = true
  for (const p of paths) {
    const path = hit(p)
    if (path)
      return `\`${path}\` stays local-only and must not be staged or committed. Add it to \`.git/info/exclude\` instead, and stage other files by explicit path.`
  }
  if (blanket)
    return 'blanket staging (-A, --all, ., -u, commit -a) is not allowed. Stage files by explicit path.'
  return undefined
}

// Returns a deny reason, or the commands that need the user's approval.
const inspect = (command: string, hit: (p: string) => string | undefined): { deny?: string; ask: string[] } => {
  const ask: string[] = []
  for (const { raw, words } of split(command)) {
    let w = words
    while (w.length && (WRAPPERS.has(w[0]!) || /^[A-Za-z_][A-Za-z0-9_]*=/.test(w[0]!))) w = w.slice(1)
    const bin = (w[0] ?? '').split('/').pop()
    if (bin === 'git') {
      let i = 1
      while (i < w.length && w[i]!.startsWith('-')) i += GIT_OPT_ARG.has(w[i]!) ? 2 : 1
      const sub = w[i] ?? ''
      const deny = checkGit(sub, w.slice(i + 1), hit)
      if (deny) return { deny, ask }
      if (sub === 'push') ask.push(raw)
    } else if (bin === 'gh' && w[1] === 'pr' && (w[2] === 'create' || w[2] === 'merge')) ask.push(raw)
  }
  return { ask }
}

export const register: Register = (on, options) => {
  const hit = protect(String(options?.protectedPaths ?? 'docs/superpowers/'))
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const { deny, ask } = inspect(e.command, hit)
    if (deny) return { deny: `${$.plugin.name}: ${deny}` }
    for (const cmd of ask) {
      const answer = await $.ui.ask(`Run \`${cmd}\`?`, ['Allow', 'Deny']).catch(() => 'Deny')
      if (answer !== 'Allow') return { deny: `${$.plugin.name}: the user did not approve \`${cmd}\`.` }
    }
    return next(e)
  }).catch(($, e, next) =>
    next.called ? next(e) : { deny: `${$.plugin.name}: its guard failed, so the command was blocked.` },
  )
}
