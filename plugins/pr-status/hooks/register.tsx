import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Pr } from '../types'

const PANE = 'pr-status'
// Change the tag when a Pr's fields change: it declines what an earlier
// version stored.
const prs = atom({ plugin: 'pr-status', key: 'prs' } as const, [], {
  shape: 'prs-4',
})
const at = atom({ plugin: 'pr-status', key: 'at' } as const, null, {
  shape: 'at-1',
})
const hidden = atom({ plugin: 'pr-status', key: 'hidden' } as const, [], {
  shape: 'hidden-1',
})
const expanded = atom({ plugin: 'pr-status', key: 'expanded' } as const, false, {
  shape: 'expanded-1',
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

const CREATE_CMD = /(?:^|[\s;&|(])gh\s+pr\s+create(?=\s|$|[;&|)])/
const CREATE_MCP = /create_pull_request|create_pr|pull_request_create/i

// Only a call that creates a PR counts; its result carries the new URL.
const createsPr = (e: { tool?: unknown; command?: unknown }) => {
  const tool = String(e.tool ?? '')

  return tool === 'Bash' ? CREATE_CMD.test(String(e.command ?? '')) : CREATE_MCP.test(tool)
}

const BIND_MCP = /ccd_pr__(?:bind_pr|get_status)$/
const flag = (cmd: string, re: string) =>
  new RegExp(`(?:^|\\s)(?:${re})(?:=|\\s+)(?:"([^"]+)"|'([^']+)'|(\\S+))`).exec(cmd)?.slice(1).find(Boolean)

// gh printed no URL (e.g. piped through tail): look the PR up by its --head branch.
const urlByHead = async ($: EngineInterface, cmd: string): Promise<Pr[]> => {
  const head = flag(cmd, '--head|-H')
  if (!head) return []
  const repo = flag(cmd, '--repo|-R')
  const r = await $.process.run(
    ['gh', 'pr', 'view', head, ...(repo ? ['--repo', repo] : []), '--json', 'url'],
    { timeoutMs: 20_000 },
  )

  return r.exitCode === 0 ? safeScan(r.stdout) : []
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
    const ran = await next(e)
    try {
      const tool = String((e as { tool?: unknown }).tool ?? '')
      if (BIND_MCP.test(tool)) await add($, [...safeScan(e), ...safeScan(ran)])
      else if (createsPr(e)) {
        let found = safeScan(ran)
        if (!found.length && tool === 'Bash') found = await urlByHead($, String((e as { command?: unknown }).command ?? ''))
        await add($, found)
      }
    } catch {}

    return ran
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const gone = await read($, hidden)
    const list = (await read($, prs)).filter(q => !gone.includes(q.key))
    if (list.length === 0 || e.props.hasSurvey) return next(e)

    const tbl = $.ui.resolve(e)
    const { Box, Button, Link, Text } = tbl
    const done = (q: Pr) => q.state === 'MERGED' || q.state === 'CLOSED'
    const sorted = [...list.filter(q => !done(q)), ...list.filter(done)]
    const open = await read($, expanded)
    const shown = open ? sorted : sorted.slice(0, 3)
    const more = sorted.length - 3
    // Inline control on the last row: "+N" when collapsed, "Less" when expanded.
    const label = sorted.length <= 3 ? '' : open ? 'Less' : `+${more}`
    // Width tiers: >=100 all, 80-99 no repo, 60-79 no branch, <60 no +adds/-dels.
    const cols = e.props.bodyColumns
    const showRepo = cols >= 100
    const showHead = cols >= 80
    const showDiff = cols >= 60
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
    const ctl = label.length
    const wc = [0, 1, 2].map(i => Math.max(...shown.map(q => String(nOf(q)[i]).length)))

    return (
      <Box flexDirection="column" width={e.props.bodyColumns}>
        {shown.map((p, i) => (
          <Box flexDirection="column">
            <Box paddingX={1} width={e.props.bodyColumns} justifyContent="space-between" alignItems="center">
              <Box gap={1} alignItems="center" flexShrink={1} minWidth={0}>
                {'Svg' in tbl ? (
                  <tbl.Svg source={BRANCH_SVG} alt="branch" width={16} height={16} />
                ) : (
                  <Text color="merged" size="body">⑂</Text>
                )}
                <Link href={p.url} label={`#${p.number}`} />
                {showRepo && <Text color="subtle" size="body">{p.repo}</Text>}
                {showHead && p.head && <Text mono size="body" wrap="truncate-end">{p.head}</Text>}
              </Box>
              <Box gap={1} alignItems="center" flexShrink={0}>
                {p.error || p.state === undefined ? (
                  <Box width={(showDiff ? wa + wd + 2 : 0) + ws} justifyContent="flex-start">
                    {p.error ? (
                      <Text color="error" size="body">err</Text>
                    ) : (
                      <Text color="subtle" size="body">...</Text>
                    )}
                  </Box>
                ) : (
                  <Box gap={1} alignItems="center">
                    {showDiff && (
                      <Box width={wa} justifyContent="flex-end">
                        <Text color="success" size="body">{rowOf(p).adds}</Text>
                      </Box>
                    )}
                    {showDiff && (
                      <Box width={wd} justifyContent="flex-end">
                        <Text color="error" size="body">{rowOf(p).dels}</Text>
                      </Box>
                    )}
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
                <Button
                  key={`hide:${p.key}`}
                  plain
                  label="×"
                  onPress={() => update($, hidden, h => [...h, p.key])}
                />
                <Box width={ctl} flexShrink={0} justifyContent="flex-end">
                  {label && i === shown.length - 1 && (
                    <Button
                      key={open ? 'less' : 'more'}
                      plain
                      label={label}
                      onPress={() => update($, expanded, x => !x)}
                    />
                  )}
                </Box>
              </Box>
            </Box>
          </Box>
        ))}
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const tbl = $.ui.resolve(e)
    const { Box, Text, Link, Button, Progress } = tbl
    const list = await read($, prs)
    const when = await read($, at)
    const hid = await read($, hidden)
    const isDone = (q: Pr) => q.state === 'MERGED' || q.state === 'CLOSED'
    const nOpen = list.filter(q => !isDone(q)).length
    const nMerged = list.filter(q => q.state === 'MERGED').length
    const nClosed = list.filter(q => q.state === 'CLOSED').length

    if (e.props.placement === 'widget') {
      const nFail = list.filter(q => (q.failing ?? 0) > 0).length
      const glance = list.length
        ? `PRs: ${nOpen} open${nFail ? `, ${nFail} failing CI` : ''}`
        : 'No PRs yet'

      return <Text wrap="truncate-end">{glance}</Text>
    }

    const summary = [`${nOpen} open`, `${nMerged} merged`, `${nClosed} closed`]
      .filter((_, i) => [nOpen, nMerged, nClosed][i])
      .join(', ')
    const sorted = [...list.filter(q => !isDone(q)), ...list.filter(isDone)]
    const isWide = e.props.bodyColumns >= 60

    return (
      <Box flexDirection="column" gap="md">
        <Box justifyContent="space-between" alignItems="center">
          <Text weight="semibold">{summary}</Text>
          <Box gap="sm" alignItems="center">
            <Text color="subtle" size="caption">
              {when === null ? 'Not refreshed yet' : `Updated ${new Date(when).toISOString().slice(11, 16)} UTC`}
            </Text>
            <Button key="refresh" onPress={() => refreshAll($, false)}>
              Refresh
            </Button>
          </Box>
        </Box>
        {list.length === 0 && (
          <Box flexDirection="column" gap="xs">
            <Text color="subtle">No pull requests yet.</Text>
            <Text color="subtle">GitHub pull request links that appear in this session show up here.</Text>
          </Box>
        )}
        {sorted.map(p => {
          const st = stateText(p)
          const review = p.review ? REVIEW_WORD[p.review] : undefined
          const off = hid.includes(p.key)
          const undo = (
            <Box gap="sm" alignItems="center">
              <Text color="subtle" size="footnote">Hidden from band</Text>
              <Button
                key={`show:${p.key}`}
                plain
                label="Show in band"
                onPress={() => update($, hidden, h => h.filter(k => k !== p.key))}
              />
            </Box>
          )

          return (
            <Box flexDirection="column" gap="xs">
              <Box justifyContent="space-between" alignItems="center" gap="sm">
                <Box gap="sm" alignItems="center" flexGrow={1} flexShrink={1}>
                  {'Svg' in tbl ? (
                    <tbl.Svg source={BRANCH_SVG} alt="branch" width={16} height={16} />
                  ) : (
                    <Text color="merged">⑂</Text>
                  )}
                  <Link href={p.url} label={`#${p.number}`} />
                  <Box flexGrow={1} flexShrink={1}>
                    <Text wrap="truncate-end">{p.title ?? ''}</Text>
                  </Box>
                </Box>
                {p.state !== undefined && !p.error && <Text color={st.color}>{st.text}</Text>}
              </Box>
              {p.error ? (
                <Box flexDirection="column">
                  <Text color="error">{`Couldn't load this PR: ${p.error}`}</Text>
                  <Text color="subtle">Check that gh is installed and signed in.</Text>
                  {off && undo}
                </Box>
              ) : p.state === undefined ? (
                <Box flexDirection="column">
                  <Text color="subtle">Loading…</Text>
                  {off && undo}
                </Box>
              ) : (
                <Box gap="sm" alignItems="center">
                  {isWide && <Text color="subtle" size="footnote">{`${p.owner}/${p.repo}`}</Text>}
                  {isWide && p.head && <Text color="subtle" size="footnote" mono wrap="truncate-end">{p.head}</Text>}
                  {p.adds !== undefined && <Text color="success" size="footnote" tabular>{`+${p.adds}`}</Text>}
                  {p.dels !== undefined && <Text color="error" size="footnote" tabular>{`\u2212${p.dels}`}</Text>}
                  {review && <Text color="subtle" size="footnote">{review}</Text>}
                  {off && undo}
                </Box>
              )}
              {!p.error && p.state !== undefined && (
                total(p) === 0 ? (
                  <Text color="subtle" size="footnote">No checks</Text>
                ) : (
                  <Box flexDirection="column" gap="xs">
                    <Progress
                      label="CI checks"
                      value={(p.success ?? 0) + (p.skipped ?? 0)}
                      max={total(p)}
                      valueText={`${(p.success ?? 0) + (p.skipped ?? 0)} of ${total(p)}`}
                      color={ciTone(p)}
                    />
                    <Box gap="sm" flexWrap="wrap">
                      {buckets(p)
                        .filter(b => b.n)
                        .map(b => (
                          <Text color={b.color} size="footnote">{`${b.n} ${b.label}`}</Text>
                        ))}
                    </Box>
                  </Box>
                )
              )}
            </Box>
          )
        })}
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

const ciTone = (p: Pr) =>
  (p.failing ?? 0) === 0 ? ('success' as const) : ('error' as const)

const REVIEW_WORD: Record<string, string> = {
  APPROVED: 'Approved',
  CHANGES_REQUESTED: 'Changes requested',
  REVIEW_REQUIRED: 'Review required',
}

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
