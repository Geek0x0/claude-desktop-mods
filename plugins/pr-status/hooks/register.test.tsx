import { expect, test } from 'claude-code/testing'

import { countChecks } from './register'

const PANE = {
  plugin: 'pr-status',
  component: 'Pane',
  requestId: 'pr-status',
  props: {
    title: 'PR status',
    isFocused: false,
    bodyColumns: 80,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const URL = 'https://github.com/acme/app/pull/7'
const ok = (stdout: string) => ({
  value: { exitCode: 0, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
})
let fetches = 0
const surfaces = ['terminal', 'desktop', 'vscode', 'mobile'] as const

let cur = ''

function stub(on: any, gh: (argv: readonly string[]) => string, out = `see ${URL}/files#x and ${URL}`) {
  on('command.register', () => ({ value: { command: 'pr-status' } }))
  on('ui.open', () => ({ value: { isPlaced: true } }))
  on('session.start', (_: any, e: any) => ({ cwd: e.cwd }))
  on('clock.now', () => ({ value: 1_700_000_000_000 }))
  on('clock.every', () => ({ value: {} }))
  on('process.run', (_: any, e: any) => ok(gh(e.argv)))
  cur = out
  on('tool.call', () => ({ result: { stdout: cur } }))
}

test('a URL in a Bash result adds one PR, deduped, and the pane shows it', async ($, on) => {
  stub(on, argv => {
    if (argv.includes(URL)) fetches++

    return argv.includes(URL)
      ? JSON.stringify({
          number: 7,
          title: 'Fix it',
          state: 'OPEN',
          isDraft: true,
          mergeable: 'CONFLICTING',
          mergeStateStatus: 'DIRTY',
          reviewDecision: 'APPROVED',
          statusCheckRollup: [
            { status: 'COMPLETED', conclusion: 'SUCCESS' },
            { status: 'COMPLETED', conclusion: 'FAILURE' },
            { status: 'IN_PROGRESS', conclusion: null },
            { state: 'PENDING' },
          ],
        })
      : '{}'
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create' })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create' })

  expect(fetches).toBe(1) // two calls, two URL forms, one PR

  for (const surface of surfaces) {
    const ui = await $.ui.mount({ ...PANE, surface })
    expect(await text(ui, /Fix it/)).toBe('Fix it')
    expect(await ui.find({ type: 'Link', text: /#7/ })).toBeDefined()
    expect(await text(ui, /Draft/)).toBe('Draft \u00b7 conflicts')
    expect(await text(ui, /Approved/)).toBe('Approved')
    expect(await text(ui, /successful/)).toBe('1 successful')
    expect(await text(ui, /skipped/)).toBeUndefined()
    expect(await text(ui, /in progress/)).toBe('1 in progress')
    expect(await text(ui, /pending/)).toBe('1 pending')
    expect(await text(ui, /failing/)).toBe('1 failing')
    expect(await ui.find({ type: 'Text', text: /No pull requests/ })).toBeUndefined()
    await ui.unmount()
  }
})

test('malformed gh output shows an error', async ($, on) => {
  stub(on, () => 'not json')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...PANE, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /Couldn't load this PR/ }))?.text).toContain('fetch failed')
  await ui.unmount()
})

test('the empty pane says there are no pull requests yet', async ($, on) => {
  stub(on, () => '{}', 'nothing here')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(ui, /No pull requests yet\./)).toBe('No pull requests yet.')
  await ui.unmount()
})

test('only a PR-creating call is recorded, and only from its result', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), URL)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr view 7' })
  await $.tool.call({ tool: 'Bash', command: 'gh pr list' })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(ui, /No pull requests yet\./)).toBe('No pull requests yet.')
  await ui.unmount()
})

test('a URL only in the input of gh pr create records nothing', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), 'created')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: `gh pr create --body ${URL}` })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await text(ui, /No pull requests yet\./)).toBe('No pull requests yet.')
  await ui.unmount()
})

