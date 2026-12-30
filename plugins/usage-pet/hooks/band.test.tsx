import { expect, mock, test } from 'claude-code/testing'
import type { TestBody } from 'claude-code/testing'

import type { Activity, Bars, ReactionKind } from '../types'
import { BIG_HATS, BIG_SPROUT, HAT_PALETTE, SMALL_HATS, SMALL_SPROUT, type SpriteHat } from './hats'
import { moodAt, type Mood } from './mood'
import { CHARGE, ICE_CREAM, ICE_CREAM_HATTED, JUGGLE, smallIdleClawd, spritePath } from './scenes'
import {
  bandSvgParts,
  clawdBody,
  isCharging,
  isOnFire,
  isWindowOver,
  workingScene,
  MINI_U,
  MINI_WALK_X,
  MINI_X,
  H_MINI,
  MIN_BAND_W,
  textWidth,
  paceWarningAt,
  headDrop,
  rampColors,
} from './band'
import { T } from './i18n'
import { gearOf, NEW_PET, onTurn } from './pet'

// 原有用例都按中文界面断言：显式指定 /config 的 language = zh
const ZH = { options: { language: 'zh' } }

const DEFAULT_BODY_COLUMNS = 140
const BODY_COLUMN_WIDTH = 8
const BODY_RIGHT_INSET = 8
const BAND_SAFETY_PX = 40
const desktopBandWidthForColumns = (bodyColumns: number) =>
  bodyColumns * BODY_COLUMN_WIDTH - BODY_RIGHT_INSET - BAND_SAFETY_PX
const DEFAULT_DESKTOP_BAND_WIDTH = desktopBandWidthForColumns(DEFAULT_BODY_COLUMNS)

const BAND = (isWorking: boolean) => ({
  plugin: 'usage-pet',
  component: 'AbovePrompt' as const,
  props: { hasSurvey: false, isCollapsed: false, isWorking, maxRows: 12, bodyColumns: DEFAULT_BODY_COLUMNS, scroll: { offset: 0, bodyRows: 12 }, view: {} },
  viewport: { columns: DEFAULT_BODY_COLUMNS, rows: 40 },
})

const measure = (ctx: number, session: number, weekly: number) => ({
  context: { window: 200000, tokens: ctx * 2000, percent: ctx },
  rateLimits: [
    { kind: 'five_hour', percentUsed: session, resetsAt: new Date(Date.now() + 50 * 60000).toISOString() },
    { kind: 'seven_day', percentUsed: weekly, resetsAt: new Date(Date.now() + 3 * 86400000).toISOString() },
  ],
  changed: ['context', 'rateLimits'] as ('context' | 'rateLimits')[],
})

const svgOf = async (ui: { findAll: (q: { type: 'Svg' }) => Promise<{ props?: Record<string, unknown> }[]> }) => {
  const [clawd, gauges] = await ui.findAll({ type: 'Svg' })
  if (!clawd || !gauges) return clawd
  const width = Number(clawd.props?.width) + Number(gauges.props?.width)
  const height = clawd.props?.height

  return {
    props: {
      source: `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${String(gauges.props?.source)}${String(clawd.props?.source)}</svg>`,
      width,
      height,
      alt: gauges.props?.alt,
      isInteractive: Boolean(clawd.props?.isInteractive && gauges.props?.isInteractive),
    },
  }
}

const bandSvg = (...args: Parameters<typeof bandSvgParts>) => {
  const { gauges, clawd } = bandSvgParts(...args)
  return gauges + clawd
}

const svgSourcesOf = async (ui: { findAll: (q: { type: 'Svg' }) => Promise<{ props?: Record<string, unknown> }[]> }) =>
  (await ui.findAll({ type: 'Svg' })).map(node => String(node.props?.source))

const EMPTY_BARS = { from: null, to: null }

// colours that only one drawing uses: the strip cap, the full-size cap, a sprout leaf (also the zongzi) and the bow tie knot
const MINI_CAP_FILL = 'fill="#6C97EE"'
const CAP_FILL = 'fill="#7FA3EC"'
const SPROUT_FILL = 'fill="#7BC163"'
const BOWTIE_FILL = 'fill="#B83238"'

const ALL_GAUGES_BARS = {
  from: null,
  to: {
    contextPercent: 42,
    contextTokens: 84000,
    contextWindow: 200000,
    session: { percent: 20 },
    weekly: { percent: 35 },
    fable: { percent: 50 },
    cache: { rate: 65, read: 1000, write: 200, fresh: 100 },
    cost: { usd: 1.25 },
  },
} as unknown as Bars

const hiddenGaugeIds = (hidden: string[], lang: 'zh' | 'en') => {
  const ordered = [
    ['cost', T[lang].cost],
    ['f', T[lang].fable],
    ['k', T[lang].cache],
    ['w', T[lang].weekly],
  ] as const

  return hidden.map(title => ordered.find(([, label]) => title.startsWith(label))?.[0])
}

const gaugeBlocks = (source: string, height: number) =>
  [...source.matchAll(new RegExp(`<rect x="([\\d.]+)" y="0" width="([\\d.]+)" height="${height}" fill="transparent"\\/>`, 'g'))]
    .map(match => [Number(match[1]), Number(match[2])])

const expectEvenGaugeSpacing = (blocks: number[][], width: number, reservedEdge: number, rightMargin: number) => {
  expect(blocks.length).toBeGreaterThanOrEqual(2)
  const near = (a: number, b: number) => Math.abs(a - b) < 0.6
  const gaps = [blocks[0]![0]! - reservedEdge, ...blocks.slice(1).map((block, i) => block[0]! - (blocks[i]![0]! + blocks[i]![1]!))]
  for (const gap of gaps) expect(near(gap, gaps[0]!)).toBe(true)
  const last = blocks[blocks.length - 1]!
  expect(near(width - (last[0]! + last[1]!), rightMargin)).toBe(true)
}

test('姿势变化只改变 Clawd SVG，读数数据改变时才改变 gauges SVG', () => {
  const bars = {
    from: null,
    to: {
      contextPercent: 42,
      contextTokens: 84000,
      contextWindow: 200000,
      session: { percent: 8 },
      weekly: { percent: 63 },
      cache: { rate: 92, read: 900000, write: 50000, fresh: 50000 },
    },
  } as unknown as Bars
  const now = new Date(2026, 9, 10, 14).getTime()
  const calm = bandSvgParts(bars, false, 1100, 'zh', { level: 1, title: 'Clawd' }, undefined, { kind: 'idle' }, now)
  const posed = bandSvgParts(
    bars,
    false,
    1100,
    'zh',
    { level: 2, title: 'Clawd Lv.2', halloween: true, mood: moodAt(new Date(2026, 9, 31, 8)) },
    undefined,
    { kind: 'working', icon: 'terminal' },
    now,
  )
  const changedBars = { ...bars, to: { ...bars.to!, contextPercent: 43 } } as Bars
  const changed = bandSvgParts(changedBars, false, 1100, 'zh', { level: 1, title: 'Clawd' }, undefined, { kind: 'idle' }, now)

  expect(posed.gauges).toBe(calm.gauges)
  expect(posed.clawd).not.toBe(calm.clawd)
  for (const clawdOnly of ['.clawd', 'class="clawd"', '.hop', '@keyframes hop{', '.stressed', '.activity-', '.sweat', '.mood-', '.halloween-']) {
    expect(calm.gauges).not.toContain(clawdOnly)
  }
  expect(changed.gauges).not.toBe(calm.gauges)
})

test('运行中子代理徽标只画在 Clawd 上，并在零个时保持 SVG 字节不变', () => {
  const now = new Date(2026, 9, 10, 14).getTime()
  const current = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, undefined, now)
  const zero = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, undefined, now, 0)
  const active = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, undefined, now, 3)

  expect(zero).toEqual(current)
  expect(96 + 14).toBeLessThanOrEqual(110)
  expect(active.clawd).toContain('<g class="agent-count"><rect x="96" y="16" width="14" height="11"')
  expect(active.clawd).toContain('×3')
  expect(active.clawd).not.toContain('×0')
  expect(active.clawd).toContain('fill:#7C6AE0;stroke:#1C1B1A;stroke-opacity:.35')
  expect(active.clawd).toContain('fill:#6A58D6')
  expect(active.clawd).toContain('font-size="7.5"')
  expect(active.gauges).toBe(current.gauges)
  expect(active.gauges).not.toContain('agent-count')
  expect(Math.max(active.clawd.length, active.gauges.length)).toBeLessThan(45000)

  expect(bandSvgParts(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, undefined, now, 120).clawd).toContain('×99+')
})

test('resetsAt 的显示分钟变化不改变 gauges memo key，但 bars 变化会改变', () => {
  const now = new Date(2026, 9, 10, 14).getTime()
  const bars = {
    from: null,
    to: {
      contextPercent: 42,
      contextTokens: 84000,
      contextWindow: 200000,
      compactAt: 160000,
      session: { percent: 50, resetsAt: new Date(now + 60 * 60000).toISOString() },
      weekly: { percent: 63, resetsAt: new Date(now + 3 * 86400000).toISOString() },
      cache: { rate: 92, read: 900000, write: 50000, fresh: 50000 },
      cost: { usd: 1.25 },
    },
  } as unknown as Bars
  const first = bandSvgParts(bars, false, 1100, 'zh', undefined, undefined, undefined, now)
  const minuteLater = bandSvgParts(bars, false, 1100, 'zh', undefined, undefined, undefined, now + 60000)
  const changed = bandSvgParts(
    { ...bars, to: { ...bars.to!, contextPercent: 43 } } as Bars,
    false,
    1100,
    'zh',
    undefined,
    undefined,
    undefined,
    now + 60000,
  )

  expect(first.gaugesKey).toBe(minuteLater.gaugesKey)
  expect(changed.gaugesKey).not.toBe(first.gaugesKey)
})

test('细条步行范围：cut 里留足 Clawd 向右跑的空间', () => {
  const now = new Date(2026, 9, 10, 14).getTime()
  const mini = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, now)
  const clawd = mini.clawd.match(/<g class="clawd[^\"]*" transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)">/)
  expect(clawd).not.toBeNull()
  const availableRight = (mini.cut - Number(clawd?.[1])) / Number(clawd?.[2]) - MINI_WALK_X

  expect(mini.clawd).toContain(`--tx:${MINI_WALK_X}`)
  expect(availableRight).toBe((mini.cut - MINI_X) / MINI_U - MINI_WALK_X)
})

test('细条的 cut 固定保留工具图标空间', () => {
  const idle = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'idle' })
  const working = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'working', icon: 'terminal' })

  expect(idle.cut).toBe(working.cut)
  expect(Number.isInteger(idle.cut)).toBe(true)
  expect(idle.cut).toBe(110)
})

test('额度消耗快于剩余时间时：预测耗尽时间，过滤无效提醒', () => {
  const now = new Date(2026, 0, 1, 12).getTime()
  const fiveHours = 5 * 60 * 60 * 1000
  const week = 7 * 24 * 60 * 60 * 1000
  const resetsAt = (elapsed: number) => new Date(now + fiveHours - elapsed).toISOString()

  expect(paceWarningAt({ percent: 50, resetsAt: resetsAt(60 * 60 * 1000) }, fiveHours, now)).toBe(now + 60 * 60 * 1000)
  expect(paceWarningAt({ percent: 10, resetsAt: resetsAt(60 * 60 * 1000) }, fiveHours, now)).toBeUndefined()
  expect(paceWarningAt({ percent: 50, resetsAt: resetsAt(10 * 60 * 1000) }, fiveHours, now)).toBeUndefined()
  expect(paceWarningAt({ percent: 0, resetsAt: resetsAt(60 * 60 * 1000) }, fiveHours, now)).toBeUndefined()
  expect(paceWarningAt({ percent: 100, resetsAt: resetsAt(60 * 60 * 1000) }, fiveHours, now)).toBeUndefined()
  expect(paceWarningAt({ percent: 50 }, fiveHours, now)).toBeUndefined()
  expect(paceWarningAt({ percent: 50, resetsAt: 'invalid' }, fiveHours, now)).toBeUndefined()
  expect(paceWarningAt({ percent: 50, resetsAt: new Date(now + week - 2 * 86400000).toISOString() }, week, now))
    .toBe(now + 2 * 86400000)
})

test('消耗过快时：中文和英文圆环详情与悬停提示都显示预测耗尽时间', ZH, (_, on) => {
  mock.clock(on)
  const now = Date.now()
  const fiveHours = 5 * 60 * 60 * 1000
  const week = 7 * 86400000
  const elapsed5h = 60 * 60000
  const elapsedWeek = 2 * 86400000
  const fiveHourWindow = { percent: 50, resetsAt: new Date(now + fiveHours - elapsed5h).toISOString() }
  const weeklyWindow = { percent: 50, resetsAt: new Date(now + week - elapsedWeek).toISOString() }
  const bars = () => ({
    from: null,
    to: { contextWindow: 200000, session: fiveHourWindow, weekly: weeklyWindow, fable: weeklyWindow },
  }) as unknown as Bars
  const timeAt = (offset: number) => {
    const date = new Date(now + offset)
    const time = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`

    return { time, day: date.getDay() }
  }
  const fiveHourAt = timeAt(elapsed5h)
  const fiveHourResetAt = timeAt(fiveHours - elapsed5h)
  const weeklyAt = timeAt(elapsedWeek)
  const weeklyResetAt = timeAt(week - elapsedWeek)
  const zhDay = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  const enDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const zh = bandSvg(bars(), false, 1100, 'zh')
  const en = bandSvg(bars(), false, 1100, 'en')

  expect(zh).toContain(`<title>5 小时额度 50% · ${fiveHourResetAt.time} 重置 · 约 ${fiveHourAt.time} 用完</title>`)
  expect(zh).toContain(`<title>每周额度 50% · ${zhDay[weeklyResetAt.day]} ${weeklyResetAt.time} 重置 · 约 ${zhDay[weeklyAt.day]} ${weeklyAt.time} 用完</title>`)
  expect(zh).toContain(`<title>Fable 每周 50% · ${zhDay[weeklyResetAt.day]} ${weeklyResetAt.time} 重置 · 约 ${zhDay[weeklyAt.day]} ${weeklyAt.time} 用完</title>`)
  expect(en).toContain(`<title>5-hour 50% · Resets ${fiveHourResetAt.time} · Out ~${fiveHourAt.time}</title>`)
  expect(en).toContain(`<title>Weekly 50% · Resets ${enDay[weeklyResetAt.day]} ${weeklyResetAt.time} · Out ~${enDay[weeklyAt.day]} ${weeklyAt.time}</title>`)
  expect(en).toContain(`<title>Fable weekly 50% · Resets ${enDay[weeklyResetAt.day]} ${weeklyResetAt.time} · Out ~${enDay[weeklyAt.day]} ${weeklyAt.time}</title>`)
})

test('干活时：细条有紫色像素背景，且背景在读数和 Clawd 之前', ZH, async () => {
  const parts = bandSvgParts(EMPTY_BARS, true, 1100)
  const source = parts.gauges + parts.clawd
  const height = H_MINI
  const gaugesWidth = 1100 - parts.cut
  const background = source.indexOf('class="ultra-dither"')
  expect(background).toBeGreaterThan(-1)
  expect(background).toBeLessThan(source.indexOf('<g class="gauges">'))
  expect(background).toBeLessThan(source.indexOf('class="clawd working'))
  expect(source).toContain('id="ultra-dither-pattern-0"')
  expect(source).toContain('width="30" height="30" patternUnits="userSpaceOnUse"')
  expect(source).toContain('h2v2h-2z')
  expect(source).toContain('stop-color="#5a4fb0"')
  expect(source).toContain('stop-color="#d0b4ff"')
  expect(source).toContain('@media (prefers-color-scheme:dark){.ultra-dither{opacity:.4}')
  expect(source).toContain('.gauges text{paint-order:stroke;stroke:#1C1B1A;stroke-width:2px;stroke-linejoin:round}')
  expect(source).toContain('.mlab{fill:#E5E5E5}')
  expect(source).toContain('rx="7"')
  expect(source).toContain('<stop offset="0" stop-color="#fff" stop-opacity="1"/>')
  expect(source).toContain('id="ultra-dither-density-mask"')
  expect(source).toContain('<g mask="url(#ultra-dither-density-mask)">')
  expect(source).toContain('id="ultra-dither-pattern-add-0"')
  expect(parts.gauges).toContain(`viewBox="0 0 ${gaugesWidth} ${height}" width="${gaugesWidth}" height="${height}"`)
  expect(parts.clawd).toContain(`viewBox="0 0 ${parts.cut} ${height}" width="${parts.cut}" height="${height}"`)
  expect(parts.gauges).toContain(`transform="translate(-${parts.cut} 0)"`)
  expect(parts.gauges).toContain('gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1100" y2="0"')
  expect(parts.clawd).toContain('gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1100" y2="0"')
  expect(source).toContain(`maskContentUnits="userSpaceOnUse" x="0" y="0" width="1320" height="${height * 1.2}"`)
  const patterns = [...source.matchAll(/<pattern\b[\s\S]*?<\/pattern>/g)].map(match => match[0])
  expect(patterns.join('')).not.toContain('ultra-dither-density')
  expect(source).toContain('@keyframes ultra-dither-twinkle')
  expect(source).toContain('@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}')
})


test('关闭点阵时只隐藏点阵，不改变工作姿势；默认参数保持原 SVG 字节', () => {
  const now = new Date(2026, 9, 10, 14).getTime()
  const legacy = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, now)
  const enabled = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, now, 0, true)
  const disabled = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, now, 0, false)

  expect(enabled).toEqual(legacy)
  expect(disabled.clawd).not.toContain('ultra-dither')
  expect(disabled.gauges).not.toContain('ultra-dither')
  expect(disabled.gauges).not.toContain('paint-order:stroke')
  expect(disabled.gauges).not.toContain('stroke:#1C1B1A')
  // 细条里靠 working mini 类表示干活姿势
  expect(disabled.clawd).toContain('class="clawd working mini"')
})

test('gaugesKey 会区分点阵开关', () => {
  const now = new Date(2026, 9, 10, 14).getTime()
  const enabled = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, now, 0, true)
  const disabled = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, now, 0, false)

  expect(disabled.gaugesKey).not.toBe(enabled.gaugesKey)
})

test('紫色点阵对齐像素网格：一格 3px、图案高 30px = 细条高度、点不做抗锯齿；闪烁是跳变而不是渐变', () => {
  const parts = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', { level: 5, title: 'Clawd' }, undefined, { kind: 'working', icon: 'terminal' }, 0, 0, true)
  for (const src of [parts.clawd, parts.gauges]) {
    const tiles = [...src.matchAll(/<pattern id="ultra-dither-pattern-[^"]+" width="([\d.]+)" height="([\d.]+)"/g)]
    expect(tiles.length).toBe(6)
    for (const m of tiles) {
      expect(+m[1]!).toBe(H_MINI)
      expect(+m[2]!).toBe(H_MINI)
    }
    const paths = [...src.matchAll(/<path fill="#fff" shape-rendering="crispEdges" d="([^"]+)"\/>/g)]
    expect(paths.length).toBe(6)
    // 每个点的左上角都在 3px 的格点上（100% 缩放下是 3 个屏幕像素），点宽 2px
    for (const p of paths) {
      for (const d of p[1]!.matchAll(/M([\d.]+) ([\d.]+)h([\d.]+)v([\d.]+)/g)) {
        expect(+d[1]! % 3).toBe(0)
        expect(+d[2]! % 3).toBe(0)
        expect(d[3]).toBe('2')
        expect(d[4]).toBe('2')
      }
    }
    // 四边渐隐：横向、纵向各一层遮罩套在点阵外面
    expect(src).toContain('<g mask="url(#ultra-dither-fade-mask)"><g mask="url(#ultra-dither-fade-v-mask)"><g class="ultra-dither"')
    expect(src).toContain('<g class="ultra-dither" clip-path="url(#ultra-dither-clip)"><g class="zoomgrid">')
    expect(src).toContain('<linearGradient id="ultra-dither-fade-v" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="30">')
    expect(src).toContain('@property --o{syntax:"&lt;number&gt;";inherits:false;initial-value:1}')
    expect(src).toContain('@keyframes ultra-dither-twinkle-0{0%{--o:.6}50%,100%{--o:1}}')
    expect(src.includes('ease-in-out -.4s infinite alternate')).toBe(false)
  }
  expect(parts.gauges).toContain('stroke-width:2px')
})


test('dither 设为 sweep：读数那张 SVG 叠一道扫光，有子代理时两道；on 和关闭时没有；Clawd 那张不变', () => {
  const pet = { level: 5, title: 'Clawd' }
  const act = { kind: 'working', icon: 'terminal' } as const
  const draw = (dither: boolean | 'sweep', agents = 0, working = true) => bandSvgParts(EMPTY_BARS, working, 1100, 'zh', pet, undefined, act, 0, agents, dither)
  const dots = draw(true)
  const sweep = draw('sweep')
  const busy = draw('sweep', 2)
  expect(dots.gauges.includes('ultra-sweep')).toBe(false)
  expect(draw(false).gauges.includes('ultra-sweep')).toBe(false)
  expect(draw('sweep', 0, false).gauges.includes('ultra-sweep')).toBe(false)
  expect(sweep.gauges).toContain('class="ultra-dither"')
  expect([...sweep.gauges.matchAll(/<rect class="ultra-sweep-band"/g)].length).toBe(1)
  expect([...busy.gauges.matchAll(/<rect class="ultra-sweep-band"/g)].length).toBe(2)
  // 亮带从两张 SVG 的分界走到右端之外，每步 9px（3 格）
  expect(sweep.gauges).toContain(`@keyframes ultra-sweep{from{--tx:${sweep.cut}}to{--tx:${1100 + 150}}}`)
  expect(sweep.gauges).toContain(`steps(${Math.round((1100 + 150 - sweep.cut) / 9)},end) infinite`)
  expect(sweep.gauges).toContain('@media (prefers-color-scheme:light){.ultra-sweep{display:none}}')
  // 扫光只在读数那张里；Clawd 那张和只开点阵时一样
  expect(sweep.clawd).toBe(dots.clawd)
  expect(sweep.gaugesKey === dots.gaugesKey).toBe(false)
  expect(sweep.gaugesKey === busy.gaugesKey).toBe(false)
})

test('细条：弧内数字在 warn/danger 档随档位变色，ok/calm 不变', ZH, async () => {
  const mk = (session: number, rate = 92) =>
    bandSvg({
      from: null,
      to: { contextPercent: 42, contextTokens: 84000, contextWindow: 200000, session: { percent: session }, weekly: { percent: 10 }, cache: { rate, read: 9, write: 1, fresh: 0 } },
    } as unknown as Bars, false, 1100)
  // the 5-hour limit gauge is ramp-coloured (see the limit-gauge ramp test); warn/danger classes now only apply to Cache hit
  expect(mk(85)).toMatch(/class="mval marc ramp" style="--cd:hsl\([^"]+\)">85<\/text>/)
  expect(mk(100)).toMatch(/class="mval marc w3 ramp" style="--cd:hsl\([^"]+\)">100<\/text>/)
  expect(mk(8)).toContain('class="mval marc">8</text>')
  expect(mk(8, 30)).toContain('class="mval marc warn">30</text>')
  const css = mk(8)
  expect(css).toContain('.mval.marc.warn{fill:#FFCB7A}')
  expect(css).toContain('.mval.marc.warn{fill:#B26E12}')
  expect(css).not.toMatch(/\.mval\.marc\.(warn|danger)\{[^}]*animation/)
})

test('细条：尺寸、描边、文字与进度条都按新比例绘制', ZH, async () => {
  const bars = {
    from: null,
    to: {
      contextPercent: 42,
      contextTokens: 84000,
      contextWindow: 200000,
      session: { percent: 8 },
      weekly: { percent: 63 },
      cache: { rate: 92, read: 9, write: 1, fresh: 0 },
    },
  } as unknown as Bars
  const mini = bandSvg(bars, false, 1100)

  expect(H_MINI).toBe(30)
  expect(mini).toContain('.mlab{font-size:13px;')
  expect(mini).toContain('.mval{font-size:13px;')
  expect(mini).toMatch(/<path d="M[\d. ]+A18 18 0 1 1 [\d. ]+" pathLength="100" class="mtrack"\/>/)
  expect(mini).toMatch(/<path d="M[\d. ]+A18 18 0 1 1 [\d. ]+" pathLength="100" fill="none" (?:stroke="url\(#grad-[^"]+\)" )?stroke-width="4.7" stroke-linecap="round" stroke-dasharray="[\d.]+ 100" class="mfill /)
  expect(mini).toContain('.mval.marc{font-size:14.5px;stroke:none}')
  expect(mini).toContain('.mval.marc.w3{font-size:13px}')
  expect(mini).not.toMatch(/class="mval marc w3">\d{1,2}</)
  const full = bandSvg({ ...bars, to: { ...bars.to, session: { percent: 100 } } } as unknown as Bars, false, 1100)
  expect(full).toMatch(/class="mval marc w3 ramp" style="--cd:hsl\([^"]+\)">100<\/text>/)
  expect(mini).toContain('text-anchor="middle" class="mval marc">42</text>')
  expect(mini).toContain('y="19.7" class="mlab"')
  // 数字放在弧的开口里，基线在标签下方（标签居中，数字沿弧）；"100" 和 "—" 按 textWidth 量，不能比开口净宽大，
  // 字形顶部（约 0.72 × 字号）处弧内缘的宽度也要放得下
  const [, sx, sy, ex] = mini.match(/<path d="M([\d.]+) ([\d.]+)A18 18 0 1 1 ([\d.]+) /)!
  const size = 14.5
  const gapW = Number(ex) - Number(sx) - 4.7
  expect(textWidth('100', size)).toBeLessThanOrEqual(gapW)
  expect(textWidth('—', size)).toBeLessThanOrEqual(gapW)
  const cy = Number(sy) - 18 * Math.cos((75 * Math.PI) / 180)
  const baseline = Number(mini.match(/y="([\d.]+)" text-anchor="middle" class="mval marc"/)![1])
  expect(baseline).toBe(25.35)
  expect(cy - 18 - 2.35).toBeGreaterThanOrEqual(0.39)
  const dyTop = cy - (baseline - 0.72 * size) // 字形顶部在圆心上方多少
  expect(textWidth('100', size)).toBeLessThanOrEqual(2 * Math.sqrt((18 - 2.35) ** 2 - dyTop ** 2))
  expect(mini).toContain('translate(15 0) scale(3)')
})

test('自动压缩：圆环标记阈值，悬停详情显示距压缩或即将压缩', () => {
  const bars = (compactAt?: number, contextTokens = 10000) => ({
    from: null,
    to: {
      contextPercent: 5,
      contextTokens,
      contextWindow: 200000,
      ...(compactAt === undefined ? {} : { compactAt }),
    },
  }) as unknown as Bars
  const marked = bandSvg(bars(50000), false, 1100)
  const soon = bandSvg(bars(50000, 50000), false, 1100, 'en')
  const withoutThreshold = bandSvg(bars(), false, 1100)
  const outsideWindow = bandSvg(bars(200000), false, 1100)

  expect(marked).toContain('<mask id="compact-cut-0"')
  expect(marked).toContain('transform="rotate(-52.50 ')
  expect(marked).toContain('tokens · 距压缩 40,000')
  expect(soon).toContain('tokens · compacting soon')
  expect(withoutThreshold).not.toContain('<mask')
  expect(outsideWindow).not.toContain('<mask')
  expect(withoutThreshold).toContain('10,000 / 200,000 tokens</title>')

  // 细条：弧上的刻度，位置按 tickAt 在 210° 弧上顺时针映射（0.5 = 正上方）
  const mini = bandSvg(bars(100000), false, 1100)
  const cut = mini.match(/<mask id="(compact-cut-\d+)"[^>]*>.*?<line x1="([\d.]+)" y1="(-?[\d.]+)" x2="[\d.]+" y2="([\d.]+)" stroke="#000" stroke-width="2" transform="rotate\((-?[\d.]+) ([\d.]+) ([\d.]+)\)"\/><\/mask>/)!
  const [, id, x1, y1, y2, deg, rcx, rcy] = cut
  const [, sx, ex] = mini.match(/<path d="M([\d.]+) [\d.]+A18 18 0 1 1 ([\d.]+) /)!
  expect(Math.abs(Number(x1) - (Number(sx) + Number(ex)) / 2)).toBeLessThan(0.1)
  expect(rcx).toBe(x1)
  expect(Number(deg)).toBe(0)
  expect(Number(y1)).toBeLessThan(Number(rcy) - 18 - 2.35) // 径向线两端伸出描边外缘与内缘
  expect(Number(y2)).toBeGreaterThan(Number(rcy) - 18 + 2.35)
  expect(mini).toContain(`class="mtrack" mask="url(#${id})"`)
  expect(mini).toMatch(new RegExp(`class="mfill [a-z]+"(?: style="[^"]*")? mask="url\\(#${id}\\)"`))
  const quarter = bandSvg(bars(150000), false, 1100).match(/<line [^>]*transform="rotate\((-?[\d.]+) /)!
  expect(Number(quarter[1])).toBe(52.5)
  expect(bandSvg(bars(), false, 1100)).not.toContain('<mask')
})

test('模型窗口变化：summary 只为新窗口重读一次', ZH, async ($, on) => {
  mock.store(on, {})
  on('session.id', () => ({ value: 'compact-window' }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.authorize', () => ({ value: null }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  let usageCalls = 0
  on('session.usage', () => {
    usageCalls++
    const window = usageCalls === 1 ? 200000 : 1000000

    return {
      value: {
        startedAt: 0,
        context: {
          window,
          tokens: 80000,
          percent: 8,
          breakdown: { autoCompactThreshold: window / 2, isAutoCompactEnabled: true } as never,
        },
        rateLimits: [],
      },
    }
  })
  on('session.measure', ($, e) => ({ changed: e.changed }))

  await $.session.start(START as never)
  const changedWindow = {
    ...measure(8, 8, 63),
    context: { window: 1000000, tokens: 80000, percent: 8 },
  }
  await $.session.measure(changedWindow as never)
  await $.session.measure(changedWindow as never)

  expect(usageCalls).toBe(2)
})

test('浅色外观：工作底纹隐藏，不叠加深色描边或标签颜色', ZH, async () => {
  const source = bandSvg(EMPTY_BARS, true, 1100)
  expect(source).toContain('@media (prefers-color-scheme:light){.ultra-dither{display:none}}')
  expect(source).not.toContain('@media (prefers-color-scheme:light){.gauges text{')
  expect(source).not.toContain('@media (prefers-color-scheme:light){.mlab{')
})

test('休息时：不画紫色像素背景，Clawd 保持待机外观', ZH, async () => {
  const parts = bandSvgParts(EMPTY_BARS, false, 1100)
  const source = parts.gauges + parts.clawd
  expect(source).not.toContain('ultra-dither')
  expect(parts.gauges).toContain('viewBox="0 0 990 30"')
  expect(parts.clawd).toContain('viewBox="0 0 110 30"')
  expect(source).toContain('class="clawd mini"')
  expect(source).toContain('class="hop idle"')
  expect(source).toContain('class="shadow idle"')
  expect(source).not.toContain('class="clawd working')
  expect(source).not.toContain('@keyframes od')
})

test('缓存倒计时：共用定位样式，六十分钟精确显示，长 TTL 最多六十个分钟步进', () => {
  const bars = {
    from: null,
    to: {
      contextPercent: 42,
      contextTokens: 84000,
      contextWindow: 200000,
      session: { percent: 8 },
      weekly: { percent: 63 },
      cache: { rate: 92, read: 900000, write: 50000, fresh: 50000, turnRate: 92 },
    },
  } as unknown as Bars
  const sixty = bandSvg(bars, false, 1100, 'zh', undefined, { remainMs: 60 * 60000, ttlMs: 60 * 60000 })
  const long = bandSvg(bars, false, 1100, 'zh', undefined, { remainMs: 24 * 60 * 60000, ttlMs: 24 * 60 * 60000 })
  const sixtyGroup = sixty.match(/<g class="tm" transform="translate\([^"]+\)" style="font-size:10.5px">([\s\S]*?)<\/g>/)
  const longGroup = long.match(/<g class="tm" transform="translate\([^"]+\)" style="font-size:10.5px">([\s\S]*?)<\/g>/)
  const sixtyPosition = sixty.match(/<g class="tm" transform="translate\(([\d.]+) ([\d.]+)\)" style="font-size:10.5px">/)

  expect(sixtyGroup).not.toBeNull()
  expect(sixtyPosition).not.toBeNull()
  expect((sixtyGroup?.[1]!.match(/<text\b/g) ?? []).length).toBe(61)
  expect(sixtyGroup?.[1]).toContain('>60分</text>')
  expect(sixtyGroup?.[1]).toContain('>1分</text>')
  expect(sixtyGroup?.[1]).toContain('>已过期</text>')
  expect(sixtyGroup?.[1]).not.toMatch(/<text[^>]*\s[xy]=/)
  expect((longGroup?.[1]!.match(/<text\b/g) ?? []).length).toBe(62)
  expect(longGroup?.[1]).toContain('>1440分</text>')
  expect(longGroup?.[1]).toContain('>60分</text>')
})

test('样式分块：普通细条不带倒计时或万圣节样式，按需渲染才追加', () => {
  const plain = bandSvg(EMPTY_BARS, false, 1100)
  const timer = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, { remainMs: 60000, ttlMs: 60000 })
  const halloween = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 2, title: 'Clawd', halloween: true })

  expect(plain).toContain('.mlab{font-size:13px;')
  expect(plain).not.toContain('.num{font-size:12px;')
  expect(plain).not.toContain('.tm{font-weight:600;')
  expect(plain).not.toContain('@keyframes beg{')
  expect(timer).toContain('.tm{font-weight:600;')
  expect(timer).toContain('@media (prefers-color-scheme:light){.tm{fill:#77746C}.tm .warn{fill:#B26E12}}')
  expect(halloween).toContain('@keyframes beg{')
  expect(halloween).toContain('@media (prefers-color-scheme:light){.hw-q{fill:#C2603F}')
})

