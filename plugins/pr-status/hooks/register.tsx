import { atom, read, update } from 'claude-code'
import type { BoxProps, ElementConstructor, EngineInterface, Register, TextProps } from 'claude-code'

import type { Pr } from '../types'

const PANE = 'pr-status'
// Change the tag when a Pr's fields change: it declines what an earlier
// version stored.
const prs = atom({ plugin: 'pr-status', key: 'prs' } as const, [], {
  shape: 'prs-3',
})
const at = atom({ plugin: 'pr-status', key: 'at' } as const, null, {
  shape: 'at-1',
})

const URL_RE = /https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/pull\/(\d+)/g
const FIELDS =
  'number,title,state,isDraft,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,url,headRefName,additions,deletions'

export const findPrs = (text: string): Pr[] =>
  [...text.matchAll(URL_RE)].map(m => {
    const [, owner = '', repo = '', n = '0'] = m
    const number = Number(n)

    return {
      key: `${owner}/${repo}#${number}`.toLowerCase(),
      owner,
      repo,
      number,
      url: `https://github.com/${owner}/${repo}/pull/${number}`,
    }
  })

type Check = { status?: string; conclusion?: string | null; state?: string }

export const countChecks = (rollup: unknown) => {
  const n = { success: 0, skipped: 0, running: 0, pending: 0, failing: 0 }
  for (const c of Array.isArray(rollup) ? (rollup as Check[]) : []) {
    const up = (v: unknown) => String(v ?? '').toUpperCase()
    if (c?.status !== undefined) {
      // CheckRun
      const status = up(c.status)
      const conc = up(c.conclusion)
      if (status === 'COMPLETED') {
        if (conc === 'SUCCESS' || conc === 'NEUTRAL') n.success++
        else if (conc === 'SKIPPED') n.skipped++
        else n.failing++
      } else if (status === 'IN_PROGRESS') n.running++
      else n.pending++
    } else {
      // StatusContext
      const state = up(c?.state)
      if (state === 'SUCCESS') n.success++
      else if (state === 'FAILURE' || state === 'ERROR') n.failing++
      else n.pending++
    }
  }

  return n
}

export const parsePr = (stdout: string): Partial<Pr> => {
  const j = JSON.parse(stdout) as Record<string, unknown>
  if (j === null || typeof j !== 'object') throw new Error('not an object')
  const str = (v: unknown) => (typeof v === 'string' ? v : undefined)
  const state = str(j.state) ?? '?'

  return {
    title: str(j.title) ?? '',
    state: state === 'OPEN' && j.isDraft === true ? 'DRAFT' : state,
    mergeable: str(j.mergeable),
    mergeState: str(j.mergeStateStatus),
    review: str(j.reviewDecision) || undefined,
    head: str(j.headRefName),
    adds: typeof j.additions === 'number' ? j.additions : undefined,
    dels: typeof j.deletions === 'number' ? j.deletions : undefined,
    ...countChecks(j.statusCheckRollup),
    error: undefined,
  }
}

const safeScan = (v: unknown): Pr[] => {
  try {
    return findPrs(JSON.stringify(v) ?? '')
  } catch {
    return []
  }
}

const fetchPr = async ($: EngineInterface, url: string) => {
  let patch: Partial<Pr>
  try {
    const r = await $.process.run(['gh', 'pr', 'view', url, '--json', FIELDS], {
      timeoutMs: 20_000,
    })
    if (r.exitCode !== 0) {
      patch = { error: (r.stderr || `gh exit ${r.exitCode}`).trim().slice(0, 120) }
    } else {
      patch = parsePr(r.stdout)
    }
  } catch (err) {
    patch = { error: `fetch failed: ${(err as Error).message}`.slice(0, 120) }
  }
  await update($, prs, list => list.map(p => (p.url === url ? { ...p, ...patch } : p)))
}

const stamp = async ($: EngineInterface) => {
  const now = await $.clock.now()
  await update($, at, () => now)
}

const refreshAll = async ($: EngineInterface, onlyOpen: boolean) => {
  const list = await read($, prs)
  const todo = list.filter(p => !onlyOpen || (p.state !== 'MERGED' && p.state !== 'CLOSED'))
  await Promise.all(todo.map(p => fetchPr($, p.url)))
  await stamp($)
}

