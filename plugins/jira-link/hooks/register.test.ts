import { expect, mock, test } from 'claude-code/testing'

type World = {
  calls: { server: string; tool: string; args: any }[]
  nodes: Record<string, any>
  fail?: string
  badKeys?: string[]
}
const world = (): World => ({ calls: [], nodes: {} })
const node = (key: string, summary: string, status: string, category: string) => ({
  key,
  fields: { summary, status: { name: status, statusCategory: { key: category } } },
  webUrl: `https://acme.atlassian.net/browse/${key}`,
})
const mcp = (on: any, w: World) =>
  on('mcp.call', (_: any, e: any) => {
    w.calls.push(e)
    if (w.fail) return { deny: w.fail }
    const body =
      e.tool === 'getAccessibleAtlassianResources'
        ? { data: { resources: [{ cloudId: 'abc-123', url: 'https://acme.atlassian.net' }] } }
        : { issues: { nodes: (e.args.jql.match(/[A-Z]+-\d+/g) ?? []).map((k: string) => w.nodes[k]).filter(Boolean) } }
    if (w.badKeys?.some(k => e.args.jql?.includes(k)) && e.tool !== 'getAccessibleAtlassianResources')
      return { value: { isError: true, content: [{ type: 'text', text: 'unknown key' }] } }

    return { value: { isError: false, content: [{ type: 'text', text: JSON.stringify(body) }] } }
  })

