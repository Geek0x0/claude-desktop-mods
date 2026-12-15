import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import type { Bars } from '../types'
import { bandAlt, bandSvgParts, formatCost, MIN_BAND_W } from './band'
import { cardAlt, cardSvg, type CardData } from './card'
import { NEW_PET } from './pet'

const bandSvg = (...args: Parameters<typeof bandSvgParts>) => {
  const { gauges, clawd } = bandSvgParts(...args)
  return gauges + clawd
}

const EN = { options: { language: 'en' } }
const BARS = {
  from: null,
  to: {
    contextPercent: 20,
    contextTokens: 40000,
    contextWindow: 200000,
    session: { percent: 30 },
    weekly: { percent: 40 },
    cache: { rate: 92, read: 900, write: 50, fresh: 50 },
    cost: { usd: 0.24 },
  },
} as unknown as Bars

test('会话费用：细条和辅助文本显示 API 费用', () => {
  const mini = bandSvg(BARS, false, 1100, 'en')

  // 细条：费用数字用标签色、字重 600，其他读数不受影响
  expect(mini).toContain('class="mval mcost">$0.24</text>')
  expect(mini).toContain('.mval.mcost{font-weight:600;fill:#8C8A84}')
  expect(mini).toContain('.mval.mcost{fill:#77746C}')
  expect(mini.match(/class="mval mcost"/g)).toHaveLength(1)
  expect(mini.indexOf('<title>Cache hit')).toBeLessThan(mini.indexOf('<title>Cost $0.24'))
  expect(mini).toContain('<title>Cost $0.24')
  expect(mini).toContain('>Cost</text>')
  expect(mini).toContain('>$0.24</text>')
  expect(bandSvg(BARS, false, 1100, 'zh')).toContain('<title>费用 $0.24')
  const miniCost = mini.slice(mini.indexOf('<title>Cost $0.24'))
  expect(miniCost.slice(0, miniCost.indexOf('</g>'))).not.toContain('mfill')
  expect(bandAlt(BARS.to, false, 'en')).toBe('Context 20%, 5-hour 30%, Weekly 40%, Cache hit 92%, Cost $0.24; Claude is resting')
  expect(bandAlt(BARS.to, false, 'zh')).toBe('上下文 20%，5 小时额度 30%，每周额度 40%，缓存命中 92%，费用 $0.24；Claude 在休息')
  expect(formatCost(123.456)).toBe('$123.46')
})

test('没有费用：信息栏输出保持旧样式和旧 alt 文本', () => {
  const noCost: Bars = {
    from: null,
    to: { contextPercent: 20, contextTokens: 40000, contextWindow: 200000, session: { percent: 30 }, weekly: { percent: 40 }, cache: { rate: 92, read: 900, write: 50, fresh: 50 } },
  }
  const parts = bandSvgParts(noCost, false, 1100, 'en', undefined, undefined, undefined, 0)

  expect(parts.clawd.length).toBe(13753)
  expect(parts.gauges.length).toBe(4574)
  expect(fingerprint(parts.clawd)).toBe(4213195721)
  expect(fingerprint(parts.gauges)).toBe(2080882427)
  expect(parts.gauges).not.toContain('cost-badge')
  expect(bandAlt(noCost.to, false, 'en')).toBe('Context 20%, 5-hour 30%, Weekly 40%, Cache hit 92%; Claude is resting')
})

test('报告卡：图片卡和终端卡都显示本会话费用', () => {
  const data = {
    startedAt: 0,
    now: 60000,
    turns: 1,
    toolCalls: 0,
    files: 0,
    tokens: 0,
    cost: 0.24,
    pet: NEW_PET,
    earned: [],
  } as unknown as CardData
  const zhCard = cardSvg(data, 'zh')
  const enCard = cardSvg(data, 'en', 'wide')
  const enSquare = cardSvg(data, 'en', 'square')

  expect(zhCard).toContain('>$0.24</text><text x="388" y="238" class="l">费用</text>')
  expect(enCard).toContain('>$0.24</text><text x="388" y="238" class="l">Cost</text>')
  expect(enCard).toContain('width="1200" height="675"')
  expect(enSquare).toContain('>$0.24</text><text x="388" y="238" class="l">Cost</text>')
  expect(zhCard).not.toContain('x="44" y="332"')
  expect(cardAlt(data, 'zh')).toContain('费用 $0.24')
  expect(cardAlt(data, 'en')).toContain('Cost $0.24')
  const noCost = { ...data, cost: undefined }
  const noCostPane = cardSvg(noCost, 'en')
  const noCostWide = cardSvg(noCost, 'en', 'wide')
  for (const source of [noCostPane, noCostWide]) {
    expect(source).toContain('<text x="268" y="128" class="v">')
    expect(source).toContain('<text x="388" y="128" class="v">1</text>')
    expect(source).toContain('<text x="508" y="128" class="v">0</text>')
    expect(source).toContain('<text x="268" y="206" class="v">0</text>')
    expect(source).toContain('<text x="388" y="206" class="v">0</text>')
    expect(source).toContain('<text x="508" y="206" class="v">—</text>')
    expect(source).not.toContain('>Cost</text>')
  }
  expect(cardAlt(noCost, 'en')).not.toContain('Cost $0.24')
})

