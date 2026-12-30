import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import type { Bars } from '../types'
import { bandSvgParts } from './band'

const bandSvg = (...args: Parameters<typeof bandSvgParts>) => {
  const { gauges, clawd } = bandSvgParts(...args)
  return gauges + clawd
}

const BARS: Bars = {
  from: null,
  to: { contextPercent: 20, contextTokens: 40000, contextWindow: 200000, session: { percent: 30 }, weekly: { percent: 40 }, cache: { rate: 92, read: 900, write: 50, fresh: 50 } },
}
const HOUR = 3600000
const visibleFrom = (svg: string, label: string) => {
  const match = svg.match(new RegExp(`<text(?: class="warn")? opacity="0"><set attributeName="opacity" to="1" begin="([\\d.]+)s" dur="([\\d.]+)s"/>${label}</text>`))
  if (!match) return undefined

  const start = Number(match[1])
  return [match[0], start.toFixed(2), (start + Number(match[2])).toFixed(2)]
}
const coldAt = (svg: string) => {
  const match = svg.match(/<text class="cold" opacity="0"><set attributeName="opacity" to="1" begin="([\d.]+)s" fill="freeze"\/>/)
  return match?.[1] === undefined ? undefined : Number(match[1]).toFixed(2)
}

// ───────── 纯函数：怎么画 ─────────

test('缓存倒计时：标题右边按分钟轮流显示，剩 5 分钟内变色，最后换成「cold」', () => {
  const svg = bandSvg(BARS, false, 1100, 'en', undefined, { remainMs: 50 * 60000, ttlMs: HOUR })
  // 50m 从一开始就显示，到第 60 秒换成 49m
  expect(visibleFrom(svg, '50m')?.slice(1)).toEqual(['0.00', '60.00'])
  expect(visibleFrom(svg, '49m')?.slice(1)).toEqual(['60.00', '120.00'])
  // 最后一分钟：橙黄，2940–3000 秒
  expect(visibleFrom(svg, '1m')?.[0]).toContain('class="warn"')
  expect(visibleFrom(svg, '1m')?.slice(1)).toEqual(['2940.00', '3000.00'])
  expect(visibleFrom(svg, '6m')?.[0]).not.toContain('class="warn"')
  expect(coldAt(svg)).toBe('3000.00')
  expect(svg).toContain('The cache stays warm for about 1 hour')
})

test('缓存倒计时：平时和重置时间同样的灰色（浅色、深色），只有剩 5 分钟内是琥珀色', () => {
  // the gauges only: Clawd's own picture has a coral of its own
  const svg = bandSvgParts(BARS, false, 1100, 'en', undefined, { remainMs: 50 * 60000, ttlMs: HOUR }).gauges
  expect(svg).toContain('.tm{font-weight:600;fill:#A8A59C;')
  expect(svg).toContain('.tm .warn{fill:#FFCB7A}.tm.cold,.tm .cold{fill:#6E6C66;font-weight:500}')
  expect(svg).toContain('@media (prefers-color-scheme:light){.tm{fill:#77746C}.tm .warn{fill:#B26E12}}')
  expect(svg).not.toContain('#F3B18F')
})