test('工具活动：细条仅在图标和首个读数之间留得下间距时显示图标', () => {
  const activity: Activity = { kind: 'working', icon: 'terminal' }
  const mini = bandSvg(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, activity)
  const miniAtMin = bandSvg(EMPTY_BARS, true, MIN_BAND_W, 'zh', undefined, undefined, activity)
  const narrowMini = bandSvg(EMPTY_BARS, true, 110, 'zh', undefined, undefined, activity)
  const miniClawd = mini.match(/class="clawd working[^"]* mini" transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)"/)
  const miniIcon = mini.match(/class="activity-icon terminal" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/)

  expect(mini).toContain('class="activity-icon terminal"')
  expect(miniClawd).not.toBeNull()
  expect(miniIcon).not.toBeNull()
  const miniClawdRight = Number(miniClawd?.[1]) + 16 * Number(miniClawd?.[2])
  const miniIconLeft = Number(miniClawd?.[1]) + Number(miniIcon?.[1]) * Number(miniClawd?.[2])
  expect(miniIconLeft).toBeGreaterThanOrEqual(miniClawdRight)
  expect(Math.abs(7 * Number(miniIcon?.[3]) * Number(miniClawd?.[2]) - 7 * (2 / 3) * MINI_U) < 0.01).toBe(true)
  expect(mini).not.toContain('class="glyph"')
  expect(mini).not.toContain('<g class="laptop">')
  const miniAtMinClawd = miniAtMin.match(/class="clawd working[^\"]* mini" transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)"/)
  const miniAtMinIcon = miniAtMin.match(/class="activity-icon terminal" transform="translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)"/)
  const miniAtMinFirstGauge = miniAtMin.match(/<g class="gauges">[\s\S]*?<rect x="([\d.]+)" y="0" width="[\d.]+" height="30"/)
  expect(miniAtMin).toContain('class="activity-icon terminal"')
  expect(miniAtMinClawd).not.toBeNull()
  expect(miniAtMinIcon).not.toBeNull()
  expect(miniAtMinFirstGauge).not.toBeNull()
  const miniIconRight =
    Number(miniAtMinClawd?.[1]) + (MINI_WALK_X + Number(miniAtMinIcon?.[1]) + 7 * Number(miniAtMinIcon?.[3])) * Number(miniAtMinClawd?.[2])
  expect(Number(miniAtMinFirstGauge?.[1])).toBeGreaterThanOrEqual(miniIconRight)
  expect(Number(mini.match(/<rect x="([\d.]+)" y="0" width="[\d.]+" height="30" fill="transparent"/)?.[1])).toBeGreaterThan(120)
  expect(narrowMini).not.toContain('class="activity-icon terminal"')
})

test('需要你、完成、压缩和睡眠：细条画对应姿势并遵守减弱动态设置', () => {
  const states: { activity: Activity; marker?: string; pose: string }[] = [
    { activity: { kind: 'needs-you', icon: 'question' }, marker: 'class="activity-icon question"', pose: '.needs-you .hop{animation:' },
    { activity: { kind: 'done' }, marker: 'class="done-sparkle"', pose: '.done .happy{opacity:1}' },
    { activity: { kind: 'compacting' }, marker: '.compacting .hop{--dip:.67', pose: '@keyframes compacting-squish' },
    { activity: { kind: 'sleep' }, marker: 'class="sleep-z"', pose: '.clawd.sleep{opacity:.5}' },
  ]

  for (const { activity, marker, pose } of states) {
    const src = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, activity)
    expect(src).toContain(`class="clawd mini ${activity.kind}`)
    expect(src).toContain(marker)
    expect(src).toContain(pose)
    expect(src).toContain('@media (prefers-reduced-motion:reduce)')
  }
  const sleep = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'sleep' })
  expect(sleep).toContain('class="sleep-eyes"')
})

test('反应：测试通过、失败、普通错误和发火在细条上都有对应像素姿势', () => {
  const reactions: { activity: Activity; markers: string[] }[] = [
    { activity: { kind: 'reaction', reaction: 'test-pass', icon: 'check' }, markers: ['class="activity-icon check"', 'class="reaction-confetti"', '.test-pass .armL'] },
    { activity: { kind: 'reaction', reaction: 'test-fail', icon: 'cross' }, markers: ['class="activity-icon cross"', 'class="reaction-x-eyes"', 'class="sweat"'] },
    { activity: { kind: 'reaction', reaction: 'oops', icon: 'cross' }, markers: ['class="activity-icon cross"', 'class="reaction-x-eyes"', '.oops .hop{animation:oops-shake'] },
    { activity: { kind: 'reaction', reaction: 'tantrum' }, markers: ['class="angry-eyes"', 'class="tantrum-steam"', '.tantrum .hop{animation:tantrum-stomp'] },
  ]

  for (const { activity, markers } of reactions) {
    const src = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, activity)
    expect(src).toMatch(new RegExp(`class="clawd mini reaction ${activity.reaction}`))
    for (const marker of markers) expect(src).toContain(marker)
    expect(src).toContain('@media (prefers-reduced-motion:reduce)')
  }
})

test('level hats: sprout for 2 to 4, cap for 5 to 9, none from 10 on; the bow tie and seasonal hats stay', () => {
  const strip = (level: number, date?: Date) =>
    bandSvg(EMPTY_BARS, false, 1100, 'zh', { level, title: 'Clawd', mood: date && moodAt(date)! }, undefined, undefined, 0)

  expect([1, 2, 4, 5, 9, 10, 25].map(level => gearOf(level).head)).toEqual([undefined, 'sprout', 'sprout', 'cap', 'cap', undefined, undefined])
  expect(strip(4)).toContain(SPROUT_FILL)
  expect(clawdBody(false, 4)).toContain(SPROUT_FILL)
  expect(strip(9)).toContain(MINI_CAP_FILL)
  expect(clawdBody(false, 9)).toContain(CAP_FILL)
  for (const level of [10, 25]) {
    for (const src of [strip(level), clawdBody(false, level)]) {
      for (const hat of [SPROUT_FILL, MINI_CAP_FILL, CAP_FILL]) expect(src).not.toContain(hat)
      expect(src).toContain(BOWTIE_FILL)
    }
  }
  expect(strip(10, new Date(2026, 11, 25, 12))).toContain('class="mood-hat santa"')
  expect(onTurn({ ...NEW_PET, xp: 4490, lastDay: '2026-10-05' }, { now: new Date(2026, 9, 5, 14), maxLimit: 0 }).events)
    .toEqual([{ kind: 'level', level: 10, gear: undefined }])
})

test('农历节日装扮：春节红帽加灯笼，端午粽子，中秋月饼，并替换早晨咖啡', () => {
  const at = (y: number, m: number, d: number, h: number, level = 9) =>
    bandSvg(EMPTY_BARS, false, 1100, 'zh', { level, title: `Clawd Lv.${level}`, mood: moodAt(new Date(y, m - 1, d, h))! })

  const spring = at(2026, 2, 16, 23)
  expect(spring).toContain('class="mood-hat horse"')
  expect(spring).toContain('class="mood-lantern"')
  expect(spring).not.toContain('class="mood-hat nightcap"')
  expect(spring).not.toContain(MINI_CAP_FILL)

  const zongzi = at(2026, 6, 19, 8, 1)
  expect(zongzi).toContain('class="mood-zongzi"')
  expect(zongzi).not.toContain('class="mood-coffee"')
  expect(zongzi).not.toContain('class="mood-hat')

  const mooncake = at(2026, 9, 25, 8, 1)
  expect(mooncake).toContain('class="mood-mooncake"')
  expect(mooncake).not.toContain('class="mood-coffee"')
  expect(mooncake).not.toContain('class="mood-hat')

  expect(at(2026, 2, 17, 8, 1)).not.toContain('class="mood-coffee"')
  expect(at(2026, 6, 1, 8, 1)).toContain('class="mood-coffee"')
  expect(at(2026, 6, 1, 8)).toContain(MINI_CAP_FILL)
})

test('时段和节日装扮：帽子优先级正确，细条保留帽子与咖啡但不画粒子', () => {
  const christmas = { level: 9, title: 'Clawd Lv.9', mood: moodAt(new Date(2026, 11, 25, 23))! }
  const christmasMini = bandSvg(EMPTY_BARS, false, 1100, 'zh', christmas)
  expect(christmasMini).toContain('class="mood-hat santa"')
  expect(christmasMini).not.toContain('class="mood-hat nightcap"')
  expect(christmasMini).not.toContain(MINI_CAP_FILL)
  expect(christmasMini).not.toContain('class="mood-particles')

  const newYear = { level: 9, title: 'Clawd Lv.9', mood: moodAt(new Date(2026, 11, 31, 23))! }
  const newYearMini = bandSvg(EMPTY_BARS, false, 1100, 'zh', newYear)
  expect(newYearMini).toContain('class="mood-hat tophat"')
  expect(newYearMini).not.toContain('class="mood-hat nightcap"')
  expect(newYearMini).not.toContain(MINI_CAP_FILL)
  expect(newYearMini).not.toContain('class="mood-fireworks"')

  const night = { level: 9, title: 'Clawd Lv.9', mood: moodAt(new Date(2026, 5, 1, 23))! }
  const nightMini = bandSvg(EMPTY_BARS, false, 1100, 'zh', night)
  expect(nightMini).toContain('class="mood-hat nightcap"')
  expect(nightMini).not.toContain(MINI_CAP_FILL)

  const morning = { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 5, 1, 8))! }
  const morningMini = bandSvg(EMPTY_BARS, false, 1100, 'zh', morning)
  expect(morningMini).toContain('class="mood-coffee"')
  expect(morningMini).not.toContain('class="mood-sun"')
  expect(morningMini).not.toContain('class="mood-particles')

  // 季节粒子只在展开时画，细条一律没有
  const spring = { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 2, 1, 12))! }
  const autumn = { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 8, 1, 12))! }
  expect(bandSvg(EMPTY_BARS, false, 1100, 'zh', spring)).not.toContain('class="mood-particles')
  expect(bandSvg(EMPTY_BARS, false, 1100, 'zh', autumn)).not.toContain('class="mood-particles')
})

test('浅色像素装饰：近白图块保留深色填色并提供浅色对比类', () => {
  const spinner = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'working', icon: 'spinner' })
  expect(spinner).toContain('class="activity-pixel pixel-w"')
  expect(spinner).toContain('.activity-pixel.pixel-w{fill:#F0EEE6}')
  expect(spinner).toContain('.activity-pixel.pixel-w,.activity-pixel.pixel-s{fill:#4D4A43}')
  expect(spinner).toContain('.activity-pixel.pixel-t{fill:#377C60}')
  expect(spinner).not.toContain('fill="#F0EEE6"')

  const sleeping = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'sleep' })
  expect(sleeping).toContain('class="sleep-z-pixel"')
  expect(sleeping).toContain('.sleep-z-pixel{fill:#F0EEE6}')
  expect(sleeping).toContain('.sleep-z-pixel{fill:#4D4A43}')
  expect(sleeping).not.toContain('fill="#F0EEE6"')

  const stressed = bandSvg({ from: null, to: { session: { percent: 95 } } } as unknown as Bars, false, 1100)
  expect(stressed).toContain('class="sweat"')
  expect(stressed).toContain('.sweat{fill:#8FD0FF}')
  expect(stressed).toContain('.sweat{fill:#2D7FB8}')

  const tantrum = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'reaction', reaction: 'tantrum' })
  expect(tantrum).toContain('class="steam-pixel-light"')
  expect(tantrum).toContain('.tantrum-steam .steam-pixel-light{fill:#D4D1C9}')
  expect(tantrum).toContain('.tantrum-steam .steam-pixel-light{fill:#5E5B54}')

  const testFail = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'reaction', reaction: 'test-fail', icon: 'cross' })
  expect(testFail).toContain('class="sweat"')
  expect(testFail).toContain('.sweat{fill:#8FD0FF}')
  expect(testFail).toContain('.sweat{fill:#2D7FB8}')
  const testPass = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'reaction', reaction: 'test-pass', icon: 'check' })
  expect(testPass).toContain('class="reaction-pixel-blue"')
  expect(testPass).toContain('.reaction-pixel-green{fill:#4B765D}')
  const done = bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, undefined, { kind: 'done' })
  expect(done).toContain('class="done-sparkle-pixel"')
  expect(done).toContain('.done-sparkle-pixel{fill:#8A5B00}')

  const winterMorning = { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 0, 15, 8))! }
  const winter = bandSvg(EMPTY_BARS, false, 1100, 'zh', winterMorning)
  expect(winter).toContain('class="mood-coffee-cup"')
  expect(winter).toContain('class="mood-coffee-handle"')
  expect(winter).toContain('.mood-coffee-cup{fill:#E7DDD0}')
  expect(winter).toContain('.mood-coffee-cup{fill:#5A4638}')
  expect(winter).toContain('.mood-steam{stroke:#6B6862}')
  expect(winter).not.toContain('fill="#E7DDD0"')

  const newYear = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 11, 31, 12))! })
  expect(newYear).toContain('.mood-blue{fill:#3C6F92}')
  const springFestival = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 1, 17, 12))! })
  expect(springFestival).toContain('class="mood-gold"')

  const christmas = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, 11, 25, 12))! })
  expect(christmas).toContain('.mood-paper-white{fill:#F4F2EC}')
  expect(christmas).toContain('.mood-paper-white{fill:#514E47}')

  const halloween = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 'Clawd Lv.1', halloween: true, askAgo: 0 } as never)
  expect(halloween).toContain('class="halloween-paper"')
  expect(halloween).toContain('class="halloween-neutral"')
  expect(halloween).toContain('class="halloween-gold"')
  expect(halloween).toContain('class="halloween-pink"')
  expect(halloween).toContain('class="halloween-orange"')
  expect(halloween).toContain('class="halloween-blue"')
  expect(halloween).toContain('.halloween-paper{fill:#514E47}')
  expect(halloween).toContain('.halloween-neutral{fill:#77746C}')
  expect(halloween).toContain('.halloween-pink[opacity=".55"]{opacity:1}')
  expect(halloween).toContain('.halloween-orange{fill:#B65B00}')
})

test('活动和反应覆盖时段、季节与节日装扮，睡眠仍可显示', () => {
  const pet = { level: 10, title: 'Clawd Lv.10', mood: moodAt(new Date(2026, 11, 25, 8))! }
  const active: { isWorking: boolean; activity: Activity }[] = [
    { isWorking: true, activity: { kind: 'working', icon: 'terminal' } },
    { isWorking: false, activity: { kind: 'needs-you', icon: 'bang' } },
    { isWorking: false, activity: { kind: 'compacting' } },
    { isWorking: false, activity: { kind: 'reaction', reaction: 'oops', icon: 'cross' } },
    { isWorking: false, activity: { kind: 'done' } },
  ]

  for (const { isWorking, activity } of active) {
    const src = bandSvg(EMPTY_BARS, isWorking, 1100, 'zh', pet, undefined, activity)
    // 圣诞帽在每个状态都戴着；干活时换成雪橇场景，帽子在场景里画
    if (isWorking) expect(src).toContain('class="scene sleigh"')
    else expect(src).toContain('class="mood-hat santa"')
    expect(src).not.toContain('class="mood-coffee"')
    expect(src).not.toContain('class="mood-particles')
  }

  const asleep = bandSvg(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'sleep' })
  expect(asleep).toContain('class="mood-hat santa"')
  expect(asleep).toContain('class="mood-coffee"')
})

test('圣诞节：待机摇铃铛，完成举礼物，其余状态和日子没有', () => {
  const svg = (date: Date | undefined, activity?: Activity, isWorking = false, level = 10) =>
    bandSvg(EMPTY_BARS, isWorking, 1100, 'zh', { level, title: `Clawd Lv.${level}`, mood: date ? moodAt(date) : undefined } as never, undefined, activity)
  const xmas = new Date(2026, 11, 25, 12)
  const has = (src: string, ...cls: string[]) => cls.map(c => src.includes(`class="${c}"`))

  expect(has(svg(xmas, { kind: 'idle' }), 'mood-bell', 'mood-hat santa', 'mood-gift')).toEqual([true, true, false])
  expect(has(svg(xmas, { kind: 'done' }), 'mood-gift', 'mood-hat santa', 'mood-bell')).toEqual([true, true, false])
  expect(has(svg(xmas, { kind: 'sleep' }), 'mood-hat santa', 'mood-bell', 'mood-gift')).toEqual([true, false, false])
  for (const activity of [
    { kind: 'needs-you', icon: 'bang' },
    { kind: 'compacting' },
    { kind: 'reaction', reaction: 'oops', icon: 'cross' },
  ] as Activity[])
    expect(has(svg(xmas, activity), 'mood-bell', 'mood-gift')).toEqual([false, false])

  const morning = svg(new Date(2026, 11, 25, 8), { kind: 'idle' })
  expect(has(morning, 'mood-bell', 'mood-coffee')).toEqual([true, false])

  for (const date of [new Date(2026, 11, 19, 12), new Date(2026, 11, 27, 12), undefined])
    for (const kind of ['idle', 'done'] as const)
      expect(has(svg(date, { kind }), 'mood-bell', 'mood-gift')).toEqual([false, false])
})

test('圣诞节举礼物时少一颗完成火花；铃铛浅色模式用自己的金色', () => {
  const sparkles = (date: Date) =>
    (bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 't', mood: moodAt(date) } as never, undefined, { kind: 'done' }).match(/class="done-sparkle"/g) ?? []).length
  expect(sparkles(new Date(2026, 11, 25, 12))).toBe(2)
  expect(sparkles(new Date(2026, 5, 1, 12))).toBe(3)

  const bell = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 't', mood: moodAt(new Date(2026, 11, 25, 12)) } as never)
  expect(bell).toContain('.bell-gold{fill:#F2C14E}')
  expect(bell).toContain('.bell-gold{fill:#E3A600}')
  expect(bell).toContain('.mood-gold{fill:#8A5B00}')
})

test('干活时：1100px 信息栏的 SVG 源码远低于宿主限制', ZH, async () => {
  const mini = bandSvgParts(EMPTY_BARS, true, 1100)
  for (const source of [mini.clawd, mini.gauges]) {
    expect(source.length).toBeLessThan(131072)
  }
})

test('SVG 尺寸：五环变化、工作图标和万圣节倒计时装扮均控制在四万五千字符内', () => {
  const snap = (n: number) => ({
    contextPercent: n,
    contextTokens: n * 2000,
    contextWindow: 200000,
    session: { percent: n, resetsAt: '2026-10-15T16:00:00.000Z' },
    weekly: { percent: Math.min(100, n + 8), resetsAt: '2026-10-20T12:00:00.000Z' },
    fable: { percent: Math.min(100, n + 14), resetsAt: '2026-10-20T12:00:00.000Z' },
    cache: { rate: 92, read: 900000, write: 50000, fresh: 50000, turnRate: 92 },
  })
  const moving = { from: snap(49), to: snap(100) } as unknown as Bars
  const idleSnap = snap(100)
  const idle = bandSvgParts({ from: idleSnap, to: idleSnap } as unknown as Bars, false, 1400)
  const halloweenMood = { level: 6, title: 'Clawd Lv.6', halloween: true, askAgo: 0, mood: moodAt(new Date(2026, 9, 31, 8)) }
  const working = bandSvgParts(moving, true, 1400, 'zh', halloweenMood, undefined, { kind: 'working', icon: 'terminal' })
  const decorated = bandSvgParts(moving, false, 1400, 'zh', halloweenMood, { remainMs: 3600000, ttlMs: 3600000 })

  expect(working.clawd).toContain('class="activity-icon terminal"')
  expect(working.gauges).toContain('class="ultra-dither"')
  expect(working.clawd).toContain('class="ultra-dither"')
  expect(decorated.clawd).toContain('id="hwtimer"')
  expect(decorated.clawd).toContain('class="mood-coffee"')
  expect(decorated.gauges).toContain('class="tm"')
  expect(decorated.gauges).toContain('Fable')
  expect(Math.max(idle.clawd.length, idle.gauges.length, working.clawd.length, working.gauges.length, decorated.clawd.length, decorated.gauges.length)).toBeLessThan(45000)
})

test('终端：不画信息栏，读数写进页脚状态行', ZH, async ($, on) => {
  const statuses: (string | undefined)[] = []
  on('session.surfaces', () => ({ value: ['terminal'] }))
  on('ui.status', ($, e) => {
    statuses.push(e.text)

    return { value: undefined }
  })
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))

  expect(statuses.at(-1)).toMatch(/42%.*8%.*63%/)
  const ui = await $.ui.mount({ ...BAND(false), surface: 'terminal' })
  expect(await ui.findAll({ type: 'Text' })).toEqual([])
  expect(await ui.findAll({ type: 'Svg' })).toEqual([])
})

test('桌面：只有桌面会话时不设状态行', ZH, async ($, on) => {
  const statuses: (string | undefined)[] = []
  on('session.surfaces', () => ({ value: ['desktop'] }))
  on('ui.status', ($, e) => {
    statuses.push(e.text)

    return { value: undefined }
  })
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))

  expect(statuses).toEqual([])
})

test('桌面：细条是两张显式宽高、背景透明的 SVG；Clawd 变化时跳一下，播完收成静止', ZH, async ($, on) => {
  const clock = mock.clock(on)
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))

  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(JSON.stringify(await ui.drawn())).not.toContain('"Client"')
  expect(await ui.findAll({ type: 'Button' })).toEqual([])
  const svgNodes = await ui.findAll({ type: 'Svg' })
  expect(svgNodes).toHaveLength(2)
  expect(svgNodes[0]!.props?.width).toBe(110)
  expect(svgNodes[1]!.props?.width).toBe(DEFAULT_DESKTOP_BAND_WIDTH - 110)
  expect(svgNodes.every(node => node.props?.isInteractive === true)).toBe(true)
  const first = (await svgOf(ui))!
  expect(first.props?.width).toBe(DEFAULT_DESKTOP_BAND_WIDTH)
  expect(first.props?.height).toBe(H_MINI)
  expect(first.props?.isInteractive).toBe(true)

  await clock.advance(1400)
  await ui.redraw()
  const settled = (await svgOf(ui))!
  expect(settled.props?.alt).toBe('上下文 42%，5 小时额度 8%，每周额度 63%，缓存命中 —；Claude 在休息')
  // 背景透明：不铺底色；配色方案声明成 light dark，小窗口跟着 App 外观走，两边一致就不会垫底
  expect(String(settled.props?.source)).not.toContain('class="bg"')
  expect(String(settled.props?.source)).toContain(':root{color-scheme:light dark;background:transparent}')
  expect(String(settled.props?.source)).toContain('style="color-scheme:light dark;background:transparent"')
  // 浅色外观：轨道和文字有浅色版
  expect(String(settled.props?.source)).toContain('.mtrack{stroke:#D9D6CC}')
  expect(String(settled.props?.source)).toContain('class="mlab">缓存命中')
  expect(String(settled.props?.source)).toContain('class="hop idle"')

  await $.session.measure(measure(57, 8, 63))
  await ui.redraw()
  const moving = String((await svgOf(ui))!.props?.source)
  // 数值变了：细条上的百分比直接换成新值；Clawd 跳一下
  expect(moving).toContain('class="mval marc">57</text>')
  expect(moving).toContain('class="hop once"')

  await clock.advance(1400)
  await ui.redraw()
  const after = String((await svgOf(ui))!.props?.source)
  expect(after).toContain('class="hop idle"')
  expect((await svgOf(ui))!.props?.alt).toContain('上下文 57%')
})

test('一分钟内 AbovePrompt 的 pose-only 重画复用 gauges source 字节串', ZH, async ($, on) => {
  const now = Date.now()
  mock.store(on, {})
  const clock = mock.clock(on, { now })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  on('tool.call', () => ({ result: {} as never }))
  await $.session.start({ cwd: '/tmp', surface: 'desktop', isInteractive: true } as never)
  await $.turn.complete({
    answer: 'ok',
    durationMs: 1000,
    isAborted: false,
    turnId: 'pose-memo',
    reason: 'answer',
    usage: { model: 'claude-opus-5-5', input_tokens: 50, output_tokens: 40, cache_read_input_tokens: 900, cache_creation_input_tokens: 50 },
  } as never)
  await clock.advance(6600)

  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const [clawdBefore, gaugesBefore] = await svgSourcesOf(ui)
  await clock.advance(600)
  await $.tool.call({ tool: 'Bash', command: 'pwd' } as never)
  await ui.redraw()
  const [clawdAfter, gaugesAfter] = await svgSourcesOf(ui)

  expect(gaugesAfter).toBe(gaugesBefore)
  expect(clawdAfter).not.toBe(clawdBefore)
})

test('Clawd：干活时进入 working 姿势，额度 ≥90% 冒汗', ZH, async ($, on) => {
  // a plain spring day: on a winter day the working class gains ' skating'. A past one, so measure()'s resets stay ahead
  mock.clock(on, { now: new Date(2026, 3, 6, 12).getTime() })
  on('session.measure', ($, e) => ({ changed: e.changed }))
  const idle = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const busy = await $.ui.mount({ ...BAND(true), surface: 'desktop' })
  expect(String((await svgOf(idle))!.props?.alt)).toContain('Claude 在休息')
  expect(String((await svgOf(idle))!.props?.source)).not.toContain('class="clawd working')
  expect(String((await svgOf(busy))!.props?.alt)).toContain('Claude 正在干活')
  expect(String((await svgOf(busy))!.props?.source)).toContain('class="clawd working mini"')

  await $.session.measure(measure(30, 92, 50))
  await idle.redraw()
  expect(String((await svgOf(idle))!.props?.source)).toContain('class="sweat"')
  expect(String((await svgOf(idle))!.props?.source)).toContain('class="clawd stressed mini"')
})

const turn = (read: number, write: number, fresh: number, agentId?: string) => ({
  answer: 'ok',
  durationMs: 1000,
  isAborted: false,
  turnId: `t${read}`,
  reason: 'answer' as const,
  ...(agentId ? { agentId } : {}),
  usage: { model: 'claude-opus-5-5', input_tokens: fresh, output_tokens: 10, cache_read_input_tokens: read, cache_creation_input_tokens: write },
})

test('缓存命中：按轮累计（读取 ÷ 读取+写入+未走缓存），子代理不算，第四个读数显示', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })

  // 第一轮 80/(80+10+10)=80%；第二轮 190/(190+0+10)=95%；累计 270/300=90%
  await $.turn.complete(turn(80, 10, 10))
  await $.turn.complete(turn(190, 0, 10))
  // 子代理的轮次不计入
  await $.turn.complete(turn(0, 500, 500, 'agent-1'))
  await ui.redraw()
  const svg = (await svgOf(ui))!
  expect(String(svg.props?.alt)).toContain('缓存命中 90%')
  expect(String(svg.props?.source)).toContain('class="mlab">缓存命中')
  expect(String(svg.props?.source)).toContain('<title>缓存命中 90%')
  expect(String(svg.props?.source)).toContain('读取 270')
})

