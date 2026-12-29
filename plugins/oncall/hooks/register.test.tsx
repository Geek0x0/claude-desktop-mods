import { expect, mock, test } from 'claude-code/testing'

import { fmtEnd, statusText, timeLeft } from './register'

const NOW = Date.parse('2026-12-03T12:00:00Z')

const PANE = {
  plugin: 'oncall',
  component: 'Pane',
  requestId: 'oncall',
  props: {
    title: 'On call',
    isFocused: false,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const BAND = {
  plugin: 'oncall',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 5,
    bodyColumns: 100,
    scroll: { offset: 0, bodyRows: 5 },
    view: {},
  },
} as const

const surfaces = ['terminal', 'desktop', 'vscode', 'mobile'] as const
const text = async (ui: any, re: RegExp) => (await ui.find({ type: 'Text', text: re }))?.text

const SHIFT = {
  escalation_level: 2,
  schedule: { id: 'S1', summary: 'Linux Agent Team On-call' },
  start: '2026-11-30T18:00:00Z',
  end: '2026-12-07T18:00:00Z',
}
const inc = (id: string, status: string, extra = {}) => ({
  id,
  incident_number: 100,
  status,
  title: `title ${id}`,
  created_at: '2026-12-03T11:00:00Z',
  service: { summary: 'Data Serving Team' },
  priority: null,
  ...extra,
})

type World = { oncalls: any[]; incidents: any[]; fail?: string; raw?: string; calls: { server: string; tool: string; args: any }[] }

function setup(on: any, w: World, stored: Record<string, unknown> = {}) {
  mock.store(on, stored)
  const clock = mock.clock(on, { now: NOW })
  const toasts: string[] = []
  const prompts: string[] = []
  const statuses: (string | undefined)[] = []
  on('ui.status', (_: any, e: any) => {
    statuses.push(e.text)

    return { value: undefined }
  })
  on('command.register', () => ({ value: { command: 'oncall' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('ui.toast', (_: any, e: any) => {
    toasts.push(e.text)

    return { value: undefined }
  })
  on('prompt.submit', (_: any, e: any) => {
    prompts.push(e.text)

    return { text: e.text, origin: e.origin }
  })
  on('mcp.call', (_: any, e: any) => {
    w.calls.push(e)
    if (w.fail) return { deny: w.fail }
    if (w.raw !== undefined) return { value: { isError: false, content: [{ type: 'text', text: w.raw }] } }
    const body =
      e.tool === 'get_user_data'
        ? { id: 'PJ0F8WD', name: 'x' }
        : e.tool === 'list_oncalls'
          ? { response: w.oncalls }
          : { response: w.incidents }

    return { value: { isError: false, content: [{ type: 'text', text: JSON.stringify(body) }] } }
  })

  return { clock, toasts, prompts, statuses }
}

const world = (extra: Partial<World> = {}): World => ({ oncalls: [], incidents: [], calls: [], ...extra })
const start = ($: any, clock: any) =>
  $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true }).then(() => clock.settle())

const all = async (ui: any, type: string) => (await ui.findAll({ type })) as any[]

test('on call: the band shows name, level, time left, end and counts; Svg on desktop', async ($, on) => {
  const w = world({ oncalls: [SHIFT], incidents: [inc('A', 'triggered'), inc('B', 'acknowledged'), inc('C', 'triggered')] })
  const { clock } = setup(on, w)
  await start($, clock)

  for (const surface of surfaces) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await text(ui, /Linux/)).toBe('Linux  L2')
    expect(await text(ui, /left$/)).toBe('4d left')
    expect(await text(ui, /^ends /)).toMatch(/^ends Mon \d\d:\d\d$|^ends \w{3} \d\d:\d\d$/)
    expect(await text(ui, /triggered/)).toBe('● 2 triggered')
    expect((await ui.find({ type: 'Text', text: /triggered/ }))?.props.color).toBe('error')
    expect(await text(ui, /acked/)).toBe('○ 1 acked')
    expect(await ui.find({ type: 'Button' })).toBeDefined()
    if (surface === 'desktop') expect((await all(ui, 'Svg')).length).toBe(2)
    await ui.unmount()
  }
})

test('band: calm colors with acked only; firing turns icon and bar to the error color', async ($, on) => {
  const w = world({ oncalls: [SHIFT], incidents: [inc('B', 'acknowledged')] })
  const { clock } = setup(on, w)
  await start($, clock)
  let ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  let svgs = await all(ui, 'Svg')
  expect(svgs.length).toBe(2)
  for (const s of svgs) {
    expect(s.props.source).not.toContain('#f85149')
    expect(s.props.source).toContain('color-scheme:light dark;background:transparent')
    expect(s.props.source).toContain('prefers-color-scheme:light')
    expect(s.props.width).toBeDefined()
    expect(s.props.height).toBeDefined()
  }
  await ui.unmount()

  w.incidents.push(inc('A', 'triggered'))
  await clock.advance(90_000)
  ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  svgs = await all(ui, 'Svg')
  expect(svgs.every(s => s.props.source.includes('#f85149'))).toBe(true)
  await ui.unmount()
})

test('band hidden when on call with no incidents; footer carries it', async ($, on) => {
  const { clock, statuses } = setup(on, world({ oncalls: [SHIFT] }))
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  await start($, clock)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
  expect(statuses.at(-1)).toBe('☎️ Linux L2 4d')
})

test('footer text: quiet, level, incidents, acked omitted at 0, off call, idle', async ($, on) => {
  const w = world({ oncalls: [{ ...SHIFT, escalation_level: 1, end: '2026-12-04T00:30:00Z' }] })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  expect(statuses).toEqual(['☎️ Linux 12h'])

  await clock.advance(90_000) // unchanged data: sent again
  expect(statuses).toEqual(['☎️ Linux 12h', '☎️ Linux 12h'])

  w.incidents.push(inc('A', 'triggered'), inc('C', 'triggered'))
  await clock.advance(90_000)
  expect(statuses.at(-1)).toBe('🚨 Linux 12h  2 triggered')

  w.incidents.push(inc('B', 'acknowledged'))
  await clock.advance(90_000)
  expect(statuses.at(-1)).toBe('🚨 Linux 12h  2 triggered  1 acked')
})

test('the footer is sent again on every poll tick, even unchanged', async ($, on) => {
  const { clock, statuses } = setup(on, world({ oncalls: [SHIFT] }))
  await start($, clock)
  await clock.advance(90_000)
  await clock.advance(90_000)
  expect(statuses).toEqual(Array(3).fill('☎️ Linux L2 4d'))
})

test('submitting a prompt sends the footer at once and leaves the prompt alone', async ($, on) => {
  const { clock, statuses, prompts } = setup(on, world({ oncalls: [SHIFT] }))
  await start($, clock)
  const r: any = await $.prompt.submit({ text: 'hi', asUser: true } as never)
  await clock.settle()
  expect(statuses).toEqual(Array(2).fill('☎️ Linux L2 4d'))
  expect(prompts).toEqual(['hi'])
  expect(r.text).toBe('hi')
})

test('a stuck footer read does not hold up the prompt', async ($, on) => {
  const { clock, prompts } = setup(on, world({ oncalls: [SHIFT] }))
  let stuck = false
  on('state.get', ($: any, e: any, next: any) => (stuck ? new Promise(() => {}) : next(e)))
  await start($, clock)
  stuck = true
  const r: any = await $.prompt.submit({ text: 'hi', asUser: true } as never)
  expect(prompts).toEqual(['hi'])
  expect(r.text).toBe('hi')
})

test('footer: off call with incidents is counts only; idle clears it', async ($, on) => {
  const w = world({ incidents: [inc('A', 'triggered')] })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  expect(statuses.at(-1)).toBe('🚨 1 triggered')

  w.incidents.length = 0
  await clock.advance(90_000)
  expect(statuses.at(-1)).toBeUndefined()
  expect(statuses.length).toBe(2)
})

test('footer from another session\'s cached result', async ($, on) => {
  const { clock, statuses } = setup(on, world(), {
    incidents: { at: NOW - 10_000, value: [] },
    oncall: { at: NOW - 10_000, value: [{ name: 'Shared sched On-call', start: null, level: 2, end: null }] },
    userId: 'PJ0F8WD',
  })
  await start($, clock)
  expect(statuses).toEqual(['☎️ Shared sched L2'])
})

test('0 triggered with acked incidents is subtle', async ($, on) => {
  const { clock } = setup(on, world({ oncalls: [SHIFT], incidents: [inc('B', 'acknowledged')] }))
  await start($, clock)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /triggered/)).toBe('● 0 triggered')
  expect((await ui.find({ type: 'Text', text: /triggered/ }))?.props.color).toBe('subtle')
  await ui.unmount()
})