test('缓存倒计时：浅色下已过期只有一种灰色，不管是画的时候就过期还是在屏幕上走到点', () => {
  for (const remainMs of [50 * 60000, -1000]) {
    const svg = bandSvgParts(BARS, false, 1100, 'en', undefined, { remainMs, ttlMs: HOUR }).gauges
    // the light overrides of the countdown: none may give either cold form a colour of its own
    const light = svg.match(/@media \(prefers-color-scheme:light\)\{(?=\.tm\{)(?:[^{}]*\{[^{}]*\})*[^{}]*\}/)?.[0]
    expect(light).toBeDefined()
    expect(light).not.toContain('cold')
  }
})

test('缓存倒计时：中文、收起的细条上也有，已过期直接显示', () => {
  const zh = bandSvg(BARS, false, 1100, 'zh', undefined, { remainMs: 3 * 60000 + 1, ttlMs: 5 * 60000 })
  expect(visibleFrom(zh, '4分')?.[1]).toBe('0.00')
  expect(zh).toContain('缓存从上次回复起保持约 5 分钟')
  const cold = bandSvg(BARS, false, 1100, 'zh', undefined, { remainMs: -1000, ttlMs: HOUR })
  expect(cold).toContain('class="tm cold" style="font-size:10.5px">已过期</text>')
})

test('缓存倒计时：Claude 干活时、还没答过时不显示', () => {
  expect(bandSvg(BARS, true, 1100, 'en', undefined, { remainMs: HOUR, ttlMs: HOUR })).not.toContain('class="tm')
  expect(bandSvg(BARS, false, 1100, 'en')).not.toContain('class="tm')
})

test('缓存倒计时：这一块按「标签 + 倒计时」留宽，不压到右边缘', () => {
  const svg = bandSvg(BARS, false, 1100, 'en', undefined, { remainMs: HOUR, ttlMs: HOUR })
  // 共享组的原点就是倒计时文字的位置；字比数字（13）小，按中线对齐：底线比标签底线（y=17.2）高 (13-9)×0.36 = 1.44px
  const timerPosition = svg.match(/<g class="tm" transform="translate\(([\d.]+) ([\d.]+)\)" style="font-size:10.5px">/)
  const x = Number(timerPosition?.[1])
  expect(timerPosition?.[2]).toBe('18.80')
  expect(svg.match(/class="mlab"/g)?.length).toBeGreaterThan(0)
  expect(x).toBeGreaterThan(Number(svg.match(/<text x="([\d.]+)" y="19.7" class="mlab">Cache hit</)?.[1]) + 40)
  // 最宽的一档是「cold」：4 个小写字母 × 0.58 × 9px ≈ 20.9px
  expect(x + 4 * 0.58 * 9).toBeLessThanOrEqual(1100 - 14)
  expect(svg).toContain('style="font-size:10.5px"')
})

// ───────── 接进插件：答完一轮开始倒计时 ─────────

const START = { cwd: '/tmp', surface: 'desktop' as const, isInteractive: true }
const BAND = {
  plugin: 'usage-pet',
  component: 'AbovePrompt' as const,
  props: { hasSurvey: false, isCollapsed: false, isWorking: false, maxRows: 12, bodyColumns: 140, scroll: { offset: 0, bodyRows: 12 }, view: {} },
  viewport: { columns: 140, rows: 40 },
  surface: 'desktop' as const,
}
const TURN = {
  answer: 'ok',
  durationMs: 1000,
  isAborted: false,
  turnId: 't1',
  reason: 'answer' as const,
  usage: { model: 'claude-opus-5-5', input_tokens: 50, output_tokens: 40, cache_read_input_tokens: 900, cache_creation_input_tokens: 50 },
}
const measure = {
  context: { window: 200000, tokens: 40000, percent: 20 },
  rateLimits: [
    { kind: 'five_hour', percentUsed: 30, resetsAt: new Date(Date.now() + 50 * 60000).toISOString() },
    { kind: 'seven_day', percentUsed: 40, resetsAt: new Date(Date.now() + 3 * 86400000).toISOString() },
  ],
  changed: ['context', 'rateLimits'] as ('context' | 'rateLimits')[],
}

type Harness = Parameters<TestBody>
const NOW = new Date(2026, 9, 10, 14).getTime()
async function setup($: Harness[0], on: Harness[1], withLimits: boolean) {
  mock.store(on, {})
  const clock = mock.clock(on, { now: NOW })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  await $.session.start(START as never)
  if (withLimits) {
    await $.session.measure(measure)
  }

  return clock
}
const bandSource = async ($: Harness[0]) => String((await (await $.ui.mount(BAND)).findAll({ type: 'Svg' }))[1]!.props?.source)

test('订阅（有额度读数）：答完一轮后按 1 小时倒计时；过 20 分钟重画，从 40 分钟接着倒', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, true)
  // no countdown yet: the only note is the 5-hour reset time
  const before = await bandSource($)
  expect(before.match(/<g class="tm"/g)).toHaveLength(1)
  expect(before).toContain('class="rst"')
  await $.turn.complete(TURN)
  const fresh = await bandSource($)
  expect(visibleFrom(fresh, '60m')?.[1]).toBe('0.00')
  expect(coldAt(fresh)).toBe('3600.00')
  await clock.advance(20 * 60000)
  const later = await bandSource($)
  expect(visibleFrom(later, '40m')?.[1]).toBe('0.00')
  expect(coldAt(later)).toBe('2400.00')
})

