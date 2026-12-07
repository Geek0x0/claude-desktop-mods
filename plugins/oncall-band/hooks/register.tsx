import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Data, Incident, Shift } from '../types'

const PANE = 'oncall-band'
const data = atom(
  { plugin: 'oncall-band', key: 'data' } as const,
  { shift: null, incidents: [], at: null, ocErr: null, incErr: null },
  { shape: 'data-1' },
)

const INC_EVERY = 90_000
const OC_EVERY = 600_000
// Another session's fetch younger than this is reused instead of fetched again.
const INC_FRESH = 60_000
const OC_FRESH = 480_000

type Rec = Record<string, any>
type Cache<T> = { at: number; value: T }

const msg = (err: unknown) => (err instanceof Error ? err.message : String(err)).slice(0, 120)

// One MCP call: the first text block parsed as JSON; any failure throws a short Error.
const call = async ($: EngineInterface, server: string, tool: string, args: Rec = {}): Promise<Rec> => {
  const r = await $.mcp.call(server, tool, args)
  const text = r.content.map(b => (b as Rec).text ?? '').join('')
  if (r.isError) throw new Error(`${tool}: ${text || 'error'}`.slice(0, 120))
  try {
    return JSON.parse(text) as Rec
  } catch {
    throw new Error(`${tool}: bad JSON`)
  }
}

const rows = (j: Rec): Rec[] => {
  if (!Array.isArray(j?.response)) throw new Error('unexpected response')

  return j.response
}

export const toIncident = (r: Rec): Incident => ({
  id: String(r.id),
  number: Number(r.incident_number) || 0,
  status: String(r.status),
  title: String(r.title ?? ''),
  service: String(r.service?.summary ?? ''),
  priority: r.priority?.summary ? String(r.priority.summary) : undefined,
  createdAt: String(r.created_at ?? ''),
})

// The entry covering `now` (end may be null), lowest escalation level first.
export const pickShift = (entries: Rec[], now: number): Shift | null => {
  const live = entries
    .filter(e => (!e.start || Date.parse(e.start) <= now) && (!e.end || now < Date.parse(e.end)))
    .sort((a, b) => (a.escalation_level ?? 1) - (b.escalation_level ?? 1))[0]
  if (!live) return null

  return {
    name: String(live.schedule?.summary ?? live.escalation_policy?.summary ?? 'On call'),
    level: Number(live.escalation_level) || 1,
    end: live.end ? String(live.end) : null,
  }
}

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n: number) => String(n).padStart(2, '0')

// Local time, "Dec 7 10:00".
export const fmtEnd = (iso: string) => {
  const d = new Date(iso)

  return Number.isNaN(d.getTime())
    ? iso
    : `${MON[d.getMonth()]} ${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export const age = (from: string, now: number | null) => {
  const m = Math.floor(((now ?? Date.now()) - Date.parse(from)) / 60_000)
  if (!(m >= 0)) return ''

  return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`
}

const shiftText = (s: Shift) =>
  `${s.name}${s.level > 1 ? ` · L${s.level}` : ''}${s.end ? ` · until ${fmtEnd(s.end)}` : ''}`

// Toast each triggered incident no session has seen yet; seen ids live in $.store.
const toastNew = async ($: EngineInterface, list: Incident[]) => {
  const seen = ((await $.store.get('seen')) as string[] | undefined) ?? []
  const fresh = list.filter(i => i.status === 'triggered' && !seen.includes(i.id))
  if (!fresh.length) return
  await $.store.set('seen', [...seen, ...fresh.map(i => i.id)].slice(-200))
  for (const i of fresh) {
    try {
      $.ui.toast(`${i.title} · ${i.service}`)
    } catch {}
  }
}

const pollIncidents = async ($: EngineInterface, server: string, force: boolean) => {
  const now = await $.clock.now()
  const cached = (await $.store.get('incidents')) as Cache<Incident[]> | undefined
  let list: Incident[] | undefined
  let err: string | null = null
  if (!force && cached && now - cached.at < INC_FRESH) {
    list = cached.value
  } else {
    try {
      const j = await call($, server, 'list_incidents', {
        request_scope: 'assigned',
        statuses: ['triggered', 'acknowledged'],
      })
      list = rows(j).map(toIncident)
      await $.store.set('incidents', { at: now, value: list })
      await toastNew($, list)
    } catch (e) {
      err = msg(e)
    }
  }
  await update($, data, d => ({
    ...d,
    incidents: list ?? cached?.value ?? d.incidents,
    at: now,
    incErr: err,
  }))
}

const pollOncall = async ($: EngineInterface, server: string, force: boolean) => {
  const now = await $.clock.now()
  const cached = (await $.store.get('oncall')) as Cache<Shift | null> | undefined
  let shift: Shift | null | undefined
  let err: string | null = null
  if (!force && cached && now - cached.at < OC_FRESH) {
    shift = cached.value
  } else {
    try {
      let id = (await $.store.get('userId')) as string | undefined
      if (!id) {
        const u = await call($, server, 'get_user_data')
        if (typeof u.id !== 'string' || !u.id) throw new Error('get_user_data: no id')
        id = u.id
        await $.store.set('userId', id)
      }
      shift = pickShift(rows(await call($, server, 'list_oncalls', { user_ids: [id] })), now)
      await $.store.set('oncall', { at: now, value: shift })
    } catch (e) {
      err = msg(e)
    }
  }
  await update($, data, d => ({
    ...d,
    shift: shift !== undefined ? shift : cached ? cached.value : d.shift,
    ocErr: err,
  }))
}