test('主回合：提示、读数、完成和七秒内计时器的 state.set 总量不超过七次且没有空写', ZH, async ($, on) => {
  const clock = mock.clock(on, { now: new Date(2026, 9, 15, 12).getTime() })
  mock.store(on, {})
  const writes: { key: string; value: unknown; previous: unknown }[] = []
  on('state.set', ($, e, next) => {
    writes.push({ key: e.key, value: e.value, previous: e.previous })

    return next(e)
  })
  on('session.id', () => ({ value: 'main-turn' }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000, tokens: 80000, percent: 40 }, rateLimits: [] } }))
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('session.authorize', () => ({ value: null }))
  await $.session.start(START as never)
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  writes.length = 0

  await $.prompt.submit({ text: 'continue', asUser: true } as never)
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete({
    answer: 'ok',
    durationMs: 1000,
    isAborted: false,
    turnId: 'write-count',
    reason: 'answer',
    usage: { model: 'claude-opus-5-5', input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  } as never)
  await clock.advance(7000)
  await ui.redraw()

  // 七次有效写入：bars（session.measure）、cache、warm、report、pet、bars（turn.complete）、week。
  expect(writes.length).toBeLessThanOrEqual(7)
  expect(writes.every(write => JSON.stringify(write.value) !== JSON.stringify(write.previous))).toBe(true)
})

test('100% 放进弧里：三位数用小字号', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(500, 0, 0))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const src = String((await svgOf(ui))!.props?.source)
  expect(String((await svgOf(ui))!.props?.alt)).toContain('缓存命中 100%')
  // 另外三个两位数以内的读数是常规字号，100 的那个带 w3
  expect(src.match(/class="mval marc">/g)?.length).toBe(3)
  expect(src.match(/class="mval marc w3">100</g)).toHaveLength(1)
})

test('细条：数据刷新保持细条，没有展开 / 收起按钮', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })

  const mini = (await svgOf(ui))!
  expect(mini.props?.height).toBe(H_MINI)
  expect(String(mini.props?.source)).toContain(' mini"')
  expect(await ui.findAll({ type: 'Button' })).toEqual([])

  await $.session.measure(measure(57, 8, 63))
  await ui.redraw()
  expect((await svgOf(ui))!.props?.height).toBe(H_MINI)
  expect(await ui.findAll({ type: 'Button' })).toEqual([])
})

test('细条排布均匀：左右留白相等，从预留工具图标后的 Clawd 边缘计算间距', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const src = String((await svgOf(ui))!.props?.source)
  const items = [...src.matchAll(new RegExp(`<rect x="([\\d.]+)" y="0" width="([\\d.]+)" height="${H_MINI}" fill="transparent"\\/>`, 'g'))].map(m => [Number(m[1]), Number(m[2])])
  expect(items).toHaveLength(4)
  const near = (a: number, b: number) => Math.abs(a - b) < 0.6
  const miniReservedEdge = 15 + 26 * 3 + 17 // MINI_X + MINI_LAYOUT_W + MINI_ACTIVITY_RESERVE
  const gaps = [items[0]![0]! - miniReservedEdge, ...[1, 2, 3].map(i => items[i]![0]! - (items[i - 1]![0]! + items[i - 1]![1]!))]
  for (const g of gaps) expect(near(g, gaps[0]!)).toBe(true)
  expect(src).toContain('transform="translate(15 ')
  expect(near(DEFAULT_DESKTOP_BAND_WIDTH - (items[3]![0]! + items[3]![1]!), 15)).toBe(true)
})

// ───────── 跟随系统语言 ─────────

const START = { cwd: '/tmp', surface: 'desktop' as const, isInteractive: true }

// ───────── 语言 / 放松模式 ─────────
const EN = { options: { language: 'en' } }
const AUTO = { options: { language: 'auto' } }

type UsagePetHarness = Parameters<TestBody>

function testStore(on: UsagePetHarness[1], entries: Record<string, unknown>) {
  const data = new Map<string, unknown>(Object.entries(entries).map(([key, value]) => [key, JSON.parse(JSON.stringify(value))]))
  const writeWaiters = new Map<string, Array<() => void>>()
  on('store.get', ($, e) => ({ value: data.get(e.key) }))
  on('store.set', ($, e) => {
    data.set(e.key, JSON.parse(JSON.stringify(e.value)))
    writeWaiters.get(e.key)?.shift()?.()

    return { value: undefined }
  })
  on('store.delete', ($, e) => {
    data.delete(e.key)

    return { value: undefined }
  })
  on('store.keys', () => ({ value: [...data.keys()] }))

  return {
    data,
    waitForWrites(key: string, count = 1) {
      const pending = writeWaiters.get(key) ?? []
      writeWaiters.set(key, pending)
      return Promise.all(Array.from({ length: count }, () => new Promise<void>(resolve => pending.push(resolve))))
    },
  }
}

async function startWithStore($: UsagePetHarness[0], on: UsagePetHarness[1], entries: Record<string, unknown>) {
  const store = testStore(on, entries)
  mock.clock(on)
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.authorize', () => ({ value: null }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.start(START as never)

  return store
}

function failingStore(on: UsagePetHarness[1]) {
  on('store.get', () => {
    throw new Error('store get failed')
  })
  on('store.set', () => {
    throw new Error('store set failed')
  })
  on('store.keys', () => ({ value: [] }))
  on('store.delete', () => ({ value: undefined }))
}

// 跑一次 session.start，环境变量和 macOS 系统语言列表都由测试给定
async function startAuto(
  $: Parameters<TestBody>[0],
  on: Parameters<TestBody>[1],
  env: Record<string, string>,
  appleLanguages: string | null,
) {
  mock.store(on, {})
  mock.env(on, env)
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  const asked: string[][] = []
  on('process.run', ($, e) => {
    asked.push([...e.argv])
    if (appleLanguages === null) {
      return { deny: 'no defaults command (not macOS)' }
    }

    return { value: { exitCode: 0, stdout: appleLanguages, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  await $.session.start(START as never)

  return asked
}

test('旧的 prefs（pinned、dither）被忽略，不再读也不再写', ZH, async ($, on) => {
  const store = await startWithStore($, on, { prefs: { pinned: true, dither: false } })
  const ui = await $.ui.mount({ ...BAND(true), surface: 'desktop' })

  expect((await svgOf(ui))!.props?.height).toBe(H_MINI)
  expect(String((await svgOf(ui))!.props?.source)).not.toContain('ultra-dither')
  expect(store.data.get('prefs')).toEqual({ pinned: true, dither: false })
})

test('/clawd 和 /clawd-dither 命令已移除，只注册 /clawd-card', ZH, async ($, on) => {
  const registered: string[] = []
  mock.store(on, {})
  mock.clock(on)
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.authorize', () => ({ value: null }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('command.register', ($, e) => {
    registered.push(e.name)

    return { value: { command: e.name } }
  })
  await $.session.start(START as never)

  expect(registered).toEqual(['clawd-card'])
})

test('session.start 忽略 store 里旧的展开偏好：仍然是细条', ZH, async ($, on) => {
  const store = await startWithStore($, on, { prefs: { pinned: true } })
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect((await svgOf(ui))!.props?.height).toBe(H_MINI)
  expect(store.data.get('prefs')).toEqual({ pinned: true })
})

test('session.start 对空 prefs 画细条', ZH, async ($, on) => {
  await startWithStore($, on, {})
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect((await svgOf(ui))!.props?.height).toBe(H_MINI)
})

test('session.start 不从 store 读旧的 dither 偏好：点阵保持默认关闭', ZH, async ($, on) => {
  await startWithStore($, on, { prefs: { dither: false } })
  const ui = await $.ui.mount({ ...BAND(true), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.source)).not.toContain('ultra-dither')
})

const USAGE_42 = () => ({
  value: {
    startedAt: 0,
    context: { window: 200000, tokens: 84000, percent: 42 },
    rateLimits: [
      { kind: 'five_hour', percentUsed: 8, resetsAt: new Date(Date.now() + 50 * 60000).toISOString() },
      { kind: 'seven_day', percentUsed: 50, resetsAt: new Date(Date.now() + 3 * 86400000).toISOString() },
    ],
  },
})

// Mocks a session whose id the test can change, the way /clear, /resume and /branch do.
function sessionWithId(on: UsagePetHarness[1]) {
  const current = { id: 'first' }
  const registered = { count: 0 }
  on('session.id', () => ({ value: current.id }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('prompt.submit', ($, e) => ({ text: e.text, origin: e.origin }))
  on('session.authorize', () => ({ value: null }))
  on('session.usage', USAGE_42)
  on('command.register', ($, e) => {
    registered.count++

    return { value: { command: e.name } }
  })

  return { current, registered }
}

test('换了会话 id（/clear、/resume、/branch）：下一次 prompt.submit 重新读回等级和额度读数，且不重复注册命令', ZH, async ($, on) => {
  const store = testStore(on, {})
  mock.clock(on)
  const { current, registered } = sessionWithId(on)
  await $.session.start(START as never)
  expect(registered.count).toBe(1)

  current.id = 'second'
  store.data.set('prefs', { pinned: true, dither: false })
  store.data.set('pet', { xp: 320, turns: 30, streak: 2, lastDay: '2026-10-05', achievements: [] })
  await $.prompt.submit({ text: 'hello', asUser: true } as never)

  const ui = await $.ui.mount({ ...BAND(true), surface: 'desktop' })
  const [clawd, gauges] = await ui.findAll({ type: 'Svg' })
  expect(clawd?.props?.height).toBe(H_MINI)
  expect(String(clawd?.props?.alt)).toContain('Lv.3')
  expect(String(gauges?.props?.alt)).toContain('每周额度 50%')
  expect(`${String(clawd?.props?.source)}${String(gauges?.props?.source)}`).not.toContain('ultra-dither')
  expect(registered.count).toBe(1)
})

test('会话 id 没变：prompt.submit 不重读', ZH, async ($, on) => {
  const store = testStore(on, {})
  mock.clock(on)
  const { registered } = sessionWithId(on)
  await $.session.start(START as never)

  store.data.set('prefs', { pinned: true })
  await $.prompt.submit({ text: 'hello', asUser: true } as never)

  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect((await svgOf(ui))!.props?.height).toBe(H_MINI)
  expect(registered.count).toBe(1)
})

test('/resume 换了会话 id 之后跟随系统语言重新生效，不会停在英文默认值', AUTO, async ($, on) => {
  mock.store(on, {})
  mock.env(on, { LANG: 'zh_CN.UTF-8' })
  const { current } = sessionWithId(on)
  await $.session.start(START as never)

  current.id = 'second'
  await $.prompt.submit({ text: 'hello', asUser: true } as never)

  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('上下文')
})

test('store 读写失败时启动和主回合仍可完成', ZH, async ($, on) => {
  mock.clock(on)
  failingStore(on)
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.authorize', () => ({ value: null }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))

  await $.session.start(START as never)
  await $.turn.complete({
    answer: 'ok',
    durationMs: 1000,
    isAborted: false,
    turnId: 'prefs-store-failure',
    reason: 'answer',
    usage: { model: 'claude-opus-5-5', input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 },
  } as never)

})

test('prefs 里的旧值（含非布尔值）一律忽略，点阵保持默认关闭', ZH, async ($, on) => {
  await startWithStore($, on, { prefs: { pinned: 'true', dither: 0 } })
  const ui = await $.ui.mount({ ...BAND(true), surface: 'desktop' })

  const svg = (await svgOf(ui))!
  expect(svg.props?.height).toBe(H_MINI)
  expect(String(svg.props?.source)).not.toContain('ultra-dither')
})

test('英文界面：language = en 时标签、重置时间、读屏描述都是英文', EN, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const svg = (await svgOf(ui))!
  const src = String(svg.props?.source)
  expect(svg.props?.alt).toBe('Context 42%, 5-hour 8%, Weekly 63%, Cache hit —; Claude is resting')
  expect(src).toContain('class="mlab">Context<')
  expect(src).toContain('class="mlab">Cache hit<')
  expect(src).toContain('Resets ')
  expect(src).not.toContain('重置')
  expect(src).not.toContain('上下文')
})

test('英文界面：四项仍然左右留白相等，从预留工具图标后的 Clawd 边缘计算间距', EN, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  await $.session.measure(measure(42, 8, 63))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const src = String((await svgOf(ui))!.props?.source)
  const items = [...src.matchAll(new RegExp(`<rect x="([\\d.]+)" y="0" width="([\\d.]+)" height="${H_MINI}" fill="transparent"\\/>`, 'g'))].map(m => [Number(m[1]), Number(m[2])])
  expect(items).toHaveLength(4)
  const near = (a: number, b: number) => Math.abs(a - b) < 0.6
  const miniReservedEdge = 15 + 26 * 3 + 17
  const gaps = [items[0]![0]! - miniReservedEdge, ...[1, 2, 3].map(i => items[i]![0]! - (items[i - 1]![0]! + items[i - 1]![1]!))]
  for (const g of gaps) expect(near(g, gaps[0]!)).toBe(true)
  expect(src).toContain('transform="translate(15 ')
  expect(near(DEFAULT_DESKTOP_BAND_WIDTH - (items[3]![0]! + items[3]![1]!), 15)).toBe(true)
})

test('信息栏渲染出错：回退到后续渲染器', ZH, async ($, on) => {
  mock.store(on, {})
  mock.clock(on)
  on('state.get', () => ({ deny: 'state read failed' }))
  let fallbackCalls = 0
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    fallbackCalls++
    const { Text } = $.ui.resolve(e)

    return <Text>fallback</Text>
  })

  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(fallbackCalls).toBe(1)
  expect(await ui.find({ type: 'Text', text: 'fallback' })).toBeDefined()
})

test('跟随系统：环境变量是中文 → 中文，不去问 macOS', AUTO, async ($, on) => {
  const asked = await startAuto($, on, { LANG: 'zh_CN.UTF-8' }, '("en-US")')
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('上下文')
  expect(asked).toHaveLength(0)
})

test('跟随系统：环境变量为空、macOS 首选英文（en-MY, zh-Hans-MY）→ 英文', AUTO, async ($, on) => {
  const asked = await startAuto($, on, {}, '(\n    "en-MY",\n    "zh-Hans-MY"\n)\n')
  expect(asked[0]).toEqual(['defaults', 'read', '-g', 'AppleLanguages'])
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('Context')
})

test('跟随系统：环境变量为空、macOS 首选中文（zh-Hans-CN）→ 中文', AUTO, async ($, on) => {
  await startAuto($, on, {}, '(\n    "zh-Hans-CN",\n    en\n)\n')
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('上下文')
})

test('跟随系统：不是 macOS（没有 defaults 命令）也能正常显示', AUTO, async ($, on) => {
  await startAuto($, on, {}, null)
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toMatch(/上下文|Context/)
})

test('跟随系统（Windows）：环境变量为空、显示语言中文（zh-CN）→ 中文，问的是 PowerShell 不是 defaults', AUTO, async ($, on) => {
  const asked = await startAuto($, on, { OS: 'Windows_NT' }, 'zh-CN\r\n')
  expect(asked).toHaveLength(1)
  expect(asked[0]![0]!).toBe('powershell.exe')
  expect(asked[0]).toContain('(Get-UICulture).Name')
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('上下文')
})

test('跟随系统（Windows）：显示语言英文（en-US）→ 英文', AUTO, async ($, on) => {
  await startAuto($, on, { OS: 'Windows_NT' }, 'en-US\r\n')
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('Context')
})

test('跟随系统：启动不等待慢语言检测，检测完成后信息栏切换中文', AUTO, async ($, on) => {
  mock.store(on, {})
  mock.clock(on)
  mock.env(on, {})
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))

  let release!: () => void
  let markDetectionStarted!: () => void
  let markChineseStored!: () => void
  const gate = new Promise<void>(resolve => (release = resolve))
  const detectionStarted = new Promise<void>(resolve => (markDetectionStarted = resolve))
  const chineseStored = new Promise<void>(resolve => (markChineseStored = resolve))
  on('process.run', async () => {
    markDetectionStarted()
    await gate

    return { value: { exitCode: 0, stdout: '(\n    "zh-Hans-CN",\n    en\n)\n', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('state.set', ($, e, next) => {
    if (e.key === 'lang' && e.value === 'zh') markChineseStored()

    return next(e)
  })

  const sessionStart = $.session.start(START as never)
  await detectionStarted
  const systemTimers = globalThis as unknown as { setTimeout: (run: () => void, ms: number) => unknown; clearTimeout: (timer: unknown) => void }
  let startTimeout: unknown
  const resolvedWhileDetectionPending = await Promise.race([
    sessionStart.then(() => true),
    new Promise<boolean>(resolve => {
      startTimeout = systemTimers.setTimeout(() => resolve(false), 100)
    }),
  ])
  systemTimers.clearTimeout(startTimeout)
  release()
  await sessionStart
  await chineseStored

  expect(resolvedWhileDetectionPending).toBe(true)
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.alt)).toContain('上下文')
})

test('放松模式：缓存命中 ≥90% 戴墨镜；同时额度告急则只冒汗不戴墨镜', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(95, 0, 5))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.source)).toMatch(/class="clawd[^"]* chill"/)

  // 额度告急：冒汗优先
  await $.session.measure(measure(42, 93, 63))
  await ui.redraw()
  const src = String((await svgOf(ui))!.props?.source)
  expect(src).toMatch(/class="clawd[^"]* stressed/)
  expect(src).not.toMatch(/class="clawd[^"]* chill"/)
})

test('放松模式：缓存命中低于 90% 不戴墨镜', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(80, 10, 10))
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  expect(String((await svgOf(ui))!.props?.source)).not.toMatch(/class="clawd[^"]* chill"/)
})

test('放松模式 + 干活：墨镜和干活两种状态同时挂在 Clawd 上（干活时墨镜摘下）', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(95, 0, 5))
  const ui = await $.ui.mount({ ...BAND(true), surface: 'desktop' })
  const src = String((await svgOf(ui))!.props?.source)
  expect(src).toMatch(/class="clawd working[^"]* chill"/)
  expect(src).toContain('.chill.working .shades{animation:none;opacity:0}')
})

test('放松模式 + 睡眠或完成：眼睛静止闭合；待你状态仍保持睁眼', () => {
  const chillBars: Bars = {
    from: null,
    to: {
      contextPercent: 20,
      contextTokens: 40000,
      contextWindow: 200000,
      session: { percent: 10 },
      weekly: { percent: 20 },
      cache: { rate: 92, read: 920, write: 40, fresh: 40 },
    },
  }
  const sleeping = bandSvg(chillBars, false, 900, 'zh', undefined, undefined, { kind: 'sleep' })
  const done = bandSvg(chillBars, false, 900, 'zh', undefined, undefined, { kind: 'done' })
  const needsYou = bandSvg(chillBars, false, 900, 'zh', undefined, undefined, { kind: 'needs-you', icon: 'bang' })
  const reaction = bandSvg(chillBars, false, 900, 'zh', undefined, undefined, { kind: 'reaction', reaction: 'oops', icon: 'cross' })

  expect(sleeping).toContain('.sleep .eyes{opacity:0;animation:none}')
  expect(done).toContain('.done .eyes{opacity:0;animation:none}')
  expect(sleeping).toContain('.sleep .shades{opacity:0;animation:none}')
  expect(done).toContain('.done .shades{opacity:0;animation:none}')
  expect(needsYou).toContain('.needs-you .eyes{opacity:1;animation:none;transform:scale(1.25);transform-origin:center}')
  expect(needsYou).toContain('.needs-you .shades{opacity:0;animation:none}')
  expect(reaction).toContain('.reaction .eyes,.reaction .shades{opacity:0;animation:none}')
})

test('窗口变窄：信息栏宽度跟着收，加上右侧预留也不超过可用宽度；内容逐级收，不出右边界', EN, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(990000, 140000, 5000))
  for (const cols of [140, 115, 105, 70, 58, 45, 40]) {
    const band = { ...BAND(false), props: { ...BAND(false).props, bodyColumns: cols }, viewport: { columns: cols, rows: 40 }, surface: 'desktop' as const }
    const svg = (await svgOf(await $.ui.mount(band)))!
    const width = Number(svg.props?.width)
    // 可用宽度 = 每列 8px − 右侧 8px；SVG、右侧预留和安全余量不超过它。
    if (cols * BODY_COLUMN_WIDTH - BODY_RIGHT_INSET >= MIN_BAND_W + BAND_SAFETY_PX) {
      expect(width + BAND_SAFETY_PX).toBeLessThanOrEqual(cols * BODY_COLUMN_WIDTH - BODY_RIGHT_INSET)
    }
    const src = String(svg.props?.source)
    const items = [...src.matchAll(new RegExp(`<rect x="([\\d.]+)" y="0" width="([\\d.]+)" height="${H_MINI}" fill="transparent"\\/>`, 'g'))].map(m => Number(m[1]) + Number(m[2]))
    expect(items.length).toBeGreaterThanOrEqual(2)
    expect(items.length).toBeLessThanOrEqual(4)
    expect(Math.max(...items)).toBeLessThanOrEqual(width - 14 + 0.6)
    // 收掉的文字还在悬停提示里
    expect(src).toContain('<title>Context 42% · 84,000 / 200,000 tokens</title>')
  }
})

test('细条在中英文窄窗口都按优先级隐藏读数并保持等间距', () => {
  const dropOrder = ['cost', 'f', 'k', 'w']

  for (const lang of ['zh', 'en'] as const) {
    const fullTitles = [...bandSvgParts(ALL_GAUGES_BARS, false, 1000, lang, undefined, undefined, undefined, 0).gauges.matchAll(/<title>(.*?)<\/title>/g)]
      .map(match => match[1]!)
    const narrowTitles = bandSvgParts(ALL_GAUGES_BARS, false, 270, lang, undefined, undefined, undefined, 0).hidden

    expect(narrowTitles).toEqual(
      [T[lang].cost, T[lang].fable, T[lang].cache, T[lang].weekly].map(label => fullTitles.find(title => title.startsWith(label))),
    )

    const miniWidths = [...Array.from({ length: 58 }, (_, i) => 500 - i * 4), 270]
    for (const width of miniWidths) {
      const parts = bandSvgParts(ALL_GAUGES_BARS, false, width, lang, undefined, undefined, undefined, 0)
      const blocks = gaugeBlocks(parts.gauges, H_MINI)

      expect(parts.hidden.length).toBeLessThanOrEqual(4)
      expect(hiddenGaugeIds(parts.hidden, lang)).toEqual(dropOrder.slice(0, parts.hidden.length))
      expect(blocks.length).toBe(6 - parts.hidden.length)
      expect(blocks.length).toBeGreaterThanOrEqual(2)
      expect(Math.max(...blocks.map(([x, w]) => x! + w!))).toBeLessThanOrEqual(width - MINI_X + 0.6)
      expectEvenGaugeSpacing(blocks, width, MINI_X + 26 * 3 + 17, MINI_X)
    }
  }
})

test('隐藏圆环不影响 gaugesKey，显示圆环仍会使 key 改变', () => {
  const narrow = bandSvgParts(ALL_GAUGES_BARS, false, 270, 'en', undefined, undefined, undefined, 0)
  const hiddenWeeklyChanged = bandSvgParts(
    { ...ALL_GAUGES_BARS, to: { ...ALL_GAUGES_BARS.to!, weekly: { percent: 97 } } } as Bars,
    false,
    270,
    'en',
    undefined,
    undefined,
    undefined,
    0,
  )
  const shownSessionChanged = bandSvgParts(
    { ...ALL_GAUGES_BARS, to: { ...ALL_GAUGES_BARS.to!, session: { percent: 21 } } } as Bars,
    false,
    270,
    'en',
    undefined,
    undefined,
    undefined,
    0,
  )

  expect(hiddenGaugeIds(narrow.hidden, 'en')).toEqual(['cost', 'f', 'k', 'w'])
  expect(narrow.gaugesKey).toContain('"id":"c"')
  expect(narrow.gaugesKey).toContain('"id":"s"')
  expect(narrow.gaugesKey).not.toContain('"id":"w"')
  expect(hiddenWeeklyChanged.gaugesKey).toBe(narrow.gaugesKey)
  expect(shownSessionChanged.gaugesKey).not.toBe(narrow.gaugesKey)

  const timed = bandSvgParts(ALL_GAUGES_BARS, false, 1000, 'en', undefined, { remainMs: 3600000, ttlMs: 3600000, startedAt: 0 }, undefined, 0)
  const minuteLater = bandSvgParts(ALL_GAUGES_BARS, false, 1000, 'en', undefined, { remainMs: 3540000, ttlMs: 3600000, startedAt: 0 }, undefined, 60000)
  const hiddenTimer = bandSvgParts(ALL_GAUGES_BARS, false, 270, 'en', undefined, { remainMs: 3600000, ttlMs: 3600000, startedAt: 0 }, undefined, 0)

  expect(minuteLater.gaugesKey).toBe(timed.gaugesKey)
  expect(hiddenTimer.gaugesKey).toBe(narrow.gaugesKey)
})

test('隐藏的每周额度达到 90% 时 Clawd 仍然冒汗', () => {
  const bars = {
    ...ALL_GAUGES_BARS,
    to: { ...ALL_GAUGES_BARS.to!, weekly: { percent: 97 } },
  } as Bars
  const parts = bandSvgParts(bars, false, 270, 'en', undefined, undefined, undefined, 0)

  expect(hiddenGaugeIds(parts.hidden, 'en')).toContain('w')
  expect(parts.clawd).toContain('class="sweat"')
})

test('Clawd 悬停文字会列出隐藏圆环，中英文正常宽度不增加隐藏行', ZH, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(80, 10, 10))

  const normal = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const normalClawd = String((await normal.findAll({ type: 'Svg' }))[0]!.props?.source)
  expect(normalClawd).not.toContain(T.zh.hiddenNarrow)

  const narrow = await $.ui.mount({ ...BAND(false), props: { ...BAND(false).props, bodyColumns: 30 }, surface: 'desktop' })
  const narrowClawd = String((await narrow.findAll({ type: 'Svg' }))[0]!.props?.source)
  expect(narrowClawd).toContain(`${T.zh.hiddenNarrow}\n· ${T.zh.cache}`)
  expect(narrowClawd).toContain(`\n· ${T.zh.weekly}`)
})

test('Clawd uses translated hidden-gauge hover lines in English', EN, async ($, on) => {
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.measure(measure(42, 8, 63))
  await $.turn.complete(turn(80, 10, 10))

  const narrow = await $.ui.mount({ ...BAND(false), props: { ...BAND(false).props, bodyColumns: 30 }, surface: 'desktop' })
  const narrowClawd = String((await narrow.findAll({ type: 'Svg' }))[0]!.props?.source)
  expect(narrowClawd).toContain(`${T.en.hiddenNarrow}\n· ${T.en.cache}`)
  expect(narrowClawd).toContain(`\n· ${T.en.weekly}`)
})

// ───────── 细条上的预测耗尽提示 ─────────

const PACE_NOW = new Date(2026, 9, 10, 14).getTime()
const paceBars = (sessionPercent = 50) =>
  ({
    from: null,
    to: {
      contextPercent: 42,
      contextTokens: 84000,
      contextWindow: 200000,
      session: { percent: sessionPercent, resetsAt: new Date(PACE_NOW + 4 * 3600000).toISOString() },
      weekly: { percent: 10, resetsAt: new Date(PACE_NOW + 3 * 86400000).toISOString() },
      cache: { rate: 92, read: 900, write: 50, fresh: 50 },
    },
  }) as unknown as Bars

test('细条：5 小时额度消耗过快时，弧后面直接显示 ~HH:MM（告警色），完整句子仍在悬停提示里', () => {
  const at = new Date(PACE_NOW + 3600000)
  const time = `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
  for (const lang of ['zh', 'en'] as const) {
    const svg = bandSvg(paceBars(), false, 1100, lang, undefined, undefined, undefined, PACE_NOW)

    expect(svg).toContain(`<g class="tm" transform="translate(`)
    // the 5-hour reset is ahead, so the mark and the time are separate texts (see the reset time tests)
    expect(svg).toContain(tag('~', time, 'warn'))
    expect(svg).toContain(T[lang].paceWarning(time))
    expect(svg).toContain('.tm .warn{fill:#FFCB7A}')
    expect(svg).toContain('.tm .warn{fill:#B26E12}')
    expect(svg.match(/class="warn"[^>]*>~/g)).toHaveLength(1)
  }
})

test('细条：没有预测耗尽告警就没有提示元素，输出和宽度不变', () => {
  // no reset time either: it is a hint of its own
  const calm = bandSvg(resetBars({ sessionIn: '' }), false, 1100, 'en', undefined, undefined, undefined, PACE_NOW)

  expect(calm).not.toContain('class="warn"')
  expect(calm).not.toContain('class="tm"')
  expect(calm).not.toContain('.tm{font-weight:600;')
})

test('细条：窄窗口先去掉预测耗尽提示，再降档，不会少一个读数', () => {
  const bars = paceBars()
  const itemCount = (svg: string) => svg.match(/height="30" fill="transparent"/g)?.length ?? 0
  let sawBoth = false
  for (let width = 700; width >= 270; width -= 2) {
    const withPace = bandSvgParts(bars, false, width, 'en', undefined, undefined, undefined, PACE_NOW).gauges
    const calm = bandSvgParts(paceBars(10), false, width, 'en', undefined, undefined, undefined, PACE_NOW).gauges
    // 带告警的读数个数、标签步骤和没有告警时相同（只有提示本身被收掉）
    expect(itemCount(withPace)).toBe(itemCount(calm))
    expect(withPace.match(/class="mlab"/g)?.length ?? 0).toBe(calm.match(/class="mlab"/g)?.length ?? 0)
    expect(withPace.match(/class="mtrack"/g)?.length ?? 0).toBe(calm.match(/class="mtrack"/g)?.length ?? 0)
    // 所有读数不出右边界
    const right = [...withPace.matchAll(/<rect x="([\d.]+)" y="0" width="([\d.]+)" height="30" fill="transparent"/g)].map(m => Number(m[1]) + Number(m[2]))
    expect(Math.max(...right)).toBeLessThanOrEqual(width - 14 + 0.6)
    if (withPace.includes('class="warn"')) sawBoth = true
    else if (sawBoth) break
  }
  expect(sawBoth).toBe(true)
  // 窄到放不下时提示已经收掉，但读数还在
  const narrow = bandSvgParts(bars, false, 270, 'en', undefined, undefined, undefined, PACE_NOW).gauges
  expect(narrow).not.toContain('class="warn"')
  expect(itemCount(narrow)).toBeGreaterThanOrEqual(2)
})

