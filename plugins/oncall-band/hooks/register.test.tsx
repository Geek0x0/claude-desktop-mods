import { expect, mock, test } from 'claude-code/testing'

const NOW = Date.parse('2026-12-03T12:00:00Z')

const PANE = {
  plugin: 'oncall-band',
  component: 'Pane',
  requestId: 'oncall-band',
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
  plugin: 'oncall-band',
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

  return { clock, toasts, prompts }
}

const world = (extra: Partial<World> = {}): World => ({ oncalls: [], incidents: [], calls: [], ...extra })
const start = ($: any, clock: any) =>
  $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true }).then(() => clock.settle())

test('on call: the band shows schedule, level, end and counts on every surface', async ($, on) => {
  const w = world({ oncalls: [SHIFT], incidents: [inc('A', 'triggered'), inc('B', 'acknowledged'), inc('C', 'triggered')] })
  const { clock } = setup(on, w)
  await start($, clock)

  for (const surface of surfaces) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await text(ui, /^On call/)).toMatch(/^On call · Linux Agent Team On-call · L2 · until \w{3} \d+ \d\d:\d\d$/)
    expect(await text(ui, /triggered/)).toBe('2 triggered')
    expect((await ui.find({ type: 'Text', text: /triggered/ }))?.props.color).toBe('error')
    expect(await text(ui, /acknowledged/)).toBe('1 acknowledged')
    await ui.unmount()
  }
})

test('level 1 is not shown, and the live entry wins over an expired one', async ($, on) => {
  const w = world({
    oncalls: [{ ...SHIFT, escalation_level: 1 }, { ...SHIFT, end: '2026-12-01T00:00:00Z' }],
    incidents: [inc('A', 'acknowledged')],
  })
  const { clock } = setup(on, w)
  await start($, clock)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /^On call/)).toMatch(/^On call · Linux Agent Team On-call · until /)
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
  expect(await text(ui, /^On call/)).toBeUndefined()
  expect(await text(ui, /triggered/)).toBe('1 triggered')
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
    oncall: { at: NOW - 10_000, value: { name: 'Shared sched', level: 1, end: null } },
    userId: 'PJ0F8WD',
  })
  await start($, clock)
  expect(w.calls).toEqual([])
  expect(toasts).toEqual([])

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await text(ui, /^On call/)).toBe('On call · Shared sched')
  expect(await text(ui, /triggered/)).toBe('1 triggered')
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
  expect(w.calls.find(c => c.tool === 'list_oncalls')?.args).toEqual({ user_ids: ['PJ0F8WD'] })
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
  expect(await text(band, /triggered/)).toBe('1 triggered')
  expect(await text(band, /^On call/)).toBeDefined()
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
  expect(await text(ui, /^On call: Linux Agent Team On-call · L2/)).toBeDefined()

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