test('level 1 is not shown, and the live entry wins over an expired one', async ($, on) => {
  const w = world({
    oncalls: [{ ...SHIFT, escalation_level: 1 }, { ...SHIFT, end: '2026-12-01T00:00:00Z' }],
    incidents: [inc('A', 'acknowledged')],
  })
  const { clock } = setup(on, w)
  await start($, clock)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /Linux/)).toBe('Linux')
  await ui.unmount()
})

test('footer shift text: with end, last minute, ended, no end', () => {
  const T0 = Date.parse('2026-12-03T00:00:00Z')
  const sh = { name: 'Q On-call', level: 1, start: '2026-12-03T00:00:00Z', end: '2026-12-04T00:00:00Z' }
  const line = (shift: any, frac: number) =>
    statusText({ shifts: [shift], incidents: [], at: T0 + frac * 86_400_000, ocErr: null, incErr: null })
  expect(line(sh, 0.5)).toBe('☎️ Q 12h')
  expect(line(sh, 0.99999)).toBe('☎️ Q <1m')
  expect(line(sh, 1)).toBeUndefined() // ended: not on call
  expect(line({ ...sh, end: null }, 0.5)).toBe('☎️ Q')
})

const onCall = (name: string, start: string, end: string | null, level = 1) => ({
  escalation_level: level,
  schedule: { id: name, summary: name },
  start,
  end,
})