// ───────── reset time on the strip ─────────

const clockOf = (ms: number) => {
  const at = new Date(ms)
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}
// The notes after the arcs, as [y, contents]
const notesOf = (svg: string) => [...svg.matchAll(/<g class="tm" transform="translate\([\d.]+ ([\d.]+)\)" style="font-size:10.5px">(.*?)<\/g>/g)].map(m => [m[1], m[2]])
const tag = (mark: string, time: string, cls: string) => `<text class="${cls}" x="9.5" text-anchor="end">${mark}</text><text class="${cls}" x="10">${time}</text>`
// 5-hour and weekly readings; the 5-hour one resets `sessionIn` ms after PACE_NOW
const resetBars = ({ session = 10, weekly = 10, sessionIn = 4 * 3600000 as number | string } = {}) => {
  const bars = paceBars()
  bars.to!.session = { percent: session, resetsAt: typeof sessionIn === 'number' ? new Date(PACE_NOW + sessionIn).toISOString() : sessionIn }
  bars.to!.weekly = { percent: weekly, resetsAt: new Date(PACE_NOW + 3 * 86400000).toISOString() }
  return bars
}
const stripAt = (bars: Bars, width = 1100, now = PACE_NOW) => bandSvgParts(bars, false, width, 'en', undefined, undefined, undefined, now)

test('strip: the 5-hour gauge shows its reset time as ↻HH:MM in muted grey, on the single-line baseline', () => {
  const svg = stripAt(resetBars({ weekly: 10 })).gauges
  expect(notesOf(svg)).toEqual([['18.80', tag('↻', clockOf(PACE_NOW + 4 * 3600000), 'rst')]])
  expect(svg).toContain('.tm .rst{fill:#A8A59C}')
  expect(svg).toContain('@media (prefers-color-scheme:light){.tm .rst{fill:#77746C}}')
  // on the 5-hour gauge
  expect(svg).toMatch(/<title>5-hour 10%[^<]*<\/title>(?:(?!<title>).)*class="rst"/)
  // a run-out time on another gauge keeps its own drawing
  expect(notesOf(stripAt(resetBars({ weekly: 90 })).gauges)[1]?.[1]).toMatch(/^<text class="warn">~[A-Z]\w\w \d\d:\d\d<\/text>$/)
})

test('strip: with a run-out time too, the two stack with their first digits at the same x', () => {
  const svg = stripAt(resetBars({ session: 50 })).gauges
  expect(notesOf(svg)).toEqual([
    ['12.60', tag('~', clockOf(PACE_NOW + 3600000), 'warn')],
    ['25.00', tag('↻', clockOf(PACE_NOW + 4 * 3600000), 'rst')],
  ])
  const xs = [...svg.matchAll(/<g class="tm" transform="translate\(([\d.]+) /g)].map(m => m[1])
  expect(xs[0]).toBe(xs[1])
})

test('strip: no reset time once it has passed or without a valid one', () => {
  for (const sessionIn of [0, -60000, 'soon', '']) {
    expect(stripAt(resetBars({ sessionIn })).gauges).not.toContain('class="rst"')
  }
})

test('strip: the gauges memo key changes when the reset time goes out', () => {
  const bars = resetBars({ sessionIn: 3600000 })
  const before = stripAt(bars, 1100, PACE_NOW + 3600000 - 1)
  expect(stripAt(bars, 1100, PACE_NOW + 3600000 - 60000).gaugesKey).toBe(before.gaugesKey)
  expect(stripAt(bars, 1100, PACE_NOW + 3600000 + 1000).gaugesKey).not.toBe(before.gaugesKey)
})

test('strip: a narrow window drops a lone reset time before any run-out time, and never a gauge for a note', () => {
  const count = (s: string, re: RegExp) => s.match(re)?.length ?? 0
  // a weekly run-out time on another day starts with the weekday
  const weeklyOut = /class="warn">~[A-Z]/g
  for (const [session, weekly] of [[50, 10], [10, 90], [50, 90]] as const) {
    let resetDroppedFirst = false
    for (let width = 800; width >= 270; width -= 1) {
      const svg = stripAt(resetBars({ session, weekly }), width).gauges
      const without = stripAt(resetBars({ session, weekly, sessionIn: -60000 }), width).gauges
      for (const re of [/height="30" fill="transparent"/g, /class="mlab"/g, /class="mtrack"/g]) expect(count(svg, re)).toBe(count(without, re))
      // calm 5-hour limit: the weekly run-out time shows wherever it shows without a reset time
      if (session === 10) expect(count(svg, weeklyOut)).toBe(count(without, weeklyOut))
      // paced 5-hour limit: the stacked pair is one slot, so its run-out time never shows without the reset time
      else expect(count(svg, /class="warn">~\d/g)).toBe(0)
      if (!svg.includes('class="rst"') && svg.includes('class="warn"')) resetDroppedFirst = true
    }
    if (session === 10) expect(resetDroppedFirst).toBe(true)
  }
})

test('strip: the note slot is as wide as the wider of its two lines, measured as text', () => {
  const widthOf = (bars: Bars) => Number(/<title>5-hour[^<]*<\/title>(?:<mask.*?<\/mask>)?<rect x="[\d.]+" y="0" width="([\d.]+)"/.exec(stripAt(bars).gauges)![1])
  const plain = widthOf(resetBars({ sessionIn: '' }))
  const slot = 6 + textWidth(`↻${clockOf(PACE_NOW + 4 * 3600000)}`, 10.5)
  expect(Math.abs(widthOf(resetBars()) - plain - slot)).toBeLessThan(0.11)
  expect(Math.abs(widthOf(resetBars({ session: 50 })) - plain - slot)).toBeLessThan(0.11)
})

// ───────── colour means closeness to the gauge's own ceiling ─────────

// One gauge of the strip: from its title to the next one
const gaugeOf = (svg: string, title: string) => svg.slice(svg.indexOf(`<title>${title} `)).split('<title>')[1]!
// The Context gauge at `percent`; compactAt is in tokens of a 200,000 window (160000 = the mark at 80%), 0 leaves it unset
const contextAt = (percent: number, compactAt = 160000) => {
  const bars = {
    from: null,
    to: { contextPercent: percent, contextTokens: percent * 2000, contextWindow: 200000, ...(compactAt ? { compactAt } : {}), session: { percent: 10 } },
  } as unknown as Bars
  const svg = gaugeOf(bandSvgParts(bars, false, 1180, 'en').gauges, 'Context')
  return {
    fill: svg.match(/class="mfill ([^"]*)"/)?.[1],
    colour: svg.match(/class="mfill [^"]*" style="--cd:([^;]+);/)?.[1],
    dash: Number(svg.match(/stroke-dasharray="([\d.]+) 100"/)?.[1]),
    number: svg.match(/text-anchor="middle" class="mval marc([^"]*)"/)?.[1],
  }
}

test('strip: Context is coloured by how close it is to the compaction mark, never past orange', () => {
  // far from the mark: green, number plain
  expect(contextAt(20)).toMatchObject({ fill: 'ramp', colour: 'hsl(152 36% 48%)', number: '' })
  // 62.4% of an 80% mark is level 78, 64% is level 80: the number takes the colour from there
  expect(contextAt(62.4)).toMatchObject({ colour: 'hsl(36 80% 58%)', number: '' })
  expect(contextAt(64)).toMatchObject({ number: ' ramp' })
  // near, at and past the mark: orange at most, no pulse
  for (const percent of [72, 79, 80, 96, 100]) {
    expect(contextAt(percent)).toMatchObject({ fill: 'ramp', colour: 'hsl(18 72% 58%)', number: percent === 100 ? ' w3 ramp' : ' ramp' })
  }
})

test('strip: without a compaction mark Context turns red and pulses like the limits', () => {
  expect(contextAt(96, 0)).toMatchObject({ fill: 'ramp danger', number: ' ramp' })
  expect(contextAt(96, 0).colour).toBe(rampColors(96).dark)
  expect(contextAt(72, 0)).toMatchObject({ fill: 'ramp', colour: rampColors(72).dark, number: '' })
})

test('strip: the Context fill stops before the compaction notch until the mark is reached', () => {
  const arc = (18 * 210 * Math.PI) / 180
  // where the round cap ends, and where the 2px notch starts, in px along the arc
  const capEnd = (dash: number) => (dash / 100) * arc + 4.7 / 2
  for (const percent of [76, 78, 79, 79.9]) expect(capEnd(contextAt(percent).dash)).toBeLessThanOrEqual(0.8 * arc - 1 + 0.05)
  // well below the mark, and from the mark on, the dash is the percent itself
  for (const percent of [1, 20, 74, 80, 90]) expect(contextAt(percent).dash).toBe(percent)
  // a mark lower than the cap itself still leaves a visible dot
  expect(contextAt(0.5, 2000).dash).toBeGreaterThan(0)
})

test('strip: the run-out time is amber only within 1 h for 5-hour and 24 h for the weekly windows', () => {
  const HOUR = 3600000
  // at 75% the run-out is a third of the elapsed time away: 1 h after 3 h of 5, 24 h after 3 days of 7
  const at = (now: number) => {
    const bars = paceBars(10)
    bars.to!.session = { percent: 75, resetsAt: new Date(PACE_NOW + 2 * HOUR).toISOString() }
    bars.to!.weekly = { percent: 75, resetsAt: new Date(PACE_NOW + 4 * 24 * HOUR).toISOString() }
    bars.to!.fable = bars.to!.weekly
    return stripAt(bars, 1600, now)
  }
  const classes = (now: number) => ['5-hour', 'Weekly', 'Fable weekly'].map(title => gaugeOf(at(now).gauges, title).match(/class="(\w+)"[^>]*>~/)?.[1])
  // exactly 1 h and 24 h away
  expect(classes(PACE_NOW)).toEqual(['warn', 'warn', 'warn'])
  // three minutes later each is a minute further away than that
  expect(classes(PACE_NOW + 3 * 60000)).toEqual(['rst', 'rst', 'rst'])
  // same bars, only the closeness differs
  const one = (now: number) => {
    const bars = paceBars(10)
    bars.to!.session = { percent: 75, resetsAt: new Date(PACE_NOW + 2 * HOUR).toISOString() }
    return stripAt(bars, 1100, now).gaugesKey
  }
  expect(one(PACE_NOW + 3 * 60000)).not.toBe(one(PACE_NOW))
  expect(one(PACE_NOW - 60000)).toBe(one(PACE_NOW))
})

test('strip: each label ends 8px before its own arc or value, light greys unchanged', () => {
  const bars = paceBars(10)
  const labelEnds = (svg: string) => [...svg.matchAll(/<text x="([\d.]+)" y="19\.7" class="mlab">/g)].map(m => Number(m[1]))
  const wide = stripAt(bars, 1100).gauges
  const arcs = [...wide.matchAll(/<path d="M([\d.]+) [\d.]+A18 18 0 1 1 ([\d.]+) [\d.]+" pathLength="100" class="mtrack"/g)]
  expect(labelEnds(wide)).toHaveLength(arcs.length)
  labelEnds(wide).forEach((end, i) => {
    const left = (Number(arcs[i]![1]) + Number(arcs[i]![2])) / 2 - 18 - 4.7 / 2
    expect(Math.abs(left - end - 8)).toBeLessThan(0.11)
  })
  // the label + percent tier
  const narrow = [360, 340, 320, 300, 280].map(width => stripAt(bars, width).gauges).find(svg => !svg.includes('class="mtrack"') && svg.includes('class="mlab"'))!
  const values = [...narrow.matchAll(/<text x="([\d.]+)" y="19\.7" class="mval">/g)].map(m => Number(m[1]))
  labelEnds(narrow).forEach((end, i) => expect(Math.abs(values[i]! - end - 8)).toBeLessThan(0.11))
  expect(wide).toContain('.mlab{font-size:13px;fill:#A8A59C;text-anchor:end}')
  expect(wide).toContain('.mlab{fill:#77746C}')
})

// Cells of spritePath output, in its own sprite pixels
const spriteCells = (svg: string) =>
  [...svg.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)].flatMap(m => Array.from({ length: +m[3]! }, (_, i) => ({ x: +m[1]! + i, y: +m[2]! })))
// Topmost y of the SVG shapes in a fragment (rect y, circle cy-r, path d coordinates).
const topY = (svg: string): number => {
  const ys: number[] = []
  for (const m of svg.matchAll(/<rect [^>]*?\by="(-?[\d.]+)"/g)) ys.push(+m[1]!)
  for (const m of svg.matchAll(/<circle [^>]*?cy="(-?[\d.]+)" r="(-?[\d.]+)"/g)) ys.push(+m[1]! - +m[2]!)
  // sprite paths are in 1/3 cells
  for (const c of spriteCells(svg)) ys.push(c.y / 3)
  for (const m of svg.matchAll(/ d="([^"]+)"/g)) {
    if (/h\d+v1h/.test(m[1]!)) continue
    for (const seg of m[1]!.matchAll(/([MLQVHZ])([^MLQVHZ]*)/g)) {
      const n = (seg[2]!.match(/-?\d*\.?\d+/g) ?? []).map(Number)
      if (seg[1] === 'V') ys.push(...n)
      else if (seg[1] !== 'H') ys.push(...n.filter((_, i) => i % 2 === 1))
    }
  }
  return Math.min(...ys)
}

test('细条里的等级帽子和万圣节巫师帽：顶端不高于节日迷你帽，不被细条上沿裁掉', () => {
  const moods = [new Date(2026, 11, 25, 12), new Date(2026, 11, 31, 12), new Date(2026, 1, 16, 12), new Date(2026, 5, 1, 23)]
  const bound = Math.min(...moods.map((d) => topY(clawdBody(false, 1, false, '', moodAt(d), true).match(/<g class="mood-hat [^"]*">.*?<\/g>/)![0])))
  expect(bound).toBeLessThan(0.1)
  for (const [level, halloween] of [[2, false], [5, false], [1, true]] as const) {
    const body = clawdBody(false, level, halloween, '', undefined, true)
    const hat = body.match(/<g class="mood-hat [^"]*">.*?<\/g>/)![0]
    expect(topY(hat)).toBeGreaterThanOrEqual(bound)
    expect(topY(hat)).toBeLessThan(1)
  }
})

// ───────── strip hats: the head drops and the hat stands above it ─────────
const fnv = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0)!, 0x01000193) >>> 0, 0x811c9dc5)
// rects of a fragment in 1/3-cell units (= strip px)
const units = (svg: string) =>
  [...svg.matchAll(/<rect x="(-?[\d.]+)" y="(-?[\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => {
    const [x, y, w, h] = m.slice(1).map(v => Math.round(Number(v) * 3)) as [number, number, number, number]

    return { x, y, right: x + w, bottom: y + h }
  })
const legsOf = (body: string) => body.match(/<g class="legs">.*?<\/g><\/g>/)![0]
const HATS: [string, number, boolean, Date | undefined][] = [
  ['beanie', 1, false, new Date(2027, 0, 6, 12)],
  ['nightcap', 1, false, new Date(2026, 5, 1, 23)],
  ['santa', 1, false, new Date(2026, 11, 25, 12)],
  ['tophat', 1, false, new Date(2026, 11, 31, 12)],
  ['horse', 1, false, new Date(2026, 1, 16, 12)],
  ['cap', 5, false, undefined],
  ['witch', 1, true, undefined],
]

test('strip without a standing hat: the picture is the pinned one from before the head could drop', () => {
  const body = (stressed: boolean, level: number) => clawdBody(stressed, level, false, '', undefined, true)
  for (const [svg, length, hash] of [
    [body(false, 1), 3826, 2497273170],
    [body(true, 10), 4577, 2645118927],
  ] as const) {
    expect(svg.length).toBe(length)
    expect(fnv(svg)).toBe(hash)
    expect(svg).not.toContain('translate(0')
  }
  const bars = (percent: number): Bars => ({ from: null, to: { contextWindow: 200000, session: { percent } } })
  const after = (svg: string) => svg.slice(svg.indexOf('</style>') + 8)
  const pet = { level: 10, title: 'Clawd' }
  const now = 1_800_000_000_000
  expect(fnv(after(bandSvgParts(bars(20), false, 1100, 'zh', pet, { remainMs: -1, ttlMs: 300000 }, { kind: 'sleep' }, now).clawd))).toBe(2121284514)
  expect(fnv(after(bandSvgParts(bars(95), false, 1100, 'zh', pet, undefined, { kind: 'reaction', reaction: 'test-fail' }, now).clawd))).toBe(3914850427)
})

test('strip hats: cover the head, stay inside the strip and off the eyes, and the feet do not move', () => {
  const bare = clawdBody(false, 1, false, '', undefined, true)
  for (const [name, level, halloween, at] of HATS) {
    const body = clawdBody(false, level, halloween, '', at ? moodAt(at) : undefined, true)
    const group = body.match(new RegExp(`<g class="mood-hat ${name}">.*?</g>`))![0]
    const hat = [...units(group), ...spriteCells(group).map(c => ({ x: c.x, y: c.y, right: c.x + 1, bottom: c.y + 1 }))]
    const covered = (row: number, from: number, to: number) =>
      Array.from({ length: to - from }, (_, i) => i + from).every(x => hat.some(r => r.x <= x && x < r.right && r.y <= row && row < r.bottom))
    // the approved top hat and animals start row 6 at the head's top row (columns 7-40); every other row and hat spans 6-41
    const inset = name === 'tophat' || name === 'horse' ? 1 : 0
    expect([covered(6, 6 + inset, 42 - inset), covered(7, 6, 42)]).toEqual([true, true])
    // nothing of the head is painted above row 7, so no orange shows beside the crown
    for (const m of body.split('<g class="mood-hat')[0]!.matchAll(/<rect x="[\d.]+" y="([\d.]+)" [^>]*fill="#(?:D97757|E99B80|DE8264|C96B4D)"/g)) expect(Math.round(Number(m[1]) * 3)).toBeGreaterThanOrEqual(7)
    for (const r of hat) expect(r.y).toBeGreaterThanOrEqual(0)
    // eyes: columns 12-14 and 33-35, top row 6 + the drop of 4
    for (const r of hat) if ([[12, 15], [33, 36]].some(([a, b]) => r.x < b! && r.right > a!)) expect(r.bottom).toBeLessThanOrEqual(10)
    expect(legsOf(body)).toBe(legsOf(bare))
    expect(body).toContain('<g transform="translate(0 1)"><g class="armL">')
    expect(body).toContain('<g transform="translate(0 1.333)"><g class="eyes">')
    expect(body).toMatch(/<g class="happy">.*?<\/g><g class="cheek">.*?<\/g><\/g>/)
  }
  // the report card is drawn full size and never drops
  expect(clawdBody(false, 5)).not.toContain('translate(0')
})

test('strip: the white-pompom colour is loaded only with a hat that has one', () => {
  const at = (d: Date) => bandSvgParts(EMPTY_BARS, false, 1100, 'zh', { level: 5, title: 'Clawd', mood: moodAt(d) }).clawd
  for (const d of [new Date(2027, 0, 6, 12), new Date(2026, 11, 25, 12), new Date(2026, 5, 1, 23)]) expect(at(d)).toContain('.hat-fur{fill:#B9B3A6}')
  expect(at(new Date(2027, 3, 6, 12))).not.toContain('hat-fur')
})

test('sprite hats: top hat, twelve animals and sprout, idle and juggling, once each, in the strip and off the eyes', () => {
  // lunar new year's day of 2026 to 2037, then new year's eve and a plain spring day for the sprout
  const heads: [SpriteHat | 'sprout', Date][] = [
    ...([['horse', 2026, 2, 17], ['goat', 2027, 2, 6], ['monkey', 2028, 1, 26], ['rooster', 2029, 2, 13], ['dog', 2030, 2, 3], ['pig', 2031, 1, 23],
      ['rat', 2032, 2, 11], ['ox', 2033, 1, 31], ['tiger', 2034, 2, 19], ['rabbit', 2035, 2, 8], ['dragon', 2036, 1, 28], ['snake', 2037, 2, 15],
      ['tophat', 2026, 12, 31]] as const).map(([name, y, m, d]): [SpriteHat, Date] => [name, new Date(y, m - 1, d, 12)]),
    ['sprout', new Date(2027, 3, 6, 12)],
  ]
  const fnvCells = (cells: { x: number; y: number }[]) => cells.map(c => `${c.x},${c.y}`).sort()
  const expected = (rows: string[], dx: number) => fnvCells(spriteCells(spritePath(rows, HAT_PALETTE)).map(c => ({ x: c.x + dx, y: c.y })))
  const HIGHLIGHT = '<rect x="2.333" y="1.333" width="11.333" height="0.333" fill="#E99B80"/>'
  for (const [name, at] of heads) {
    const sprout = name === 'sprout'
    const pet = { level: sprout ? 2 : 12, title: 'Clawd', mood: moodAt(at)! }
    const draw = (agents: number, activity: Activity) => bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, activity, 0, agents, false).clawd
    const fur = (sprout ? BIG_SPROUT : BIG_HATS[name]).join('').includes('U')

    const idle = draw(0, { kind: 'idle' })
    const groups = [...idle.matchAll(new RegExp(`<g class="mood-hat ${name}"><g transform="translate\\((\\d+) 0\\) scale\\(\\.33333\\)" style="transform-box:view-box;transform-origin:0 0" shape-rendering="crispEdges">(.*?)</g></g>`, 'g'))]
    expect(groups.length).toBe(1)
    const dx = +groups[0]![1]! * 3
    const cells = spriteCells(groups[0]![2]!).map(c => ({ x: c.x + dx, y: c.y }))
    expect(fnvCells(cells)).toEqual(expected(sprout ? BIG_SPROUT : BIG_HATS[name], sprout ? 18 : 0))
    for (const c of cells) expect(c.x >= 0 && c.x < 48 && c.y >= 0).toBe(true)
    // eyes and cheeks start at rows 10 and 16; the hat ends above them
    expect(Math.max(...cells.map(c => c.y))).toBeLessThan(sprout ? 5 : 10)
    expect(idle).toContain('<g transform="translate(0 1.333)"><g class="eyes">')
    expect(idle.includes(HIGHLIGHT)).toBe(sprout)
    expect(idle.includes('.hat-fur{fill:#B9B3A6}')).toBe(fur)
    if (sprout) for (const c of cells) expect(c.y < 4 || (c.y === 4 && c.x >= 21 && c.x <= 24)).toBe(true)

    const juggle = draw(2, { kind: 'working', icon: 'terminal' })
    const small = sprout ? SMALL_SPROUT : SMALL_HATS[name]
    const art = spritePath(small, HAT_PALETTE)
    expect(juggle.split(art).length).toBe(2)
    expect(juggle).toContain(JUGGLE(name, pet.level >= 3))
    for (const c of spriteCells(art)) {
      // drawn at translate(6 8), the sprout 12 further right; eyes start at row 8 of the taller small Clawd
      const x = c.x + (sprout ? 12 : 0)
      expect(x + 6 >= 0 && x + 6 < 48 && c.y >= 0 && c.y < 7).toBe(true)
      if (sprout) expect(c.y < 3 || (c.y === 3 && (x === 16 || x === 17))).toBe(true)
    }
    expect(juggle.includes('.hat-fur{fill:#B9B3A6}')).toBe(small.join('').includes('U'))
    for (const svg of [idle, juggle]) expect(svg.length).toBeLessThan(45000)
  }
})

test('strip hats: every face part and held thing moves with the head or the claw, and only when a hat is on', () => {
  const bars: Bars = { from: null, to: { contextWindow: 200000, session: { percent: 20 } } }
  const strip = (level: number, activity: Activity, more: object = {}) => bandSvgParts(bars, false, 1100, 'zh', { level, title: 'Clawd', ...more }, undefined, activity).clawd
  const HEAD = '<g transform="translate(0 1.333)">'
  for (const [activity, part] of [
    [{ kind: 'sleep' }, '<g class="sleep-eyes">'],
    [{ kind: 'reaction', reaction: 'test-fail' }, '<g class="reaction-x-eyes">'],
    [{ kind: 'reaction', reaction: 'test-fail' }, '<path class="sweat"'],
    [{ kind: 'reaction', reaction: 'tantrum' }, '<g class="angry-eyes">'],
    [{ kind: 'reaction', reaction: 'tantrum' }, '<g class="tantrum-steam">'],
  ] as [Activity, string][]) {
    expect(strip(5, activity)).toContain(HEAD + part)
    expect(strip(1, activity)).toContain(part)
    expect(strip(1, activity)).not.toContain('transform="translate(0 ')
  }
  expect(strip(1, { kind: 'idle' }, { halloween: true, askAgo: 0 })).toContain(HEAD + '<g opacity="0"><set')
  // things at the right claw go down one cell, the lantern half a cell so it stays in the strip
  const held = (at: Date, cls: string) => strip(5, { kind: 'idle' }, { mood: moodAt(at) }).match(new RegExp(`<g transform="translate\\(0 ([\\d.]+)\\)"><g class="${cls}"`))![1]
  expect(held(new Date(2027, 0, 6, 19), 'mood-cocoa')).toBe('1')
  expect(held(new Date(2027, 3, 6, 8), 'mood-coffee')).toBe('1')
  expect(held(new Date(2026, 11, 25, 12), 'mood-bell')).toBe('1')
  expect(held(new Date(2026, 1, 17, 12), 'mood-lantern')).toBe('0.5')
  expect(strip(5, { kind: 'done' }, { mood: moodAt(new Date(2026, 11, 25, 12)) })).toContain('<g transform="translate(0 1)"><g class="mood-gift"')
  expect(strip(5, { kind: 'idle' }, { mood: moodAt(new Date(2027, 6, 2, 12)) })).toContain(ICE_CREAM_HATTED)
  expect(strip(1, { kind: 'idle' }, { mood: moodAt(new Date(2027, 6, 2, 12)) })).toContain(ICE_CREAM)
})

test('细条里的 Clawd 画在 1/3 格网格上：只用矩形，坐标是 1/3 格的整数倍（120% 缩放下 1 个屏幕像素），并关闭抗锯齿', () => {
  const looks: [number, boolean, Date | undefined][] = [
    [1, false, undefined], [2, false, undefined], [3, false, undefined], [5, false, undefined], [10, false, undefined],
    [1, true, undefined],
    [1, false, new Date(2026, 11, 25, 12)], [1, false, new Date(2026, 11, 31, 12)], [1, false, new Date(2026, 1, 16, 12)], [1, false, new Date(2026, 5, 1, 23)],
  ]
  for (const [level, halloween, at] of looks) {
    for (const stressed of [false, true]) {
      // 南瓜桶是矢量画的，不在这条规则里
      const whole = clawdBody(stressed, level, halloween, '', at ? moodAt(at) : undefined, true).split('<g class="hw-pail"')[0]!
      // sprite hats are paths on the same 1/3 grid (checked cell by cell in 'sprite hats'); everything else stays rects
      const body = whole.replace(/<g transform="translate\(\d+ 0\) scale\(\.33333\)" style="[^"]*" shape-rendering="crispEdges">(?:<path (?:fill|class)="[^"]+" d="(?:M\d+ \d+h\d+v1h-\d+z)+"\/>)+<\/g>/g, '')
      expect(/<(path|circle|ellipse|line)\b| rx=/.test(body)).toBe(false)
      for (const m of body.matchAll(/ (?:x|y|width|height)="(-?[\d.]+)"/g)) expect(Math.abs(+m[1]! * 3 - Math.round(+m[1]! * 3)) < 0.01).toBe(true)
    }
  }
  const { clawd } = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', { level: 5, title: 'Clawd' })
  expect(clawd).toContain('.breath rect:not([rx]),.shadow rect{shape-rendering:crispEdges}')
  expect(clawd).toContain('<g class="shadow idle"><rect x="2.667" y="9.667" width="10.667" height="0.333"/>')
})


test('细条高 30px：一格 3px（100% 缩放下对齐像素）；120% 缩放时 Clawd 和点阵缩到 5/6，一格仍是 3 个屏幕像素；子代理徽章不出细条', () => {
  expect(H_MINI).toBe(30)
  expect(MINI_U).toBe(3)
  expect(Number.isInteger(MINI_X)).toBe(true)
  expect(Math.abs(MINI_U * (5 / 6) * 1.2 - 3) < 1e-9).toBe(true)
  expect(Math.abs(MINI_X * (5 / 6) * 1.2 - Math.round(MINI_X * (5 / 6) * 1.2)) < 1e-9).toBe(true)
  const parts = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', { level: 5, title: 'Clawd' }, undefined, { kind: 'working', icon: 'terminal' }, 0, 2)
  expect(parts.cut).toBe(110)
  expect(parts.clawd).toContain('<g class="zoomfit">')
  expect(parts.clawd).toContain('(min-resolution:1.15dppx) and (max-resolution:1.25dppx)')
  expect(parts.clawd).toContain('{.zoomfit,.zoomgrid{transform:scale(.83333)}}')
  expect(parts.gauges).toContain('{.zoomfit,.zoomgrid{transform:scale(.83333)}}')
  const badge = parts.clawd.match(/<g class="agent-count"><rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/)!
  expect(+badge[2]! + +badge[4]!).toBeLessThanOrEqual(H_MINI)
  expect(+badge[1]! + +badge[3]!).toBeLessThanOrEqual(parts.cut)
})

test('Clawd 的循环动画只改已注册的自定义属性，不直接做 transform / opacity 动画（否则浏览器合成缩放会把像素弄糊）', () => {
  const pet = { level: 5, title: 'Clawd' }
  const stressedBars: Bars = { from: null, to: { contextWindow: 200000, session: { percent: 95 } } }
  const sources = [
    bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'idle' }).clawd,
    bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet, undefined, { kind: 'working', icon: 'spinner' }, 0, 0, false).clawd,
    bandSvgParts(stressedBars, false, 1100, 'zh', pet, undefined, { kind: 'idle' }).clawd,
    ...(['needs-you', 'done', 'compacting', 'sleep'] as const).map(kind => bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind, icon: kind === 'needs-you' ? 'bang' : undefined }).clawd),
    ...(['test-pass', 'test-fail', 'oops', 'tantrum'] as const).map(reaction => bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'reaction', reaction }).clawd),
  ]
  // 这几个还是直接做 transform / opacity 动画：只在短暂的反应或悬停里出现
  const direct = new Set(['confetti-float', 'mood-steam'])
  const seen = new Set<string>()
  for (const src of sources) {
    expect(src).toContain('@property --tx{syntax:"&lt;number&gt;";inherits:false;initial-value:0}')
    expect(src).toContain('@property --o{syntax:"&lt;number&gt;";inherits:false;initial-value:1}')
    expect(src.includes('<number>')).toBe(false)
    for (const m of src.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
      seen.add(m[1]!)
      if (!direct.has(m[1]!)) expect(/transform:|opacity:/.test(m[2]!)).toBe(false)
    }
  }
  for (const name of ['breath', 'idlehop', 'hop', 'blink', 'look', 'pace', 'step', 'tap', 'idleshadow', 'aura', 'drip', 'sleep-z', 'done-sparkle', 'needs-hop', 'needs-blink', 'compacting-squish', 'reaction-hop', 'oops-shake', 'tantrum-stomp', 'activity-spin', 'heart', 'bounce']) expect(seen.has(name)).toBe(true)
})

