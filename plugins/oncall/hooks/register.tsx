import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Data, Incident, Shift } from '../types'

const PANE = 'oncall'
const data = atom(
  { plugin: 'oncall', key: 'data' } as const,
  { shifts: [], incidents: [], at: null, ocErr: null, incErr: null },
  { shape: 'data-3' },
)

const INC_EVERY = 90_000
const OC_EVERY = 600_000
// Another session's fetch younger than this is reused instead of fetched again.
const INC_FRESH = 60_000
const OC_FRESH = 480_000
// Upcoming shifts are fetched this far ahead (PagerDuty caps the window at 90 days).
const OC_AHEAD = 30 * 86_400_000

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

// Current and upcoming shifts from `list_oncalls` rows; ended ones are dropped.
export const toShifts = (entries: Rec[], now: number): Shift[] =>
  entries
    .filter(e => !e.end || now < Date.parse(e.end))
    .map(e => ({
      name: String(e.schedule?.summary ?? e.escalation_policy?.summary ?? 'On call'),
      start: e.start ? String(e.start) : null,
      level: Number(e.escalation_level) || 1,
      end: e.end ? String(e.end) : null,
    }))

// Shifts covering `now` (end may be null), soonest end first; one per schedule, at its lowest level.
const liveShifts = (shifts: Shift[], now: number): Shift[] => {
  const endAt = (s: Shift) => (s.end ? Date.parse(s.end) : Infinity)

  return shifts
    .filter(s => (!s.start || Date.parse(s.start) <= now) && now < endAt(s))
    .sort((a, b) => a.level - b.level)
    .filter((s, i, all) => all.findIndex(x => x.name === s.name) === i)
    .sort((a, b) => endAt(a) - endAt(b))
}

const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n: number) => String(n).padStart(2, '0')

// Local time, "Sun 11:00"; "Dec 7 11:00" when more than 6 days past `now`.
export const fmtEnd = (iso: string, now: number | null = null) => {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`

  return now !== null && d.getTime() - now > 6 * 86_400_000
    ? `${MON[d.getMonth()]} ${d.getDate()} ${hm}`
    : `${DAY[d.getDay()]} ${hm}`
}

export const age = (from: string, now: number | null) => {
  const m = Math.floor(((now ?? Date.now()) - Date.parse(from)) / 60_000)
  if (!(m >= 0)) return ''

  return m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`
}

// "45m left", "18h left", "3d left", "<1m left".
export const timeLeft = (end: string, now: number) => {
  const m = Math.floor((Date.parse(end) - now) / 60_000)
  if (!(m >= 1)) return '<1m left'

  return `${m < 60 ? `${m}m` : m < 1440 ? `${Math.floor(m / 60)}h` : `${Math.floor(m / 1440)}d`} left`
}

// Elapsed fraction of the shift, or null without both ends.
export const progress = (s: Shift, now: number) => {
  const a = s.start ? Date.parse(s.start) : NaN
  const b = s.end ? Date.parse(s.end) : NaN
  if (!(b > a)) return null

  return Math.min(1, Math.max(0, (now - a) / (b - a)))
}

// A shift that has ended is not on call.
const ended = (s: Shift, now: number) => !!s.end && Date.parse(s.end) <= now
// Stored shifts have run out: one ended and none is live, so on-call needs a refetch.
const lapsed = (shifts: Shift[], now: number) => !liveShifts(shifts, now).length && shifts.some(s => ended(s, now))
// "Linux Agent Team On-call" -> "Linux"; the first word always stays.
const shortName = (n: string) => n.replace(/(\s+(agent|team|on[- ]call))+$/i, '')

const shiftText = (s: Shift, now: number) =>
  `${s.name}${s.level > 1 ? ` · L${s.level}` : ''}${s.end ? ` · ${timeLeft(s.end, now)}, ends ${fmtEnd(s.end, now)}` : ''}`

