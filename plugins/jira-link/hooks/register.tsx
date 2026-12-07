import { atom, read, update } from 'claude-code'
import type { CoreEngineInterface as Engine, Register } from 'claude-code'

import type { Details } from '../types'

const tickets = atom({ plugin: 'jira-link', key: 'tickets' } as const, [])
const details = atom(
  { plugin: 'jira-link', key: 'details' } as const,
  { items: {}, err: null },
  { shape: 'details-1' },
)
const PANE = 'jira-link'
const EVERY = 300_000
const CATEGORY = { new: 'subtle', indeterminate: 'suggestion', done: 'success' } as const
const MAX = 20
const USAGE =
  'Usage: /jira link <KEY|URL> | /jira unlink <KEY> | /jira show | /jira clear'
const DENIED = /^(UTF|SHA|MD|HTTP|HTTPS|TLS|SSL|ISO|AES|RSA|IPV|RFC|CVE)-/
const WHOLE = /^[A-Z][A-Z0-9]+-\d+$/i

// Every Jira key in text, in order: a bare key, or one in a /browse/ or
// selectedIssue= URL (any case there). Uppercased, deduped. `auto` is for
// free prose: code is dropped first and a bare key must look like a real one.
const URL_KEY = String.raw`(?:\/browse\/|selectedIssue=)([A-Za-z][A-Za-z0-9]+-\d+)`
const LOOSE = String.raw`\b([A-Z][A-Z0-9]+-\d+)\b`
const STRICT = String.raw`(?<![\w-])([A-Z]{2,}-[1-9]\d*)(?![\w-])`
const extract = (text: string, auto = false): string[] => {
  const src = auto ? text.replace(/```[\s\S]*?```|`[^`\n]*`/g, ' ') : text
  const re = new RegExp(`${URL_KEY}|${auto ? STRICT : LOOSE}`, 'g')
  const keys = [...src.matchAll(re)].map(m => (m[1] ?? m[2] ?? '').toUpperCase())

  return [...new Set(keys)]
}

// Adds the keys not yet linked; answers the new ones and the whole list.
async function add($: Engine, keys: string[]) {
  const have = await read($, tickets)
  const fresh = keys.filter(k => !have.includes(k))
  if (fresh.length === 0) return { fresh, all: have }
  const all = [...have, ...fresh].slice(-MAX)
  await update($, tickets, () => all)

  return { fresh, all }
}

type Rec = Record<string, any>

// One MCP call: the text blocks parsed as JSON; any failure throws a short Error.
const call = async ($: Engine, server: string, tool: string, args: Rec = {}): Promise<Rec> => {
  const r = await $.mcp.call(server, tool, args)
  const text = r.content.map(b => (b as Rec).text ?? '').join('')
  if (r.isError) throw new Error(`${tool}: ${text || 'error'}`.slice(0, 120))
  try {
    return JSON.parse(text) as Rec
  } catch {
    throw new Error(`${tool}: bad JSON`)
  }
}

const baseUrl = async ($: Engine) => {
  // Only an http(s) base turns keys into links; trailing slashes trimmed.
  const raw = ((await $.env.get('JIRA_BASE_URL')) ?? '').trim().replace(/\/+$/, '')

  return /^https?:\/\/\S+$/i.test(raw) ? raw : ''
}

const cloudId = async ($: Engine, server: string) => {
  const base = await baseUrl($)
  if (base) return new URL(base).hostname
  let id = (await $.store.get('cloudId')) as string | undefined
  if (!id) {
    const r = await call($, server, 'getAccessibleAtlassianResources', {})
    id = r.data?.resources?.[0]?.cloudId
    if (!id) throw new Error('no accessible Atlassian site')
    await $.store.set('cloudId', id)
  }

  return id
}

const search = async ($: Engine, server: string, id: string, keys: string[]) => {
  const r = await call($, server, 'searchJiraIssuesUsingJql', {
    cloudId: id,
    jql: `key in (${keys.join(', ')})`,
    fields: ['summary', 'status'],
    maxResults: 50,
  })

  return (r.issues?.nodes ?? []) as Rec[]
}

// Fetches summary and status for every linked key in one query. Never throws:
// a failure keeps the last good details and records a short error.
const refresh = async ($: Engine, server: string) => {
  try {
    const keys = await read($, tickets)
    if (keys.length === 0) return
    const id = await cloudId($, server)
    let nodes: Rec[]
    try {
      nodes = await search($, server, id, keys)
    } catch (e) {
      // An unknown key can fail the whole JQL: retry per key, a failed key counts as missing.
      if (keys.length === 1) throw e
      const all = await Promise.allSettled(keys.map(k => search($, server, id, [k])))
      if (all.every(r => r.status === 'rejected')) throw e
      nodes = all.flatMap(r => (r.status === 'fulfilled' ? r.value : []))
    }
    const items: Details['items'] = Object.fromEntries(keys.map(k => [k, null]))
    for (const n of nodes) {
      const k = String(n.key ?? '').toUpperCase()
      if (!(k in items)) continue
      items[k] = {
        summary: String(n.fields?.summary ?? ''),
        status: String(n.fields?.status?.name ?? ''),
        category: String(n.fields?.status?.statusCategory?.key ?? ''),
        url: typeof n.webUrl === 'string' ? n.webUrl : '',
      }
    }
    await update($, details, () => ({ items, err: null }))
  } catch (e) {
    const err = (e instanceof Error ? e.message : String(e)).slice(0, 120)
    await update($, details, d => ({ ...d, err })).catch(() => {})
  }
}

// Removes one key, or every key when none is given.
async function drop($: Engine, key?: string) {
  const have = await read($, tickets)
  const left = key ? have.filter(k => k !== key) : []
  if (left.length === have.length) return false
  await update($, tickets, () => left)

  return true
}

export const register: Register = (on, options) => {
  const server = String(options?.server || 'claude.ai Atlassian MCP')

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'jira',
      description:
        'Link Jira tickets to this session: /jira link KEY|URL, unlink KEY, show, clear',
    })

    $.clock.every(EVERY, () => void refresh($, server))

    return next(e)
  })

  on('command.run', { command: 'jira' }, async ($, e) => {
    const [word = '', ...rest] = e.args.trim().split(/\s+/)
    const arg = rest.join(' ')
    const sub = word.toLowerCase()

    if (sub === '' || sub === 'show') {
      const list = await read($, tickets)
      const text = list.length ? list.join('\n') : 'No Jira tickets linked.'
      if (sub === '') return { text }
      const { isPlaced } = await $.ui.open({ id: PANE, title: 'Jira Tickets' })
      void refresh($, server)

      return { text: isPlaced ? 'Jira 面板已打开' : text }
    }
    if (sub === 'clear') {
      await drop($)

      return { text: 'Jira links cleared.' }
    }
    if (sub === 'unlink') {
      const key = arg.toUpperCase()
      const list = await read($, tickets)
      if (!WHOLE.test(key)) return { text: USAGE }
      if (!list.includes(key)) return { text: `${key} is not linked.` }
      await drop($, key)

      return { text: `Unlinked ${key}.` }
    }
    // `/jira link X` and the bare `/jira X` alias.
    const input = sub === 'link' ? arg : e.args.trim()
    const key = WHOLE.test(input) ? input.toUpperCase() : extract(input)[0]
    if (!key) return { text: USAGE }

    const { fresh } = await add($, [key])
    if (fresh.length === 0) return { text: `${key} is already linked.` }
    void refresh($, server)

    return { text: `Linked ${key}.` }
  })

  on('prompt.submit', async ($, e, next) => {
    if (!e.command) {
      const { fresh } = await add(
        $,
        extract(e.text, true).filter(k => !DENIED.test(k)),
      )
      if (fresh.length) {
        void refresh($, server)
        $.ui.toast(`Linked ${fresh.join(', ')} (auto). /jira show to list`)
      }
    }

    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text, Button, Link } = $.ui.resolve(e)
    const list = await read($, tickets)
    const base = await baseUrl($)
    const { items, err } = await read($, details)
    const anyUrl = Object.values(items).some(d => d?.url)
    if (e.props.placement === 'widget') return <Text dimColor>Jira · {list.length}</Text>

    return (
      <Box flexDirection="column" rowGap="md" padding="md">
        {list.length === 0 ? (
          <Box flexDirection="column" alignItems="center" paddingY="xl" rowGap="xs">
            <Text dimColor>○</Text>
            <Text>还没有关联 Ticket</Text>
            <Text size="footnote" dimColor>提示词里提到 Ticket 号会自动关联，或用 <Text mono>/jira link KEY</Text></Text>
          </Box>
        ) : (
          <Box justifyContent="space-between" alignItems="center" paddingX="md">
            <Text size="footnote" dimColor>{list.length} 个 Ticket</Text>
            {list.length > 1 && (
              <Button key="clear" label="清空全部" plain onPress={() => drop($)}>
                <Text size="footnote" dimColor hover={{ scope: 'clear', color: 'error' }}>清空</Text>
              </Button>
            )}
          </Box>
        )}
        {!base && !anyUrl && (
          <Text size="footnote" dimColor>在 settings 的 env 里设置 <Text mono>JIRA_BASE_URL</Text>，Ticket 编号即可点击打开</Text>
        )}
        {err && <Text size="footnote" dimColor>Jira 详情获取失败：{err}</Text>}
        <Box flexDirection="column" rowGap="sm">
          {[...list].reverse().map(key => {
            const cut = key.indexOf('-') + 1
            const d = items[key]
            const href = base ? `${base}/browse/${key}` : d?.url

            return (
              <Box
                key={key}
                borderStyle="round"
                borderDimColor
                hover={{ borderColor: 'promptBorder' }}
                paddingX="md"
                paddingY="sm"
                flexDirection="column"
                rowGap="xs"
              >
              <Box gap="md" alignItems="center">
                <Box flexGrow={1}>
                  <Text mono tabular wrap="truncate-end">
                    {href ? (
                      <Link href={href}>
                        <Text dimColor hover={{ dimColor: false, color: 'suggestion' }}>{key.slice(0, cut)}</Text>
                        <Text weight="medium" hover={{ color: 'suggestion', underline: true }}>{key.slice(cut)}</Text>
                        <Text dimColor hover={{ dimColor: false, color: 'suggestion' }}> ↗</Text>
                      </Link>
                    ) : (
                      <Text>
                        <Text dimColor>{key.slice(0, cut)}</Text>
                        <Text weight="medium">{key.slice(cut)}</Text>
                      </Text>
                    )}
                  </Text>
                </Box>
                {d && d.status && (
                  <Text size="footnote" color={CATEGORY[d.category as keyof typeof CATEGORY] ?? 'subtle'}>{d.status}</Text>
                )}
                <Button key={`unlink-${key}`} label={`移除 ${key}`} plain onPress={() => drop($, key)}>
                  <Text size="footnote" dimColor hover={{ scope: `unlink-${key}`, color: 'error' }}>移除</Text>
                </Button>
              </Box>
              {d && d.summary && <Text size="footnote" wrap="truncate-end">{d.summary}</Text>}
              {d === null && <Text size="footnote" dimColor>未找到</Text>}
              </Box>
            )
          })}
        </Box>
      </Box>
    )
  })
}