test('a create-PR MCP tool result records the PR', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), URL)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await ($ as any).tool.call({ tool: 'mcp__github__create_pull_request', title: 't' })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Link', text: /#7/ })).toBeDefined()
  await ui.unmount()
})

const hasPr = async ($: any) => {
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  const found = (await ui.find({ type: 'Link', text: /#7/ })) !== undefined
  await ui.unmount()

  return found
}

test('ccd_pr__bind_pr input URL is recorded', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), '')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await ($ as any).tool.call({ tool: 'mcp__ccd_pr__bind_pr', url: URL })
  expect(await hasPr($)).toBe(true)
})

test('ccd_pr__get_status result URL is recorded', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), URL)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await ($ as any).tool.call({ tool: 'mcp__ccd_pr__get_status' })
  expect(await hasPr($)).toBe(true)
})

const PIPED = 'gh pr create --repo acme/app --base main --head feat/x --title t 2>&1 | tail -1'

test('an empty gh pr create result falls back to gh pr view by --head', async ($, on) => {
  const calls: string[][] = []
  stub(on, argv => {
    calls.push([...argv])

    return argv.includes('--json') && argv[argv.length - 1] === 'url' ? JSON.stringify({ url: URL }) : '{}'
  }, '')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: PIPED })
  expect(calls[0]).toEqual(['gh', 'pr', 'view', 'feat/x', '--repo', 'acme/app', '--json', 'url'])
  expect(await hasPr($)).toBe(true)
})

test('an empty gh pr create result without --head records nothing', async ($, on) => {
  let n = 0
  stub(on, () => (n++, JSON.stringify({ url: URL })), '')
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill | tail -1' })
  expect(n).toBe(0)
  expect(await hasPr($)).toBe(false)
})

test('the widget placement renders one glance line', async ($, on) => {
  stub(on, () => JSON.stringify({ state: 'OPEN', statusCheckRollup: [{ status: 'COMPLETED', conclusion: 'FAILURE' }] }), URL)
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, placement: 'widget' } })
  expect(await text(ui, /^PRs:/)).toBe('PRs: 1 open, 1 failing CI')
  await ui.unmount()
})

const BAND = {
  plugin: 'pr-status',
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

const gh = (state: string, ci: string, extra = {}) =>
  JSON.stringify({
    state,
    mergeStateStatus: 'BLOCKED',
    headRefName: 'feat/x',
    additions: 248,
    deletions: 31,
    statusCheckRollup: [{ status: 'COMPLETED', conclusion: ci }],
    ...extra,
  })
const U = (n: number) => `https://github.com/a/r/pull/${n}`
const text = async (ui: any, re: RegExp) => (await ui.find({ type: 'Text', text: re }))?.text

test('the band shows #N, branch, +a, -d and CI on every surface', async ($, on) => {
  stub(on, () => gh('OPEN', 'FAILURE'), U(5))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  for (const surface of surfaces) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect(await ui.find({ type: 'Link', text: /#5/ })).toBeDefined()
    expect(await text(ui, /feat\/x/)).toBe('feat/x')
    expect(await text(ui, /\+248/)).toBe('+248')
    expect(await text(ui, /31/)).toBe('\u221231')
    expect(await text(ui, /Open/)).toBe('Open · blocked')
    expect(await text(ui, /^CI$/)).toBe('CI')
    await ui.unmount()
  }
})

const nums = async (ui: any) =>
  (await ui.findAll({ type: 'Text', text: /^\d+$/ })).map((x: any) => x.text)
const many = (n: number) => Array.from({ length: n }, (_, i) => U(i + 1)).join(' ')
const links = async (ui: any) =>
  (await ui.findAll({ type: 'Link' })).map((l: any) => l.text)

test('two PRs render two bars, open ones first', async ($, on) => {
  stub(on, a => (a.includes(U(1)) ? gh('MERGED', 'SUCCESS') : gh('OPEN', 'SUCCESS')), many(2))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await links(ui)).toEqual(['#2', '#1'])
  expect(await ui.find({ key: 'more' })).toBeUndefined()
  await ui.unmount()
})

test('6 PRs: +3 expands in place to all six, Less collapses back', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), many(6))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await links(ui)).toEqual(['#1', '#2', '#3'])
  expect((await ui.find({ key: 'more' }))?.props.label).toBe('+3')
  await ui.press({ key: 'more' })
  await ui.redraw()
  expect(await links(ui)).toEqual(['#1', '#2', '#3', '#4', '#5', '#6'])
  expect((await ui.find({ key: 'less' }))?.props.label).toBe('Less')
  expect(await ui.find({ key: 'more' })).toBeUndefined()
  await ui.press({ key: 'less' })
  await ui.redraw()
  expect(await links(ui)).toEqual(['#1', '#2', '#3'])
  expect((await ui.find({ key: 'more' }))?.props.label).toBe('+3')
  await ui.unmount()
})