const pollAll = async ($: EngineInterface, server: string, force: boolean) => {
  await Promise.all([pollOncall($, server, force), pollIncidents($, server, force)])
}

const investigate = (i: Incident) =>
  `Investigate PagerDuty incident #${i.number} (id ${i.id}): "${i.title}" on service ${i.service}. ` +
  `Link: https://app.pagerduty.com/incidents/${i.id}. Pull its details with the PagerDuty tools if useful, ` +
  `then tell me the likely cause and what to do next.`

export const register: Register = (on, options) => {
  const server = String(options?.server || 'pagerduty')

  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'oncall', description: 'Show on-call pane; /oncall investigate <number> asks Claude to investigate' })
    void pollAll($, server, false).catch(() => {})
    $.clock.every(INC_EVERY, () => void pollIncidents($, server, false).catch(() => {}))
    $.clock.every(OC_EVERY, () => void pollOncall($, server, false).catch(() => {}))

    return next(e)
  })

  on('command.run', { command: 'oncall' }, async ($, e) => {
    const [sub = '', ...rest] = e.args.trim().split(/\s+/)
    if (sub === 'investigate') {
      const n = Number(rest.join('').replace(/^#/, ''))
      const found = (await read($, data)).incidents.find(i => i.number === n)
      if (!found) return { text: `No assigned incident #${rest.join(' ') || '?'}.` }
      // Not awaited: a command hook that waits on its own turn would deadlock; submit once it has returned.
      void $.clock.sleep(0).then(() => $.prompt.submit({ text: investigate(found), asUser: true })).catch(() => {})

      return { text: `Asked Claude to investigate #${found.number}.` }
    }
    await $.ui.open({ id: PANE, title: 'On call' })

    return { text: 'On-call pane opened.' }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const d = await read($, data)
    if ((!d.shift && d.incidents.length === 0) || e.props.hasSurvey) return next(e)

    const { Box, Button, Text } = $.ui.resolve(e)
    const trig = d.incidents.filter(i => i.status === 'triggered').length
    const ack = d.incidents.filter(i => i.status === 'acknowledged').length

    return (
      <Box paddingX={1} gap={1} alignItems="center" width={e.props.bodyColumns}>
        {d.shift && (
          <Box flexShrink={1} minWidth={0}>
            <Text size="body" wrap="truncate-end">{`On call · ${shiftText(d.shift)}`}</Text>
          </Box>
        )}
        {d.incidents.length > 0 && (
          <Text color={trig ? 'error' : 'subtle'} size="body">{`${trig} triggered`}</Text>
        )}
        {d.incidents.length > 0 && (
          <Text color="subtle" size="body">{`${ack} acknowledged`}</Text>
        )}
        <Button key="open" plain label="Details" onPress={() => $.ui.open({ id: PANE, title: 'On call' })} />
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Link, Text } = $.ui.resolve(e)
    const d: Data = await read($, data)
    const trig = d.incidents.filter(i => i.status === 'triggered').length

    if (e.props.placement === 'widget') {
      return (
        <Text wrap="truncate-end">
          {`${d.shift ? 'On call' : 'Off call'}: ${trig} triggered, ${d.incidents.length - trig} acknowledged`}
        </Text>
      )
    }

    const errors = [d.ocErr && `On-call: ${d.ocErr}`, d.incErr && `Incidents: ${d.incErr}`].filter(Boolean)

    return (
      <Box flexDirection="column" gap="md">
        <Box justifyContent="space-between" alignItems="center">
          <Text weight="semibold">{`${trig} triggered, ${d.incidents.length - trig} acknowledged`}</Text>
          <Button key="refresh" onPress={() => pollAll($, server, true)}>
            Refresh
          </Button>
        </Box>
        {d.incidents.length === 0 && <Text color="subtle">No incidents assigned to you.</Text>}
        {d.incidents.map(i => (
          <Box flexDirection="column" gap="xs">
            <Box gap="sm" alignItems="center">
              <Text color={i.status === 'triggered' ? 'error' : 'warning'} weight="semibold">
                {i.status === 'triggered' ? 'Triggered' : 'Acknowledged'}
              </Text>
              {i.priority && <Text size="footnote">{i.priority}</Text>}
              <Text color="subtle" size="footnote">{i.service}</Text>
              <Text color="subtle" size="footnote">{age(i.createdAt, d.at)}</Text>
            </Box>
            <Box gap="sm" alignItems="center" justifyContent="space-between">
              <Box flexShrink={1}>
                <Link href={`https://app.pagerduty.com/incidents/${i.id}`} label={i.title} />
              </Box>
              <Button
                key={`investigate:${i.id}`}
                label="Investigate"
                onPress={() => $.prompt.submit({ text: investigate(i), asUser: true })}
              />
            </Box>
          </Box>
        ))}
        <Text color="subtle">{d.shift ? `On call: ${shiftText(d.shift)}` : 'Not on call.'}</Text>
        {errors.map(t => (
          <Text color="error">{String(t)}</Text>
        ))}
      </Box>
    )
  })
}