const start = async ($: any, on: any, w: World = world()) => {
  mock.store(on, {})
  const clock = mock.clock(on, { now: 0 })
  mcp(on, w)
  const seen: { toast: unknown[] } = { toast: [] }
  on('command.register', () => ({ value: { command: 'jira' } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('ui.toast', (_: any, e: any) => (seen.toast.push(e.text), { value: undefined }))
  const pane = { isPlaced: true }
  const env = { base: undefined as string | undefined }
  on('env.get', (_: any, e: any) => ({ value: e.name === 'JIRA_BASE_URL' ? env.base : undefined }))
  on('ui.open', () => ({
    value: pane.isPlaced ? { isPlaced: true } : { isPlaced: false, reason: 'no surface' },
  }))
  on('prompt.submit', (_: any, e: any) => ({ text: e.text }))
  await $.session.start({ cwd: '/', surface: 'terminal', isInteractive: true })

  return {
    w,
    clock,
    seen,
    pane,
    env,
    jira: async (args: string): Promise<string | undefined> =>
      (
        await $.command.run({
          command: 'jira',
          args,
          origin: { kind: 'composer' },
          presentation: { isFullscreen: false, columns: 80 },
        })
      ).text,
    say: (text: string, command?: unknown) =>
      $.prompt.submit({ text, command, wait: false, origin: { kind: 'composer' } }),
  }
}

test('/jira link, show, unlink, clear', async ($, on) => {
  const { jira } = await start($, on)

  expect(await jira('')).toBe('No Jira tickets linked.')
  expect(await jira('link ff-1')).toBe('Linked FF-1.')
  expect(await jira('FF-2')).toBe('Linked FF-2.')
  expect(await jira('link https://x.atlassian.net/browse/ab-3?x=1')).toBe('Linked AB-3.')
  expect(await jira('link https://x.atlassian.net/board?selectedIssue=CD-4')).toBe('Linked CD-4.')
  expect(await jira('link FF-1')).toBe('FF-1 is already linked.')
  expect(await jira('link nope')).toMatch(/^Usage/)
  expect(await jira('nope')).toMatch(/^Usage/)
  expect(await jira('')).toBe('FF-1\nFF-2\nAB-3\nCD-4')

  expect(await jira('unlink ff-2')).toBe('Unlinked FF-2.')
  expect(await jira('unlink FF-2')).toBe('FF-2 is not linked.')
  expect(await jira('')).toBe('FF-1\nAB-3\nCD-4')

  expect(await jira('clear')).toBe('Jira links cleared.')
  expect(await jira('')).toBe('No Jira tickets linked.')
})

test('prompts auto-link every new key and URL, with one toast', async ($, on) => {
  const { jira, say, seen } = await start($, on)

  await say('UTF-8 and SHA-256 only')
  expect(await jira('')).toBe('No Jira tickets linked.')
  expect(seen.toast).toEqual([])

  await say('regex [A-Z][A-Z0-9]+-\\d+ and A-Z0-9, Z0-9, FF-01, `ABC-12`')
  await say('```\nlog ABC-13\n```')
  expect(await jira('')).toBe('No Jira tickets linked.')
  expect(seen.toast).toEqual([])

  await say('look at FF-123 and https://x.atlassian.net/browse/OPS-9')
  expect(await jira('')).toBe('FF-123\nOPS-9')
  expect(seen.toast).toHaveLength(1)
  await jira('clear')
  seen.toast.length = 0

  await say('see FF-1, OPS-9 and https://x.atlassian.net/browse/ab-3')
  expect(await jira('')).toBe('FF-1\nOPS-9\nAB-3')
  expect(seen.toast).toEqual(['Linked FF-1, OPS-9, AB-3 (auto). /jira show to list'])

  await say('again FF-1 and new FF-2')
  expect(seen.toast.at(-1)).toBe('Linked FF-2 (auto). /jira show to list')

  await say('only FF-1 again')
  expect(seen.toast).toHaveLength(2)

  await say('slash FF-77', { name: 'jira', args: 'FF-77' })
  expect(await jira('')).toBe('FF-1\nOPS-9\nAB-3\nFF-2')
})

test('/jira show opens the pane, or falls back to text', async ($, on) => {
  const { jira, pane } = await start($, on)
  await jira('link FF-1')

  expect(await jira('show')).toBe('Jira 面板已打开')
  expect(await jira('')).toBe('FF-1')

  pane.isPlaced = false
  expect(await jira('show')).toBe('FF-1')
})

const PANE = {
  plugin: 'jira-link',
  component: 'Pane',
  requestId: 'jira-link',
  props: {
    title: 'Jira Tickets',
    isFocused: false,
    bodyColumns: 40,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

test('the pane lists the tickets, or says none are linked', async ($, on) => {
  const { jira } = await start($, on)
  const mount = () => $.ui.mount({ ...PANE, surface: 'desktop' })

  let ui = await mount()
  expect(await ui.find({ type: 'Text', text: /还没有关联 Ticket/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /JIRA_BASE_URL/ })).toBeTruthy()
  await ui.unmount()

  await jira('link FF-1')
  ui = await mount()
  expect(await ui.find({ type: 'Button', key: 'clear' })).toBeUndefined()
  expect(await ui.find({ type: 'Button', key: 'unlink-FF-1' })).toBeTruthy()
  await ui.unmount()

  await jira('link FF-2')
  ui = await mount()
  expect(await ui.find({ type: 'Text', text: /FF-1/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /FF-2/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /2 个 Ticket/ })).toBeTruthy()
  expect(await ui.find({ type: 'Button', key: 'clear' })).toBeTruthy()
  await ui.unmount()
})

test('with JIRA_BASE_URL the keys link to the ticket, else a hint shows', async ($, on) => {
  const { jira, env } = await start($, on)
  env.base = 'https://jira.example.com//'
  await jira('link FF-1')
  const mount = () => $.ui.mount({ ...PANE, surface: 'desktop' })

  let ui = await mount()
  expect((await ui.find({ type: 'Link' }))?.props.href).toBe('https://jira.example.com/browse/FF-1')
  expect(await ui.find({ type: 'Text', text: /JIRA_BASE_URL/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /↗/ })).toBeTruthy()
  await ui.unmount()

  env.base = 'ftp://nope'
  ui = await mount()
  expect(await ui.find({ type: 'Link' })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /↗/ })).toBeUndefined()
  expect(await ui.find({ type: 'Text', text: /JIRA_BASE_URL/ })).toBeTruthy()
  await ui.unmount()
})

const mount = ($: any) => $.ui.mount({ ...PANE, surface: 'desktop' })
const searches = (w: World) => w.calls.filter(c => c.tool === 'searchJiraIssuesUsingJql')

test('details are fetched on add with one JQL, cloudId looked up once and cached', async ($, on) => {
  const w = world()
  w.nodes = { 'FF-1': node('FF-1', 'Fix login', 'Ready for Test', 'indeterminate'), 'AB-2': node('AB-2', 'Docs', 'Done', 'done') }
  const { jira, clock } = await start($, on, w)

  await jira('link FF-1')
  await clock.settle()
  await jira('link ab-2')
  await clock.settle()

  expect(w.calls.filter(c => c.tool === 'getAccessibleAtlassianResources')).toHaveLength(1)
  expect(w.calls.every(c => c.server === 'claude.ai Atlassian MCP')).toBe(true)
  expect(searches(w).map(c => c.args)).toEqual([
    { cloudId: 'abc-123', jql: 'key in (FF-1)', fields: ['summary', 'status'], maxResults: 50 },
    { cloudId: 'abc-123', jql: 'key in (FF-1, AB-2)', fields: ['summary', 'status'], maxResults: 50 },
  ])

  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: /Fix login/ })).toBeTruthy()
  expect((await ui.find({ type: 'Text', text: /Ready for Test/ }))?.props.color).toBe('suggestion')
  expect((await ui.find({ type: 'Text', text: /^Done$/ }))?.props.color).toBe('success')
  expect((await ui.find({ type: 'Link' }))?.props.href).toBe('https://acme.atlassian.net/browse/AB-2')
  expect(await ui.find({ type: 'Text', text: /JIRA_BASE_URL/ })).toBeUndefined()
  await ui.unmount()
})