test('two schedules: footer, band and pane show both, soonest end first, a duplicate once', async ($, on) => {
  const linux = onCall('Linux Agent Team On-call', '2026-12-03T11:00:00Z', '2026-12-10T06:00:00Z')
  const windows = onCall('Windows Agent Team On-call', '2026-12-03T09:00:00Z', '2026-12-07T00:00:00Z')
  const w = world({
    oncalls: [linux, { ...windows, escalation_level: 2 }, windows],
    incidents: [inc('A', 'triggered'), inc('B', 'acknowledged')],
  })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  expect(statuses.at(-1)).toBe('🚨 Windows 3d · Linux 6d  1 triggered  1 acked')

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(band, /Windows/)).toBe('Windows +1')
  expect(await text(band, /Linux/)).toBeUndefined()
  expect(await text(band, /left$/)).toBe('3d left')
  await band.unmount()

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const lines = (await all(pane, 'Text')).map(t => t.text).filter(t => t.startsWith('On call:'))
  expect(lines.length).toBe(2)
  expect(lines[0]).toContain('On call: Windows Agent Team On-call · 3d left')
  expect(lines[1]).toContain('On call: Linux Agent Team On-call · 6d left')
  await pane.unmount()
})

test('the second shift joins when it starts and the first drops when it ends, without a refetch', async ($, on) => {
  const w = world({
    oncalls: [
      onCall('Windows Agent Team On-call', '2026-12-03T09:00:00Z', '2026-12-03T12:05:00Z'),
      onCall('Linux Agent Team On-call', '2026-12-03T12:02:00Z', null, 2),
    ],
  })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  expect(statuses.at(-1)).toBe('☎️ Windows 5m')

  await clock.advance(180_000)
  expect(statuses.at(-1)).toBe('☎️ Windows 2m · Linux L2')

  await clock.advance(180_000)
  expect(statuses.at(-1)).toBe('☎️ Linux L2')
  expect(w.calls.filter(c => c.tool === 'list_oncalls').length).toBe(1)
})