test('呼吸是身体下沉一个像素、腿留在原地，不做缩放；放松模式的墨镜是摘下而不是往上推', () => {
  const { clawd } = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', { level: 5, title: 'Clawd' }, undefined, { kind: 'idle' })
  expect(clawd).toContain('@property --bob{syntax:"&lt;number&gt;";inherits:true;initial-value:0}')
  expect(clawd).toContain('.breath{transform:translateY(calc((var(--bob,0) + var(--dip,0))*1px))}.legs{transform:translateY(calc((var(--bob,0) + var(--dip,0) + var(--lift,0))*-1px))}')
  expect(clawd).toContain('@keyframes breath{0%,100%{--bob:0}50%{--bob:.34}}')
  expect(clawd).toContain('.breath{animation:breath 3.2s steps(1,end) infinite}')
  // 两组腿都包在 .legs 里，而且在 .breath 里面：身体下沉时腿被反向抵消
  expect(clawd).toMatch(/<g class="breath"><g class="legs"><g class="legA">.*?<\/g><g class="legB">.*?<\/g><\/g>/)
  expect(clawd).toContain('@keyframes shadesCycle{0%,52%{--o:1}56%,80%{--o:0}84%,100%{--o:1}}')
  expect(clawd).toContain('.chill.working .shades{animation:none;opacity:0}')
  expect(clawd.includes('translateY(-1.9px)')).toBe(false)
})


test('跳不出细条：各种跳只用下蹲（--dip）和抬脚（--lift），不向上位移也不缩放；爱心在身体两侧；工具图标对齐像素、往回走时不镜像', () => {
  const pet = { level: 5, title: 'Clawd' }
  const idle = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'idle' }).clawd
  const needs = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'needs-you', icon: 'bang' }).clawd
  const pass = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'reaction', reaction: 'test-pass', icon: 'check' }).clawd
  const working = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet, undefined, { kind: 'working', icon: 'terminal' }, 0, 0, false).clawd
  const keyframes = (src: string, name: string) => src.match(new RegExp(`@keyframes ${name}\\{((?:[^{}]*\\{[^{}]*\\})*)\\}`))![1]!
  for (const [src, name] of [[idle, 'idlehop'], [idle, 'hop'], [idle, 'bounce'], [needs, 'needs-hop'], [pass, 'reaction-hop']] as const) {
    const body = keyframes(src, name)
    expect(/--(dip|lift):/.test(body)).toBe(true)
    expect(/--(tx|ty|sx|sy):/.test(body)).toBe(false)
    // 下蹲和抬脚都不超过 2/3 格（2 个屏幕像素），而且不是负数（负数 = 往上）
    for (const m of body.matchAll(/--(?:dip|lift):(-?[\d.]+)/g)) {
      expect(+m[1]!).toBeGreaterThanOrEqual(0)
      expect(+m[1]!).toBeLessThanOrEqual(0.67)
    }
  }
  // 悬停的爱心在身体两侧，起点和终点都在细条内（y 0..10 格；爱心高 1.5 格，上飘 3.75 格）
  const hearts = [...idle.matchAll(/<g transform="translate\((-?[\d.]+) (-?[\d.]+)\) scale\(\.75\)"><path class="heart"/g)]
  expect(hearts.length).toBe(3)
  for (const m of hearts) {
    expect(+m[2]! + 1.5).toBeLessThanOrEqual(10)
    expect(+m[2]! - 3.75).toBeGreaterThanOrEqual(0)
    expect(+m[1]! < 0 || +m[1]! >= 16).toBe(true)
  }
  // 工具图标：每像素 2/3 格、不留缝，包在 .unflip 里跟着朝向翻回来；转身绕 Clawd 自己的中心
  expect(working).toContain('<g class="unflip"><g class="activity-icon terminal" transform="translate(17 0.3333) scale(0.6667)">')
  expect(working).toContain('width="1" height="1" class="activity-pixel')
  expect(working).toContain('.unflip{transform-origin:center;transform:scaleX(var(--face,1))}')
  expect(working).toContain('.pace{transform-origin:8px 50%;transform:translateX(calc(var(--tx,0)*1px)) scaleX(var(--face,1))}')
  expect(working.includes('--sx:-1')).toBe(false)
})


test('浅色终端屏幕、点击原地转身、蒸汽左右各一团、压缩不缩放、皱眉画在帽子之上', () => {
  const pet = { level: 5, title: 'Clawd' }
  const working = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet, undefined, { kind: 'working', icon: 'terminal' }, 0, 0, false).clawd
  expect(working).toContain('.activity-pixel.pixel-n{fill:#E8E5DC}')
  const idle = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'idle' }).clawd
  // 点击：平移 + 翻转两个离散动画，没有旋转
  expect(idle).toContain('type="scale" values="1 1;-1 1;1 1;-1 1;1 1"')
  expect(idle.includes('type="rotate"')).toBe(false)
  const tantrum = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'reaction', reaction: 'tantrum' }).clawd
  const puffs = [...tantrum.matchAll(/<g class="puff" style="animation-delay:[^"]+">(.*?)<\/g>/g)]
  expect(puffs.length).toBe(2)
  // 两团蒸汽一左一右，都在身体（x 0..16 格）之外
  const xs = puffs.map(m => [...m[1]!.matchAll(/<rect x="(-?[\d.]+)"/g)].map(r => +r[1]!))
  expect(Math.max(...xs[0]!)).toBeLessThan(0)
  expect(Math.min(...xs[1]!)).toBeGreaterThanOrEqual(16)
  expect(tantrum).toContain('@keyframes stomp-leg{0%{--ty:0}50%,100%{--ty:-.67}}')
  const compacting = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'compacting' }).clawd
  expect(compacting).toContain('@keyframes compacting-squish{0%{--dip:.67}50%,100%{--dip:1}}')
  // 皱眉在帽子之后画，紧贴眼睛上方（眼睛顶在 y=2 格）
  const stressed = clawdBody(true, 1, false, '', undefined, true)
  const calm = clawdBody(false, 1, false, '', undefined, true)
  expect(stressed.startsWith(calm)).toBe(true)
  const brows = [...stressed.slice(calm.length).matchAll(/<rect x="[\d.]+" y="([\d.]+)" width="[\d.]+" height="([\d.]+)"/g)]
  expect(brows.length).toBe(4)
  for (const m of brows) {
    expect(+m[1]! + +m[2]!).toBeLessThanOrEqual(2.001)
    expect(+m[1]!).toBeGreaterThanOrEqual(1.3)
  }
  // under a hat the same brows sit 5/3 lower: one more than the face, clear of the brim
  const brow = stressed.slice(calm.length)
  expect(clawdBody(true, 5, false, '', undefined, true)).toBe(clawdBody(false, 5, false, '', undefined, true) + `<g transform="translate(0 1.667)">${brow}</g>`)
})



test('额度告急：不抖动，左右各一滴汗交替往下滴；只是测试失败时仍是右边一滴', () => {
  const pet = { level: 5, title: 'Clawd' }
  const hot: Bars = { from: null, to: { contextWindow: 200000, session: { percent: 95 } } }
  const stressed = bandSvgParts(hot, false, 1100, 'zh', pet, undefined, { kind: 'idle' }).clawd
  const failed = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'reaction', reaction: 'test-fail', icon: 'cross' }).clawd
  const calm = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, { kind: 'idle' }).clawd
  const drops = (src: string) => [...src.matchAll(/<path class="sweat"( style="animation-delay:([^"]+)")? d="M([\d.]+)-/g)]
  expect(stressed.includes('tremble')).toBe(false)
  expect(drops(calm).length).toBe(0)
  expect(drops(failed).length).toBe(1)
  const two = drops(stressed)
  expect(two.length).toBe(2)
  // 右边一滴在 x=14.9，左边一滴在 x=1.1（关于身体中线 x=8 对称），左边晚半拍（滴落周期 1.5s）
  expect(two.map(m => +m[3]!)).toEqual([14.9, 1.1])
  expect(Math.abs(+two[0]![3]! - 8 + (+two[1]![3]! - 8)) < 1e-9).toBe(true)
  expect(two[0]![2]).toBe(undefined)
  expect(two[1]![2]).toBe('-.75s')
  expect(stressed).toContain('.sweat{opacity:var(--o,1);transform:translateY(calc(var(--ty,0)*1px));animation:drip 1.5s ease-in infinite}')
})

test('标签、不带弧的数值和弧旁小字在细条里上下居中；弧内数字仍在弧的开口里', () => {
  const now = Date.UTC(2026, 0, 5, 12)
  const bars: Bars = { from: null, to: { contextPercent: 27, contextTokens: 54000, contextWindow: 200000, session: { percent: 92, resetsAt: new Date(now + 2 * 3600000).toISOString() }, weekly: { percent: 41 }, cache: { rate: 72, read: 1000, write: 100, fresh: 10 }, cost: { usd: 5.68 } } }
  const { gauges } = bandSvgParts(bars, false, 1100, 'en', undefined, { remainMs: 41 * 60000, ttlMs: 3600000 }, undefined, now)
  // 13px 字的中线在基线上方约 0.36em：基线 19.7 时中线在 15.02，细条正中是 15
  const labelYs = [...gauges.matchAll(/ y="([\d.]+)" class="mlab"/g)].map(m => +m[1]!)
  expect(labelYs.length).toBeGreaterThanOrEqual(4)
  for (const y of labelYs) {
    expect(y).toBe(19.7)
    expect(Math.abs(y - 13 * 0.36 - H_MINI / 2) < 0.1).toBe(true)
  }
  expect(gauges).toMatch(/ y="19\.7" class="mval mcost">\$5\.68</)
  // 弧内数字不动
  expect(gauges).toMatch(/ y="25\.35" text-anchor="middle" class="mval marc/)
  // 单行小字（10.5px）按中线对齐标签：19.7 - (13 - 10.5) × 0.36 = 18.80；预测耗尽和重置时间两行在它上下各 6.2
  const notes = [...gauges.matchAll(/<g class="tm"[^>]* transform="translate\([\d.]+ ([\d.]+)\)"/g)].map(m => m[1])
  // 5-hour run-out time over its reset time, then the cache timer
  expect(notes).toEqual(['12.60', '25.00', '18.80'])
})


test('变窄时先收起次要读数、保住标签和弧：不会退成一排没有标签的数字', () => {
  const bars: Bars = { from: null, to: { contextPercent: 20, contextTokens: 40000, contextWindow: 200000, session: { percent: 30 }, weekly: { percent: 19 }, fable: { percent: 5 }, cache: { rate: 96, read: 1000, write: 100, fresh: 10 }, cost: { usd: 4.37 } } }
  const at = (width: number) => bandSvgParts(bars, false, width, 'en')
  const labels = (src: string) => [...src.matchAll(/class="mlab">([^<]+)</g)].map(m => m[1])
  const arcs = (src: string) => [...src.matchAll(/class="mtrack"/g)].length
  // 宽：六项都在，除费用外都有弧
  const wide = at(1180)
  expect(labels(wide.gauges)).toEqual(['Context', '5-hour', 'Weekly', 'Fable weekly', 'Cache hit', 'Cost'])
  expect(wide.hidden.length).toBe(0)
  // 中等宽度：先收起费用和 Fable，剩下的仍然带标签和弧
  const mid = at(640)
  expect(labels(mid.gauges)).toEqual(['Context', '5-hour', 'Weekly', 'Cache hit'])
  expect(arcs(mid.gauges)).toBe(4)
  expect(mid.hidden.length).toBe(2)
  // 更窄：只剩上下文和 5 小时，仍然带标签和弧
  const narrow = at(400)
  expect(labels(narrow.gauges)).toEqual(['Context', '5-hour'])
  expect(arcs(narrow.gauges)).toBe(2)
  expect(narrow.hidden.length).toBe(4)
})

test('缓存命中：>= 50% 用灰色 calm 渐变且不脉动，< 50% 仍是 warn，消耗类走连续色', () => {
  const at = (rate: number) => {
    const bars: Bars = { from: null, to: { contextPercent: 20, contextTokens: 40000, contextWindow: 200000, session: { percent: 30 }, weekly: { percent: 19 }, cache: { rate, read: 1000, write: 100, fresh: 10 } } }
    return bandSvgParts(bars, false, 1180, 'en')
  }
  const fills = (src: string) => [...src.matchAll(/stroke="url\(#grad-(\w+)\)"[^>]*class="mfill (\w+)"/g)].map(m => [m[1], m[2]])
  // Context and the limit gauges are ramp-coloured (no gradient), so only Cache hit matches
  expect(fills(at(96).gauges)).toEqual([['calm', 'calm']])
  expect(fills(at(30).gauges)).toEqual([['warn', 'warn']])
  expect(at(96).gauges).not.toContain('class="mfill calm danger"')
})

test('限额仪表盘：颜色随百分比连续变化；上下文同样连续变色；数字 >= 80 才染色', () => {
  const at = (pct: number) => {
    const p = { percent: pct }
    const bars: Bars = { from: null, to: { contextPercent: 30, contextTokens: 60000, contextWindow: 200000, session: p, weekly: p, fable: p } }
    return bandSvgParts(bars, false, 1180, 'en').gauges
  }
  // the 5-hour gauge onwards: Context, drawn before it, is ramp-coloured too
  const limits = (pct: number) => at(pct).slice(at(pct).indexOf('<title>5-hour'))
  const ramp = (pct: number) => limits(pct).match(/class="mfill ramp[^"]*" style="--cd:([^;]+);--cl:([^"]+)"/)?.slice(1)
  const green = ['hsl(152 36% 48%)', 'hsl(152 36% 38%)']
  expect(ramp(20)).toEqual(green)
  expect(ramp(40)).toEqual(green)
  expect(ramp(62)).toEqual(['hsl(58 52% 52%)', 'hsl(58 52% 36%)'])
  expect(ramp(78)).toEqual(['hsl(36 80% 58%)', 'hsl(36 80% 42%)'])
  expect(ramp(90)).toEqual(['hsl(18 72% 58%)', 'hsl(18 72% 46%)'])
  expect(ramp(97)).toEqual(['hsl(357 75% 60%)', 'hsl(357 75% 50%)'])
  expect(ramp(100)).toEqual(['hsl(357 75% 60%)', 'hsl(357 75% 50%)'])
  // between 62 and 78 the hue runs 58 -> 36; between 90 and 97 it wraps the short way 18 -> 357 (through 0)
  expect(ramp(70)?.[0]).toBe('hsl(47 66% 55%)')
  expect(ramp(93.5)?.[0]).toBe('hsl(7.5 73.5% 59%)')
  expect(at(20)).not.toContain('url(#grad-fresh)')
  expect(at(95)).toContain('class="mfill ramp danger"')
  expect(at(94)).not.toContain('class="mfill ramp danger"')
  expect(limits(94)).toContain('class="mfill ramp"')
  expect(at(79)).toContain('class="mval marc">79</text>')
  expect(at(80)).toMatch(/class="mval marc ramp" style="--cd:hsl\([^"]+\);--cl:hsl\([^"]+\)">80<\/text>/)
  expect(at(97)).toMatch(/class="mval marc ramp" style="--cd:hsl\(357 75% 60%\)[^"]*">97<\/text>/)
  expect(at(97)).not.toMatch(/mval marc[^"]*(warn|danger)/)
  // Context at 30% without a compaction mark is the same green, with no gradient left over
  expect(at(30).match(/class="mfill ramp" style="--cd:hsl\(152 36% 48%\)/g)).toHaveLength(4)
  expect(at(30)).not.toContain('grad-ok')
  expect(at(30)).not.toContain('grad-danger')
  expect(at(30)).not.toContain('grad-fresh')
  expect(at(30)).toContain('.mfill.ramp{stroke:var(--cd)}.mval.marc.ramp{fill:var(--cd)}')
  expect(at(30)).toContain('.mfill.ramp{stroke:var(--cl)}.mval.marc.ramp{fill:var(--cl)}}')
  })

test('战报卡用的全尺寸装扮不变', () => {
  const full = (level: number, halloween = false) => clawdBody(false, level, halloween)
  expect(full(2)).toContain('<rect x="7.75" y="-1.7" width="0.5" height="1.7" fill="#5E9E4B"/>')
  expect(full(5)).toContain('<rect x="3.4" y="-1.8" width="9" height="1.9" rx=".8" fill="#3E6FD8"/>')
  expect(full(1, true)).toContain('<path d="M5.4-.6 10.6-.6 9.5-3 11.3-3.8 8.7-3.4Z" fill="#3B2A55"/>')
  expect(topY(full(1, true))).toBeLessThan(-2.9)
})

test('节日手持物件：在细条内（y 0..10 格），不压到活动图标框；春节戴生肖帽', () => {
  const iconBottom = 1 / 3 + 7 * (2 / 3) // ACTIVITY_ICON_Y + 7 cells * (2/3)
  const items = [
    ['mood-lantern', new Date(2026, 1, 17, 12)],
    ['mood-zongzi', new Date(2026, 5, 19, 12)],
    ['mood-mooncake', new Date(2026, 8, 25, 12)],
  ] as const
  for (const [cls, at] of items) {
    const svg = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', { level: 1, title: 't', mood: moodAt(at) }).clawd
    const group = svg.match(new RegExp(`<g class="${cls}" transform="translate\\(([\\d.]+) ([\\d.]+)\\)">(.*?)</g>`))!
    // under the Spring Festival hat the whole item sits lower, by a wrapper around it
    const lowered = +(svg.match(new RegExp(`<g transform="translate\\(0 ([\\d.]+)\\)"><g class="${cls}"`))?.[1] ?? 0)
    const oy = +group[2]! + lowered
    const ys: number[] = []
    for (const m of group[3]!.matchAll(/<rect [^>]*?\by="(-?[\d.]+)" width="[\d.]+" height="([\d.]+)"/g)) ys.push(+m[1]!, +m[1]! + +m[2]!)
    for (const m of group[3]!.matchAll(/<(?:circle|ellipse) [^>]*?cy="([\d.]+)" r(?:y)?="([\d.]+)"/g)) ys.push(+m[1]! - +m[2]!, +m[1]! + +m[2]!)
    expect(oy + Math.min(...ys)).toBeGreaterThanOrEqual(iconBottom)
    expect(oy + Math.max(...ys)).toBeLessThanOrEqual(10)
  }
  const cap = clawdBody(false, 1, false, '', moodAt(new Date(2026, 1, 17, 12)), true)
  expect(cap).toContain('class="mood-hat horse"')
})

test('圣诞节干活坐雪橇；额度告急、其他状态和其他日子都不坐', () => {
  const at = (m: number, d: number) => ({ level: 1, title: 'Clawd Lv.1', mood: moodAt(new Date(2026, m, d, 12))! })
  const christmas = at(11, 25)
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const stressed = { from: null, to: { session: { percent: 95 } } } as never

  for (const [isWorking, activity] of [[true, working], [false, working], [true, undefined]] as const) {
    const src = bandSvg(EMPTY_BARS, isWorking, 1100, 'zh', christmas, undefined, activity)
    expect(src).toContain('class="scene sleigh"')
    expect(src).toContain('class="spin"')
    expect(src).not.toContain('class="legs"')
    if (activity) expect(src).toContain('class="activity-icon terminal"')
  }

  const hot = bandSvg(stressed, true, 1100, 'zh', christmas, undefined, working)
  expect(hot).not.toContain('class="scene sleigh"')
  expect(hot).toContain('class="legs"')
  expect(hot).toContain('class="sweat"')

  for (const activity of [{ kind: 'needs-you', icon: 'bang' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'oops', icon: 'cross' }, { kind: 'done' }, { kind: 'idle' }] as Activity[])
    expect(bandSvg(EMPTY_BARS, false, 1100, 'zh', christmas, undefined, activity)).not.toContain('class="scene sleigh"')

  expect(bandSvg(EMPTY_BARS, true, 1100, 'zh', at(11, 19), undefined, working)).not.toContain('class="scene sleigh"')
  expect(bandSvg(EMPTY_BARS, true, 1100, 'zh', at(11, 27), undefined, working)).not.toContain('class="scene sleigh"')
  expect(bandSvg(EMPTY_BARS, true, 1100, 'zh', { level: 1, title: 'Clawd Lv.1' }, undefined, working)).not.toContain('class="scene sleigh"')

  const { clawd } = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', christmas, undefined, working, Date.now(), 2, true)
  expect(clawd.length).toBeLessThan(45000)
})

test('冬日装扮：毛线帽和热可可只在非节日的冬天出现，夜里戴睡帽', () => {
  const bars = (percent: number) => ({ from: null, to: { session: { percent, resetsAt: '2099-01-01T00:00:00.000Z' } } }) as unknown as typeof EMPTY_BARS
  const at = (y: number, m: number, d: number, h: number, activity?: Parameters<typeof bandSvg>[6], percent = 0, noMood = false) =>
    bandSvg(percent ? bars(percent) : EMPTY_BARS, false, 1100, 'zh', { level: 9, title: 'Clawd Lv.9', mood: noMood ? undefined : moodAt(new Date(y, m - 1, d, h))! }, undefined, activity)
  const beanie = 'class="mood-hat beanie"'
  const cocoa = 'class="mood-cocoa"'
  const coffee = 'class="mood-coffee"'

  const noon = at(2027, 1, 15, 12, { kind: 'idle' })
  expect(noon).toContain(beanie)
  expect(noon).not.toContain(cocoa)
  expect(noon).not.toContain('class="mood-hat nightcap"')
  expect(noon).not.toContain(MINI_CAP_FILL)

  const evening = at(2027, 1, 15, 18, { kind: 'idle' })
  expect(evening).toContain(beanie)
  expect(evening).toContain(cocoa)
  expect(evening).not.toContain(coffee)

  const morning = at(2027, 1, 15, 8, { kind: 'idle' })
  expect(morning).toContain(beanie)
  expect(morning).toContain(coffee)
  expect(morning).not.toContain(cocoa)

  const night = at(2027, 1, 15, 23, { kind: 'idle' })
  expect(night).toContain('class="mood-hat nightcap"')
  expect(night).not.toContain(beanie)
  expect(night).not.toContain(cocoa)

  const asleep = at(2027, 1, 15, 18, { kind: 'sleep' })
  expect(asleep).toContain(beanie)
  expect(asleep).not.toContain(cocoa)

  for (const activity of [{ kind: 'working', icon: 'terminal' }, { kind: 'done' }, { kind: 'needs-you' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'test-fail' }] as Parameters<typeof bandSvg>[6][]) {
    const out = at(2027, 1, 15, 18, activity)
    expect(out).toContain(beanie)
    expect(out).not.toContain(cocoa)
  }

  for (const [y, m, d] of [[2026, 12, 25], [2027, 1, 1], [2027, 2, 6], [2026, 7, 1]]) {
    const out = at(y!, m!, d!, 18, { kind: 'idle' })
    expect(out).not.toContain(beanie)
    expect(out).not.toContain(cocoa)
  }
  const plain = at(2027, 1, 15, 18, { kind: 'idle' }, 0, true)
  expect(plain).not.toContain(beanie)
  expect(plain).not.toContain(cocoa)

  const stressed = at(2027, 1, 15, 18, { kind: 'idle' }, 95)
  expect(stressed).toContain(beanie)
  expect(stressed).toContain('class="sweat"')
})

test('冬日雪人：非节日冬天的白天空闲时站在右边，其余时候不出现', () => {
  const at = (y: number, m: number, d: number, h: number, activity?: Parameters<typeof bandSvg>[6], noMood = false) =>
    bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 10, title: 'Clawd Lv.10', mood: noMood ? undefined : moodAt(new Date(y, m - 1, d, h))! }, undefined, activity)
  const snowman = 'class="mood-snowman"'

  const noon = at(2027, 1, 15, 12, { kind: 'idle' })
  expect(noon).toContain(snowman)
  expect(noon).toContain('class="mood-hat beanie"')
  expect(noon).toContain('@keyframes smp')
  for (const hour of [8, 18, 23]) expect(at(2027, 1, 15, hour, { kind: 'idle' })).not.toContain(snowman)

  for (const activity of [{ kind: 'sleep' }, { kind: 'working', icon: 'terminal' }, { kind: 'done' }, { kind: 'needs-you' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'test-fail' }] as Parameters<typeof bandSvg>[6][]) {
    const out = at(2027, 1, 15, 12, activity)
    expect(out).not.toContain(snowman)
    expect(out).not.toContain('@keyframes smp')
  }

  for (const [y, m, d] of [[2026, 12, 25], [2027, 1, 1], [2027, 2, 6], [2026, 7, 1]]) expect(at(y!, m!, d!, 12, { kind: 'idle' })).not.toContain(snowman)
  expect(at(2027, 1, 15, 12, { kind: 'idle' }, true)).not.toContain(snowman)
})

test('夏日冰淇淋：非节日夏天 10:00–22:00 空闲时手里拿一支，其余时候不出现', () => {
  const at = (y: number, m: number, d: number, h: number, activity?: Parameters<typeof bandSvg>[6], noMood = false) =>
    bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 10, title: 'Clawd Lv.10', mood: noMood ? undefined : moodAt(new Date(y, m - 1, d, h))! }, undefined, activity)
  const cone = 'class="cone"'

  for (const [y, m, d, hour] of [[2027, 7, 2, 10], [2027, 7, 2, 12], [2027, 7, 2, 21], [2027, 6, 1, 12], [2027, 8, 31, 12]] as const) {
    const out = at(y, m, d, hour, { kind: 'idle' })
    expect(out).toContain(cone)
    expect(out).toContain('.ic-pink{')
    expect(out).not.toContain('class="mood-cocoa"')
  }
  expect(at(2027, 7, 2, 12)).toContain(cone)
  expect(at(2027, 7, 2, 8, { kind: 'idle' })).not.toContain(cone)
  expect(at(2027, 7, 2, 8, { kind: 'idle' })).toContain('class="mood-coffee"')
  expect(at(2027, 7, 2, 22, { kind: 'idle' })).not.toContain(cone)
  expect(at(2027, 7, 2, 22, { kind: 'idle' })).toContain('class="mood-hat nightcap"')

  for (const activity of [{ kind: 'sleep' }, { kind: 'working', icon: 'terminal' }, { kind: 'done' }, { kind: 'needs-you' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'test-fail' }] as Parameters<typeof bandSvg>[6][]) {
    const out = at(2027, 7, 2, 12, activity)
    expect(out).not.toContain(cone)
    expect(out).not.toContain('.ic-pink{')
  }

  // Dragon Boat day keeps the zongzi; the last hour of May 31 and the first of September 1 have no summer look
  expect(at(2027, 6, 9, 12, { kind: 'idle' })).not.toContain(cone)
  expect(at(2027, 6, 9, 12, { kind: 'idle' })).toContain('class="mood-zongzi"')
  expect(at(2027, 5, 31, 23, { kind: 'idle' })).not.toContain(cone)
  expect(at(2027, 9, 1, 0, { kind: 'idle' })).not.toContain(cone)
  expect(at(2027, 7, 2, 12, { kind: 'idle' }, true)).not.toContain(cone)
})

test('春日花丛：非节日春天 10:00–22:00 空闲时两边长花，其余时候不出现', () => {
  const at = (y: number, m: number, d: number, h: number, activity?: Parameters<typeof bandSvg>[6], noMood = false) =>
    bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 10, title: 'Clawd Lv.10', mood: noMood ? undefined : moodAt(new Date(y, m - 1, d, h))! }, undefined, activity)
  const flowers = 'class="mood-flowers"'

  for (const hour of [12, 18]) {
    const out = at(2027, 4, 10, hour, { kind: 'idle' })
    expect(out).toContain(flowers)
    expect(out).toContain('@keyframes fl-sway')
  }
  expect(at(2027, 4, 10, 8, { kind: 'idle' })).not.toContain(flowers)
  expect(at(2027, 4, 10, 8, { kind: 'idle' })).toContain('class="mood-coffee"')
  expect(at(2027, 4, 10, 23, { kind: 'idle' })).not.toContain(flowers)
  expect(at(2027, 4, 10, 23, { kind: 'idle' })).toContain('class="mood-hat nightcap"')

  for (const activity of [{ kind: 'sleep' }, { kind: 'working', icon: 'terminal' }, { kind: 'done' }, { kind: 'needs-you' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'test-fail' }] as Parameters<typeof bandSvg>[6][]) {
    const out = at(2027, 4, 10, 12, activity)
    expect(out).not.toContain(flowers)
    expect(out).not.toContain('@keyframes fl-sway')
  }

  for (const [y, m, d] of [[2028, 5, 28], [2027, 1, 15], [2026, 7, 1], [2026, 10, 10]]) expect(at(y!, m!, d!, 12, { kind: 'idle' })).not.toContain(flowers)
  expect(at(2027, 4, 10, 12, { kind: 'idle' }, true)).not.toContain(flowers)
})