const add = async ($: EngineInterface, found: Pr[]) => {
  const fresh: Pr[] = []
  await update($, prs, list => {
    fresh.length = 0
    const have = new Set(list.map(p => p.key))
    for (const p of found) {
      if (!have.has(p.key)) {
        have.add(p.key)
        fresh.push(p)
      }
    }

    return fresh.length ? [...list, ...fresh].slice(-30) : list
  })
  for (const p of fresh) void fetchPr($, p.url).then(() => stamp($))
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'pr-status',
      description: 'Show PR status pane',
    })
    void (async () => {
      try {
        const r = await $.process.run(['gh', 'pr', 'view', '--json', 'url'], {
          timeoutMs: 20_000,
        })
        if (r.exitCode === 0) await add($, safeScan(JSON.parse(r.stdout)))
      } catch {
        // no PR for this branch, not a repo, or gh missing
      }
    })()
    $.clock.every(60_000, () => {
      void refreshAll($, true).catch(() => {})
    })

    return next(e)
  })

  on('command.run', { command: 'pr-status' }, async $ => {
    await $.ui.open({ id: PANE, title: 'PR status' })

    return { text: 'PR status pane opened.' }
  })

  on('tool.call', async ($, e, next) => {
    let found: Pr[] = []
    try {
      found = safeScan(e)
    } catch {}
    const ran = await next(e)
    try {
      found = [...found, ...safeScan(ran)]
      if (found.length) await add($, found)
    } catch {}

    return ran
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const list = await read($, prs)
    if (list.length === 0 || e.props.hasSurvey) return next(e)

    const tbl = $.ui.resolve(e)
    const { Box, Button, Link, Text } = tbl
    const done = (q: Pr) => q.state === 'MERGED' || q.state === 'CLOSED'
    const sorted = [...list.filter(q => !done(q)), ...list.filter(done)]
    const shown = sorted.slice(0, 4)
    const more = sorted.length - shown.length
    const isWide = e.props.bodyColumns >= 60
    const nOf = (q: Pr) => [(q.running ?? 0) + (q.pending ?? 0), q.success ?? 0, q.failing ?? 0]
    const rowOf = (q: Pr) => ({
      adds: `+${q.adds ?? 0}`,
      dels: `\u2212${q.dels ?? 0}`,
      st: stateText(q).text,
    })
    // Fixed column widths over the shown bars, so the right side lines up.
    const ok = shown.filter(q => !q.error && q.state !== undefined)
    const widest = (f: (q: Pr) => string) => Math.max(0, ...ok.map(q => f(q).length))
    const wa = widest(q => rowOf(q).adds)
    const wd = widest(q => rowOf(q).dels)
    const ws = widest(q => rowOf(q).st)
    const wc = [0, 1, 2].map(i => Math.max(...shown.map(q => String(nOf(q)[i]).length)))
    const open = () => $.ui.open({ id: PANE, title: 'PR status' })

    return (
      <Box flexDirection="column" width={e.props.bodyColumns}>
        {shown.map(p => (
          <Box flexDirection="column">
            <Box paddingX={1} width={e.props.bodyColumns} justifyContent="space-between" alignItems="center">
              <Box gap={1} alignItems="center">
                {'Svg' in tbl ? (
                  <tbl.Svg source={BRANCH_SVG} alt="branch" width={16} height={16} />
                ) : (
                  <Text color="merged" size="body">⑂</Text>
                )}
                <Link href={p.url} label={`#${p.number}`} />
                {isWide && <Text color="subtle" size="body">{p.repo}</Text>}
                {isWide && p.head && <Text mono size="body">{p.head}</Text>}
              </Box>
              <Box gap={1} alignItems="center">
                {p.error || p.state === undefined ? (
                  <Box width={wa + wd + ws + 2} justifyContent="flex-start">
                    {p.error ? (
                      <Text color="error" size="body">err</Text>
                    ) : (
                      <Text color="subtle" size="body">...</Text>
                    )}
                  </Box>
                ) : (
                  <Box gap={1} alignItems="center">
                    <Box width={wa} justifyContent="flex-end">
                      <Text color="success" size="body">{rowOf(p).adds}</Text>
                    </Box>
                    <Box width={wd} justifyContent="flex-end">
                      <Text color="error" size="body">{rowOf(p).dels}</Text>
                    </Box>
                    <Box width={ws} justifyContent="flex-start">
                      <Text color={stateText(p).color} size="body">{rowOf(p).st}</Text>
                    </Box>
                  </Box>
                )}
                <Text mono size="caption">CI</Text>
                {(['warning', 'success', 'error'] as const).map((c, i) => (
                  <Box gap={1} flexShrink={0} alignItems="center">
                    <Text color={nOf(p)[i] ? c : undefined} dimColor={!nOf(p)[i]} size="caption" wrap="clip">⬤</Text>
                    <Box width={wc[i]} flexShrink={0} justifyContent="flex-end">
                      <Text mono color={nOf(p)[i] ? c : undefined} dimColor={!nOf(p)[i]} size="caption" wrap="clip">
                        {nOf(p)[i]}
                      </Text>
                    </Box>
                  </Box>
                ))}
              </Box>
            </Box>
          </Box>
        ))}
        {more > 0 && (
          <Box paddingX={1}>
            <Button key="more" plain label={`+${more} more`} onPress={open} />
          </Box>
        )}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Link, Button } = $.ui.resolve(e)
    const list = await read($, prs)
    const when = await read($, at)

    return (
      <Box flexDirection="column">
        <Box>
          <Button key="refresh" onPress={() => refreshAll($, false)}>
            Refresh
          </Button>
          <Text dimColor>
            {' '}
            {when === null ? 'not refreshed yet' : `refreshed ${new Date(when).toISOString().slice(11, 19)}Z`}
          </Text>
        </Box>
        {list.length === 0 && <Text dimColor>No PRs touched yet.</Text>}
        {list.map(p => (
          <Box flexDirection="column">
            <Box>
              <Link href={p.url} label={`${p.owner}/${p.repo}#${p.number}`} />
              <Text> {p.title ?? ''}</Text>
            </Box>
            {p.error ? (
              <Text color="red">  error: {p.error}</Text>
            ) : p.state === undefined ? (
              <Text dimColor>  loading...</Text>
            ) : (
              <Box flexDirection="column">
                <Text dimColor>
                  {'  '}
                  {p.state} | merge {p.mergeable ?? '?'}/{p.mergeState ?? '?'} | review {p.review ?? 'none'}
                </Text>
                <Box>
                  <Text dimColor>{'  CI '}</Text>
                  {counts(Box, Text, p)}
                </Box>
              </Box>
            )}
          </Box>
        ))}
      </Box>
    )
  })
}