test('short names drop trailing generic words but never the whole name', () => {
  const short = (name: string) =>
    statusText({ shifts: [{ name, level: 1, start: null, end: null }], incidents: [], at: NOW, ocErr: null, incErr: null })
  for (const [name, want] of [
    ['Linux Agent Team On-call', 'Linux'],
    ['Payments on call', 'Payments'],
    ['DB TEAM ON-CALL agent', 'DB'],
    ['Team On-call', 'Team'],
    ['Agent', 'Agent'],
    ['Data Steam', 'Data Steam'],
    ['Team Rocket', 'Team Rocket'],
  ]) expect(short(name!)).toBe(`☎️ ${want}`)
})

test('time left and end formatting edges', () => {
  const t = (iso: string) => timeLeft(iso, NOW)
  expect(t('2026-12-03T12:00:30Z')).toBe('<1m left')
  expect(t('2026-12-03T11:00:00Z')).toBe('<1m left')
  expect(t('2026-12-03T12:01:00Z')).toBe('1m left')
  expect(t('2026-12-03T12:45:00Z')).toBe('45m left')
  expect(t('2026-12-03T13:00:00Z')).toBe('1h left')
  expect(t('2026-12-04T06:00:00Z')).toBe('18h left')
  expect(t('2026-12-04T11:59:00Z')).toBe('23h left')
  expect(t('2026-12-04T12:00:00Z')).toBe('1d left')
  expect(t('2026-12-06T12:00:00Z')).toBe('3d left')

  expect(fmtEnd('2026-12-09T12:00:00Z', NOW)).toMatch(/^\w{3} \d\d:\d\d$/)
  expect(fmtEnd('2026-12-10T12:00:00Z', NOW)).toMatch(/^Dec \d+ \d\d:\d\d$/)
})

for (const [label, patch] of [['start', { start: undefined }], ['end', { end: undefined }]] as const) {
  test(`the bar is hidden without ${label}`, async ($, on) => {
    const { clock } = setup(on, world({ oncalls: [{ ...SHIFT, ...patch }], incidents: [inc('A', 'acknowledged')] }))
    await start($, clock)
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    expect((await all(ui, 'Svg')).length).toBe(1)
    expect(await text(ui, /Linux/)).toBeDefined()
    expect(await text(ui, /left$/)).toBe(label === 'end' ? undefined : '4d left')
    await ui.unmount()
  })
}

test('width tiers: <80 drops the bar, <60 drops the end time, counts and Open stay', async ($, on) => {
  const { clock } = setup(on, world({ oncalls: [SHIFT], incidents: [inc('A', 'triggered')] }))
  await start($, clock)
  for (const [cols, svgs, ends] of [[100, 2, true], [79, 1, true], [59, 1, false]] as const) {
    const ui = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: cols }, surface: 'desktop' })
    expect((await all(ui, 'Svg')).length).toBe(svgs)
    expect(!!(await text(ui, /^ends /))).toBe(ends)
    expect(await text(ui, /left$/)).toBeDefined()
    expect(await text(ui, /triggered/)).toBe('● 1 triggered')
    expect(await ui.find({ type: 'Button' })).toBeDefined()
    await ui.unmount()
  }
})

for (const [tag, shown] of [['data-1', false], ['data-2', false], ['data-3', true]] as const) {
  test(`state stored under ${tag} ${shown ? 'is kept' : '(0.1.0) reads as the initial value'}`, async ($, on) => {
    const { clock } = setup(on, world({ oncalls: [SHIFT], incidents: [inc('A', 'acknowledged')] }))
    let last: any
    let seed: any
    on('state.set', ($: any, e: any, next: any) => {
      last = e.value

      return next(e)
    })
    on('state.get', ($: any, e: any, next: any) => (seed ? { value: { value: seed, version: 99 } } : next(e)))
    on('ui.render', ($: any, e: any) => {
      const { Text } = $.ui.resolve(e)

      return <Text>engine</Text>
    })
    await start($, clock)
    // What a reload finds: the value written earlier, under the old or the current tag.
    seed = { ...last, shape: tag }
    const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
    expect(await text(ui, /Linux/)).toBe(shown ? 'Linux  L2' : undefined)
    if (!shown) expect(await text(ui, /^engine$/)).toBe('engine')
    await ui.unmount()
  })
}