// Footer line: "🚨 Windows 3d · Linux L2 6d  2 triggered  1 acked" (☎️ with no incidents); undefined when idle.
export const statusText = (d: Data) => {
  const trig = d.incidents.filter(i => i.status === 'triggered').length
  const ack = d.incidents.length - trig
  const shifts = liveShifts(d.shifts, d.at ?? 0).map(
    s => `${shortName(s.name)}${s.level > 1 ? ` L${s.level}` : ''}${s.end ? ` ${timeLeft(s.end, d.at ?? 0).replace(' left', '')}` : ''}`,
  )
  const parts = [
    shifts.join(' · '),
    d.incidents.length > 0 && `${trig} triggered`,
    ack > 0 && `${ack} acked`,
  ].filter(Boolean)

  return parts.length ? `${d.incidents.length ? '🚨' : '☎️'} ${parts.join('  ')}` : undefined
}

const BAR_W = 56
const svg = (inner: string, w: number, h: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="color-scheme:light dark;background:transparent">${inner}</svg>`
export const barSvg = (frac: number, firing: boolean) =>
  svg(
    `<style>.t{fill:#ffffff26}.f{fill:${firing ? '#f85149' : '#9aa0a6'}}@media (prefers-color-scheme:light){.t{fill:#00000020}.f{fill:${firing ? '#cf222e' : '#6e7781'}}}</style>` +
      `<rect class="t" width="${BAR_W}" height="4" y="2" rx="2"/><rect class="f" width="${Math.round(frac * BAR_W)}" height="4" y="2" rx="2"/>`,
    BAR_W,
    8,
  )

export const pagerSvg = (firing: boolean) =>
  svg(
    `<style>g{stroke:${firing ? '#f85149' : '#9aa0a6'}}@media (prefers-color-scheme:light){g{stroke:${firing ? '#cf222e' : '#6e7781'}}}</style>` +
      '<g fill="none" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="3" width="12" height="10" rx="2"/><rect x="4.5" y="5.5" width="7" height="2.5" rx=".5"/><path d="M5 11h1.5M9 11h2"/></g>',
    16,
    16,
  )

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

// Footer status, set from hooks only (never a render hook). Always sent, even unchanged: the desktop
// app can lose one sent before it binds the session to a window.
const pushStatus = async ($: EngineInterface) => {
  $.ui.status(statusText(await read($, data)))
}

const pollIncidents = async ($: EngineInterface, server: string, force: boolean, push = true) => {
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
  if (push) await pushStatus($)
}

const pollOncall = async ($: EngineInterface, server: string, force: boolean, push = true) => {
  const now = await $.clock.now()
  const cached = (await $.store.get('oncall')) as Cache<Shift[]> | undefined
  // An entry from before 0.5.0 holds one shift, not a list: stale.
  const usable = Array.isArray(cached?.value) ? cached : undefined
  let shifts: Shift[] | undefined
  let err: string | null = null
  if (!force && usable && now - usable.at < OC_FRESH && !lapsed(usable.value, now)) {
    shifts = usable.value
  } else {
    try {
      let id = (await $.store.get('userId')) as string | undefined
      if (!id) {
        const u = await call($, server, 'get_user_data')
        if (typeof u.id !== 'string' || !u.id) throw new Error('get_user_data: no id')
        id = u.id
        await $.store.set('userId', id)
      }
      const iso = (t: number) => `${new Date(t).toISOString().slice(0, 19)}Z`
      const j = await call($, server, 'list_oncalls', { user_ids: [id], since: iso(now), until: iso(now + OC_AHEAD) })
      shifts = toShifts(rows(j), now)
      await $.store.set('oncall', { at: now, value: shifts })
    } catch (e) {
      err = msg(e)
    }
  }
  await update($, data, d => ({
    ...d,
    at: now,
    shifts: (shifts ?? usable?.value ?? d.shifts).filter(s => !ended(s, now)),
    ocErr: err,
  }))
  if (push) await pushStatus($)
}

// Incidents poll that also refetches on-call, once, when the stored shift has just ended.
const pollIncidentsTick = async ($: EngineInterface, server: string) => {
  const expired = lapsed((await read($, data)).shifts, await $.clock.now())
  await pollIncidents($, server, false, !expired)
  if (expired) await pollOncall($, server, true)
}

const pollAll = async ($: EngineInterface, server: string, force: boolean) => {
  await Promise.all([pollOncall($, server, force, false), pollIncidents($, server, force, false)])
  await pushStatus($)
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
    $.clock.every(INC_EVERY, () => void pollIncidentsTick($, server).catch(() => {}))
    $.clock.every(OC_EVERY, () => void pollOncall($, server, false).catch(() => {}))

    return next(e)
  })

  // The person is in this session now, so don't wait for the next poll. Not awaited: the footer must not
  // delay or fail the prompt.
  on('prompt.submit', ($, e, next) => {
    void pushStatus($).catch(() => {})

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
    if (d.incidents.length === 0 || e.props.hasSurvey) return next(e)

    const tbl = $.ui.resolve(e)
    const { Box, Button, Text } = tbl
    const trig = d.incidents.filter(i => i.status === 'triggered').length
    const ack = d.incidents.filter(i => i.status === 'acknowledged').length
    const now = d.at ?? 0
    const [sh, ...more] = liveShifts(d.shifts, now)
    // Width tiers: >=80 all, 60-79 no bar, <60 no end time; counts and Open stay.
    const cols = e.props.bodyColumns
    const frac = sh && cols >= 80 ? progress(sh, now) : null
    const level = sh ? sh.level : 1
    const cells = frac === null ? 0 : Math.round(frac * 10)

    return (
      <Box paddingX={1} width={cols} justifyContent="space-between" alignItems="center">
        <Box gap={2} alignItems="center" flexShrink={1} minWidth={0}>
          {sh && (
            <Box gap={1} alignItems="center" flexShrink={1} minWidth={0}>
              {'Svg' in tbl ? (
                <tbl.Svg source={pagerSvg(trig > 0)} alt="on call" width={16} height={16} />
              ) : (
                <Text color={trig ? 'error' : undefined} size="body">☎</Text>
              )}
              <Box flexShrink={1} minWidth={0}>
                <Text size="body" wrap="truncate-end">{`${shortName(sh.name)}${level > 1 ? `  L${level}` : ''}${more.length ? ` +${more.length}` : ''}`}</Text>
              </Box>
            </Box>
          )}
          {sh && frac !== null && ('Svg' in tbl ? (
            <tbl.Svg source={barSvg(frac, trig > 0)} alt="shift progress" width={BAR_W} height={8} />
          ) : (
            <Text color={trig ? 'error' : undefined} dimColor size="body">{'━'.repeat(cells) + '─'.repeat(10 - cells)}</Text>
          ))}
          {sh?.end && <Text size="body" wrap="clip">{timeLeft(sh.end, now)}</Text>}
          {sh?.end && cols >= 60 && (
            <Text color="subtle" size="body" wrap="clip">{`ends ${fmtEnd(sh.end, now)}`}</Text>
          )}
          {d.incidents.length > 0 && (
            <Text color={trig ? 'error' : 'subtle'} size="body" wrap="clip">{`● ${trig} triggered`}</Text>
          )}
          {d.incidents.length > 0 && (
            <Text color="subtle" size="body" wrap="clip">{`○ ${ack} acked`}</Text>
          )}
        </Box>
        <Button key="open" plain label="Open" onPress={() => $.ui.open({ id: PANE, title: 'On call' })} />
      </Box>
    )
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Button, Link, Text } = $.ui.resolve(e)
    const d: Data = await read($, data)
    const trig = d.incidents.filter(i => i.status === 'triggered').length
    const shifts = liveShifts(d.shifts, d.at ?? 0)

    if (e.props.placement === 'widget') {
      return (
        <Text wrap="truncate-end">
          {`${shifts.length ? 'On call' : 'Off call'}: ${trig} triggered, ${d.incidents.length - trig} acknowledged`}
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
        {shifts.length === 0 && <Text color="subtle">Not on call.</Text>}
        {shifts.map(s => (
          <Text color="subtle">{`On call: ${shiftText(s, d.at ?? 0)}`}</Text>
        ))}
        {errors.map(t => (
          <Text color="error">{String(t)}</Text>
        ))}
      </Box>
    )
  })
}