test('pressing x hides a PR from the band only, and the next one moves up', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), many(4))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect(await links(ui)).toEqual(['#1', '#2', '#3'])
  await ui.press({ key: 'hide:a/r#1' })
  await ui.redraw()
  expect(await links(ui)).toEqual(['#2', '#3', '#4'])
  expect(await ui.find({ key: 'more' })).toBeUndefined()
  await ui.unmount()

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await pane.findAll({ type: 'Link' })).length).toBe(4)
  await pane.unmount()
})

test('the pane lets a hidden PR back into the band', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), many(2))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  await ui.press({ key: 'hide:a/r#1' })
  await ui.redraw()
  expect(await links(ui)).toEqual(['#2'])

  const pane = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect((await pane.findAll({ type: 'Text', text: 'Hidden from band' })).length).toBe(1)
  expect((await pane.findAll({ key: 'show:a/r#1' })).length).toBe(1)
  expect(await pane.find({ key: 'show:a/r#2' })).toBeUndefined()
  await pane.press({ key: 'show:a/r#1' })
  await pane.unmount()

  await ui.redraw()
  expect(await links(ui)).toEqual(['#1', '#2'])
  await ui.unmount()
})

test('the band falls through when every PR is hidden', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), U(1))
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  await ui.press({ key: 'hide:a/r#1' })
  await ui.redraw()
  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('the band falls through with no PRs', async ($, on) => {
  on('ui.render', ($, e) => {
    const { Text } = $.ui.resolve(e)

    return <Text>engine</Text>
  })
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })

  expect((await ui.find({ type: 'Text' }))?.text).toBe('engine')
  await ui.unmount()
})