test('a cached oncall entry without start is stale and refetched', async ($, on) => {
  const w = world({ oncalls: [SHIFT], incidents: [inc('A', 'acknowledged')] })
  const { clock } = setup(on, w, {
    oncall: { at: NOW - 10_000, value: { name: 'Old', level: 1, end: null } },
    userId: 'PJ0F8WD',
  })
  await start($, clock)
  expect(w.calls.map(c => c.tool)).toContain('list_oncalls')
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /Linux/)).toBeDefined()
  await ui.unmount()
})

test('only an expired entry means not on call', async ($, on) => {
  const w = world({ oncalls: [{ ...SHIFT, end: '2026-12-01T00:00:00Z' }], incidents: [inc('A', 'acknowledged')] })
  const { clock } = setup(on, w)
  await start($, clock)
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(ui, /^Not on call/)).toBe('Not on call.')
  await ui.unmount()
})

test('not on call with incidents still shows the band, counts only', async ($, on) => {
  const { clock } = setup(on, world({ incidents: [inc('A', 'triggered')] }))
  await start($, clock)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /left$/)).toBeUndefined()
  expect(await text(ui, /triggered/)).toBe('● 1 triggered')
  await ui.unmount()
})

test('the band falls through when idle', async ($, on) => {
  const { clock } = setup(on, world())
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  await start($, clock)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('toasts once per new triggered id, not for acknowledged, not on repeat polls', async ($, on) => {
  const w = world({ incidents: [inc('A', 'triggered'), inc('B', 'acknowledged')] })
  const { clock, toasts } = setup(on, w)
  await start($, clock)
  expect(toasts).toEqual(['title A · Data Serving Team'])

  await clock.advance(90_000)
  expect(toasts.length).toBe(1)

  w.incidents.push(inc('C', 'triggered'))
  await clock.advance(90_000)
  expect(toasts).toEqual(['title A · Data Serving Team', 'title C · Data Serving Team'])
})

test('a triggered id another session already toasted is not toasted again', async ($, on) => {
  const { clock, toasts } = setup(on, world({ incidents: [inc('A', 'triggered')] }), { seen: ['A'] })
  await start($, clock)
  expect(toasts).toEqual([])
})

test('a fetch another session did recently is skipped and its result shared', async ($, on) => {
  const w = world({ oncalls: [SHIFT], incidents: [inc('X', 'triggered')] })
  const { clock, toasts } = setup(on, w, {
    incidents: { at: NOW - 10_000, value: [{ id: 'Z', number: 1, status: 'triggered', title: 'shared', service: 'S', createdAt: '2026-12-03T11:00:00Z' }] },
    oncall: { at: NOW - 10_000, value: [{ name: 'Shared sched', start: null, level: 1, end: null }] },
    userId: 'PJ0F8WD',
  })
  await start($, clock)
  expect(w.calls).toEqual([])
  expect(toasts).toEqual([])

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /Shared/)).toBe('Shared sched')
  expect(await text(ui, /triggered/)).toBe('● 1 triggered')
  await ui.unmount()

  await clock.advance(90_000) // now the shared copy is stale: fetch
  expect(w.calls.map(c => c.tool)).toEqual(['list_incidents'])
})

test('the user id is cached, and the server option names the server', async ($, on) => {
  const w = world({ oncalls: [SHIFT] })
  const { clock } = setup(on, w)
  await start($, clock)
  expect(w.calls.map(c => c.tool).sort()).toEqual(['get_user_data', 'list_incidents', 'list_oncalls'])
  expect(w.calls.every(c => c.server === 'pagerduty')).toBe(true)
  expect(w.calls.find(c => c.tool === 'list_oncalls')?.args).toEqual({
    user_ids: ['PJ0F8WD'],
    since: '2026-12-03T12:00:00Z',
    until: '2027-01-02T12:00:00Z',
  })
  expect(w.calls.find(c => c.tool === 'list_incidents')?.args).toEqual({
    request_scope: 'assigned',
    statuses: ['triggered', 'acknowledged'],
  })

  await clock.advance(600_000)
  expect(w.calls.filter(c => c.tool === 'get_user_data').length).toBe(1)
})