test('API 密钥（没有额度读数）：只有 5 分钟', { options: { language: 'en' } }, async ($, on) => {
  await setup($, on, false)
  await $.turn.complete(TURN)
  const svg = await bandSource($)
  expect(visibleFrom(svg, '5m')?.[1]).toBe('0.00')
  expect(coldAt(svg)).toBe('300.00')
})

test('子代理的回合不重置倒计时（它们的缓存和主对话分开）', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, true)
  await $.turn.complete(TURN)
  await clock.advance(30 * 60000)
  await $.turn.complete({ ...TURN, agentId: 'sub-1' })
  expect(visibleFrom(await bandSource($), '30m')?.[1]).toBe('0.00')
})

// ───────── 冰块：过期缓存上开一轮 → 碎开一次 ─────────

const clawdSource = async ($: Harness[0]) => String((await (await $.ui.mount(BAND)).findAll({ type: 'Svg' }))[0]!.props?.source)
const WORKING_BAND = { ...BAND, props: { ...BAND.props, isWorking: true } }
const workingSource = async ($: Harness[0]) => String((await (await $.ui.mount(WORKING_BAND)).findAll({ type: 'Svg' }))[0]!.props?.source)
const submit = ($: Harness[0], _on: Harness[1], text = 'go') => $.prompt.submit({ text, asUser: true } as never)

test('过期的缓存上开一轮：碎开，过 2 秒再画就不碎了', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, true)
  await $.turn.complete(TURN)
  // 缓存还热：冰块先藏着，到点（3600 秒）才出现
  expect(await clawdSource($)).toMatch(/class="ice-block"[^>]*opacity="0"><set attributeName="opacity" to="1" begin="3600s"/)
  await clock.advance(HOUR + 60000)
  expect(await clawdSource($)).toContain('<g class="ice-block"')
  await submit($, on)
  await clock.advance(200)
  const mid = await workingSource($)
  expect(mid).toContain('class="ice-shatter"')
  expect(mid).toContain('--d:-0.20s')
  await clock.advance(2000)
  expect(await workingSource($)).not.toContain('ice-shatter')
  // 这一轮答完：缓存热了，不再有冰
  await $.turn.complete(TURN)
  await clock.advance(10000)
  expect(await clawdSource($)).toMatch(/class="ice-block"[^>]*opacity="0"/)
})

test('热缓存、第一轮、斜杠命令开始的一轮都不碎', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, true)
  await submit($, on)
  expect(await workingSource($)).not.toContain('ice-shatter')
  await $.turn.complete(TURN)
  await clock.advance(10 * 60000)
  await submit($, on)
  expect(await workingSource($)).not.toContain('ice-shatter')
  await $.turn.complete(TURN)
  await clock.advance(HOUR + 1000)
  await submit($, on, '/status')
  expect(await workingSource($)).not.toContain('ice-shatter')
})

test('API 密钥：5 分钟就冻上，下一轮碎开', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, false)
  await $.turn.complete(TURN)
  await clock.advance(6 * 60000)
  expect(await clawdSource($)).toContain('<g class="ice-block"')
  await submit($, on)
  expect(await workingSource($)).toContain('class="ice-shatter"')
})

test('一轮还在跑时又提交一条（排队、插话）：不会再碎一次', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, true)
  await $.turn.complete(TURN)
  await clock.advance(HOUR + 60000)
  await submit($, on)
  await clock.advance(5000)
  await submit($, on)
  expect(await workingSource($)).not.toContain('ice-shatter')
})

test('空闲重画：Clawd 的源不变（不重播动画）；又答完一轮才换新的', { options: { language: 'en' } }, async ($, on) => {
  const clock = await setup($, on, true)
  await $.turn.complete(TURN)
  await clock.advance(20000)
  const first = await clawdSource($)
  await clock.advance(30000)
  expect(await clawdSource($)).toBe(first)
  await $.turn.complete(TURN)
  await clock.advance(10000)
  const next = await clawdSource($)
  expect(next).not.toBe(first)
  // the offset restarted from a full hour, not the 3.5ks left of the first turn
  expect(Number(next.match(/class="ice-block"[^>]*><set [^>]*begin="(\d+)s"/)?.[1])).toBeGreaterThan(3585)
})