test('冬天干活穿冰鞋滑冰；节日、其他状态、没有心情都不滑', () => {
  const pet = (y: number, m: number, d: number, h: number, noMood = false) => ({ level: 5, title: 'Clawd Lv.5', mood: noMood ? undefined : moodAt(new Date(y, m - 1, d, h))! })
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const hot = { from: null, to: { session: { percent: 95, resetsAt: '2099-01-01T00:00:00.000Z' } } } as never

  for (const h of [12, 23])
    for (const [isWorking, activity] of [[true, working], [false, working], [true, undefined]] as const) {
      const src = bandSvg(EMPTY_BARS, isWorking, 1100, 'zh', pet(2027, 1, 15, h), undefined, activity)
      expect(src).toContain('skating')
      expect(src).toContain('class="skates"')
      expect(src).toContain('class="spin"')
      expect(src).toContain('class="ice"')
      expect(src).not.toContain('class="shadow')
      expect(src).toContain(`class="mood-hat ${h === 23 ? 'nightcap' : 'beanie'}"`)
      expect(src).not.toContain(MINI_CAP_FILL)
      expect(src).toContain('@keyframes skp')
      if (activity) expect(src).toContain('class="activity-icon terminal"')
    }

  const sweaty = bandSvg(hot, true, 1100, 'zh', pet(2027, 1, 15, 12), undefined, working)
  expect(sweaty).toContain('class="skates"')
  expect(sweaty).toContain('class="sweat"')

  for (const activity of [{ kind: 'idle' }, { kind: 'sleep' }, { kind: 'done' }, { kind: 'needs-you', icon: 'bang' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'oops', icon: 'cross' }] as Activity[])
    expect(bandSvg(EMPTY_BARS, false, 1100, 'zh', pet(2027, 1, 15, 12), undefined, activity)).not.toContain('class="skates"')

  expect(bandSvg(EMPTY_BARS, true, 1100, 'zh', pet(2026, 12, 25, 12), undefined, working)).toContain('class="scene sleigh"')
  for (const p of [pet(2026, 12, 25, 12), pet(2027, 1, 1, 12), pet(2027, 2, 6, 12), pet(2027, 7, 1, 12), pet(2027, 1, 15, 12, true)])
    expect(bandSvg(EMPTY_BARS, true, 1100, 'zh', p, undefined, working)).not.toContain('class="skates"')

  const { clawd } = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet(2027, 1, 15, 12), undefined, working, Date.now(), 2, true)
  expect(clawd.length).toBeLessThan(45000)
})

test('冰块：缓存过期后发呆和睡着都冻在冰里，不管有没有心情；还没过期就到点再出现', () => {
  const pet = { level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(2027, 5, 10, 12))! }
  const iced = (timer: { remainMs: number; ttlMs: number; thawedMs?: number } | undefined, activity?: Activity, p: Parameters<typeof bandSvg>[4] = pet) =>
    bandSvg(EMPTY_BARS, false, 1100, 'zh', p, timer, activity)
  const expired = { remainMs: -1, ttlMs: 3600000 }

  for (const activity of [undefined, { kind: 'idle' }, { kind: 'sleep' }] as (Activity | undefined)[]) {
    expect(iced(expired, activity)).toContain('<g class="ice-block"')
    expect(iced(expired, activity)).toContain('opacity="1"')
    expect(iced(expired, activity)).not.toContain('class="ice-shatter"')
    expect(iced(expired, activity, { level: 5, title: 't' })).toContain('<g class="ice-block"')
  }
  // 冰在 .clawd 外面：睡着时 .clawd 半透明，冰不能跟着变淡
  const asleep = bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, expired, { kind: 'sleep' }).clawd
  expect(asleep.indexOf('<g class="ice-block"')).toBeGreaterThan(asleep.indexOf('class="clawd'))
  expect(asleep.slice(asleep.indexOf('class="clawd'), asleep.indexOf('<g class="ice-block"'))).toMatch(/<\/g>$/)
  expect(asleep).toContain('.clawd.sleep{opacity:.5}')
  expect(asleep).toContain('.ib-fill{')

  const later = iced({ remainMs: 60000, ttlMs: 3600000 })
  expect(later).toContain('<g class="ice-block"')
  expect(later).toMatch(/class="ice-block"[^>]*opacity="0"><set attributeName="opacity" to="1" begin="60.00s"|class="ice-block"[^>]*opacity="0"><set attributeName="opacity" to="1" begin="60s"/)

  expect(iced(undefined)).not.toContain('ice-block')
  expect(iced(undefined)).not.toContain('.ib-fill')
  for (const activity of [{ kind: 'done' }, { kind: 'needs-you', icon: 'bang' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'oops', icon: 'cross' }, { kind: 'working', icon: 'terminal' }] as Activity[])
    expect(iced(expired, activity)).not.toContain('ice-block')
  expect(bandSvg(EMPTY_BARS, true, 1100, 'zh', pet, expired)).not.toContain('ice-block')
  expect(iced(expired, undefined, { ...pet, halloween: true, askAgo: 3 })).not.toContain('ice-block')
})

test('冰块：额度告急的汗珠在冰上面（排在后面）', () => {
  const hot = { from: null, to: { session: { percent: 95, resetsAt: '2099-01-01T00:00:00.000Z' } } } as never
  const { clawd } = bandSvgParts(hot, false, 1100, 'zh', undefined, { remainMs: -1, ttlMs: 3600000 })
  expect(clawd).toContain('<g class="ice-block"')
  expect(clawd.match(/<path class="sweat"/g)).toHaveLength(2)
  expect(clawd.indexOf('<path class="sweat"')).toBeGreaterThan(clawd.indexOf('<g class="ice-block"'))
  expect(clawd).toContain('pointer-events="none"')
})

test('冰块碎开：过期缓存上的主对话刚开始的头一秒里干活的 Clawd 有碎片，并从中途接着播', () => {
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const shatter = (thawedMs: number | undefined, p?: Parameters<typeof bandSvg>[4]) =>
    bandSvg(EMPTY_BARS, true, 1100, 'zh', p, { remainMs: -5000, ttlMs: 3600000, thawedMs }, working)

  const mid = shatter(200)
  expect(mid).toContain('class="ice-shatter"')
  expect(mid).toContain('--d:-0.20s')
  expect((mid.match(/class="ib-shard"/g) ?? []).length).toBe(6)
  expect(mid).toContain('.ib-shard{')
  expect(mid).not.toContain('class="ice-block"')
  expect(shatter(2000)).not.toContain('ice-shatter')
  expect(shatter(undefined)).not.toContain('ice-shatter')
  expect(shatter(2000)).not.toContain('.ib-shard')
  // 冬天的冰鞋、圣诞的雪橇照样碎
  for (const m of [moodAt(new Date(2027, 0, 15, 12))!, moodAt(new Date(2026, 11, 25, 12))!])
    expect(shatter(200, { level: 5, title: 't', mood: m })).toContain('class="ice-shatter"')
  // 减少动态：碎片 --o 默认 0，不播动画就整个不显示
  expect(mid).toContain('--o:0;opacity:var(--o)')
  expect(mid).toContain('@media (prefers-reduced-motion:reduce)')
  // 不在干活（已经答完）不碎
  expect(bandSvg(EMPTY_BARS, false, 1100, 'zh', undefined, { remainMs: -5000, ttlMs: 3600000, thawedMs: 200 })).not.toContain('ice-shatter')
})

test('冰块：SVG 不超过 45000 字符', () => {
  const pet = { level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(2027, 0, 15, 12))! }
  const timer = { remainMs: -1, ttlMs: 3600000 }
  expect(bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, timer, { kind: 'sleep' }).clawd.length).toBeLessThan(45000)
  expect(bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet, { ...timer, thawedMs: 100 }, { kind: 'working', icon: 'terminal' }, Date.now(), 2, true).clawd.length).toBeLessThan(45000)
})

test('灯泡：干活且没有工具在跑时顶替工具图标，工具来了就让位', () => {
  const svg = (isWorking: boolean, activity?: Activity, width = 1100) => bandSvgParts(EMPTY_BARS, isWorking, width, 'zh', undefined, undefined, activity).clawd
  const bulb = 'class="activity-icon bulb"'

  for (const activity of [undefined, { kind: 'idle' }, { kind: 'working' }, { kind: 'done' }, { kind: 'sleep' }] as (Activity | undefined)[]) {
    expect(svg(true, activity)).toContain(bulb)
    expect(svg(true, activity)).toContain('bulb-glow')
  }
  expect(svg(true, { kind: 'working', icon: 'terminal' })).toContain('class="activity-icon terminal"')
  expect(svg(true, { kind: 'working', icon: 'terminal' })).not.toContain(bulb)
  // A background tool keeps its icon while the host says it is not working
  expect(svg(false, { kind: 'working', icon: 'bolt' })).toContain('class="activity-icon bolt"')
  expect(svg(false, undefined)).not.toContain(bulb)
  expect(svg(false, { kind: 'working' })).not.toContain(bulb)
  for (const activity of [{ kind: 'needs-you' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'oops' }, { kind: 'reaction', reaction: 'test-fail' }] as Activity[])
    expect(svg(true, activity)).not.toContain(bulb)
  expect(svg(true, undefined, 110)).not.toContain(bulb)
})

test('两个以上子代理时小号 Clawd 杂耍；只有 workingScene 一处决定，万圣节、告急、没有子代理的空闲都不杂耍', () => {
  const at = (y: number, m: number, d: number) => ({ level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(y, m - 1, d, 12))! })
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const parts = (agents: number, pet?: ReturnType<typeof at>, activity: Activity | undefined = working, isWorking = true, bars: Parameters<typeof bandSvgParts>[0] = EMPTY_BARS) =>
    bandSvgParts(bars, isWorking, 1100, 'zh', pet, undefined, activity, Date.now(), agents, false)
  const juggling = (p: ReturnType<typeof parts>) => p.clawd.includes('class="scene juggle"')

  for (const n of [2, 5]) {
    const p = parts(n)
    expect(juggling(p)).toBe(true)
    expect(p.clawd).toContain(`×${n}</text>`)
    expect(p.clawd).toContain('.jb{animation:')
    expect(p.clawd).not.toContain('class="legs"')
    expect(p.clawd).not.toContain('class="shadow')
  }
  for (const n of [0, 1]) {
    const p = parts(n)
    expect(juggling(p)).toBe(false)
    expect(p.clawd).not.toContain('.jb{')
  }
  expect(juggling(parts(2, undefined, { kind: 'idle' }))).toBe(true)
  // 窄场景也绕 x=8 格转身，不随内容框偏移
  expect(parts(2).clawd).toContain('.clawd .pace{transform-box:view-box}')

  const hot = parts(2, undefined, working, true, { from: null, to: { session: { percent: 95 } } } as never)
  expect(juggling(hot)).toBe(false)
  expect(hot.clawd).toContain('class="sweat"')

  const halloween = parts(2, { level: 2, title: 'Clawd', halloween: true, mood: moodAt(new Date(2026, 9, 31, 12))! } as never)
  expect(juggling(halloween)).toBe(false)
  expect(halloween.clawd).toContain('class="legs"')

  const xmas = at(2026, 12, 25)
  expect(juggling(parts(2, xmas))).toBe(true)
  expect(parts(2, xmas).clawd).not.toContain('scene sleigh')
  expect(parts(2, xmas).clawd).not.toContain('.sleigh{')
  expect(parts(1, xmas).clawd).toContain('scene sleigh')
  expect(parts(1, xmas).clawd).not.toContain('.jb{')

  // 冰鞋、冰线和样式都跟着 workingScene：杂耍时没有，一个代理时有
  const winter = at(2027, 1, 15)
  const jugglingOnIce = parts(2, winter)
  expect(juggling(jugglingOnIce)).toBe(true)
  for (const gone of ['skates', 'skating', 'sk-ice', 'sk-chip']) expect(jugglingOnIce.clawd).not.toContain(gone)
  expect(parts(1, winter).clawd).toContain('skates')

  expect(juggling(parts(2, undefined, { kind: 'idle' }, false))).toBe(true)
  for (const activity of [{ kind: 'done' }, { kind: 'needs-you', icon: 'bang' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'oops', icon: 'cross' }] as Activity[])
    expect(juggling(parts(2, undefined, activity, false))).toBe(false)

  expect(workingScene(true, false, undefined, 2)).toBe('juggle')
  expect(workingScene(false, false, undefined, 2)).toBeUndefined()
  expect(workingScene(true, true, xmas, 2)).toBeUndefined()
})

test('主对话空闲、子代理还在跑：Clawd 一直是干活的样子，不带空闲装扮', () => {
  const winter = { level: 12, title: 'Clawd Lv.12', mood: moodAt(new Date(2027, 0, 15, 12))! }
  const morning = { level: 12, title: 'Clawd Lv.12', mood: moodAt(new Date(2027, 6, 2, 8))! }
  const draw = (agents: number, activity: Activity | undefined, pet = winter) =>
    bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, activity, 0, agents, false).clawd
  const idleThings = ['mood-hat', 'mood-snowman', 'mood-coffee']

  // positive control: with no subagent the idle accessories are there
  expect(draw(0, { kind: 'idle' })).toContain('mood-hat')
  expect(draw(0, { kind: 'idle' })).toContain('mood-snowman')
  expect(draw(0, { kind: 'idle' }, morning)).toContain('mood-coffee')
  // he keeps the hat he wears while idle when a subagent makes him work
  expect(draw(1, { kind: 'idle' })).toContain('mood-hat beanie')

  for (const activity of [undefined, { kind: 'idle' }] as (Activity | undefined)[]) {
    const two = draw(2, activity)
    expect(two).toContain('class="scene juggle"')
    for (const gone of idleThings) expect(two).not.toContain(gone)

    for (const pet of [winter, morning]) {
      const one = draw(1, activity, pet)
      expect(one).toContain('class="clawd working')
      // the winter hat stays on; the idle items go
      expect(one.includes('mood-hat')).toBe(pet === winter)
      for (const gone of idleThings.slice(1)) expect(one).not.toContain(gone)
    }
  }

  // a subagent's tool call only adds its icon, the scene stays
  const bare = (agents: number, activity: Activity) => draw(agents, activity).replace(/<style>[\s\S]*?<\/style>/g, '')
  for (const agents of [1, 2]) {
    const idle = bare(agents, { kind: 'idle' })
    const tool = bare(agents, { kind: 'working', icon: 'terminal' })
    const at = tool.indexOf('<g class="unflip"><g class="activity-icon terminal"')
    expect(at).toBeGreaterThan(0)
    expect(idle.slice(0, at)).toBe(tool.slice(0, at))
    expect(tool.endsWith(idle.slice(at))).toBe(true)
  }

  for (const activity of [{ kind: 'sleep' }, { kind: 'done' }, { kind: 'needs-you', icon: 'bang' }, { kind: 'compacting' }] as Activity[]) {
    const p = draw(2, activity)
    expect(p).not.toContain('class="scene juggle"')
    expect(p).not.toContain('class="clawd working')
  }
  expect(draw(2, { kind: 'sleep' })).toContain('mood-hat')
})

test('杂耍的小 Clawd 戴的帽子和领结与空闲时一样', () => {
  const none = 'mood-hat'
  // [date (undefined = seasonal looks off), level, head in the juggling scene, the idle picture's hat]
  const cases = [
    [new Date(2027, 0, 15, 12), 12, 'beanie', 'class="mood-hat beanie"'],
    [new Date(2027, 0, 15, 23), 12, 'nightcap', 'class="mood-hat nightcap"'],
    [new Date(2026, 5, 1, 23), 2, 'nightcap', 'class="mood-hat nightcap"'],
    [new Date(2026, 11, 25, 12), 5, 'santa', 'class="mood-hat santa"'],
    [new Date(2026, 11, 31, 12), 5, 'tophat', 'class="mood-hat tophat"'],
    [new Date(2026, 1, 16, 12), 5, 'horse', 'class="mood-hat horse"'],
    [new Date(2027, 3, 6, 12), 2, 'sprout', SPROUT_FILL],
    [new Date(2027, 3, 6, 12), 5, 'cap', 'class="mood-hat cap"'],
    [new Date(2027, 3, 6, 12), 12, 'bare', none],
    [undefined, 1, 'bare', none],
    [undefined, 2, 'sprout', SPROUT_FILL],
    [undefined, 3, 'sprout', SPROUT_FILL],
    [undefined, 5, 'cap', 'class="mood-hat cap"'],
  ] as const
  for (const [date, level, head, idleHat] of cases) {
    const pet = { level, title: 'Clawd', mood: date && moodAt(date)! }
    const draw = (agents: number, activity: Activity) => bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet, undefined, activity, 0, agents, false).clawd
    const juggle = draw(2, { kind: 'working', icon: 'terminal' })
    expect(juggle).toContain(JUGGLE(head, level >= 3))
    expect(juggle).not.toContain('mood-hat')
    const fur = head === 'beanie' || head === 'nightcap' || head === 'santa'
    expect(juggle.includes('<path class="hat-fur"')).toBe(fur)
    expect(juggle.includes('.hat-fur{fill:#B9B3A6}')).toBe(fur)

    const idle = draw(0, { kind: 'idle' })
    if (idleHat === none) for (const hat of [none, SPROUT_FILL]) expect(idle).not.toContain(hat)
    else expect(idle).toContain(idleHat)
  }
  // no pet at all: level 1
  expect(bandSvgParts(EMPTY_BARS, true, 1100, 'zh', undefined, undefined, undefined, 0, 2, false).clawd).toContain(JUGGLE('bare', false))
})

test('杂耍时冰块碎开盖在场景上；整张 SVG 不超过 45000 字符', () => {
  const pet = { level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(2027, 5, 10, 12))! }
  const p = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet, { remainMs: -5000, ttlMs: 3600000, thawedMs: 200 }, { kind: 'working', icon: 'terminal' }, Date.now(), 2, true)
  expect(p.clawd).toContain('class="scene juggle"')
  expect(p.clawd).toContain('class="ice-shatter"')
  expect(p.clawd.indexOf('class="ice-shatter"')).toBeGreaterThan(p.clawd.indexOf('class="scene juggle"'))
  expect(p.clawd.length).toBeLessThan(45000)
})

test('winter even days: snowboarding while working; odd days skate, 90%+ skates with sweat, other scenes keep their place', () => {
  const at = (y: number, m: number, d: number, h = 12) => ({ level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(y, m - 1, d, h))! })
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const parts = (pet: ReturnType<typeof at> | undefined, agents = 0, bars: Parameters<typeof bandSvgParts>[0] = EMPTY_BARS, activity: Activity | undefined = working, isWorking = true) =>
    bandSvgParts(bars, isWorking, 1100, 'zh', pet, undefined, activity, Date.now(), agents, false)
  const board = 'class="scene snowboard"'

  const even = parts(at(2027, 1, 16))
  expect(even.clawd).toContain(board)
  expect(even.clawd).toContain('.sbj{')
  for (const gone of ['skates', 'skating', 'sk-ice', 'sk-chip', 'class="shadow']) expect(even.clawd).not.toContain(gone)
  expect(even.clawd).not.toContain('class="scene sleigh"')
  expect(even.clawd).toContain('.clawd .pace{transform-box:view-box}')
  // the scene is 48 wide, so the tool icon stays at its usual place, x 17 in Clawd units = 51px
  expect(even.clawd).toContain('class="activity-icon terminal" transform="translate(17 ')

  const odd = parts(at(2027, 1, 15))
  expect(odd.clawd).toContain('skates')
  expect(odd.clawd).not.toContain(board)
  expect(odd.clawd).not.toContain('.sbj{')

  // 90%+: workingScene gives nothing, so he skates full-size with sweat
  const hot = parts(at(2027, 1, 16), 0, { from: null, to: { session: { percent: 95, resetsAt: '2099-01-01T00:00:00.000Z' } } } as never)
  expect(hot.clawd).toContain('class="skates"')
  expect(hot.clawd).toContain('class="sweat"')
  expect(hot.clawd).not.toContain(board)

  expect(parts(at(2027, 1, 16), 2).clawd).toContain('class="scene juggle"')
  expect(parts(at(2027, 1, 16), 2).clawd).not.toContain(board)
  expect(parts(at(2026, 12, 24)).clawd).toContain('class="scene sleigh"')
  expect(parts(at(2026, 12, 24)).clawd).not.toContain(board)
  for (const p of [at(2027, 7, 2), at(2027, 4, 10), at(2027, 10, 10), undefined]) expect(parts(p).clawd).not.toContain(board)

  // idle on an even day: the beanie as before, no board
  const idle = parts(at(2027, 1, 16), 0, EMPTY_BARS, { kind: 'idle' }, false)
  expect(idle.clawd).toContain('class="mood-hat beanie"')
  expect(idle.clawd).not.toContain(board)

  expect(workingScene(true, false, at(2027, 1, 16), 0)).toBe('snowboard')
  expect(workingScene(true, true, at(2027, 1, 16), 0)).toBeUndefined()
  expect(workingScene(true, false, at(2027, 1, 15), 0)).toBeUndefined()
  expect(even.clawd.length).toBeLessThan(45000)
})

test('summer days: surfing while working, any hour; holidays, 90%+ and the other scenes keep their place', () => {
  const at = (y: number, m: number, d: number, h = 12) => ({ level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(y, m - 1, d, h))! })
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const parts = (pet: ReturnType<typeof at> | undefined, agents = 0, bars: Parameters<typeof bandSvgParts>[0] = EMPTY_BARS, activity: Activity | undefined = working, isWorking = true) =>
    bandSvgParts(bars, isWorking, 1100, 'zh', pet, undefined, activity, Date.now(), agents, false)
  const surf = 'class="scene surf"'

  for (const h of [0, 3, 12, 23]) expect(workingScene(true, false, at(2027, 7, 2, h), 0)).toBe('surf')
  for (const [m, d] of [[6, 1], [8, 31]] as const) expect(workingScene(true, false, at(2027, m, d, 23), 0)).toBe('surf')
  // the last hour of May 31 and the first of September 1, and the Dragon Boat day, are not summer looks
  for (const p of [at(2027, 5, 31, 23), at(2027, 9, 1, 0), at(2027, 6, 9), at(2027, 4, 10), at(2027, 10, 10), at(2027, 1, 16), at(2027, 1, 15), at(2026, 12, 24), undefined]) {
    expect(workingScene(true, false, p, 0)).not.toBe('surf')
    expect(parts(p).clawd).not.toContain(surf)
    expect(parts(p).clawd).not.toContain('.sf-deep{')
  }
  expect(workingScene(true, true, at(2027, 7, 2), 0)).toBeUndefined()
  expect(workingScene(false, false, at(2027, 7, 2), 0)).toBeUndefined()

  const p = parts(at(2027, 7, 2))
  expect(p.clawd).toContain(surf)
  expect(p.clawd).toContain('.sf-deep{')
  expect(p.clawd).toContain('class="activity-icon terminal"')
  expect(p.clawd).toContain('.clawd .pace{transform-box:view-box}')
  for (const gone of ['skates', 'class="shadow', 'class="scene snowboard"', 'class="scene sleigh"']) expect(p.clawd).not.toContain(gone)
  expect(p.clawd.length).toBeLessThan(45000)

  // juggling, the pen and fishing win; 90%+ is the plain stressed Clawd
  expect(parts(at(2027, 7, 2), 3).clawd).toContain('class="scene juggle"')
  expect(parts(at(2027, 7, 2), 3).clawd).not.toContain(surf)
  expect(workingScene(true, false, { ...at(2027, 7, 2), reviewing: true } as never, 0)).toBe('review')
  expect(workingScene(true, false, { ...at(2027, 7, 2), waiting: true } as never, 0)).toBe('fishing')
  const hot = parts(at(2027, 7, 2), 0, { from: null, to: { session: { percent: 95, resetsAt: '2099-01-01T00:00:00.000Z' } } } as never)
  expect(hot.clawd).toContain('class="sweat"')
  expect(hot.clawd).not.toContain(surf)

  // idle: no surfing
  expect(parts(at(2027, 7, 2), 0, EMPTY_BARS, { kind: 'idle' }, false).clawd).not.toContain(surf)
})

test('the ice shatter plays over the snowboard scene', () => {
  const pet = { level: 5, title: 'Clawd Lv.5', mood: moodAt(new Date(2027, 0, 16, 12))! }
  const p = bandSvgParts(EMPTY_BARS, true, 1100, 'zh', pet, { remainMs: -5000, ttlMs: 3600000, thawedMs: 200 }, { kind: 'working', icon: 'terminal' }, Date.now(), 0, true)
  expect(p.clawd).toContain('class="scene snowboard"')
  expect(p.clawd.indexOf('class="ice-shatter"')).toBeGreaterThan(p.clawd.indexOf('class="scene snowboard"'))
})

test('秋日风筝：非节日的秋天 10:00–16:00 空闲时小号 Clawd 放风筝，其余时候不出现', () => {
  const bars = (percent: number) => ({ from: null, to: { session: { percent, resetsAt: '2099-01-01T00:00:00.000Z' } } }) as unknown as typeof EMPTY_BARS
  const at = (y: number, m: number, d: number, h: number, activity?: Parameters<typeof bandSvg>[6], percent = 0, noMood = false, halloween = false) =>
    bandSvg(percent ? bars(percent) : EMPTY_BARS, false, 1100, 'zh', { level: 10, title: 'Clawd Lv.10', halloween, mood: noMood ? undefined : moodAt(new Date(y, m - 1, d, h))! }, undefined, activity)
  const kite = 'class="mood-kite"'
  const flyer = 'class="kite-clawd"'

  for (const activity of [{ kind: 'idle' }, undefined] as Parameters<typeof bandSvg>[6][]) {
    const out = at(2027, 10, 10, 12, activity)
    // the kite, the small Clawd and the style come together; no full-size body and no big shadow
    expect(out).toContain(kite)
    expect(out).toContain(flyer)
    expect(out).toContain('@keyframes ktr')
    expect(out).not.toContain('class="breath"')
    expect(out).not.toContain('class="shadow')
    // the kite and its string are outside .spin, so a click flips only Clawd; the hit area and hearts stay
    expect(out.indexOf(kite)).toBeGreaterThan(out.indexOf('</g></g></g>', out.indexOf('class="spin"')))
    expect(out.slice(out.indexOf('class="spin"'), out.indexOf(kite))).toContain(flyer)
    expect(out).toContain('<rect id="hit"')
    // the right two hearts would cross the string: only the left one is drawn
    expect(out.match(/class="heart"/g)!.length).toBe(1)
  }
  expect(at(2027, 10, 10, 10, { kind: 'idle' })).toContain(kite)
  expect(at(2027, 10, 10, 15, { kind: 'idle' })).toContain(kite)
  expect(at(2027, 10, 10, 16, { kind: 'idle' })).not.toContain(kite)

  // the morning coffee, the evening and the night keep the full-size Clawd
  for (const hour of [8, 18, 23]) {
    const out = at(2027, 10, 10, hour, { kind: 'idle' })
    expect(out).not.toContain(kite)
    expect(out).not.toContain(flyer)
    expect(out).not.toContain('@keyframes ktr')
    expect(out).toContain('class="breath"')
  }
  expect(at(2027, 10, 10, 8, { kind: 'idle' })).toContain('class="mood-coffee"')

  // 90%+ : the full-size Clawd with sweat, no kite and no kite style
  const hot = at(2027, 10, 10, 12, { kind: 'idle' }, 95)
  expect(hot).toContain('class="sweat"')
  expect(hot).toContain('class="breath"')
  expect(hot).not.toContain(kite)
  expect(hot).not.toContain(flyer)
  expect(hot).not.toContain('@keyframes ktr')

  for (const activity of [{ kind: 'sleep' }, { kind: 'working', icon: 'terminal' }, { kind: 'done' }, { kind: 'needs-you' }, { kind: 'compacting' }, { kind: 'reaction', reaction: 'test-fail' }] as Parameters<typeof bandSvg>[6][]) {
    const out = at(2027, 10, 10, 12, activity)
    expect(out).not.toContain(kite)
    expect(out).not.toContain(flyer)
  }

  // Halloween, Mid-Autumn, other seasons and no mood
  expect(at(2027, 10, 31, 12, { kind: 'idle' }, 0, false, true)).not.toContain(kite)
  expect(at(2027, 10, 31, 12, { kind: 'idle' }, 0, false, true)).not.toContain(flyer)
  for (const [y, m, d] of [[2027, 9, 15], [2027, 1, 15], [2026, 7, 1], [2027, 4, 10]]) expect(at(y!, m!, d!, 12, { kind: 'idle' })).not.toContain(kite)
  expect(at(2027, 10, 10, 12, { kind: 'idle' }, 0, true)).not.toContain(kite)

  // expired cache: the ice block still covers the small Clawd, the kite is outside it
  const frozen = bandSvg(EMPTY_BARS, false, 1100, 'zh', { level: 10, title: 'Clawd Lv.10', mood: moodAt(new Date(2027, 9, 10, 12))! }, { remainMs: 0, ttlMs: 3600000 } as never, { kind: 'idle' })
  expect(frozen).toContain('class="ice-block"')
  expect(frozen).toContain(kite)
  expect(frozen).toContain(flyer)
})

test('彩虹：comeback 反应画小号 Clawd 的彩虹场景和对勾，没有彩纸；test-pass 和 90%+ 仍是原来的画面', () => {
  const bars = (percent: number) => ({ from: null, to: { session: { percent, resetsAt: '2099-01-01T00:00:00.000Z' } } }) as unknown as typeof EMPTY_BARS
  const draw = (reaction: 'comeback' | 'test-pass', opts: { percent?: number; mood?: Date; halloween?: boolean; agents?: number } = {}) =>
    bandSvgParts(opts.percent ? bars(opts.percent) : EMPTY_BARS, false, 1100, 'zh',
      { level: 5, title: 'Clawd Lv.5', halloween: opts.halloween, mood: opts.mood ? moodAt(opts.mood)! : undefined },
      undefined, { kind: 'reaction', reaction, icon: 'check' }, Date.now(), opts.agents ?? 0, false).clawd
  const rainbow = 'class="scene rainbow"'

  for (const opts of [{}, { mood: new Date(2027, 6, 2, 12) }, { mood: new Date(2027, 11, 25, 12) }, { mood: new Date(2027, 9, 31, 12), halloween: true }, { agents: 2 }]) {
    const out = draw('comeback', opts)
    expect(out).toContain(rainbow)
    expect(out).toContain('@keyframes rbh')
    expect(out).toContain('class="activity-icon check"')
    expect(out).not.toContain('class="reaction-confetti"')
    expect(out).not.toContain('class="breath"')
    expect(out).not.toContain('class="shadow')
    expect(out).toMatch(/class="clawd[^"]*\breaction comeback\b/)
    expect(out.length).toBeLessThan(45000)
  }

  // a plain pass keeps the confetti and has no rainbow or rainbow style
  const plain = draw('test-pass')
  expect(plain).not.toContain(rainbow)
  expect(plain).not.toContain('@keyframes rbh')
  expect(plain).toContain('class="reaction-confetti"')

  // 90%+: the same picture as a plain pass, with the sweat, decided once for the drawing and the styles
  const hot = draw('comeback', { percent: 95 })
  expect(hot).not.toContain(rainbow)
  expect(hot).not.toContain('@keyframes rbh')
  expect(hot).toContain('class="reaction-confetti"')
  expect(hot).toContain('class="sweat"')
  expect(hot).toMatch(/class="clawd[^"]*\breaction test-pass\b/)
  expect(hot).not.toMatch(/reaction comeback/)
  expect(hot).toBe(draw('test-pass', { percent: 95 }))
})