test('the band drops columns as it narrows', async ($, on) => {
  stub(on, () => gh('OPEN', 'SUCCESS'), U(5))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  // [columns, repo, branch, diff]
  const tiers = [[100, true, true, true], [85, false, true, true], [70, false, false, true], [50, false, false, false]] as const
  for (const [bodyColumns, repo, branch, diff] of tiers) {
    const ui = await $.ui.mount({ ...BAND, surface: 'terminal', props: { ...BAND.props, bodyColumns } })
    expect(await ui.find({ type: 'Link', text: /#5/ })).toBeDefined()
    expect((await text(ui, /^r$/)) !== undefined).toBe(repo)
    expect((await text(ui, /feat\/x/)) !== undefined).toBe(branch)
    expect((await text(ui, /\+248/)) !== undefined).toBe(diff)
    expect(await text(ui, /Open/)).toBe('Open · blocked')
    expect(await text(ui, /^CI$/)).toBe('CI')
    await ui.unmount()
  }
})

test('each bar shows a plain CI text and no CI button', async ($, on) => {
  stub(on, () => gh('OPEN', 'FAILURE'), many(2))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  for (const surface of surfaces) {
    const ui = await $.ui.mount({ ...BAND, surface })
    expect((await ui.findAll({ type: 'Text', text: /CI/ })).map((t: any) => t.text)).toEqual(['CI', 'CI'])
    expect(await nums(ui)).toEqual(['0', '0', '1', '0', '0', '1'])
    expect(await ui.find({ key: 'ci:a/r#1' })).toBeUndefined()
    expect(await ui.find({ key: 'ci:a/r#2' })).toBeUndefined()
    await ui.unmount()
  }
})

test('a bar shows running+pending, success and failing counts, zeros included', async ($, on) => {
  const ok = { status: 'COMPLETED', conclusion: 'SUCCESS' }
  stub(
    on,
    () =>
      gh('OPEN', 'SUCCESS', {
        statusCheckRollup: [ok, ok, { status: 'IN_PROGRESS', conclusion: null }, { status: 'QUEUED', conclusion: null }],
      }),
    U(1),
  )
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' })
  expect(await nums(ui)).toEqual(['2', '2', '0'])
  expect((await ui.findAll({ type: 'Text', text: /⬤/ })).length).toBe(3)
  await ui.unmount()
})

test('the right-side columns have equal widths across bars', async ($, on) => {
  const run = (n: number, conclusion: string) =>
    Array.from({ length: n }, () => ({ status: 'COMPLETED', conclusion }))
  stub(
    on,
    a =>
      a.includes(U(1))
        ? gh('OPEN', 'SUCCESS', { additions: 110, deletions: 3, statusCheckRollup: run(3, 'SUCCESS') })
        : gh('OPEN', 'SUCCESS', { additions: 93, deletions: 9, statusCheckRollup: [...run(27, 'SUCCESS'), ...run(12, 'FAILURE')] }),
    many(2),
  )
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.tool.call({ tool: 'Bash', command: 'gh pr create --fill' })

  for (const surface of surfaces) {
    const ui = await $.ui.mount({ ...BAND, surface })
    const cells = (await ui.findAll({ type: 'Box' })).filter((b: any) => b.props.justifyContent?.startsWith('flex') && typeof b.props.width === 'number')
    const widths = cells.map((b: any) => b.props.width)
    expect(widths.length).toBe(14) // 7 per bar: adds, dels, state, 3 counts, control cell
    expect(widths.slice(0, 7)).toEqual(widths.slice(7))
    expect(widths.slice(0, 3)).toEqual([4, 2, 'Open · blocked'.length])
    expect(widths.slice(3, 6)).toEqual([1, 2, 2]) // digits of 0, 27, 12
    expect(widths[6]).toBe(0) // no control with 2 PRs
    await ui.unmount()
  }
})

test('countChecks sorts every kind of check into its bucket', async () => {
  const run = (status: string, conclusion: string | null) => ({ status, conclusion })
  const rollup = [
    run('COMPLETED', 'SUCCESS'),
    run('COMPLETED', 'NEUTRAL'),
    { state: 'SUCCESS' },
    run('COMPLETED', 'SKIPPED'),
    run('COMPLETED', 'FAILURE'),
    run('COMPLETED', 'ERROR'),
    run('COMPLETED', 'CANCELLED'),
    run('COMPLETED', 'TIMED_OUT'),
    run('COMPLETED', 'ACTION_REQUIRED'),
    run('COMPLETED', 'STARTUP_FAILURE'),
    run('COMPLETED', 'STALE'),
    { state: 'FAILURE' },
    { state: 'ERROR' },
    run('IN_PROGRESS', null),
    run('QUEUED', null),
    run('PENDING', null),
    run('WAITING', null),
    run('REQUESTED', null),
    { state: 'PENDING' },
    { state: 'EXPECTED' },
  ]

  expect(countChecks(rollup)).toEqual({ success: 3, skipped: 1, running: 1, pending: 6, failing: 9 })
  expect(countChecks(null)).toEqual({ success: 0, skipped: 0, running: 0, pending: 0, failing: 0 })
})