test('the server option is used', { options: { server: 'pd-prod' } }, async ($, on) => {
  const w = world({ oncalls: [SHIFT] })
  const { clock } = setup(on, w)
  await start($, clock)
  expect(w.calls.length).toBe(3)
  expect(w.calls.every(c => c.server === 'pd-prod')).toBe(true)
})

test('an MCP failure keeps the old data and shows the error in the pane', async ($, on) => {
  const w = world({ oncalls: [SHIFT], incidents: [inc('A', 'triggered')] })
  const { clock } = setup(on, w)
  await start($, clock)

  w.fail = 'server not connected'
  await clock.advance(600_000)

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(band, /triggered/)).toBe('● 1 triggered')
  expect(await text(band, /Linux/)).toBeDefined()
  await band.unmount()

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(pane, /^Incidents: /)).toContain('server not connected')
  expect(await text(pane, /^On-call: /)).toContain('server not connected')
  expect(await pane.find({ type: 'Link', text: /title A/ })).toBeDefined()
  await pane.unmount()
})

test('a failure with no data hides the band, and bad JSON is an error too', async ($, on) => {
  const w = world({ raw: 'not json' })
  const { clock } = setup(on, w)
  on('ui.render', ($: any, e: any) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  await start($, clock)

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect((await band.find({ type: 'Text' }))?.text).toBe('engine')
  await band.unmount()

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(pane, /^Incidents: /)).toContain('bad JSON')
  await pane.unmount()
})

test('the pane lists incidents and Investigate submits a prompt', async ($, on) => {
  const w = world({
    oncalls: [SHIFT],
    incidents: [inc('Q2N1PAC94YURAI', 'triggered', { incident_number: 325038, priority: { summary: 'P1' } })],
  })
  const { clock, prompts } = setup(on, w)
  await start($, clock)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(ui, /^Triggered/)).toBe('Triggered')
  expect(await text(ui, /^P1$/)).toBe('P1')
  expect(await text(ui, /^Data Serving Team$/)).toBe('Data Serving Team')
  expect(await text(ui, /^60m$|^1h$/)).toBeDefined()
  const link = await ui.find({ type: 'Link', text: /title Q2N/ })
  expect(link?.props.href).toBe('https://app.pagerduty.com/incidents/Q2N1PAC94YURAI')
  expect(await text(ui, /^On call: Linux Agent Team On-call · L2 · 4d left, ends /)).toBeDefined()

  await ui.press({ key: 'investigate:Q2N1PAC94YURAI' })
  await clock.settle()
  expect(prompts.length).toBe(1)
  expect(prompts[0]).toContain('Q2N1PAC94YURAI')
  expect(prompts[0]).toContain('title Q2N1PAC94YURAI')
  expect(prompts[0]).toContain('Data Serving Team')
  await ui.unmount()
})

const run = ($: any, args: string) =>
  $.command.run({ command: 'oncall', args, origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })

test('/oncall investigate <number> submits the same prompt as the button', async ($, on) => {
  const w = world({ incidents: [inc('QID1', 'triggered', { incident_number: 325038 })] })
  const { clock, prompts } = setup(on, w)
  await start($, clock)

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'investigate:QID1' })
  await clock.settle()
  await ui.unmount()

  expect((await run($, 'investigate #325038')).text).toBe('Asked Claude to investigate #325038.')
  await clock.settle()
  expect(prompts.length).toBe(2)
  expect(prompts[1]).toBe(prompts[0])
})