test('cloudId is the JIRA_BASE_URL hostname when set', async ($, on) => {
  const w = world()
  const { jira, clock, env } = await start($, on, w)
  env.base = 'https://acme.atlassian.net/'
  await jira('link FF-1')
  await clock.settle()

  expect(w.calls.map(c => c.tool)).toEqual(['searchJiraIssuesUsingJql'])
  expect(w.calls[0]!.args.cloudId).toBe('acme.atlassian.net')
})

test('no keys, no call; /jira show and the 5 minute timer refresh', async ($, on) => {
  const w = world()
  w.nodes = { 'FF-1': node('FF-1', 'Fix login', 'To Do', 'new') }
  const { jira, clock } = await start($, on, w)

  await jira('show')
  await clock.advance(300_000)
  expect(w.calls).toHaveLength(0)

  await jira('link FF-1')
  await clock.settle()
  const n = w.calls.length
  await jira('show')
  await clock.settle()
  expect(w.calls.length).toBe(n + 1)
  await clock.advance(300_000)
  expect(w.calls.length).toBe(n + 2)
})

test('auto-link refreshes too', async ($, on) => {
  const w = world()
  const { say, clock } = await start($, on, w)
  await say('look at FF-9')
  await clock.settle()
  expect(searches(w)).toHaveLength(1)
})

test('a key the server did not return shows 未找到; a bad key does not hide the rest', async ($, on) => {
  const w = world()
  w.nodes = { 'FF-1': node('FF-1', 'Fix login', 'To Do', 'new') }
  w.badKeys = ['ZZ-9']
  const { jira, clock } = await start($, on, w)
  await jira('link FF-1')
  await jira('link FF-2')
  await jira('link ZZ-9')
  await clock.settle()

  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: /Fix login/ })).toBeTruthy()
  expect((await ui.find({ type: 'Text', text: /^To Do$/ }))?.props.color).toBe('subtle')
  expect(await ui.find({ type: 'Text', text: /未找到/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /获取失败/ })).toBeUndefined()
  await ui.unmount()
})

test('a failed fetch keeps the old details and shows one error line', async ($, on) => {
  const w = world()
  w.nodes = { 'FF-1': node('FF-1', 'Fix login', 'To Do', 'new') }
  const { jira, clock } = await start($, on, w)
  await jira('link FF-1')
  await clock.settle()

  w.fail = 'server not connected'
  await clock.advance(300_000)
  const ui = await mount($)
  expect(await ui.find({ type: 'Text', text: /Fix login/ })).toBeTruthy()
  expect(await ui.find({ type: 'Text', text: /获取失败.*server not connected/ })).toBeTruthy()
  await ui.unmount()

  w.fail = undefined
  await clock.advance(300_000)
  const again = await mount($)
  expect(await again.find({ type: 'Text', text: /获取失败/ })).toBeUndefined()
  await again.unmount()
})

test('the server option names the server', { options: { server: 'atl-prod' } }, async ($, on) => {
  const w = world()
  const { jira, clock } = await start($, on, w)
  await jira('link FF-1')
  await clock.settle()
  expect(w.calls.length).toBeGreaterThan(0)
  expect(w.calls.every(c => c.server === 'atl-prod')).toBe(true)
})