const START = { cwd: '/tmp', surface: 'desktop' as const, isInteractive: true }
const BAND = {
  plugin: 'usage-pet',
  component: 'AbovePrompt' as const,
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 12, bodyColumns: 140, scroll: { offset: 0, bodyRows: 12 }, view: {} },
  viewport: { columns: 140, rows: 40 },
  surface: 'desktop' as const,
}
const MEASURE = {
  context: { window: 200000, tokens: 40000, percent: 20 },
  rateLimits: [
    { kind: 'five_hour', percentUsed: 30, resetsAt: '2026-10-15T20:50:00.044Z' },
    { kind: 'seven_day', percentUsed: 40, resetsAt: '2026-10-18T20:50:00.044Z' },
  ],
  changed: ['context', 'rateLimits'] as ('context' | 'rateLimits')[],
}
const PANES = (surface: 'desktop' | 'terminal') => ({
  plugin: 'usage-pet',
  component: 'Pane' as const,
  requestId: 'clawd-card',
  props: { title: '', isFocused: false, bodyColumns: 100, placement: 'dock' as const, scroll: { offset: 0, bodyRows: 20 }, view: {} },
  viewport: { columns: 100, rows: 40 },
  surface,
})

test('费用来源：读取 session.usage，按 session.measure 更新并在无费用的新记录中保留', EN, async ($, on) => {
  let barWrites = 0
  const statuses: (string | undefined)[] = []
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.status', ($, e) => {
    statuses.push(e.text)

    return { value: undefined }
  })
  mock.store(on, {})
  mock.clock(on, { now: new Date(2026, 9, 15, 12).getTime() })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, tokens: 40000, percent: 20 }, rateLimits: [], cost: { usd: 0.24 } } }))
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('session.authorize', () => ({ value: null }))
  on('http.fetch', () => ({ value: { status: 200, ok: true, headers: {}, text: '{"limits":[]}' } }))
  on('state.set', ($, e, next) => {
    if (String(e.key).includes('bars')) barWrites++

    return next(e)
  })
  await $.session.start(START as never)
  await $.session.measure(MEASURE as never)
  barWrites = 0

  const band = async () => String((await (await $.ui.mount(BAND)).findAll({ type: 'Svg' }))[1]!.props?.source)
  expect(await band()).toContain('>$0.24</text>')
  const narrow = await $.ui.mount({ ...BAND, props: { ...BAND.props, bodyColumns: 30 } })
  const narrowSvgs = await narrow.findAll({ type: 'Svg' })
  expect(narrowSvgs[0]!.props?.width).toBe(110)
  expect(narrowSvgs[0]!.props?.width as number + (narrowSvgs[1]!.props?.width as number)).toBe(MIN_BAND_W)
  await $.session.measure({ ...MEASURE, cost: { usd: 1.25 } } as never)
  expect(barWrites).toBe(1)
  expect(await band()).toContain('>$1.25</text>')
  await $.session.measure(MEASURE as never)
  expect(barWrites).toBe(1)
  expect(await band()).toContain('>$1.25</text>')

  expect(await (await $.ui.mount({ ...BAND, surface: 'terminal' })).findAll({ type: 'Text' })).toEqual([])
  expect(statuses.at(-1)).toBe('Context 20% · 5-hour 30% · Weekly 40% · $1.25')

  const card = await $.ui.mount(PANES('desktop'))
  expect(String((await card.findAll({ type: 'Svg' }))[0]!.props?.source)).toContain('>$1.25</text><text x="388" y="238" class="l">Cost</text>')
  const terminalCard = await $.ui.mount(PANES('terminal'))
  expect(String((await terminalCard.findAll({ type: 'Text' }))[0]!.text)).toContain('Cost $1.25')
})

function fingerprint(source: string): number {
  let hash = 2166136261
  for (let i = 0; i < source.length; i++) hash = Math.imul(hash ^ source.charCodeAt(i), 16777619)
  return hash >>> 0
}