test('/oncall investigate with an unknown number replies and submits nothing; plain /oncall opens the pane', async ($, on) => {
  const { clock, prompts } = setup(on, world({ incidents: [inc('QID1', 'triggered', { incident_number: 325038 })] }))
  await start($, clock)

  expect((await run($, 'investigate 999')).text).toBe('No assigned incident #999.')
  expect((await run($, 'investigate')).text).toBe('No assigned incident #?.')
  expect(prompts).toEqual([])
  expect((await run($, '')).text).toBe('On-call pane opened.')
})

const ending = { ...SHIFT, escalation_level: 1, end: '2026-12-03T12:02:00Z' }
const ocCalls = (w: World) => w.calls.filter(c => c.tool === 'list_oncalls').length

test('an ended shift clears the footer, band and pane, and refetches on-call once', async ($, on) => {
  const w = world({ oncalls: [ending], incidents: [inc('A', 'acknowledged')] })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  expect(statuses.at(-1)).toContain('Linux')
  expect(ocCalls(w)).toBe(1)

  w.oncalls = [] // PagerDuty: shift over
  await clock.advance(90_000) // still inside the shift
  expect(ocCalls(w)).toBe(1)
  await clock.advance(90_000) // at is now past the end
  expect(ocCalls(w)).toBe(2)
  expect(statuses.at(-1)).toBe('🚨 0 triggered  1 acked')
  await clock.advance(90_000)
  expect(ocCalls(w)).toBe(2)

  const band = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(band, /left$/)).toBeUndefined()
  await band.unmount()
  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(pane, /^Not on call/)).toBe('Not on call.')
  await pane.unmount()
})

test('an upcoming shift shows as soon as it starts, with no fetch in between', async ($, on) => {
  const next = { ...SHIFT, escalation_level: 1, schedule: { summary: 'Next' }, start: ending.end, end: '2026-12-10T18:00:00Z' }
  const w = world({ oncalls: [ending, next] })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  expect(statuses.at(-1)).toContain('Linux')
  expect(ocCalls(w)).toBe(1)
  await clock.advance(180_000)
  expect(statuses.at(-1)).toContain('Next')
  expect(ocCalls(w)).toBe(1)
})

test('a gap before the next shift is not on call, and does not refetch', async ($, on) => {
  const next = { ...SHIFT, escalation_level: 1, schedule: { summary: 'Next' }, start: '2026-12-03T12:10:00Z', end: '2026-12-10T18:00:00Z' }
  const w = world({ oncalls: [ending, next] })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  await clock.advance(180_000)
  expect(statuses.at(-1)).toBeUndefined()
  expect(ocCalls(w)).toBe(2)
  await clock.advance(450_000)
  expect(statuses.at(-1)).toContain('Next')
})

test('an old-shape cached oncall entry is stale', async ($, on) => {
  const w = world({ oncalls: [SHIFT] })
  const { clock, statuses } = setup(on, w, {
    oncall: { at: NOW - 10_000, value: { name: 'Old', start: '2026-11-30T18:00:00Z', level: 1, end: '2026-12-07T18:00:00Z' } },
    userId: 'PJ0F8WD',
  })
  await start($, clock)
  expect(ocCalls(w)).toBe(1)
  expect(statuses.at(-1)).toContain('Linux')
})

test('an ended shift is dropped even when the refetch fails, without looping', async ($, on) => {
  const w = world({ oncalls: [ending] })
  const { clock, statuses } = setup(on, w)
  await start($, clock)
  w.fail = 'down'
  await clock.advance(180_000)
  await clock.advance(90_000)
  expect(statuses.at(-1)).toBeUndefined()
  expect(w.calls.filter(c => c.tool === 'list_oncalls' && c.args).length).toBeLessThanOrEqual(3)
})

test('a cached oncall entry whose shift has ended is not reused', async ($, on) => {
  const w = world({ oncalls: [] })
  const { clock, statuses } = setup(on, w, {
    oncall: { at: NOW - 10_000, value: [{ name: 'Gone', start: '2026-11-30T18:00:00Z', level: 1, end: '2026-12-03T11:59:00Z' }] },
    userId: 'PJ0F8WD',
  })
  await start($, clock)
  expect(ocCalls(w)).toBe(1)
  expect(statuses.at(-1)).toBeUndefined()
})