test('火箭：pushed 反应画小号 Clawd 的火箭场景和右移的对勾，没有彩纸；90%+ 画成普通的 test-pass，两种场景互不串', () => {
  const bars = (percent: number) => ({ from: null, to: { session: { percent, resetsAt: '2099-01-01T00:00:00.000Z' } } }) as unknown as typeof EMPTY_BARS
  const draw = (reaction: 'comeback' | 'pushed' | 'test-pass', opts: { percent?: number; mood?: Date; halloween?: boolean; agents?: number } = {}) =>
    bandSvgParts(opts.percent ? bars(opts.percent) : EMPTY_BARS, false, 1100, 'zh',
      { level: 5, title: 'Clawd Lv.5', halloween: opts.halloween, mood: opts.mood ? moodAt(opts.mood)! : undefined },
      undefined, { kind: 'reaction', reaction, icon: 'check' }, Date.now(), opts.agents ?? 0, false).clawd

  for (const opts of [{}, { mood: new Date(2027, 6, 2, 12) }, { mood: new Date(2027, 11, 25, 12) }, { mood: new Date(2027, 9, 31, 12), halloween: true }, { agents: 2 }, { mood: new Date(2027, 4, 4, 8) }, { mood: new Date(2027, 1, 6, 12) }, { mood: new Date(2027, 8, 15, 12) }]) {
    const out = draw('pushed', opts)
    expect(out).not.toContain('class="mood-')
    expect(out).toContain('class="scene rocket"')
    expect(out).toContain('@keyframes rkr')
    expect(out).not.toContain('class="scene rainbow"')
    expect(out).not.toContain('@keyframes rbh')
    // the scene reaches sprite x 61: the icon starts right of it (21 units = 63px) and ends before the subagent badge at strip x 96
    expect(out).toContain('<g class="activity-icon check" transform="translate(21 ')
    // on hover only the heart left of him: the other two would sit on the rocket
    expect(out.match(/class="heart"/g)!.length).toBe(1)
    expect(21 * MINI_U).toBeGreaterThan(61)
    expect(MINI_X + (21 + 7 * (2 / 3)) * MINI_U).toBeLessThanOrEqual(96)
    expect(out).not.toContain('class="reaction-confetti"')
    expect(out).not.toContain('class="breath"')
    expect(out).not.toContain('class="shadow')
    expect(out).toMatch(/class="clawd[^"]*\breaction pushed\b/)
    expect(out.length).toBeLessThan(45000)
  }
  // and the rainbow stays free of the rocket, with its icon where it always was
  expect(draw('comeback')).toContain('<g class="activity-icon check" transform="translate(17 ')
  expect(draw('comeback').match(/class="heart"/g)!.length).toBe(3)
  expect(draw('comeback')).not.toContain('@keyframes rkr')
  expect(draw('comeback')).not.toContain('class="scene rocket"')

  const hot = draw('pushed', { percent: 95 })
  expect(hot).not.toContain('class="scene rocket"')
  expect(hot).not.toContain('@keyframes rkr')
  expect(hot).toContain('class="reaction-confetti"')
  expect(hot).toContain('class="sweat"')
  expect(hot).toMatch(/class="clawd[^"]*\breaction test-pass\b/)
  expect(hot).toBe(draw('test-pass', { percent: 95 }))
})

test('合并：merged 反应画小号 Clawd 的合并旗子和右移的对勾，自带彩纸；90%+ 画成普通的 test-pass，不串别的场景', () => {
  const bars = (percent: number) => ({ from: null, to: { session: { percent, resetsAt: '2099-01-01T00:00:00.000Z' } } }) as unknown as typeof EMPTY_BARS
  const draw = (reaction: 'comeback' | 'pushed' | 'merged' | 'test-pass', opts: { percent?: number; mood?: Date; halloween?: boolean; agents?: number } = {}) =>
    bandSvgParts(opts.percent ? bars(opts.percent) : EMPTY_BARS, false, 1100, 'zh',
      { level: 5, title: 'Clawd Lv.5', halloween: opts.halloween, mood: opts.mood ? moodAt(opts.mood)! : undefined },
      undefined, { kind: 'reaction', reaction, icon: 'check' }, Date.now(), opts.agents ?? 0, false).clawd

  for (const opts of [{}, { mood: new Date(2027, 6, 2, 12) }, { mood: new Date(2027, 11, 25, 12) }, { mood: new Date(2027, 9, 31, 12), halloween: true }, { agents: 2 }]) {
    const out = draw('merged', opts)
    expect(out).toContain('class="scene merged"')
    expect(out).toContain('@keyframes mgh')
    expect(out).not.toContain('class="scene rocket"')
    expect(out).not.toContain('class="scene rainbow"')
    // the flag reaches sprite x 58: the icon starts right of it and ends before the subagent badge at strip x 96
    expect(out).toContain('<g class="activity-icon check" transform="translate(21 ')
    expect(21 * MINI_U).toBeGreaterThan(59)
    expect(MINI_X + (21 + 7 * (2 / 3)) * MINI_U).toBeLessThanOrEqual(96)
    // on hover only the heart left of him: the other two would sit on the flag
    expect(out.match(/class="heart"/g)!.length).toBe(1)
    expect(out).not.toContain('class="reaction-confetti"')
    expect(out).not.toContain('class="breath"')
    expect(out).not.toContain('class="shadow')
    expect(out).toMatch(/class="clawd[^"]*\breaction merged\b/)
    expect(out.length).toBeLessThan(45000)
  }
  for (const other of ['comeback', 'pushed', 'test-pass'] as const) {
    expect(draw(other)).not.toContain('class="scene merged"')
    expect(draw(other)).not.toContain('@keyframes mgh')
  }

  const hot = draw('merged', { percent: 95 })
  expect(hot).not.toContain('class="scene merged"')
  expect(hot).not.toContain('@keyframes mgh')
  expect(hot).toContain('class="reaction-confetti"')
  expect(hot).toMatch(/class="clawd[^"]*\breaction test-pass\b/)
  expect(hot).toBe(draw('test-pass', { percent: 95 }))
})

test('升级：level-up 反应画小号 Clawd 的蛋糕，没有图标；90%+ 画成普通的 test-pass，不串别的场景', () => {
  const bars = (percent: number) => ({ from: null, to: { session: { percent, resetsAt: '2099-01-01T00:00:00.000Z' } } }) as unknown as typeof EMPTY_BARS
  const draw = (reaction: 'merged' | 'level-up' | 'test-pass', opts: { percent?: number; mood?: Date; halloween?: boolean; agents?: number; icon?: boolean } = {}) =>
    bandSvgParts(opts.percent ? bars(opts.percent) : EMPTY_BARS, false, 1100, 'zh',
      { level: 5, title: 'Clawd Lv.5', halloween: opts.halloween, mood: opts.mood ? moodAt(opts.mood)! : undefined },
      undefined, { kind: 'reaction', reaction, ...(opts.icon ? { icon: 'check' as const } : {}) }, Date.now(), opts.agents ?? 0, false).clawd

  for (const opts of [{}, { mood: new Date(2027, 6, 2, 12) }, { mood: new Date(2027, 11, 25, 12) }, { mood: new Date(2027, 9, 31, 12), halloween: true }, { agents: 2 }, { mood: new Date(2027, 4, 4, 8) }, { mood: new Date(2027, 1, 6, 12) }, { mood: new Date(2027, 8, 15, 12) }]) {
    const out = draw('level-up', opts)
    expect(out).toContain('class="scene cake"')
    expect(out.match(/class="heart"/g)!.length).toBe(1)
    expect(out).toContain('@keyframes fr')
    expect(out).not.toContain('class="scene merged"')
    expect(out).not.toContain('class="activity-icon')
    expect(out).not.toContain('class="reaction-confetti"')
    expect(out).not.toContain('class="breath"')
    expect(out).not.toContain('class="shadow')
    expect(out).not.toContain('class="mood-')
    expect(out).toMatch(/class="clawd[^"]*\breaction level-up\b/)
    expect(out.length).toBeLessThan(45000)
  }
  for (const other of ['merged', 'test-pass'] as const) {
    expect(draw(other, { icon: true })).not.toContain('class="scene cake"')
    expect(draw(other, { icon: true })).not.toContain('.clawd .cake{')
  }

  const hot = draw('level-up', { percent: 95 })
  expect(hot).not.toContain('class="scene cake"')
  expect(hot).not.toContain('.clawd .cake{')
  expect(hot).toContain('class="reaction-confetti"')
  expect(hot).toMatch(/class="clawd[^"]*\breaction test-pass\b/)
  expect(hot).toBe(draw('test-pass', { percent: 95 }))
})

test('红笔：只有 workingScene 决定；排在万圣节之后、杂耍之前，不穿冰鞋没有影子，.pace 只在这个场景里不走', () => {
  const mood = (y: number, m: number, d: number) => moodAt(new Date(y, m - 1, d, 12))!
  const pet = (m = mood(2027, 7, 2), extra: object = {}) => ({ level: 5, title: 'Clawd Lv.5', mood: m, reviewing: true as const, ...extra })
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const parts = (p?: ReturnType<typeof pet>, agents = 0, bars: Parameters<typeof bandSvgParts>[0] = EMPTY_BARS, activity: Activity | undefined = working) =>
    bandSvgParts(bars, true, 1100, 'zh', p, undefined, activity, Date.now(), agents, false)

  expect(workingScene(true, false, pet(), 0)).toBe('review')
  expect(workingScene(true, false, pet(), 3)).toBe('review')
  expect(workingScene(true, false, pet(mood(2027, 12, 25)), 0)).toBe('review')
  expect(workingScene(true, false, pet(mood(2027, 1, 4)), 0)).toBe('review')
  expect(workingScene(true, false, pet(mood(2027, 10, 31), { halloween: true }), 0)).toBeUndefined()
  expect(workingScene(true, true, pet(), 0)).toBeUndefined()
  expect(workingScene(false, false, pet(), 0)).toBeUndefined()
  expect(workingScene(true, false, { ...pet(), reviewing: undefined }, 2)).toBe('juggle')

  const p = parts(pet(), 3)
  expect(p.clawd).toContain('class="scene review"')
  // the icon starts right of the sheet (sprite x 56) and ends before the subagent badge at strip x 96; only the left heart stays
  expect(p.clawd).toContain('<g class="activity-icon terminal" transform="translate(20 ')
  expect(20 * MINI_U).toBeGreaterThan(56)
  expect(MINI_X + (20 + 7 * (2 / 3)) * MINI_U).toBeLessThanOrEqual(96)
  expect(p.clawd.match(/class="heart"/g)!.length).toBe(1)
  expect(parts({ ...pet(), reviewing: undefined } as never, 2).clawd.match(/class="heart"/g)!.length).toBe(3)
  expect(p.clawd).not.toContain('class="scene juggle"')
  expect(p.clawd).not.toContain('class="shadow')
  expect(p.clawd).toContain('.clawd.mini.working .pace{animation:none}')
  expect(p.clawd).toContain('class="activity-icon terminal"')
  expect(p.clawd.length).toBeLessThan(45000)
  // winter: no skates under the pen, and the picture differs from the plain one (the memo key is the SVG itself)
  const winter = parts(pet(mood(2027, 1, 5)))
  expect(winter.clawd).not.toContain('skates')
  expect(winter.clawd).not.toBe(parts({ ...pet(mood(2027, 1, 5)), reviewing: undefined } as never).clawd)
  // other scenes keep their style exactly: no review rule leaks into them
  const plain = parts({ ...pet(), reviewing: undefined } as never, 2)
  expect(plain.clawd).toContain('class="scene juggle"')
  expect(plain.clawd).not.toContain('animation:none}.rv-')
  expect(plain.clawd).not.toContain('.clawd.mini.working .pace{animation:none}')
  expect(parts({ ...pet(), reviewing: undefined } as never).clawd).not.toContain('scene review')
  // 90%+ of a limit: the plain stressed Clawd, as for every scene
  const hot = { from: null, to: { session: { percent: 95, resetsAt: '2099-01-01T00:00:00Z' }, weekly: { percent: 30, resetsAt: '2099-01-01T00:00:00Z' } } } as never
  expect(parts(pet(), 0, hot).clawd).not.toContain('class="scene review"')
  // idle, done and the like draw no scene even while the review state is on
  expect(bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet(), undefined, { kind: 'idle' }, Date.now(), 0, false).clawd).not.toContain('class="scene review"')
})