const total = (p: Pr) =>
  (p.success ?? 0) + (p.skipped ?? 0) + (p.running ?? 0) + (p.pending ?? 0) + (p.failing ?? 0)

const buckets = (p: Pr) => [
  { label: 'successful', n: p.success ?? 0, color: 'success' },
  { label: 'skipped', n: p.skipped ?? 0, color: 'subtle' },
  { label: 'in progress', n: p.running ?? 0, color: 'warning' },
  { label: 'pending', n: p.pending ?? 0, color: 'warning' },
  { label: 'failing', n: p.failing ?? 0, color: 'error' },
]

const counts = (
  Box: ElementConstructor<BoxProps>,
  Text: ElementConstructor<TextProps>,
  p: Pr,
) =>
  total(p) === 0 ? (
    <Text dimColor>no checks</Text>
  ) : (
    <Box gap={1}>
      {buckets(p).flatMap((b, i) => [
        ...(i > 0 ? [<Text dimColor>/</Text>] : []),
        <Text color={b.n ? b.color : undefined} dimColor={!b.n}>
          {b.n} {b.label}
        </Text>,
      ])}
    </Box>
  )

const BRANCH_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" stroke="#a371f7" stroke-width="1.5"><circle cx="4.5" cy="3.5" r="1.8"/><circle cx="4.5" cy="12.5" r="1.8"/><circle cx="11.5" cy="5" r="1.8"/><path d="M4.5 5.3v5.4M11.5 6.8c0 3-7 1.5-7 3.9"/></svg>'

const MERGE_WORD: Record<string, string> = {
  CLEAN: 'ready',
  HAS_HOOKS: 'ready',
  BLOCKED: 'blocked',
  BEHIND: 'behind',
  DIRTY: 'conflicts',
  UNSTABLE: 'unstable',
}

const stateText = (p: Pr) => {
  const s = p.state ?? ''
  const name = s.charAt(0) + s.slice(1).toLowerCase()
  if (s === 'MERGED') return { text: name, color: 'merged' }
  if (s === 'CLOSED') return { text: name, color: 'error' }
  const w = MERGE_WORD[p.mergeState ?? '']
  const color = w === 'conflicts' ? 'error' : w === 'ready' ? 'success' : 'subtle'

  return { text: w ? `${name} · ${w}` : name, color }
}