test('钓鱼：排在红笔之后、杂耍之前（万圣节的幽灵最优先），90% 以上不画，小号 Clawd 站着不走，图标右移到场景右边', () => {
  const mood = (y: number, m: number, d: number) => moodAt(new Date(y, m - 1, d, 12))!
  const pet = (m = mood(2027, 7, 2), extra: object = {}) => ({ level: 5, title: 'Clawd Lv.5', mood: m, waiting: true as const, ...extra })
  const working = { kind: 'working', icon: 'terminal' } as Activity
  const parts = (p?: object, agents = 0, bars: Parameters<typeof bandSvgParts>[0] = EMPTY_BARS, activity: Activity | undefined = working) =>
    bandSvgParts(bars, true, 1100, 'zh', p as never, undefined, activity, Date.now(), agents, false)
  const iconAt = (svg: string) => Number(svg.match(/<g class="activity-icon \w+" transform="translate\((\d+) /)![1])

  expect(workingScene(true, false, pet(), 0)).toBe('fishing')
  expect(workingScene(true, false, pet(), 3)).toBe('fishing')
  expect(workingScene(true, false, pet(mood(2027, 12, 25)), 0)).toBe('fishing')
  expect(workingScene(true, false, pet(mood(2027, 1, 4)), 0)).toBe('fishing')
  expect(workingScene(true, false, pet(mood(2027, 7, 2), { reviewing: true }), 0)).toBe('review')
  expect(workingScene(true, false, pet(mood(2027, 10, 31), { halloween: true }), 0)).toBeUndefined()
  expect(workingScene(true, true, pet(), 0)).toBeUndefined()
  expect(workingScene(false, false, pet(), 0)).toBeUndefined()
  expect(workingScene(true, false, { ...pet(), waiting: undefined }, 2)).toBe('juggle')

  const p = parts(pet(), 3)
  expect(p.clawd).toContain('class="scene fishing"')
  expect(p.clawd).not.toContain('class="scene juggle"')
  expect(p.clawd).not.toContain('class="shadow')
  expect(p.clawd).not.toContain(clawdBody(false, 5, false, undefined, undefined, true))
  expect(p.clawd).toContain('.clawd.mini.working .pace{animation:none}')
  expect(p.clawd.length).toBeLessThan(45000)
  // cell 19 = strip x 57, right of the scene and left of the badge, which stays at x 96 (81 from Clawd)
  expect(iconAt(p.clawd)).toBe(19)
  expect(p.clawd).toContain('<g class="agent-count"><rect x="96" y="16"')
  expect(p.gauges).toBe(parts({ ...pet(), waiting: undefined }, 3).gauges)
  expect(parts(pet(mood(2027, 1, 5))).clawd).not.toContain('skates')
  expect(parts(pet(mood(2027, 1, 6))).clawd).not.toContain('class="scene snowboard"')
  expect(parts(pet(mood(2027, 12, 25))).clawd).not.toContain('class="scene sleigh"')

  // every other picture keeps the icon at cell 17, but for the red pen's own shift past its sheet
  for (const other of [
    parts({ ...pet(), waiting: undefined }),
    parts({ ...pet(), waiting: undefined }, 2),
  ]) {
    expect(iconAt(other.clawd)).toBe(17)
    expect(other.clawd).not.toContain('fs-rod')
  }
  const reviewing = parts(pet(mood(2027, 7, 2), { reviewing: true })).clawd
  expect(iconAt(reviewing)).toBe(20)
  expect(reviewing).not.toContain('fs-rod')
  // juggling keeps pacing (the pen stands still by its own rule)
  expect(parts({ ...pet(), waiting: undefined }, 2).clawd).not.toContain('.clawd.mini.working .pace{animation:none}')
  const hot = { from: null, to: { session: { percent: 95, resetsAt: '2099-01-01T00:00:00Z' }, weekly: { percent: 30, resetsAt: '2099-01-01T00:00:00Z' } } } as never
  expect(parts(pet(), 0, hot).clawd).not.toContain('class="scene fishing"')
  expect(iconAt(parts(pet(), 0, hot).clawd)).toBe(17)
  const halloween = parts(pet(mood(2027, 10, 31), { halloween: true })).clawd
  expect(halloween).not.toContain('class="scene fishing"')
  expect(iconAt(halloween)).toBe(17)
  expect(bandSvgParts(EMPTY_BARS, false, 1100, 'zh', pet(), undefined, { kind: 'idle' }, Date.now(), 0, false).clawd).not.toContain('class="scene fishing"')
  // without the waiting flag the picture is the one every other test draws
  expect(parts({ ...pet(), waiting: undefined }).clawd).toBe(parts({ level: 5, title: 'Clawd Lv.5', mood: mood(2027, 7, 2) }).clawd)
})

// ───────── This is fine: flames at 98%+ of the 5-hour limit ─────────

test('isWindowOver: true only when resetsAt parses and is at or before now', () => {
  const now = Date.parse('2027-03-01T12:00:00Z')
  expect(isWindowOver({ percent: 99, resetsAt: '2027-03-01T11:59:59Z' }, now)).toBe(true)
  expect(isWindowOver({ percent: 99, resetsAt: '2027-03-01T12:00:00Z' }, now)).toBe(true)
  expect(isWindowOver({ percent: 99, resetsAt: '2027-03-01T12:00:01Z' }, now)).toBe(false)
  expect(isWindowOver({ percent: 99 }, now)).toBe(false)
  expect(isWindowOver({ percent: 99, resetsAt: 'soon' }, now)).toBe(false)
  expect(isWindowOver(undefined, now)).toBe(false)
  expect(isOnFire({ percent: 99 }, now, false, undefined, false)).toBe(true)
  expect(isOnFire({ percent: 99 }, now, false, 'done', false)).toBe(false)
})

test('This is fine: fire from 98%, calm face, no sweat and no sunglasses; the reset time putting it out', () => {
  const now = Date.parse('2027-03-01T12:00:00Z')
  const future = new Date(now + 3600000).toISOString()
  const past = new Date(now - 1000).toISOString()
  const pet = { level: 5, title: 'Clawd Lv.5' }
  const draw = (session: { percent: number; resetsAt?: string } | undefined, extra: Record<string, unknown> = {}, activity?: Activity, p: Parameters<typeof bandSvgParts>[4] = pet, working = false, timer?: Parameters<typeof bandSvgParts>[5]) =>
    bandSvgParts({ from: null, to: { contextWindow: 200000, session, cache: { rate: 95, read: 1, write: 0, fresh: 0 }, ...extra } } as unknown as Bars, working, 1100, 'zh', p, timer, activity, now).clawd
  const calm = clawdBody(false, 5, false, undefined, undefined, true)
  const stressed = clawdBody(true, 5, false, undefined, undefined, true)

  for (const percent of [98, 100]) {
    const out = draw({ percent, resetsAt: future })
    expect(out).toContain('class="fire"')
    expect(out).toContain('.fire{transform-box:view-box')
    expect(out).toContain(calm)
    expect(out).not.toContain(stressed)
    expect(out).not.toContain('class="sweat"')
    expect(out).not.toContain(' chill"')
    expect(out).toContain('class="mood-cocoa"')
  }
  expect(draw({ percent: 97.9, resetsAt: future })).not.toContain('class="fire"')
  expect(draw({ percent: 97.9, resetsAt: future })).toContain('class="sweat"')
  // no reset time, or one that is no date: never expired, the fire shows
  expect(draw({ percent: 99 })).toContain('class="fire"')
  expect(draw({ percent: 99, resetsAt: 'soon' })).toContain('class="fire"')
  // the reset time has passed: no fire, no sweat, chill is back
  const over = draw({ percent: 99, resetsAt: past })
  expect(over).not.toContain('class="fire"')
  expect(over).not.toContain('class="sweat"')
  expect(over).not.toContain(stressed)
  expect(over).not.toContain('clawd stressed')
  expect(over).toContain(' chill"')
  // weekly or Fable at 90%+ keeps the sweat when the 5-hour window is over
  for (const extra of [{ weekly: { percent: 90 } }, { fable: { percent: 90 } }]) {
    const hot = draw({ percent: 99, resetsAt: past }, extra)
    expect(hot).toContain('class="sweat"')
    expect(hot).toContain(stressed)
    expect(hot).not.toContain('class="fire"')
  }
  // weekly at 99% with the 5-hour reading at 50%: sweat, no fire
  const weekly = draw({ percent: 50, resetsAt: future }, { weekly: { percent: 99 } })
  expect(weekly).not.toContain('class="fire"')
  expect(weekly).toContain('class="sweat"')
  // the Clawd is working, or in another pose: no fire
  expect(draw({ percent: 99, resetsAt: future }, {}, { kind: 'working', icon: 'terminal' }, pet, true)).not.toContain('class="fire"')
  for (const kind of ['needs-you', 'done', 'compacting'] as const) expect(draw({ percent: 99, resetsAt: future }, {}, { kind })).not.toContain('class="fire"')
  expect(draw({ percent: 99, resetsAt: future }, {}, { kind: 'reaction', reaction: 'test-pass' })).not.toContain('class="fire"')
  // asleep: flames, no mug
  const asleep = draw({ percent: 99, resetsAt: future }, {}, { kind: 'sleep' })
  expect(asleep).toContain('class="fire"')
  expect(asleep).not.toContain('class="mood-cocoa"')
  // the flames are outside the faded .clawd group
  expect(asleep.indexOf('class="fire"')).toBeGreaterThan(asleep.indexOf('class="sleep-eyes"'))
  // Halloween: none
  expect(draw({ percent: 99, resetsAt: future }, {}, undefined, { ...pet, halloween: true })).not.toContain('class="fire"')
  // in ice: Clawd stays calm, without sweat, and holds the mug; only the flame the ice wall would cross goes away
  const iced = draw({ percent: 99, resetsAt: future }, {}, undefined, pet, false, { remainMs: 0, ttlMs: 300000 })
  expect(iced).toContain('class="ice-block"')
  expect(iced).not.toContain('class="sweat"')
  expect(iced).toContain(calm)
  expect(iced).not.toContain(stressed)
  expect(iced).toContain('class="mood-cocoa"')
  expect(iced).not.toContain('class="fire-in"')
  expect((iced.match(/class="fr"/g) ?? []).length).toBe(9)
  expect((draw({ percent: 99, resetsAt: future }).match(/class="fr"/g) ?? []).length).toBe(12)
  // a warm cache: the ice is in the picture at opacity 0 and appears later; Clawd is just as calm, and the flame leaves at that moment
  const warm = draw({ percent: 99, resetsAt: future }, {}, undefined, pet, false, { remainMs: 240000, ttlMs: 300000 })
  expect(warm).toMatch(/class="ice-block"[^>]*opacity="0"><set attributeName="opacity" to="1" begin="240s"/)
  expect(warm).toMatch(/class="fire-in" opacity="1"><set attributeName="opacity" to="0" begin="240s" fill="freeze"\/>/)
  expect(warm).not.toContain('class="sweat"')
  expect(warm).toContain(calm)
  expect(warm).not.toContain(stressed)
  expect(warm).toContain('class="mood-cocoa"')
  expect((warm.match(/class="fr"/g) ?? []).length).toBe(12)
  // asleep in ice keeps no mug
  expect(draw({ percent: 99, resetsAt: future }, {}, { kind: 'sleep' }, pet, false, { remainMs: 0, ttlMs: 300000 })).not.toContain('class="mood-cocoa"')
  // below 98% the ice is as before: sweat and frown, no flames
  const coolIced = draw({ percent: 95, resetsAt: future }, {}, undefined, pet, false, { remainMs: 240000, ttlMs: 300000 })
  expect(coolIced).toContain('class="sweat"')
  expect(coolIced).toContain(stressed)
  expect(coolIced).not.toContain('class="fire')
  // winter afternoon: the flames take the snowman's place; spring: the flowers'; autumn: the kite
  for (const [month, day, hour, gone] of [[1, 5, 12, 'mood-snowman'], [4, 14, 12, 'mood-flowers'], [10, 10, 12, 'mood-kite']] as const) {
    const mood = moodAt(new Date(2027, month - 1, day, hour))!
    const out = draw({ percent: 99, resetsAt: future }, {}, undefined, { ...pet, mood })
    expect(out).toContain('class="fire"')
    expect(out).not.toContain(gone)
  }
  // at 90–97% the winter snowman is still there
  expect(draw({ percent: 95, resetsAt: future }, {}, undefined, { ...pet, mood: moodAt(new Date(2027, 0, 5, 12))! })).toContain('mood-snowman')
  // the strip without fire is the same as before: no fire style or flames in a plain 50% picture
  expect(draw({ percent: 50, resetsAt: future })).not.toContain('fire')
})

// ───────── Charging: after the 5-hour reset, Clawd plugged into a battery ─────────

test('isCharging: 90% and over, the window over (at resetsAt itself too), idle or asleep only', () => {
  const now = Date.parse('2027-03-01T12:00:00Z')
  const over = { percent: 90, resetsAt: '2027-03-01T12:00:00Z' }
  expect(isCharging(over, now, false, false, undefined, false)).toBe(true)
  expect(isCharging(over, now, false, false, 'idle', false)).toBe(true)
  expect(isCharging(over, now, false, false, 'sleep', false)).toBe(true)
  expect(isCharging({ ...over, percent: 89.9 }, now, false, false, undefined, false)).toBe(false)
  expect(isCharging({ ...over, resetsAt: '2027-03-01T12:00:01Z' }, now, false, false, undefined, false)).toBe(false)
  expect(isCharging({ percent: 99 }, now, false, false, undefined, false)).toBe(false)
  expect(isCharging(over, now, true, false, undefined, false)).toBe(false)
  expect(isCharging(over, now, false, true, undefined, false)).toBe(false)
  expect(isCharging(over, now, false, false, 'done', false)).toBe(false)
  expect(isCharging(over, now, false, false, undefined, true)).toBe(false)
})

test('Charging: the idle Clawd, a cable and a battery in place of ice, kite and mood effects; the gauges do not change', () => {
  const now = Date.parse('2027-03-01T12:00:00Z')
  const past = new Date(now - 1000).toISOString()
  const future = new Date(now + 3600000).toISOString()
  const pet = { level: 5, title: 'Clawd Lv.5' }
  const parts = (session: { percent: number; resetsAt?: string }, extra: Record<string, unknown> = {}, activity?: Activity, p: Parameters<typeof bandSvgParts>[4] = pet, working = false, timer?: Parameters<typeof bandSvgParts>[5], at = now) =>
    bandSvgParts({ from: null, to: { contextWindow: 200000, session, cache: { rate: 95, read: 1, write: 0, fresh: 0 }, ...extra } } as unknown as Bars, working, 1100, 'zh', p, timer, activity, at)
  const draw = (...args: Parameters<typeof parts>) => parts(...args).clawd

  for (const percent of [90, 100]) {
    const out = draw({ percent, resetsAt: past })
    expect(out).toContain('class="scene charge"')
    expect(out).toContain('.charge{transform-box:view-box')
    // the full-size body with its still shadow; no hop under the cable, no sweat
    expect(out).toContain('<g class="hop"><g class="breath">')
    expect(out).toContain('class="shadow "')
    expect(out).not.toContain('class="sweat"')
    expect(out).not.toContain('class="fire"')
  }
  // exactly at the reset time it already charges; before it, or at 89%, it does not
  expect(draw({ percent: 90, resetsAt: new Date(now).toISOString() })).toContain('class="scene charge"')
  expect(draw({ percent: 90, resetsAt: future })).not.toContain('class="scene charge"')
  expect(draw({ percent: 89, resetsAt: past })).not.toContain('class="scene charge"')
  expect(draw({ percent: 99 })).not.toContain('class="scene charge"')
  expect(draw({ percent: 99, resetsAt: 'soon' })).not.toContain('class="scene charge"')
  // the gauges are the same whether or not he charges
  const charging = parts({ percent: 95, resetsAt: past })
  const kept = parts({ percent: 95, resetsAt: past }, {}, undefined, { ...pet, halloween: true })
  expect(charging.gauges).toBe(kept.gauges)
  expect(charging.gaugesKey).toBe(kept.gaugesKey)
  // weekly or Fable at 90%+: sweat and no charging
  for (const extra of [{ weekly: { percent: 95 } }, { fable: { percent: 95 } }]) {
    const hot = draw({ percent: 95, resetsAt: past }, extra)
    expect(hot).not.toContain('class="scene charge"')
    expect(hot).toContain('class="sweat"')
  }
  // working, other poses, Halloween: no charging
  expect(draw({ percent: 95, resetsAt: past }, {}, { kind: 'working', icon: 'terminal' }, pet, true)).not.toContain('class="scene charge"')
  for (const kind of ['needs-you', 'done', 'compacting'] as const) expect(draw({ percent: 95, resetsAt: past }, {}, { kind })).not.toContain('class="scene charge"')
  expect(draw({ percent: 95, resetsAt: past }, {}, { kind: 'reaction', reaction: 'test-pass' })).not.toContain('class="scene charge"')
  expect(draw({ percent: 95, resetsAt: past }, {}, undefined, { ...pet, halloween: true })).not.toContain('class="scene charge"')
  // on hover only the heart left of him: the other two would sit on the cable and battery
  expect(draw({ percent: 95, resetsAt: past }).match(/class="heart"/g)!.length).toBe(1)
  // asleep: still plugged in, the Zs show, and the battery is outside the faded .clawd group
  const asleep = draw({ percent: 95, resetsAt: past }, {}, { kind: 'sleep' })
  expect(asleep).toContain('class="scene charge"')
  expect(asleep).toContain('class="sleep-z"')
  expect(asleep).toContain('class="breath"')
  expect(asleep.indexOf('class="scene charge"')).toBeGreaterThan(asleep.indexOf('class="sleep-z"'))
  expect(asleep.indexOf('class="scene charge"')).toBeGreaterThan(asleep.indexOf('class="breath"'))
  expect(asleep).not.toBe(draw({ percent: 95, resetsAt: past }))
  expect(asleep.match(/class="heart"/g)!.length).toBe(1)
  // the Zs (in cells, scaled .35, drifting from 1 down to -2.5 of their own pixels) stay above the cable and left of the battery
  const zs = [...asleep.matchAll(/<g transform="translate\(([\d.]+) ([\d.]+)\) scale\(\.35\)"><g class="sleep-z"/g)].map(m => [+m[1]! * MINI_U, +m[2]! * MINI_U] as const)
  expect(zs.length).toBe(2)
  for (const [x, y] of zs) {
    const right = x + 4 * 0.35 * MINI_U
    const bottom = y + (5 + 1) * 0.35 * MINI_U
    // the battery starts at x 54, the cable at y 14
    expect(x).toBeGreaterThan(32)
    expect(right).toBeLessThan(54)
    expect(bottom).toBeLessThan(14)
  }
  // ice: an expired or a warm cache puts no ice block in the picture, not even one waiting at opacity 0; the gauge timer is as before
  for (const remainMs of [0, -5000, 240000]) {
    const timer = { remainMs, ttlMs: 300000 }
    const out = parts({ percent: 95, resetsAt: past }, {}, undefined, pet, false, timer)
    expect(out.clawd).toContain('class="scene charge"')
    expect(out.clawd).not.toContain('ice-block')
    expect(out.clawd).not.toContain('ice-shatter')
    expect(out.clawd).not.toContain('<set ')
    expect(out.gauges).toBe(parts({ percent: 95, resetsAt: past }, {}, undefined, { ...pet, halloween: true }, false, timer).gauges)
  }
  // coffee, snowman, spring, summer ice cream, autumn kite, evening cocoa, lantern and Christmas: nothing but his hat
  for (const [month, day, hour] of [[4, 14, 8], [1, 5, 12], [4, 14, 12], [7, 7, 12], [10, 10, 12], [1, 5, 18], [2, 6, 12], [12, 25, 12]] as const) {
    const mood = moodAt(new Date(2027, month - 1, day, hour))!
    const out = draw({ percent: 95, resetsAt: past }, {}, undefined, { ...pet, mood })
    expect(out).toContain('class="scene charge"')
    expect([...out.matchAll(/class="(mood-[\w-]+)/g)].map(m => m[1]).filter(c => c !== 'mood-hat')).toEqual([])
    expect(out).not.toContain('kite-clawd')
    expect(out).not.toContain('class="cone"')
  }
  // 90%+ of the 5-hour limit with the window still open: sweat, no battery
  expect(draw({ percent: 95, resetsAt: future })).toContain('class="sweat"')
  // plain output is the same as before: no battery anywhere in a 50% picture
  expect(draw({ percent: 50, resetsAt: past })).not.toContain('charge')
  expect(draw({ percent: 50, resetsAt: past })).not.toContain('cg-')
})

test('Charging: no ice shatters when a turn starts from charging; a normal thaw still shatters', () => {
  const now = Date.parse('2027-03-01T12:00:00Z')
  const past = new Date(now - 1000).toISOString()
  const future = new Date(now + 3600000).toISOString()
  const pet = { level: 5, title: 'Clawd Lv.5' }
  const working: Activity = { kind: 'working', icon: 'terminal' }
  const turn = (to: Record<string, unknown>, p: Parameters<typeof bandSvgParts>[4] = pet) =>
    bandSvgParts({ from: null, to: { contextWindow: 200000, cache: { rate: 95, read: 1, write: 0, fresh: 0 }, ...to } } as unknown as Bars, true, 1100, 'zh', p, { remainMs: -5000, ttlMs: 3600000, thawedMs: 200 }, working, now).clawd
  // the old reading is 90%+ and its window over: the turn starts from charging
  expect(turn({ session: { percent: 95, resetsAt: past } })).not.toContain('ice-shatter')
  // a normal thaw: no reading, a low one, a window still open, weekly or Fable at 90%+ (the ice was on screen), Halloween
  expect(turn({})).toContain('class="ice-shatter"')
  expect(turn({ session: { percent: 50, resetsAt: past } })).toContain('class="ice-shatter"')
  expect(turn({ session: { percent: 95, resetsAt: future } })).toContain('class="ice-shatter"')
  expect(turn({ session: { percent: 95 } })).toContain('class="ice-shatter"')
  expect(turn({ session: { percent: 95, resetsAt: past }, weekly: { percent: 92 } })).toContain('class="ice-shatter"')
  expect(turn({ session: { percent: 95, resetsAt: past }, fable: { percent: 92 } })).toContain('class="ice-shatter"')
  expect(turn({ session: { percent: 95, resetsAt: past } }, { ...pet, halloween: true })).toContain('class="ice-shatter"')
})

test('Charging: the same body, hat and tie as idle and asleep on every head; happy eyes awake; the cable stays on the right claw', () => {
  const heads: [string, number, Date, number][] = [
    ['bare', 1, new Date(2027, 3, 14, 12), 14], ['sprout', 3, new Date(2027, 3, 14, 12), 17], ['cap', 6, new Date(2027, 3, 14, 12), 17],
    ['beanie', 12, new Date(2027, 0, 15, 12), 17], ['nightcap', 12, new Date(2027, 3, 14, 23), 17], ['santa', 12, new Date(2027, 11, 24, 12), 17],
    ['top hat', 12, new Date(2027, 11, 31, 12), 17], ['goat', 12, new Date(2027, 1, 7, 12), 17],
  ]
  for (const [name, level, date, cableY] of heads) {
    const mood = moodAt(date)!
    const body = clawdBody(false, level, false, '', mood, true)
    for (const kind of ['idle', 'sleep'] as const) {
      const svg = stripClawd({ percent: 95, past: true, activity: { kind }, pet: { level, mood } })
      const plain = stripClawd({ activity: { kind }, pet: { level, mood } })
      const eyes = /<g transform="translate\(0 [\d.]+\)"><g class="sleep-eyes">(?:<rect [^>]*\/>)+<\/g><\/g>|<g class="sleep-eyes">(?:<rect [^>]*\/>)+<\/g>/.exec(plain)?.[0] ?? ''
      expect([name, eyes !== '']).toEqual([name, kind === 'sleep'])
      for (const s of [svg, plain]) expect(s).toContain(`<g class="breath">${body}${eyes}</g></g>`)
      expect(svg).toContain(' charging')
      expect(plain).not.toContain(' charging')
      expect(svg).toContain(CHARGE(headDrop(level, false, mood)))
      expect(svg).toContain('.charging:not(.sleep) .eyes{opacity:0;animation:none}.charging:not(.sleep) .happy{opacity:1}.charging:not(.sleep) .shades{opacity:0;animation:none}')
      expect(svg).toContain('.cgb{opacity:var(--o,1)}')
      expect(svg).toContain('@media (prefers-reduced-motion:reduce){*{animation:none!important')
      expect(svg).not.toContain('class="hop idle"')
      expect(svg).not.toContain('class="shadow idle"')
      expect(svg.length).toBeLessThan(45000)
    }
    // the right claw (1/3-cell units): it ends where the cable begins, and covers a cable row at rest and breathing 1px down
    const arm = /<g class="armR">((?:<rect [^>]*\/>)+)<\/g>/.exec(body)![1]!
    // how far the body itself lowers the arms, in sprite pixels
    const lowered = Math.round(+(/<g transform="translate\(0 ([\d.]+)\)"><g class="armL">/.exec(body)?.[1] ?? 0) * 3)
    expect([name, 14 + lowered]).toEqual([name, cableY])
    const cells = [...arm.matchAll(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g)].map(m => m.slice(1).map(v => Math.round(+v * 3)))
    expect(Math.max(...cells.map(([x, , w]) => x! + w!))).toBe(48)
    for (const breath of [0, 1]) for (const row of [cableY, cableY + 1])
      expect([name, breath, row, cells.some(([x, y, w, h]) => x! + w! === 48 && row >= y! + lowered + breath && row < y! + lowered + breath + h!)]).toEqual([name, breath, row, true])
  }
  // a change of the readings does not make him hop off the cable either
  const past = { percent: 95, resetsAt: new Date(Date.now() - 60000).toISOString() }
  const bars = (contextPercent: number) => ({ contextPercent, contextTokens: 1, contextWindow: 200000, session: past })
  const changed = bandSvgParts({ from: bars(10), to: bars(60) } as Bars, false, 1100, 'zh', { level: 5, title: 'x' }).clawd
  expect(changed).toContain('class="scene charge"')
  expect(changed).not.toContain('class="hop once"')
  expect(changed).not.toContain('class="shadow once"')
})

test('This is fine: the reset timer redraws the strip and puts the fire out without a new reading', ZH, async ($, on) => {
  // a plain spring day: at Halloween the strip has no fire. A past one, so measure()'s resets stay ahead
  const now = new Date(2026, 3, 6, 12).getTime()
  const writes: number[] = []
  on('state.set', ($, e, next) => {
    if (e.key === 'reset') writes.push(e.value as number)

    return next(e)
  })
  mock.store(on, {})
  const clock = mock.clock(on, { now })
  on('session.measure', ($, e) => ({ changed: e.changed }))
  const reading = (session: number, resetsAt: number) => ({
    context: { window: 200000, tokens: 40000, percent: 20 },
    rateLimits: [{ kind: 'five_hour', percentUsed: session, resetsAt: new Date(resetsAt).toISOString() }],
    changed: ['context', 'rateLimits'] as ('context' | 'rateLimits')[],
  })
  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const source = async () => String((await svgOf(ui))!.props?.source)

  await $.session.measure(reading(99, now + 10 * 60000))
  await ui.redraw()
  expect(await source()).toContain('class="fire"')
  // a later reading with a new reset time replaces the timer: nothing fires at the first one
  await $.session.measure(reading(99, now + 30 * 60000))
  await clock.advance(10 * 60000 + 1000)
  expect(writes).toEqual([])
  await clock.advance(20 * 60000)
  expect(writes).toEqual([now + 30 * 60000])
  expect(await source()).not.toContain('class="fire"')
  expect(await source()).not.toContain('class="sweat"')
  // any reading with a reset ahead arms it (the strip's reset time has to go out); the reset in the past: no timer
  await $.session.measure(reading(10, now + 90 * 60000))
  await ui.redraw()
  expect(await source()).toContain('class="rst"')
  await clock.advance(60 * 60000)
  expect(writes).toEqual([now + 30 * 60000, now + 90 * 60000])
  expect(await source()).not.toContain('class="rst"')
  await $.session.measure(reading(99, now - 1000))
  await clock.advance(2 * 3600000)
  expect(writes).toEqual([now + 30 * 60000, now + 90 * 60000])
})

test('the reset timer is armed again at session.start from the reading the strip holds', ZH, async ($, on) => {
  const now = new Date(2026, 3, 6, 12).getTime()
  const writes: number[] = []
  on('state.set', ($, e, next) => {
    if (e.key === 'reset') writes.push(e.value as number)

    return next(e)
  })
  mock.store(on, {})
  const clock = mock.clock(on, { now })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  // no usage to seed from: the kept reading is all there is
  on('session.usage', () => {
    throw new Error('no usage')
  })
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  await $.session.measure({
    context: { window: 200000, tokens: 40000, percent: 20 },
    rateLimits: [{ kind: 'five_hour', percentUsed: 30, resetsAt: new Date(now + 10 * 60000).toISOString() }],
    changed: ['context', 'rateLimits'],
  })
  await $.session.start(START as never)
  await clock.advance(10 * 60000 + 1000)
  expect(writes).toEqual([now + 10 * 60000])
})

test('This is fine: with a warm cache two renders seconds apart reuse the same Clawd source', ZH, async ($, on) => {
  // a plain spring day: at Halloween the strip has no fire. A past one, so measure()'s resets stay ahead
  const now = new Date(2026, 3, 6, 12).getTime()
  mock.store(on, {})
  const clock = mock.clock(on, { now })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('session.usage', () => ({ value: { startedAt: 0, context: { window: 200000 }, rateLimits: [] } }))
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('command.register', ($, e) => ({ value: { command: e.name } }))
  on('turn.complete', ($, e) => ({ text: '', usage: e.usage }))
  await $.session.start({ cwd: '/tmp', surface: 'desktop', isInteractive: true } as never)
  await $.session.measure(measure(30, 99, 50))
  await $.turn.complete({
    answer: 'ok',
    durationMs: 1000,
    isAborted: false,
    turnId: 'fire-memo',
    reason: 'answer',
    usage: { model: 'claude-opus-5-5', input_tokens: 50, output_tokens: 40, cache_read_input_tokens: 900, cache_creation_input_tokens: 50 },
  } as never)
  await clock.advance(6600)

  const ui = await $.ui.mount({ ...BAND(false), surface: 'desktop' })
  const [first] = await svgSourcesOf(ui)
  expect(first).toContain('class="fire-in"')
  await clock.advance(5000)
  await ui.redraw()
  const [second] = await svgSourcesOf(ui)
  expect(second).toBe(first)
})

// The clawd SVG for one state of the strip, for the geometry checks below
const stripClawd = ({ pet = {}, activity = { kind: 'idle' } as Activity, percent = 35, past = false, agents = 0, date }: { pet?: object; activity?: Activity; percent?: number; past?: boolean; agents?: number; date?: Date } = {}) => {
  const usage = { contextPercent: 42, contextTokens: 1, contextWindow: 200000, session: { percent, resetsAt: past ? new Date(Date.now() - 60000).toISOString() : '2099-01-01T00:00:00Z' } }

  return bandSvgParts({ from: usage, to: usage } as Bars, activity.kind === 'working', 560, 'en', { level: 12, title: 'x', mood: date ? moodAt(date) : undefined, ...pet }, undefined, activity, Date.now(), agents, false).clawd
}
const WORKING: Activity = { kind: 'working', icon: 'terminal' }
const KITE_DAY = new Date(2027, 9, 6, 12)
const SUMMER_DAY = new Date(2027, 6, 7, 12)
const CHRISTMAS_EVE = new Date(2027, 11, 24, 12)
const SNOWBOARD_DAY = Array.from({ length: 28 }, (_, i) => new Date(2027, 0, i + 2, 12)).find(date => moodAt(date)?.snowboard)!

test('click flip: the mirror has a fixed axis, so every drawing turns in place', () => {
  const shift = (svg: string) => +svg.match(/<g class="spin"><animateTransform attributeName="transform" type="translate" values="0 0;([\d.]+) 0;/)![1]!
  // translate 16 and scale -1 about the origin mirror about x 8 whatever is drawn; a fill-box would take the axis from the drawing's left edge
  for (const svg of [stripClawd(), stripClawd({ date: KITE_DAY }), stripClawd({ activity: WORKING, agents: 3 }), stripClawd({ activity: { kind: 'reaction', reaction: 'pushed' } }), stripClawd({ percent: 95, past: true }), stripClawd({ percent: 95, past: true, activity: { kind: 'sleep' } })]) {
    expect(svg).toContain('.clawd .spin{transform-box:view-box;transform-origin:0 0}')
    expect(shift(svg)).toBe(16)
  }
})

test('walk: the turn mirrors about a fixed axis with or without a scene', () => {
  // the hidden pumpkin pail and the ice line widen the fill-box, so the box would move the axis
  const states = [
    stripClawd(),
    stripClawd({ activity: WORKING, pet: { halloween: true } }),
    stripClawd({ activity: WORKING, date: new Date(2027, 0, 15, 12) }),
    stripClawd({ activity: WORKING, date: SNOWBOARD_DAY }),
  ]
  expect(states[2]).toContain('class="skates"')
  for (const svg of states) expect(svg.split('.clawd .pace{transform-box:view-box}').length).toBe(2)
})

test('hover hearts: only the left one while fishing, flying the kite or waving the merged flag', () => {
  const hearts = (svg: string) => [...svg.matchAll(/<g transform="translate\((-?[\d.]+) [\d.]+\) scale\(\.75\)"><path class="heart"/g)].map(m => +m[1]!)
  for (const svg of [
    stripClawd({ activity: WORKING, pet: { waiting: true } }),
    stripClawd({ date: KITE_DAY }),
    // the merged flag reaches into the space of the right two
    stripClawd({ activity: { kind: 'reaction', reaction: 'merged' } }),
  ]) expect(hearts(svg)).toEqual([-2.4])
  for (const svg of [
    stripClawd(),
    stripClawd({ activity: WORKING, agents: 3 }),
    stripClawd({ activity: WORKING, date: SNOWBOARD_DAY }),
    stripClawd({ activity: WORKING, date: SUMMER_DAY }),
    stripClawd({ activity: WORKING, date: CHRISTMAS_EVE }),
    stripClawd({ activity: { kind: 'reaction', reaction: 'comeback' } }),
  ]) expect(hearts(svg).length).toBe(3)
})

test('pace: the tool icon stays inside the strip when he turns round at the left end', () => {
  const svg = stripClawd({ activity: WORKING })
  const [, x, scale] = svg.match(/class="activity-icon terminal" transform="translate\(([\d.]+) [\d.]+\) scale\(([\d.]+)\)"/)!
  const back = +svg.match(/96%\{--tx:([\d.]+);--face:-1/)![1]!
  // mirrored about x 8, the icon's right edge (7 icon pixels) becomes its left edge; 1px spare for the ice line, which moves the axis
  const left = MINI_X + 3 * (16 - (+x! + 7 * +scale!) + back)
  expect(left).toBeGreaterThan(0.9)
  // the resting picture and the right end are where they were
  expect(svg).toContain('@keyframes pace{0%{--tx:0;--face:1}46%{--tx:10;--face:1;animation-timing-function:steps(1,end)}50%{--tx:10;--face:-1}')
  expect(svg).toContain('100%{--tx:0;--face:1}}')
})

test('穿着的帽子跟着 Clawd 走遍各个状态，手里的东西和布景仍只在待机时有', () => {
  const at = (p: number) => ({ session: { percent: p, resetsAt: '2099-01-01T00:00:00Z' } })
  const draw = (level: number, mood: Mood | undefined, activity: Activity, isWorking = false, percent = 35, extra: object = {}) =>
    bandSvgParts({ from: at(percent), to: at(percent) } as unknown as Bars, isWorking, 1100, 'zh', { level, title: 't', mood, ...extra }, undefined, activity, 0, 0, false).clawd
  const reaction = (r: ReactionKind): Activity => ({ kind: 'reaction', reaction: r })
  const states: { name: string; activity: Activity; isWorking?: boolean; percent?: number }[] = [
    { name: 'idle', activity: { kind: 'idle' } },
    { name: 'sleep', activity: { kind: 'sleep' } },
    { name: 'working', activity: { kind: 'working', icon: 'terminal' }, isWorking: true },
    { name: 'stressed', activity: { kind: 'working', icon: 'terminal' }, isWorking: true, percent: 93 },
    { name: 'done', activity: { kind: 'done' } },
    { name: 'needs-you', activity: { kind: 'needs-you', icon: 'question' } },
    { name: 'compacting', activity: { kind: 'compacting' } },
    ...(['test-pass', 'test-fail', 'oops', 'tantrum'] as const).map(r => ({ name: r, activity: reaction(r) })),
  ]
  const lowered = (units: string, start: string) => `<g transform="translate(0 ${units})">${start}`
  const hats: [string, number, Date][] = [
    ['beanie', 12, new Date(2027, 0, 15, 12)],
    ['nightcap', 12, new Date(2027, 3, 14, 23)],
    ['tophat', 12, new Date(2026, 11, 31, 12)],
    ['goat', 12, new Date(2027, 1, 6, 12)],
    ['cap', 5, new Date(2027, 3, 14, 12)],
  ]

  for (const [hat, level, date] of hats)
    for (const { name, activity, isWorking, percent } of states) {
      const src = draw(level, moodAt(date), activity, isWorking, percent)
      const where = `${hat} ${name}`
      expect([where, src.split('class="mood-hat').length - 1, src.includes(`class="mood-hat ${hat}"`)]).toEqual([where, 1, true])
      // the face, arms and everything on the face sit under the brim
      expect([where, src.includes(lowered('1.333', '<g class="eyes">'))]).toEqual([where, true])
      expect([where, src.includes(lowered('1', '<g class="armL">'))]).toEqual([where, true])
      if (name === 'test-fail' || name === 'oops') expect(src).toContain(lowered('1.333', '<g class="reaction-x-eyes">'))
      if (name === 'tantrum') {
        expect(src).toContain(lowered('1.333', '<g class="angry-eyes">'))
        expect(src).toContain(lowered('1.333', '<g class="tantrum-steam">'))
      }
      if (name === 'test-fail' || name === 'stressed') expect(src).toContain(lowered('1.333', '<path class="sweat"'))
      // brows one unit lower than the face
      if (name === 'stressed') expect(src).toContain('<g transform="translate(0 1.667)"><rect')
      if (name !== 'idle' && name !== 'sleep')
        expect([where, src.match(/class="mood-(snowman|coffee|cocoa|flowers|lantern|bell|gift)\b/)]).toEqual([where, null])
    }

  // positive control for the pattern above
  expect(draw(12, moodAt(new Date(2027, 0, 15, 12)), { kind: 'idle' })).toContain('class="mood-snowman')
  expect(draw(12, moodAt(new Date(2027, 1, 6, 12)), { kind: 'idle' })).toContain('class="mood-lantern')

  // plain spring daytime, no level hat: the season changes nothing outside idle and sleep
  for (const { activity, isWorking, percent } of states.slice(2))
    expect(draw(12, moodAt(new Date(2027, 3, 14, 12)), activity, isWorking, percent)).toBe(draw(12, undefined, activity, isWorking, percent))

  // scenes that replace his body get no hat from the strip
  const work: Activity = { kind: 'working', icon: 'terminal' }
  const spring = moodAt(new Date(2027, 3, 14, 12))
  const replaced = [
    draw(5, spring, work, true, 35, { reviewing: true }),
    draw(5, spring, work, true, 35, { waiting: true }),
    draw(5, moodAt(new Date(2027, 0, 14, 12)), work, true),
    draw(5, moodAt(new Date(2027, 6, 14, 12)), work, true),
    draw(5, moodAt(new Date(2026, 11, 24, 12)), work, true),
    draw(5, moodAt(new Date(2027, 9, 14, 12)), { kind: 'idle' }),
    ...(['comeback', 'pushed', 'merged', 'level-up'] as const).map(r => draw(5, moodAt(new Date(2027, 0, 15, 12)), reaction(r))),
  ]
  const charging = (bandSvgParts({ from: null, to: { session: { percent: 95, resetsAt: '2020-01-01T00:00:00Z' } } } as unknown as Bars, false, 1100, 'zh', { level: 5, title: 't', mood: moodAt(new Date(2027, 0, 15, 12)) }, undefined, { kind: 'idle' }, Date.now(), 0, false).clawd as string)
  // charging keeps the strip's own Clawd, so it keeps the strip's hat
  expect(charging).toContain('class="scene charge"')
  expect(charging).toContain('class="mood-hat beanie"')
  for (const src of replaced) expect(src).not.toContain('class="mood-hat')
})

test('scenes and reactions draw the small Clawd with the day\'s hat and the bow tie, hat-fur filled, no strip hat', () => {
  const working: Activity = { kind: 'working', icon: 'terminal' }
  const reaction = (r: string) => ({ kind: 'reaction', reaction: r }) as Activity
  const xmas = new Date(2027, 11, 24, 12)
  const winterNight = new Date(2027, 0, 15, 23)
  const draw = (date: Date, activity: Activity, pet: object = {}, bars: object = {}) =>
    bandSvgParts({ from: null, to: bars } as never, activity.kind === 'working', 1100, 'zh', { level: 5, title: 'x', mood: moodAt(date)!, ...pet }, undefined, activity, Date.now(), 0, false).clawd
  const snowboardDay = Array.from({ length: 28 }, (_, i) => new Date(2027, 0, i + 2, 12)).find(d => moodAt(d)?.snowboard)!
  const cases: [string, 'santa' | 'nightcap' | 'beanie' | 'cap' | 'bare', 'open' | 'kite' | 'happy', string][] = [
    ['review', 'santa', 'open', draw(xmas, working, { reviewing: true })],
    ['fishing', 'nightcap', 'open', draw(winterNight, working, { waiting: true })],
    ['snowboard', 'beanie', 'open', draw(snowboardDay, working)],
    ['surf', 'cap', 'open', draw(new Date(2027, 6, 7, 12), working)],
    ['rocket', 'santa', 'happy', draw(xmas, reaction('pushed'))],
    ['merged', 'santa', 'happy', draw(xmas, reaction('merged'))],
    ['cake', 'santa', 'happy', draw(xmas, reaction('level-up'))],
    // Halloween: the witch hat stays with the strip's own Clawd, a reaction scene shows him bare-headed as before
    ['rocket', 'bare', 'happy', draw(new Date(2027, 9, 31, 12), reaction('pushed'), { halloween: true })],
  ]
  for (const [scene, head, face, svg] of cases) {
    expect(svg).toContain(`class="scene ${scene}"`)
    expect(svg.split(smallIdleClawd(head, true, face)).length).toBe(2)
    expect(svg).not.toContain('class="mood-hat')
    expect(svg.includes('.hat-fur{fill:#F4F2EC}@media (prefers-color-scheme:light){.hat-fur{fill:#B9B3A6}}')).toBe(svg.includes('class="hat-fur"'))
    expect(svg.length).toBeLessThan(45000)
  }
  // the kite (autumn days: level hats only) and the rainbow, which splits him into upper body and legs
  expect(draw(new Date(2027, 9, 6, 12), { kind: 'idle' }).split(smallIdleClawd('cap', true, 'kite')).length).toBe(2)
  const rainbow = draw(xmas, reaction('comeback'))
  for (const part of ['upper', 'legs'] as const) expect(rainbow.split(smallIdleClawd('santa', true, 'happy', part)).length).toBe(2)
  expect(rainbow).toContain('.hat-fur{fill:')
})

// ───────── the notification when the 5-hour limit resets ─────────

const RESET_AT = new Date(2026, 3, 6, 12, 10).getTime()

// A session with one 5-hour reading whose window ends 10 minutes from now. `claim` is what $.store already holds
async function resetSession($: UsagePetHarness[0], on: UsagePetHarness[1], percent: number, { system = 'Linux', exitCode = 0, throws = false, claim = undefined as unknown } = {}) {
  const runs: string[][] = []
  const toasts: string[] = []
  const { data: store } = testStore(on, claim === undefined ? {} : { resetNotified: claim })
  const clock = mock.clock(on, { now: RESET_AT - 10 * 60000 })
  on('session.id', () => ({ value: 'me' }))
  on('session.measure', ($, e) => ({ changed: e.changed }))
  on('process.run', ($, e) => {
    runs.push([...e.argv])
    if (e.argv[0] === 'notify-send' && throws) return { deny: 'no notify-send' }
    const stdout = e.argv[0] === 'uname' ? `${system}\n` : ''
    return { value: { exitCode: e.argv[0] === 'uname' ? 0 : exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  on('ui.toast', ($, e) => {
    toasts.push(e.text)
    return { value: undefined }
  })
  const reading = (used: number, resetsAt: number) =>
    $.session.measure({
      context: { window: 200000, tokens: 40000, percent: 20 },
      rateLimits: [{ kind: 'five_hour', percentUsed: used, resetsAt: new Date(resetsAt).toISOString() }],
      changed: ['context', 'rateLimits'],
    })
  await reading(percent, RESET_AT)
  const sent = () => runs.filter(argv => argv[0] === 'notify-send')
  // past the longest random delay and the read-back wait
  const reset = () => clock.advance(10 * 60000 + 10000)

  return { clock, runs, toasts, store, sent, reading, reset }
}
const ARGV_ZH = ['notify-send', '--app-name=Claude', '5 小时额度已重置', '可以继续用了']

test('reset notification: 80% sends one notify-send on Linux', ZH, async ($, on) => {
  const s = await resetSession($, on, 80)
  expect(s.sent()).toEqual([])
  await s.reset()
  expect(s.sent()).toEqual([ARGV_ZH])
  expect(s.toasts).toEqual([])
  expect(s.store.get('resetNotified')).toEqual({ by: 'me', at: expect.any(Number) })
})

test('reset notification: English', { options: { language: 'en' } }, async ($, on) => {
  const s = await resetSession($, on, 95)
  await s.reset()
  expect(s.sent()).toEqual([['notify-send', '--app-name=Claude', '5-hour limit has reset', 'You can keep going']])
})

test('reset notification: 79% says nothing', ZH, async ($, on) => {
  const s = await resetSession($, on, 79)
  await s.reset()
  expect(s.runs).toEqual([])
  expect(s.toasts).toEqual([])
  expect(s.store.get('resetNotified')).toBeUndefined()
})

for (const [name, how] of [['notify-send exits non-zero', { exitCode: 1 }], ['notify-send throws', { throws: true }], ['not Linux', { system: 'Darwin' }]] as const) {
  test(`reset notification: ${name}, so a toast says it`, ZH, async ($, on) => {
    const s = await resetSession($, on, 90, how)
    await s.reset()
    expect(s.sent()).toHaveLength('system' in how ? 0 : 1)
    expect(s.toasts).toEqual(['5 小时额度已重置 · 可以继续用了'])
  })
}

test('reset notification: a recent claim by another session blocks it', ZH, async ($, on) => {
  const s = await resetSession($, on, 90, { claim: { by: 'other', at: RESET_AT - 59 * 60000 } })
  await s.reset()
  expect(s.sent()).toEqual([])
  expect(s.toasts).toEqual([])
})

for (const [name, claim] of [['an old claim', { by: 'other', at: RESET_AT - 61 * 60000 }], ['a claim that is not an object', 'junk'], ['a claim stamped far ahead', { by: 'other', at: 1e20 }]] as const) {
  test(`reset notification: ${name} does not block`, ZH, async ($, on) => {
    const s = await resetSession($, on, 90, { claim })
    await s.reset()
    expect(s.sent()).toEqual([ARGV_ZH])
  })
}

test('reset notification: a claim overwritten during the wait means none', ZH, async ($, on) => {
  const s = await resetSession($, on, 90)
  await s.clock.advance(10 * 60000 + 1000)
  // step up to the moment this session writes its claim, then another session writes over it
  for (let i = 0; i < 100 && s.store.get('resetNotified') === undefined; i++) await s.clock.advance(100)
  expect(s.store.get('resetNotified')).toEqual({ by: 'me', at: expect.any(Number) })
  s.store.set('resetNotified', { by: 'other', at: RESET_AT })
  await s.clock.advance(10000)
  expect(s.sent()).toEqual([])
  expect(s.toasts).toEqual([])
})

test('reset notification: a new reading replaces the timer, and the old one says nothing', ZH, async ($, on) => {
  const s = await resetSession($, on, 90)
  await s.reading(10, RESET_AT + 3600000)
  await s.clock.advance(2 * 3600000)
  expect(s.runs).toEqual([])
  expect(s.toasts).toEqual([])
})
