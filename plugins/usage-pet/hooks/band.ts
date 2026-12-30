import type { Activity, Bars, ReactionKind, Snap, ToolIcon } from '../types'
import { BIG_HATS, BIG_SPROUT, HAT_PALETTE } from './hats'
import { isAutumnDay, isSpringDay, isSummerDay, isWinterDay, type Mood } from './mood'
import { type Lang, T, weekday } from './i18n'
import { gearOf } from './pet'
import { atPx, spritePath, BELL, CAKE, CAKE_STYLE, CHARGE, CHARGE_STYLE, COCOA, FIRE, FIRE_BESIDE_ICE, FIRE_STYLE, fireUntilIce, FLOWERS, FLOWERS_STYLE, FRAMES_STYLE, GIFT, FISHING, FISHING_STYLE, ICE, ICE_CREAM, ICE_CREAM_HATTED, ICE_CREAM_STYLE, ICE_SHATTER, ICE_SHATTER_MS, ICE_STYLE, JUGGLE, JUGGLE_STYLE, KITE, KITE_CLAWD, KITE_STYLE, MERGED, MERGED_STYLE, RAINBOW, RAINBOW_STYLE, REVIEW, REVIEW_STYLE, ROCKET, ROCKET_STYLE, SCENE_STYLE, SNOWBOARD, SNOWBOARD_STYLE, SKATE_CHIPS, SKATE_ICE, SKATES_STYLE, SLEIGH, SNOWMAN, SNOWMAN_STYLE, SURF, SURF_STYLE, skateSvg, type SmallHead } from './scenes'

const FIVE_HOUR_MS = 5 * 60 * 60 * 1000
const WEEK_MS = 7 * 24 * 60 * 60 * 1000

// 按当前消耗速度预测额度耗尽时间；窗口刚开始的 10% 不提醒，减少噪声。
export function paceWarningAt(
  window: { percent: number; resetsAt?: string } | undefined,
  lengthMs: number,
  now: number,
): number | undefined {
  if (!window || window.percent <= 0 || window.percent >= 100 || !window.resetsAt || lengthMs <= 0) return undefined
  const resetsAt = Date.parse(window.resetsAt)
  if (!Number.isFinite(resetsAt)) return undefined

  const elapsed = lengthMs - (resetsAt - now)
  if (elapsed < lengthMs * 0.1) return undefined
  const rate = window.percent / elapsed
  const exhaustedAt = now + (100 - window.percent) / rate

  return exhaustedAt < resetsAt ? exhaustedAt : undefined
}

// 桌面端把 Clawd 和读数分成两张 SVG。AbovePrompt 重画时，source 未变的那一部分会保留 CSS 动画。
// 「一次性」动画（圆环扫过、数字滚动、+N% 提示、Clawd 跳一下）只在 from ≠ to 时才写进去。

// 细条高度：Clawd 10 格 × 3px，按 100% 缩放对齐像素。120% 缩放时由 ZOOM_STYLE 把 Clawd 和点阵缩到 5/6，
// 一格仍是 3 个屏幕像素（此时 Clawd 高 25px，在细条里上下居中）
export const H_MINI = 30

export const MINI_U = 3
export const MINI_X = 15
export const MINI_WALK_X = 10
const MINI_Y = (H_MINI - 10 * MINI_U) / 2
const MINI_W = 16 * MINI_U
const MINI_LAYOUT_W = MINI_W + MINI_WALK_X * MINI_U // 细条里 Clawd 最多向右跑 10 格
// 工具图标：每个像素 2/3 格（2 个屏幕像素），像素之间不留缝；离上沿 1/3 格。
// X 取 17：离钳子一格
const ACTIVITY_ICON_X = 17
const FISHING_ICON_X = 19 // 钓鱼场景比别的宽：图标右移到它的右边
const REVIEW_ICON_X = 20 // 红笔的纸到 x 56（sprite 像素）：图标移到纸右边，仍在子代理徽章左边
const ROCKET_ICON_X = 21 // 火箭场景宽到 x 61、合并旗子到 x 58（sprite 像素）：图标移到它右边，仍在子代理徽章左边
const ACTIVITY_ICON_Y = 1 / 3
const ACTIVITY_ICON_SIZE = 7
const ACTIVITY_ICON_CELL = 2 / 3
const MINI_ACTIVITY_RESERVE = Math.ceil(
  (MINI_WALK_X + ACTIVITY_ICON_X + ACTIVITY_ICON_SIZE * ACTIVITY_ICON_CELL - MINI_LAYOUT_W / MINI_U) * MINI_U,
)
// 收起条的仪表弧：开口朝下，左下顺时针经顶部到右下，百分比放在开口里
const MINI_ARC_R = 18
const MINI_ARC_STROKE = 4.7
const MINI_ARC_W = 2 * MINI_ARC_R + MINI_ARC_STROKE
const MINI_ARC_HALF_GAP = (75 * Math.PI) / 180 // 开口半角（自正下方起），弧共扫 210°
const MINI_ARC_DX = MINI_ARC_R * Math.sin(MINI_ARC_HALF_GAP) // 端点相对圆心的水平偏移
const MINI_ARC_DY = MINI_ARC_R * Math.cos(MINI_ARC_HALF_GAP)
const MINI_ARC_VALUE_SIZE = 14.5
const MINI_ARC_VALUE_DROP = 3.7 // 数字基线在圆心下方
const MINI_TEXT_BASELINE = 25.35 // 弧内数字的基线；固定值：弧在 30px 的细条里上下居中（弧顶 y≈1.3，圆头弧脚 y≈28.7）
// 标签、不带弧的数值和弧旁小字共用的基线：文字的中线（基线上方约 0.36em）落在细条正中，和弧的上下中点对齐
const MINI_LABEL_BASELINE = +(H_MINI / 2 + 13 * 0.36).toFixed(1)
const MINI_ARC_CY = MINI_TEXT_BASELINE - MINI_ARC_VALUE_DROP
// 压缩阈值缺口：径向 2px 宽，两端伸出描边之外，用 mask 真正切开轨道与填充
const MINI_CUT_W = 2
// What the round cap and half the notch take of the arc, in its pathLength units (100 = the 210° sweep)
const MINI_CUT_CLEAR = ((MINI_ARC_STROKE + MINI_CUT_W) / 2 / (MINI_ARC_R * (210 * Math.PI) / 180)) * 100
const MINI_ARC_START_DEG = -105 // 起点自正上方顺时针 -105°（= -(180 - 75)），弧共扫 210°
const MINI_LABEL_SIZE = 13
const MINI_VALUE_SIZE = 13
const OUT = 'cubic-bezier(.23,1,.32,1)'
// 桌面端给信息栏的最小宽度。沿用旧展开版「两个圆环」的下限，收起条的宽度夹取因此不变
export const MIN_BAND_W = 270

const ACTIVITY_PIXELS: Record<ToolIcon, string[]> = {
  terminal: ['.TTTTT.', 'TNNNNNT', 'TNWNNNT', 'TNNWNNT', 'TNWNNNT', 'TNNWWWT', '.TTTTT.'],
  pencil: ['......P', '.....PP', '....PYP', '...PYP.', '..PYP..', '.PYP...', 'YP.....'],
  magnifier: ['..GGG..', '.GBBBG.', 'GB...BG', 'GB...BG', '.GBBBG.', '..GGGG.', '.....G.'],
  globe: ['..BBB..', '.B...B.', 'B.G.G.B', 'B..G..B', 'B.G.G.B', '.B...B.', '..BBB..'],
  bolt: ['...Y...', '..YY...', '.YYYYY.', '...YY..', '..YY...', '.YY....', 'YY.....'],
  mini: ['.P...P.', '.P...P.', '.P...P.', '.PPPPP.', '..PPP..', '...P...', '...P...'],
  spinner: ['...W...', '..S.S..', '.S...S.', 'S.....S', 'S.....S', '.S...S.', '..S.S..'],
  bang: ['...R...', '...R...', '...R...', '...R...', '...R...', '.......', '...R...'],
  question: ['..AAA..', '.A...A.', '.....A.', '....A..', '...A...', '.......', '...A...'],
  check: ['......G', '.....G.', 'G...G..', '.G.G...', '..GG...', '.......', '.......'],
  bulb: ['..LLL..', '.LHLLL.', '.LHLLL.', '.LLLLL.', '..LLL..', '..EEE..', '...E...'],
  cross: ['R.....R', '.R...R.', '..R.R..', '...R...', '..R.R..', '.R...R.', 'R.....R'],
}

const ACTIVITY_COLORS: Record<string, string> = {
  T: '#83CFA7',
  N: '#3C3A35',
  W: '#F0EEE6',
  P: '#E98D6E',
  Y: '#F2C14E',
  G: '#91BDA2',
  B: '#69A9D0',
  S: '#F0EEE6',
  R: '#E5484D',
  A: '#F2C14E',
  L: '#FFD24D',
  H: '#FFF3B8',
  E: '#8C8A84',
}

const SLEEP_Z_PIXELS = ['ZZZZ', '...Z', '..Z.', '.Z..', 'ZZZZ']

function activityIconSvg(icon: ToolIcon, x = ACTIVITY_ICON_X): string {
  const pixels = ACTIVITY_PIXELS[icon]
    .map((row, y) =>
      [...row]
        .map((color, x) =>
          color === '.'
            ? ''
            : `<rect x="${x}" y="${y}" width="1" height="1" class="activity-pixel pixel-${color.toLowerCase()}"/>`,
        )
        .join(''),
    )
    .join('')
  const spinner = icon === 'spinner' ? '<g class="activity-spinner">' + pixels + '</g>' : pixels

  // 外面包一层 .unflip：Clawd 往回走时整组会水平翻转，图标自己再翻回来，不镜像
  return `<g class="unflip"><g class="activity-icon ${icon}" transform="translate(${x} ${+ACTIVITY_ICON_Y.toFixed(4)}) scale(${+ACTIVITY_ICON_CELL.toFixed(4)})">${spinner}</g></g>`
}

function sleepZSvg(): string {
  const pixels = SLEEP_Z_PIXELS.map((row, y) =>
    [...row].map((cell, x) => (cell === 'Z' ? `<rect x="${x}" y="${y}" width=".9" height=".9" class="sleep-z-pixel"/>` : '')).join(''),
  ).join('')
  const positions: [number, number][] = [[13.4, 0.25], [15.7, 1.25]]

  return positions
    .map(
      ([x, y], i) =>
        `<g transform="translate(${x} ${y}) scale(.35)"><g class="sleep-z" style="animation-delay:${i * 0.45}s">${pixels}</g></g>`,
    )
    .join('')
}

function doneSparklesSvg(hasGift = false): string {
  const sparkle = `<rect x="1" y="0" width="1" height="3" class="done-sparkle-pixel"/><rect x="0" y="1" width="3" height="1" class="done-sparkle-pixel"/>`
  const positions: [number, number, number][] = [
    [1.2, 0.2, 0.45],
    [13.8, 0.4, 0.5],
    [15.2, 2, 0.4],
  ]

  // 礼物的蝴蝶结占着右下角那颗火花的位置：举着礼物时不画它（其余两颗按原下标错开）
  return positions
    .map(
      ([x, y, scale], i) =>
        hasGift && i === 2 ? '' : `<g transform="translate(${x} ${y}) scale(${scale})"><g class="done-sparkle" style="animation-delay:${i * 0.18}s">${sparkle}</g></g>`,
    )
    .join('')
}

function reactionFaceSvg(reaction?: ReactionKind): string {
  if (reaction === 'test-fail' || reaction === 'oops') {
    return `<g class="reaction-x-eyes">${[11, 31].map(x => [0, 1, 2, 3, 4].map(d => c3(x + d, 6 + d, 2, 2, '#231511') + c3(x + 4 - d, 6 + d, 2, 2, '#231511')).join('')).join('')}</g>`
  }
  if (reaction === 'tantrum') {
    return `<g class="angry-eyes">${c3(10, 4, 3, 2, '#231511')}${c3(13, 6, 3, 2, '#231511')}${c3(35, 4, 3, 2, '#231511')}${c3(32, 6, 3, 2, '#231511')}${c3(12, 9, 5, 2, '#231511')}${c3(31, 9, 5, 2, '#231511')}</g>`
  }

  return ''
}

function reactionEffectsSvg(reaction: ReactionKind | undefined): string {
  if (reaction === 'test-pass') {
    const pieces: [number, number, string][] = [[0.3, 4.8, '#E5484D'], [1.1, 1.2, '#69A9D0'], [14.5, 2.8, '#F2C14E'], [15.3, 6.2, '#91BDA2'], [7.7, 0.6, '#9B6BDF']]
    const reactionColor = (color: string) =>
      color === '#69A9D0' ? 'class="reaction-pixel-blue"' :
        color === '#F2C14E' ? 'class="reaction-pixel-gold"' :
          color === '#91BDA2' ? 'class="reaction-pixel-green"' : `fill="${color}"`

    return `<g class="reaction-confetti">${pieces
      .map(
        ([x, y, color], i) =>
          `<g class="confetti-piece" style="animation-delay:${i * 0.12}s"><rect x="${x}" y="${y}" width=".8" height="1.2" ${reactionColor(color)}/></g>`,
      )
      .join('')}</g>`
  }
  if (reaction === 'tantrum') {
    // 两团蒸汽在头的两侧，按 1/3 格画；x 是这一团左缘（1/3 格）
    const puff = (x: number, delay: string) =>
      `<g class="puff" style="animation-delay:${delay}">${c3(x + 2, 3, 1, 1, 'steam-pixel-light')}${c3(x + 1, 4, 3, 1, 'steam-pixel-mid')}${c3(x, 5, 5, 2, 'steam-pixel-dark')}</g>`

    return `<g class="tantrum-steam">${puff(-7, '0s')}${puff(50, '.5s')}</g>`
  }

  return ''
}

/** The window's reset time is a date at or before `now`: the reading is from a window that has already ended */
export function isWindowOver(window: { percent: number; resetsAt?: string } | undefined, now: number): boolean {
  const resetsAt = window?.resetsAt === undefined ? NaN : Date.parse(window.resetsAt)

  return Number.isFinite(resetsAt) && resetsAt <= now
}

// 「This is fine」：5 小时额度 ≥98% 且这个窗口还没重置，Clawd 空闲或睡着（不干活、没有别的姿势，万圣节不算）时坐在火里。身子、效果和样式都只看这一处
export const isOnFire = (session: { percent: number; resetsAt?: string } | undefined, now: number, clawdWorking: boolean, pose: Activity['kind'] | undefined, isHalloween: boolean) =>
  (session?.percent ?? 0) >= 98 && !isWindowOver(session, now) && !clawdWorking && (pose === undefined || pose === 'idle' || pose === 'sleep') && !isHalloween

// 充电：5 小时额度读到 ≥90% 而这个窗口已经重置（读数要等下一次回复才更新），没有别的额度告急，万圣节不算。冰块和碎冰都只看这一处
export const isChargeReading = (session: { percent: number; resetsAt?: string } | undefined, now: number, isStressed: boolean, isHalloween: boolean) =>
  (session?.percent ?? 0) >= 90 && isWindowOver(session, now) && !isStressed && !isHalloween
// 充电：Clawd 空闲或睡着（不干活、没有别的姿势）时接着电池。电池、让开位置的东西和样式都只看这一处
export const isCharging = (session: { percent: number; resetsAt?: string } | undefined, now: number, isStressed: boolean, clawdWorking: boolean, pose: Activity['kind'] | undefined, isHalloween: boolean) =>
  isChargeReading(session, now, isStressed, isHalloween) && !clawdWorking && (pose === undefined || pose === 'idle' || pose === 'sleep')

function moodForClawd(isWorking: boolean, activity: Activity | undefined, pet?: PetView): Mood | undefined {
  const pose = activity?.kind
  // 只管手里的东西和两旁的布景：待机和睡觉时才有，done 只在圣诞节保留（举礼物）。帽子不看这里，各个状态都戴（pet.mood）
  const keeps = pose === undefined || pose === 'idle' || pose === 'sleep' || (pose === 'done' && pet?.mood?.holiday === 'christmas')
  if (isWorking || !keeps) return undefined

  return pet?.mood
}

// 手持小物件（右钳子旁，3×3 格内）：节日物件优先，其次早晨咖啡
const HOLIDAY_ITEMS: Partial<Record<NonNullable<Mood['holiday']>, string>> = {
  // 灯笼：横向红椭圆 + 上下金色平盖 + 竖肋 + 长流苏（约 3.5×4 格）
  'spring-festival':
    `<g class="mood-lantern" transform="translate(14.2 5.5)"><rect x="1.55" y="0" width=".4" height=".45" class="mood-gold"/>` +
    `<rect x=".8" y=".4" width="1.9" height=".45" class="mood-gold"/>` +
    `<ellipse cx="1.75" cy="1.85" rx="1.75" ry="1.05" fill="#E03A3A"/>` +
    `<path d="M1.2 .85Q.75 1.85 1.2 2.85M2.3 .85Q2.75 1.85 2.3 2.85" stroke="#A82222" stroke-width=".25" fill="none"/>` +
    `<rect x=".8" y="2.85" width="1.9" height=".4" class="mood-gold"/>` +
    `<rect x="1.55" y="3.25" width=".4" height=".75" class="mood-gold"/><rect x="1.15" y="3.7" width="1.2" height=".3" class="mood-gold"/></g>`,
  // 月饼：深金棕圆饼 + 浅色像素缺口花边 + 中央小方印（约 3.6×3.6 格）
  'mid-autumn':
    `<g class="mood-mooncake" transform="translate(14.2 5.5)"><circle cx="1.8" cy="2" r="1.8" class="mood-cake-rim"/>` +
    [[1.55, .2, .5, .4], [1.55, 3.4, .5, .4], [0, 1.75, .4, .5], [3.2, 1.75, .4, .5], [.45, .55, .4, .4], [2.75, .55, .4, .4], [.45, 3.05, .4, .4], [2.75, 3.05, .4, .4]]
      .map(([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#6B3E14"/>`)
      .join('') +
    `<circle cx="1.8" cy="2" r="1.3" fill="#8F5518"/><rect x="1.3" y="1.5" width="1" height="1" fill="#E8C77A"/></g>`,
  // 粽子：宽扁的三角锥（两种叶绿 + 斜纹），米色绳子交叉捆扎（约 3.5×3.5 格）
  'dragon-boat':
    `<g class="mood-zongzi" transform="translate(14.2 5.5)"><path d="M1.3.5Q2.4.9 3.5 3.5H0Q.5 1.4 1.3.5Z" fill="#7BC163"/>` +
    `<path d="M1.3.5Q2.4.9 3.5 3.5H1.9Z" fill="#4E8A3C"/>` +
    `<path d="M.9 2.5 2.4 1.9M.5 3.1 3 2.3" stroke="#3E7030" stroke-width=".22" fill="none"/>` +
    `<path d="M.5 3.35 2.6 1.35M2.9 3.35.9 1.3" class="mood-string" stroke-width=".3" fill="none"/>` +
    `<rect x="1.1" y=".1" width=".4" height=".5" class="mood-string-fill"/></g>`,
}

// 秋天（非节日）10:00–16:00 空闲时放风筝：Clawd、风筝、影子和样式都只看这一处。额度告急（出汗）和万圣节不放
const hasKite = (mood: Mood | undefined, pose: Activity['kind'] | undefined, isStressed: boolean, isHalloween: boolean, charging = false) =>
  isAutumnDay(mood) && mood?.timeOfDay === 'day' && (pose === undefined || pose === 'idle') && !isStressed && !isHalloween && !charging

function moodEffectsSvg(mood: Mood | undefined, pose?: Activity['kind'], kite = false): string {
  if (!mood) return ''
  if (kite) return KITE
  // 圣诞节：完成举礼物，睡着什么都不拿（保留原行为），其余摇铃铛
  if (mood.holiday === 'christmas' && pose !== 'sleep') return pose === 'done' ? GIFT : BELL

  const coffee = mood.timeOfDay === 'morning'
    ? `<g class="mood-coffee" transform="translate(14.2 4.5)"><rect x="0" y=".7" width="2.4" height="2.2" class="mood-coffee-cup"/><rect x=".3" y="1" width="1.8" height=".5" fill="#6B4226"/><path d="M2.4 1.1h.6v1.2h-.6" class="mood-coffee-handle" fill="none" stroke-width=".35"/><path class="mood-steam" d="M.6.4Q0-.2.6-.7M1.6.4Q1-.2 1.6-.7" fill="none" stroke-width=".28"/></g>`
    : ''
  const cocoa = isWinterDay(mood) && mood.timeOfDay === 'evening' && (pose === undefined || pose === 'idle') ? COCOA : ''

  const snowman = isWinterDay(mood) && mood.timeOfDay === 'day' && (pose === undefined || pose === 'idle') ? SNOWMAN : ''

  // 春天：10:00–22:00 空闲时两边长花；早上的咖啡和夜里的睡帽不在这个时段
  const flowers = isSpringDay(mood) && (mood.timeOfDay === 'day' || mood.timeOfDay === 'evening') && (pose === undefined || pose === 'idle') ? FLOWERS : ''

  // 夏天：10:00–22:00 空闲时手里拿一支会化的冰淇淋
  const iceCream = isSummerDay(mood) && (mood.timeOfDay === 'day' || mood.timeOfDay === 'evening') && (pose === undefined || pose === 'idle') ? ICE_CREAM : ''

  return (mood.holiday && HOLIDAY_ITEMS[mood.holiday]) || coffee || cocoa || snowman || flowers || iceCream
}
// 背景透明。小窗口的配色方案和 App 不一致时，浏览器会给它垫一块不透明的底，
// 所以声明 color-scheme: light dark：小窗口跟着 App 的外观走（浅色 / 深色 / 跟随系统），
// 两边永远一致；浅色配色在 STYLE 末尾的 prefers-color-scheme:light 里。
// 不铺底色：此前用填色 #232323 去抵消 App 的色彩转换，但转换结果随显示器变，换屏就对不上。

type Tier = 'warn' | 'calm'

// 信息栏上 Clawd 的养成状态：等级决定装扮，title 是鼠标悬停的提示
// halloween：万圣节装扮；askAgo：答完一轮后 Clawd 讨糖开始了几秒（负数 = 还没开始，undefined = 不讨糖）；reviewing：主对话正在审代码；waiting：主对话有命令已经跑满一分钟
export type PetView = { level: number; title: string; halloween?: boolean; askAgo?: number; mood?: Mood; reviewing?: true; waiting?: true }

// Context and limit gauges (5h / weekly / Fable): colour varies continuously with the percentage.
// Stops: [percent, hue, saturation%, dark lightness%, light lightness%]
const RAMP: [number, number, number, number, number][] = [[0, 152, 36, 48, 38], [40, 152, 36, 48, 38], [62, 58, 52, 52, 36], [78, 36, 80, 58, 42], [90, 18, 72, 58, 46], [97, 357, 75, 60, 50], [100, 357, 75, 60, 50]]

export function rampColors(percent: number): { dark: string; light: string } {
  const p = Math.min(100, Math.max(0, percent))
  const i = Math.max(1, RAMP.findIndex(s => s[0] >= p))
  const a = RAMP[i - 1]!
  const b = RAMP[i]!
  const k = b[0] === a[0] ? 0 : (p - a[0]) / (b[0] - a[0])
  const mix = (x: number, y: number) => +(x + (y - x) * k).toFixed(1)
  // shortest way round the hue circle
  const dh = ((((b[1] - a[1]) % 360) + 540) % 360) - 180
  const h = +((((a[1] + dh * k) % 360) + 360) % 360).toFixed(1)
  const hsl = (l: 3 | 4) => `hsl(${h} ${mix(a[2], b[2])}% ${mix(a[l], b[l])}%)`

  return { dark: hsl(3), light: hsl(4) }
}

export function tokensText(n: number): string {
  // 近 7 天的合计能上十亿（缓存读取占大头）
  if (n >= 1e9) {
    return `${+(n / 1e9).toFixed(2)}B`
  }
  if (n >= 1e6) {
    return `${+(n / 1e6).toFixed(2)}M`
  }

  return n >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`
}

export const formatCost = (usd: number): string => `$${usd.toFixed(2)}`

const grouped = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')

function resetText(resetsAt: string | undefined, lang: Lang, now: number): string {
  if (!resetsAt) {
    return ''
  }
  const at = new Date(resetsAt)
  const time = clockText(at)

  return at.getTime() - now < 24 * 3600000 ? T[lang].reset(time) : T[lang].resetDay(weekday(lang, at.getDay()), time)
}

function clockText(at: Date): string {
  return `${String(at.getHours()).padStart(2, '0')}:${String(at.getMinutes()).padStart(2, '0')}`
}

// 提醒时间沿用重置时间的本地时钟和星期格式。
// 预测耗尽的时刻：周窗口不在今天时带星期
function paceWhen(window: { percent: number; resetsAt?: string } | undefined, lengthMs: number, weekly: boolean, lang: Lang, now: number): string | undefined {
  const at = paceWarningAt(window, lengthMs, now)
  if (at === undefined) return undefined
  const date = new Date(at)
  const time = clockText(date)
  const today = new Date(now).toDateString()

  return weekly && date.toDateString() !== today ? `${weekday(lang, date.getDay())} ${time}` : time
}

function paceText(window: { percent: number; resetsAt?: string } | undefined, lengthMs: number, weekly: boolean, lang: Lang, now: number): string | undefined {
  const when = paceWhen(window, lengthMs, weekly, lang, now)

  return when === undefined ? undefined : T[lang].paceWarning(when)
}

function leftText(resetsAt: string | undefined, lang: Lang, now: number): string {
  if (!resetsAt) {
    return ''
  }
  const min = Math.max(0, Math.round((Date.parse(resetsAt) - now) / 60000))
  if (min < 60) {
    return T[lang].left(min, 'm')
  }
  if (min < 1440) {
    return T[lang].left(Math.floor(min / 60), 'hm', min % 60)
  }

  return T[lang].left(Math.floor(min / 1440), 'dh', Math.floor((min % 1440) / 60))
}

// ───────────────────────── 圆环 ─────────────────────────

// SVG 里量不到文字宽度，按字体规律估（系数按 Chrome 实测 getComputedTextLength 校准，误差 ≤1.5px）：
// 中文 = 字号，数字 0.6，% 接近一个字宽，空格和标点更窄
export function textWidth(text: string, size: number): number {
  let w = 0
  for (const ch of text) {
    if (/[\u3000-\u9fff\uff00-\uffef]/.test(ch)) w += size
    else if (ch === '%') w += size
    else if (ch === '—') w += size * 0.9
    else if (ch === ' ') w += size * 0.28
    else if (ch === '/' || ch === '.' || ch === ':') w += size * 0.35
    else if (ch === 'M' || ch === 'W') w += size * 0.85
    else if (/[A-Z]/.test(ch)) w += size * 0.66
    else if (/[0-9]/.test(ch)) w += size * 0.6
    else w += size * 0.58
  }

  return w
}

// 缓存倒计时的字号：比标题（14）和副标题（12）都小，只当旁注
const TIMER_SIZE = 10.5
// 标题右边的缓存倒计时留宽：最长的那一档（60m / 60分 / cold / 已过期）
const timerWidth = (g: Gauge, size: number, lang: Lang) =>
  g.timerMs === undefined
    ? 0
    : 6 + Math.max(textWidth(T[lang].cacheLeft(Math.max(60, Math.ceil((g.timerTtlMs ?? g.timerMs) / 60000))), size), textWidth(T[lang].cacheCold, size))

const atSeconds = (ms: number) => `${Math.max(0, ms / 1000).toFixed(2).replace(/\.?0+$/, '')}s`

// 缓存倒计时：插件不能每分钟重画（重画会让所有动画从头播），所以把每一分钟的数字都画好，
// 用 SMIL 按时间轮流显示：剩 m 分钟那一个在 [剩余-m 分, 剩余-(m-1) 分) 这段时间可见，最后换成「已过期」
// beside：旁边那段文字的字号。字小一号时和它共用底线会显得偏下，所以按两段文字的中线对齐（字母、数字的中线约在底线上 0.36em）
function cacheTimerSvg(x: number, baseline: number, remainMs: number, lang: Lang, size: number, beside: number, startedAt?: number): string {
  const t = T[lang]
  const y = (baseline - (beside - size) * 0.36).toFixed(2)
  const at = atSeconds
  const style = `font-size:${size}px`
  if (remainMs <= 0) {
    return `<text x="${x.toFixed(1)}" y="${y}" class="tm cold" style="${style}">${t.cacheCold}</text>`
  }
  const total = Math.ceil(remainMs / 60000)
  const steps = Math.min(total, MAX_TIMER_MINUTES)
  const coarseStart = total > MAX_TIMER_MINUTES ? total : 0
  const minutes = Array.from({ length: steps }, (_, k) => {
    const m = steps - k
    const startMs = remainMs - m * 60000
    const durationMs = m === total ? remainMs - (m - 1) * 60000 : 60000

    return `<text${m <= 5 ? ' class="warn"' : ''} opacity="0"><set attributeName="opacity" to="1" begin="${at(startMs)}" dur="${at(durationMs)}"/>${t.cacheLeft(m)}</text>`
  }).join('')
  const coarse = coarseStart
    ? `<text opacity="1"><set attributeName="opacity" to="0" begin="${at(remainMs - MAX_TIMER_MINUTES * 60000)}" fill="freeze"/>${t.cacheLeft(coarseStart)}</text>`
    : ''
  const cold = `<text class="cold" opacity="0"><set attributeName="opacity" to="1" begin="${at(remainMs)}" fill="freeze"/>${t.cacheCold}</text>`

  return `<g class="tm"${startedAt === undefined ? '' : ` data-start="${startedAt}"`} transform="translate(${x.toFixed(1)} ${y})" style="${style}">${coarse}${minutes}${cold}</g>`
}

// At most 60 timed minute labels plus one coarse label and the expired label.
const MAX_TIMER_MINUTES = 60

type Gauge = {
  kind?: 'cost'
  tier?: Tier
  id: string
  label: string
  // 窄窗口细条里用的短标签
  short?: string
  sub: string
  detail: string
  title: string
  tickAt?: number
  from?: number
  to?: number
  // 缓存倒计时：离缓存过期还有多少毫秒（≤0 = 已过期，undefined = 不显示）
  timerMs?: number
  timerTtlMs?: number
  timerStartedAt?: number
  // Run-out time next to the arc (14:30, drawn as ~14:30; the full sentence stays in the hover title); unset without a warning
  pace?: string
  // The run-out time is close (within 1 h for 5-hour, 24 h for the weekly windows): amber, otherwise muted grey
  paceSoon?: boolean
  // Reset time next to the arc (15:10, drawn as ↻15:10); 5-hour limit only, while the reset is still ahead
  reset?: string
}

const GAUGE_DROP_ORDER = ['cost', 'f', 'k', 'w']

// 空间不够时依次收起费用、Fable、缓存命中和每周额度；上下文与 5 小时额度始终保留（没有 5 小时额度的套餐保留上下文与每周额度）。
function dropGauges(gauges: Gauge[], fits: (shown: Gauge[]) => boolean): { shown: Gauge[]; hidden: Gauge[] } {
  const shown = [...gauges]
  const hidden: Gauge[] = []

  for (const id of GAUGE_DROP_ORDER) {
    if (shown.length <= 2 || fits(shown)) break
    const index = shown.findIndex(g => g.id === id)
    if (index >= 0) hidden.push(...shown.splice(index, 1))
  }

  return { shown, hidden }
}

// ───────────────────────── Clawd ─────────────────────────
// 16×10 的像素网格，外层整体放大若干倍。动作分层：hop（跳）→ breath（呼吸压扁）→ 部件（眼、钳子、腿）

const px = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${extra}/>`

// 细节画在 1/3 格上（细条里一格 3px，所以是 1 个屏幕像素；120% 缩放时整体缩到 5/6，仍是 1 个屏幕像素）：坐标按 1/3 格写；paint 是颜色或 class 名，不给就沿用外层的填色
const c3 = (x: number, y: number, w: number, h: number, paint = '') => {
  const n = (v: number) => +(v / 3).toFixed(3)

  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${paint ? ` ${paint.startsWith('#') ? 'fill' : 'class'}="${paint}"` : ''}/>`
}

const HEART = 'M0 .5C0-.3 1-.4 1.2.3 1.4-.4 2.4-.3 2.4.5 2.4 1.3 1.2 2 1.2 2S0 1.3 0 .5Z'

// 养成解锁的装扮（Clawd 的格子坐标，头顶 y<0）。画在 body 里，跟着呼吸、跳、跑一起动
// 万圣节：巫师帽（帽尖往后折，最高到 -3.8 格，不出信息栏上沿）
const WITCH_HAT =
  `<path d="M5.4-.6 10.6-.6 9.5-3 11.3-3.8 8.7-3.4Z" fill="#3B2A55"/>` +
  `<path d="M8.7-3.4 9.5-3 9.1-2.6Z" fill="#2A1E3D"/>` +
  px(2.6, -0.8, 10.8, 0.8, '#2A1E3D') +
  `<rect x="5.7" y="-1.45" width="4.6" height=".55" class="halloween-orange"/>` +
  `<rect x="7.6" y="-1.5" width=".9" height=".65" class="halloween-gold"/>`
const SPROUT = px(7.75, -1.7, 0.5, 1.7, '#5E9E4B') + px(6.3, -2.3, 1.4, 0.7, '#7BC163') + px(8.3, -2.8, 1.4, 0.7, '#8ED073')
const CAP =
  `<rect x="3.4" y="-1.8" width="9" height="1.9" rx=".8" fill="#3E6FD8"/>` +
  px(4.2, -1.45, 2.2, 0.35, '#7FA3EC') +
  `<rect x="10.6" y="-.45" width="4.4" height=".6" rx=".25" fill="#2B57B3"/>` +
  `<rect x="7.6" y="-2.15" width=".8" height=".45" rx=".2" fill="#2B57B3"/>`
// 细条里的版本（1/3 格 = 1 个屏幕像素）。帽子和小芽都立在头顶上，戴着时头下移 HEAD_DROP（见 headDrop）
// sprite 像素画的帽子（hats.ts）：(x, 0) 是左上角
const spriteHat = (name: string, rows: string[], x = 0) =>
  `<g class="mood-hat ${name}"><g transform="${atPx(x, 0)}" style="transform-box:view-box;transform-origin:0 0" shape-rendering="crispEdges">${spritePath(rows, HAT_PALETTE)}</g></g>`
const MINI_SPROUT = spriteHat('sprout', BIG_SPROUT, 18)
const MINI_CAP =
  `<g class="mood-hat cap">${c3(21, 0, 5, 1, '#2B57B3')}${c3(15, 1, 18, 1, '#6C97EE')}${c3(11, 2, 26, 1, '#3E6FD8')}` +
  `${c3(8, 3, 32, 3, '#3E6FD8')}${c3(13, 3, 5, 1, '#8FB0F2')}${c3(6, 6, 36, 2, '#3260C4')}${c3(32, 6, 16, 2, '#234A9C')}</g>`
const MINI_WITCH_HAT =
  `<g class="mood-hat witch">${c3(26, 0, 7, 1, '#9B78D3')}${c3(22, 1, 8, 1, '#7E5BB8')}${c3(19, 2, 11, 1, '#7E5BB8')}${c3(17, 3, 14, 1, '#7E5BB8')}` +
  `${c3(20, 2, 2, 1, '#9B78D3')}${c3(18, 3, 3, 1, '#9B78D3')}${c3(15, 4, 18, 2, '#4B3372')}${c3(1, 6, 46, 1, '#7E5BB8')}${c3(1, 7, 46, 1, '#5F4292')}</g>`
// 露在背景上的白绒球用 hat-fur：浅色模式下换深一档，不然在近白的细条上看不见
const MINI_SANTA_HAT =
  `<g class="mood-hat santa">${c3(18, 0, 16, 1, '#E86A6A')}${c3(13, 1, 25, 1, '#D94343')}${c3(9, 2, 33, 2, '#D94343')}${c3(7, 4, 38, 2, '#D94343')}` +
  `${c3(41, 3, 5, 5, '#B83238')}${c3(42, 8, 5, 4, 'hat-fur')}${c3(5, 6, 38, 3, '#F4F2EC')}${c3(5, 8, 38, 1, '#D8D4CA')}</g>`
const MINI_NIGHTCAP =
  `<g class="mood-hat nightcap">${c3(16, 0, 18, 1, '#5B7BC8')}${c3(12, 1, 27, 1, '#4766B2')}${c3(9, 2, 34, 2, '#4766B2')}${c3(7, 4, 38, 2, '#4766B2')}` +
  `${c3(41, 4, 5, 4, '#354F91')}${c3(42, 8, 5, 4, 'hat-fur')}${c3(15, 2, 2, 2, '#F2C14E')}${c3(24, 3, 2, 2, '#F2C14E')}${c3(32, 2, 2, 2, '#F2C14E')}` +
  `${c3(5, 6, 38, 3, '#C9D6F5')}${c3(5, 8, 38, 1, '#A9BCE8')}</g>`
const MINI_BEANIE =
  `<g class="mood-hat beanie">${c3(21, 0, 6, 3, 'hat-fur')}${c3(14, 2, 7, 1, '#3DB08F')}${c3(27, 2, 7, 1, '#2E9E7E')}${c3(10, 3, 28, 1, '#2E9E7E')}` +
  `${c3(7, 4, 34, 2, '#2E9E7E')}${c3(10, 4, 5, 1, '#3DB08F')}${c3(5, 6, 38, 3, '#8FD9C2')}${[8, 13, 18, 23, 28, 33, 38].map(x => c3(x, 6, 1, 3, '#5FB79C')).join('')}</g>`

// 讨糖南瓜桶（以桶左上角为原点，3×2.4 格）
const PAIL =
  `<path d="M.4.3Q1.5-1.1 2.6.3" stroke="#55534D" stroke-width=".28" fill="none"/>` +
  `<rect y=".2" width="3" height="2.4" rx=".9" class="halloween-orange"/>` +
  px(1.3, 0.2, 0.4, 2.4, '#D96F12') +
  `<path d="M.5.9 1 .9 .75 1.35Z" fill="#3A2208"/><path d="M2 .9 2.5 .9 2.25 1.35Z" fill="#3A2208"/>` +
  px(0.6, 1.8, 1.8, 0.28, '#3A2208') +
  px(0.5, -0.15, 0.6, 0.45, '#E5484D') +
  `<rect x="1.9" y="-.2" width=".6" height=".5" class="halloween-blue"/>`

// 头上是什么（万圣节的巫师帽除外）：细条里的帽子和场景里的小 Clawd 都只看这一处
const headKind = (level: number, mood?: Mood): SmallHead =>
  mood?.holiday === 'christmas' ? 'santa'
    : mood?.holiday === 'new-year' ? 'tophat'
      : mood?.holiday === 'spring-festival' ? mood.zodiac
        : mood?.timeOfDay === 'night' ? 'nightcap'
          : isWinterDay(mood) ? 'beanie'
            : gearOf(level).head ?? 'bare'

const MINI_HATS = {
  bare: '', sprout: MINI_SPROUT, cap: MINI_CAP, nightcap: MINI_NIGHTCAP, santa: MINI_SANTA_HAT, beanie: MINI_BEANIE,
  ...Object.fromEntries(Object.entries(BIG_HATS).map(([name, rows]) => [name, spriteHat(name, rows)])),
} as Record<SmallHead, string>
// 原尺寸（战报卡）不带 mood，只有等级帽子
const FULL_HATS = { sprout: SPROUT, cap: CAP }

function hatSvg(level: number, halloween: boolean, mood: Mood | undefined, mini: boolean): string {
  if (halloween) return mini ? MINI_WITCH_HAT : WITCH_HAT
  const head = gearOf(level).head

  return mini ? MINI_HATS[headKind(level, mood)] : head ? FULL_HATS[head] : ''
}

// 细条里戴着立起来的帽子时，脸下移 HEAD_DROP（单位 1/3 格）：胳膊和手里的东西少移 1，领结和身子底边移一半，脚不动
const HEAD_DROP = 4
export function headDrop(level = 1, halloween = false, mood?: Mood): number {
  const hat = hatSvg(level, halloween, mood, true)

  return hat ? HEAD_DROP : 0
}

// 整组下移若干个 1/3 格；外面另包一层没有 class 的 <g>，不和 CSS 动画的 transform 抢
const lower = (svg: string, units: number) => (units && svg ? `<g transform="translate(0 ${+(units / 3).toFixed(3)})">${svg}</g>` : svg)

function gearSvg(level: number, halloween = false, pailExtra = '', mood?: Mood, mini = false): string {
  const drop = mini ? headDrop(level, halloween, mood) : 0
  const tie = gearOf(level).bowtie
    ? c3(20, 15, 2, 4, '#E5484D') + c3(22, 16, 1, 2, '#E5484D') + c3(26, 15, 2, 4, '#E5484D') + c3(25, 16, 1, 2, '#E5484D') +
      c3(20, 15, 2, 1, '#F0686C') + c3(26, 15, 2, 1, '#F0686C') + c3(23, 16, 2, 2, '#B83238')
    : ''

  // 南瓜桶挂在右钳子上
  const pail = halloween ? `<g class="hw-pail" transform="translate(14.3 ${drop ? 5.9 : 4.9})">${pailExtra}${PAIL}</g>` : ''

  return lower(tie, drop / 2) + hatSvg(level, halloween, mood, mini) + pail
}

// Clawd 的身子（不含阴影、笔记本、爱心）：信息栏和战报卡共用
export function clawdBody(isStressed: boolean, level = 1, halloween = false, pailExtra = '', mood?: Mood, mini = false, skates = false): string {
  // 细节画在 1/3 格上：每只眼睛一组（高光、下反光跟着一起眨）
  const eye = (x: number) =>
    `<g class="eye">${c3(x, 6, 3, 6, '#231511')}${c3(x, 6, 2, 2, '#F6E7DC')}${c3(x + 2, 11, 1, 1, '#4A2E24')}</g>`
  const eyes = `<g class="eyes"><g class="look">${eye(12)}${eye(33)}</g></g>`
  const caret = (x: number) => [3, 2, 1, 0, 1, 2, 3].map((dy, i) => c3(x + i, 7 + dy, 1, 2, '#231511')).join('')
  const happy = `<g class="happy">${caret(10)}${caret(31)}</g>`
  const cheeks = `<g class="cheek">${c3(8, 12, 4, 2, '#F7909F')}${c3(36, 12, 4, 2, '#F7909F')}</g>`
  const brows = isStressed
    ? c3(10, 5, 3, 1, '#231511') + c3(13, 4, 3, 1, '#231511') + c3(35, 5, 3, 1, '#231511') + c3(32, 4, 3, 1, '#231511')
    : ''
  // 先铺一块底色：钳子旋转（测试通过时举起）时各色条之间不露缝
  const arm = (x: number, tip: number) =>
    c3(tip, 12, 5, 6, '#D97757') + c3(tip, 12, 5, 1, '#E99B80') + c3(x, 13, 6, 2, '#D97757') + c3(x, 15, 6, 2, '#C96B4D') + c3(tip, 17, 5, 1, '#BC6448')
  const leg = (x: number, fill: string) => c3(x, 21, 3, 6, fill) + c3(x, 25, 3, 2, '#A8553C') + (skates ? skateSvg(x) : '')

  // 戴立起来的帽子：除小芽外，帽子底下的头顶不画（从第 7 行起），帽子两侧不露出橙色
  const drop = mini ? headDrop(level, halloween, mood) : 0
  const low = drop / 2
  const covered = drop > 0 && (halloween || headKind(level, mood) !== 'sprout')
  const top = covered ? 6 : drop

  const body =
    `<g class="legs"><g class="legA">${leg(9, '#B9644A')}${leg(30, '#AE5C43')}</g>` +
    `<g class="legB">${leg(15, '#AE5C43')}${leg(36, '#B9644A')}</g></g>` +
    (covered ? '' : c3(7, top, 34, 1, '#E99B80')) +
    c3(6, top + 1, 36, 19 + low - top, '#D97757') +
    c3(6, top + 1, 1, 16 + low - top, '#DE8264') +
    (covered ? '' : c3(7, top + 1, 4, 1, '#DE8264')) +
    c3(41, top + 1, 1, 17 + low - top, '#C96B4D') +
    c3(6, 17 + low, 36, 1, '#C96B4D') +
    c3(6, 18 + low, 36, 2, '#BC6448') +
    c3(7, 20 + low, 34, 1, '#A8553C') +
    lower(`<g class="armL">${arm(0, 1)}</g><g class="armR">${arm(42, 42)}</g>`, drop && drop - 1) +
    lower(
      eyes +
        `<g class="shades">${c3(6, 6, 36, 2, '#141414')}` +
        c3(9, 5, 11, 6, '#141414') + c3(10, 11, 9, 1, '#141414') +
        c3(28, 5, 11, 6, '#141414') + c3(29, 11, 9, 1, '#141414') +
        c3(10, 6, 3, 1, '#F6E7DC') + c3(29, 6, 3, 1, '#F6E7DC') + `</g>` +
        happy +
        cheeks,
      drop,
    ) +
    // 皱眉画在帽子之后：帽子就在眉毛上方，画在前面会被挡住。戴帽子时比脸多下移 1，整条落在帽檐（到第 8 行）下面的脸上
    gearSvg(level, halloween, pailExtra, mood, mini) +
    lower(brows, drop && drop + 1)

  return body
}

// mini：收起状态下的 Clawd 不搬笔记本，干活时在细条上来回小跑
// ───────── 万圣节 ─────────

// 干活时飘的糖果（代替 { } </> ✓）：以糖果中心为原点，约 2 格宽
const CANDIES = [
  `<rect x="-.55" y="-.4" width="1.1" height=".8" rx=".35" fill="#E5484D"/><path d="M-.55 0-1.1-.42-1.1.42Z" class="halloween-pink"/><path d="M.55 0 1.1-.42 1.1.42Z" class="halloween-pink"/>`,
  `<rect x="-.09" y=".1" width=".18" height="1.1" class="halloween-neutral"/><circle r=".6" fill="#9B6BDF"/><circle r=".26" class="halloween-gold"/>`,
  `<path d="M0-.75.6.6-.6.6Z" class="halloween-gold"/><path d="M-.38.15.38.15.6.6-.6.6Z" class="halloween-paper"/><path d="M-.21-.27.21-.27.35.05-.35.05Z" class="halloween-orange"/>`,
]

// Claude 干活时披上白床单当幽灵（巫师帽盖在床单里面，不露出来）
const GHOST =
  `<path d="M2.6-.9Q8-2.4 13.4-.9L14.6 6.6 15.6 8.6 13.6 8 12.2 8.9 10.6 8 9 8.9 7.4 8 5.8 8.9 4.2 8 2.6 8.9 1.4 8 .4 8.6 1.4 6.6Z" class="halloween-paper hw-ghost"/>` +
  `<ellipse cx="4.6" cy="3" rx=".75" ry="1.05" fill="#231511"/><ellipse cx="11.4" cy="3" rx=".75" ry="1.05" fill="#231511"/>` +
  `<rect x="2.8" y="4.4" width="1.4" height=".5" class="halloween-pink" opacity=".55"/>` +
  `<rect x="11.8" y="4.4" width="1.4" height=".5" class="halloween-pink" opacity=".55"/>`

// 讨糖：答完一轮后 Clawd 举起南瓜桶要糖。ANGRY_AFTER 秒没人点他就生气；
// 点一下 = 给糖（开心 3 秒），CLICK_WINDOW 内连点第二下空翻、第三下跳起来撒糖。
// 插件收不到 SVG 里的点击，全靠 SMIL 事件：三层点击区叠着，点上面一层它就藏起一会儿，下一下落到下一层。
// 「没点就生气」用一个跑两遍的计时器：被点击提前结束就没有第二遍（repeat 事件），生气也就不会开始。
const ANGRY_AFTER = 12
const CLICK_WINDOW = '1.6s'
const HIT_RECT = 'x="-1.5" y="-4.5" width="19" height="15" fill="transparent"'

function candyTimeline(askAgo: number) {
  const start = `${Math.max(0, -askAgo).toFixed(2)}s`
  const wait = Math.max(0.05, ANGRY_AFTER - Math.max(0, askAgo)).toFixed(2)
  const angry = 'hwtimer.repeat(1)'
  const asking = `begin="${start}" end="hit.click"`
  const showWhileAsking = `<set attributeName="opacity" to="1" ${asking}/>`
  const showWhenAngry = `<set attributeName="opacity" to="1" begin="${angry}"/>`

  const confetti = Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2 - Math.PI / 2
    const to = `${(8 + Math.cos(a) * 9).toFixed(2)} ${(3 + Math.sin(a) * 6).toFixed(2)}`

    return (
      `<g opacity="0"><set attributeName="opacity" to="1" begin="hit3.click" dur=".9s"/>` +
      `<animateTransform attributeName="transform" type="translate" from="8 3" to="${to}" dur=".9s" begin="hit3.click" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".2 .8 .2 1"/>` +
      `${CANDIES[k % 3]}</g>`
    )
  }).join('')

  return {
    // 挂在钳子上的桶：讨糖时藏起来，换成举高摇晃的那只
    pail: `<set attributeName="opacity" to="0" ${asking}/>`,
    // 脸（画在身子里，跟着呼吸一起动）
    face:
      `<g opacity="0">${showWhileAsking}<g opacity="0">${showWhenAngry}` +
      // 红晕和眉毛在帽檐下面，嘴在领结上面（这张脸只在戴巫师帽时出现，外面还会下移 HEAD_DROP）
      px(2, 1.35, 12, 4.65, '#E5484D', ' opacity=".22"') +
      `<g stroke="#231511" stroke-width=".42" stroke-linecap="round" fill="none"><line x1="3.4" y1="1.5" x2="5.1" y2="2.05"/><line x1="12.6" y1="1.5" x2="10.9" y2="2.05"/>` +
      `<path d="M6.8 4.4Q8 3.6 9.2 4.4"/></g></g></g>` +
      `<g opacity="0"><set attributeName="opacity" to="1" begin="hit.click" dur="3s"/>` +
      px(3, 1.8, 3, 2.4, '#D97757') +
      px(10, 1.8, 3, 2.4, '#D97757') +
      `<g fill="none" stroke="#231511" stroke-width=".55" stroke-linecap="round" stroke-linejoin="round"><path d="M3.6 3.3 4.5 2.4 5.4 3.3"/><path d="M10.6 3.3 11.5 2.4 12.4 3.3"/></g>` +
      `<rect x="2.6" y="4.1" width="1.7" height=".7" class="halloween-pink"/>` +
      `<rect x="11.7" y="4.1" width="1.7" height=".7" class="halloween-pink"/>` +
      `</g>`,
    // 生气时原地跺脚
    stomp: `<animateTransform attributeName="transform" type="translate" values="0 0;.35 0;0 0;-.35 0;0 0" dur=".3s" repeatCount="indefinite" begin="${angry}" end="hit.click"/>`,
    // 连点三下：原地蹦两下（细条里往上跳会被上沿裁掉）
    jump: `<animateTransform attributeName="transform" type="translate" values="0 0;0 .67;0 0;0 .67;0 0" keyTimes="0;.2;.45;.65;.85" calcMode="discrete" dur="1.1s" begin="hit3.click"/>`,
    overlay:
      `<rect width="0" height="0"><animate id="hwtimer" attributeName="x" values="0;0" begin="${start}" dur="${wait}s" repeatCount="2" end="hit.click"/></rect>` +
      // 举起南瓜桶摇 + 头顶问号；生气时问号换成青筋、冒烟
      `<g opacity="0">${showWhileAsking}` +
      `<g transform="translate(13.6 2.4)"><g class="hw-beg">${PAIL}</g></g>` +
      `<g><set attributeName="opacity" to="0" begin="${angry}"/><text x="14.6" y="-.4" class="hw-q">?</text></g>` +
      `<g opacity="0">${showWhenAngry}` +
      `<g class="hw-vein" transform="translate(15 -2.2)"><path d="M-.9-.3-.3-.3-.3-.9M.3-.9.3-.3.9-.3M.9.3.3.3.3.9M-.3.9-.3.3-.9.3" stroke="#E5484D" stroke-width=".38" fill="none" stroke-linecap="round"/></g>` +
      `<circle class="hw-steam halloween-neutral" cx="1.2" cy="-1.2" r=".7"/><circle class="hw-steam halloween-neutral" cx="14.6" cy="-.6" r=".6" style="animation-delay:.5s"/>` +
      `</g></g>` +
      // 给糖：一颗糖掉进桶里
      `<g opacity="0"><set attributeName="opacity" to="1" begin="hit.click" dur=".7s"/>` +
      `<animateTransform attributeName="transform" type="translate" from="15.8 -3" to="15.8 5.8" dur=".6s" begin="hit.click" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".5 0 .8 .6"/>` +
      `${CANDIES[0]}</g>` +
      confetti,
    hits:
      `<rect id="hit3" ${HIT_RECT}/>` +
      `<rect id="hit2" ${HIT_RECT}><set attributeName="visibility" to="hidden" begin="hit2.click" dur="${CLICK_WINDOW}"/></rect>` +
      `<rect id="hit" ${HIT_RECT}><set attributeName="visibility" to="hidden" begin="hit.click" dur="${CLICK_WINDOW}"/></rect>`,
  }
}

// 主对话空闲但还有子代理在跑，也算干活
function isClawdWorking(isWorking: boolean, activity: Activity | undefined, agents: number): boolean {
  const pose = activity?.kind
  const hasSpecialPose = pose === 'needs-you' || pose === 'reaction' || pose === 'done' || pose === 'compacting' || pose === 'sleep'

  return !hasSpecialPose && (isWorking || agents > 0 || (pose === 'working' && activity?.icon !== undefined))
}

// 冬天（非节日）干活时穿冰鞋滑冰；额度告急照滑，只是多出汗珠
// 画了小场景时 Clawd 不穿冰鞋
const hasSkates = (clawdWorking: boolean, pet?: PetView, scene?: WorkingScene) => clawdWorking && !scene && isWinterDay(pet?.mood)

export type WorkingScene = 'review' | 'fishing' | 'juggle' | 'sleigh' | 'snowboard' | 'surf'

type SceneArt = (head: SmallHead, tie: boolean) => string
const SCENE_SVG: Record<WorkingScene, SceneArt> = { review: REVIEW, fishing: FISHING, juggle: JUGGLE, sleigh: () => SLEIGH, snowboard: SNOWBOARD, surf: SURF }
const SCENE_STYLES: Record<WorkingScene, string> = { review: REVIEW_STYLE, fishing: FISHING_STYLE, juggle: JUGGLE_STYLE, sleigh: SCENE_STYLE + FRAMES_STYLE(4), snowboard: SNOWBOARD_STYLE, surf: SURF_STYLE }

// 干活时换掉 Clawd 的场景（雪橇之外都是 3/4 大小的 Clawd），身子、影子、冰鞋和样式都只看这一处：审代码时拿红笔批纸，命令跑满一分钟时钓鱼，两个以上子代理时杂耍（都让位给万圣节的幽灵），圣诞节坐雪橇，冬天偶数日滑雪板，夏天（非节日）冲浪；额度告急（出汗）时仍是普通 Clawd
export const workingScene = (clawdWorking: boolean, isStressed: boolean, pet: PetView | undefined, agents: number): WorkingScene | undefined =>
  !clawdWorking || isStressed
    ? undefined
    : pet?.reviewing && pet.halloween !== true
      ? 'review'
      : pet?.waiting && pet.halloween !== true
        ? 'fishing'
        : agents >= 2 && pet?.halloween !== true
          ? 'juggle'
          : pet?.mood?.holiday === 'christmas'
            ? 'sleigh'
            : isWinterDay(pet?.mood) && pet?.mood?.snowboard
              ? 'snowboard'
              : isSummerDay(pet?.mood)
                ? 'surf'
                : undefined

// freezeMs：冰块几毫秒后出现（≤ 0 = 已经在冰里）；shatterMs：碎开已经播了多久
type IceView = { freezeMs?: number; shatterMs?: number }

// 缓存过期 = 冻在冰里（发呆、睡着；工作、完成、要你回应、压缩、反应时缓存在用，不冻；万圣节还在讨糖时也不冻）。
// 过期后的第一轮主对话开始的头一秒里，冰块碎开
// 充电的读数（chargeReading）：冰块根本没有画过，所以既不冻、新一轮开始时也不碎
function iceView(clawdWorking: boolean, pose: Activity['kind'] | undefined, pet: PetView | undefined, timer?: CacheTimer, chargeReading = false): IceView | undefined {
  if (chargeReading) return undefined
  if (clawdWorking) {
    return timer?.thawedMs !== undefined && timer.thawedMs < ICE_SHATTER_MS ? { shatterMs: timer.thawedMs } : undefined
  }
  if (!timer || pet?.askAgo !== undefined || (pose !== undefined && pose !== 'idle' && pose !== 'sleep')) return undefined

  return { freezeMs: timer.remainMs }
}

// Reactions drawn as a scene instead of the plain Clawd (no shadow, no confetti), all at 3/4 size; `wide` ones reach past x 48
const REACTION_SCENES: Partial<Record<ReactionKind, { svg: SceneArt; style: string; wide?: true }>> = {
  comeback: { svg: RAINBOW, style: RAINBOW_STYLE },
  pushed: { svg: ROCKET, style: ROCKET_STYLE, wide: true },
  merged: { svg: MERGED, style: MERGED_STYLE, wide: true },
  'level-up': { svg: CAKE, style: CAKE_STYLE, wide: true },
}

function clawd(
  isWorking: boolean,
  isStressed: boolean,
  didChange: boolean,
  isChill = false,
  pet?: PetView,
  activity?: Activity,
  showActivityIcon = true,
  agentCount = 0,
  ice?: IceView,
  onFire = false,
  charging = false,
): string {
  const pose = activity?.kind
  const reaction = pose === 'reaction' ? activity?.reaction : undefined
  const clawdWorking = isClawdWorking(isWorking, activity, agentCount)
  const mood = moodForClawd(isWorking || clawdWorking, activity, pet)
  const isHalloween = pet?.halloween === true
  const candy = isHalloween && !clawdWorking && pet?.askAgo !== undefined ? candyTimeline(pet.askAgo) : undefined
  const activityIcon = showActivityIcon ? activity?.icon : undefined
  const isSleeping = pose === 'sleep'
  const isDone = pose === 'done'
  const reactionFace = reactionFaceSvg(reaction)
  const scene = workingScene(clawdWorking, isStressed, pet, agentCount)
  const reactionScene = reaction ? REACTION_SCENES[reaction] : undefined
  // 场景里的小 Clawd 戴什么；万圣节的巫师帽只有细条原尺寸的那只有，场景里就光着头
  const head = isHalloween ? 'bare' : headKind(pet?.level ?? 1, pet?.mood)
  const tie = gearOf(pet?.level ?? 1).bowtie
  const skating = hasSkates(clawdWorking, pet, scene)
  // 火中的 Clawd 不管有没有冰都是平常的脸、不出汗
  const frozen = ice?.freezeMs !== undefined
  const calm = onFire
  const body = clawdBody(isStressed && !calm, pet?.level, isHalloween, candy?.pail, pet?.mood, true, skating)
  const kite = hasKite(mood, pose, isStressed, isHalloween, charging)
  // 身子换成场景时，细条的帽子不画（场景里的小 Clawd 自带），脸和手里的东西都不下移
  const drop = reactionScene || kite || scene ? 0 : headDrop(pet?.level, isHalloween, pet?.mood)
  const sleepEyes = isSleeping ? lower(`<g class="sleep-eyes">${c3(11, 9, 5, 2, '#231511')}${c3(32, 9, 5, 2, '#231511')}</g>`, drop) : ''
  const activityClass = pose && pose !== 'idle' && pose !== 'working' ? ` ${pose}${reaction ? ` ${reaction}` : ''}` : ''
  // 讨糖时：第一下点击是给糖，第二下才空翻
  const flipOn = candy ? 'hit2.click' : 'hit.click'

  const drops = (isStressed || reaction === 'test-fail') && !isSleeping && !calm
    ? `<path class="sweat" d="M14.9-.4q.75 1.05.75 1.6a.75.75 0 0 1-1.5 0q0-.55.75-1.6z"/>` +
      // 额度告急时左边再加一滴，和右边错开半拍，交替往下滴
      (isStressed ? `<path class="sweat" style="animation-delay:-.75s" d="M1.1-.4q.75 1.05.75 1.6a.75.75 0 0 1-1.5 0q0-.55.75-1.6z"/>` : '')
    : ''
  const sweat = lower(drops, drop)
  // 火代替所有心情效果；空闲的 Clawd 手里端着热可可（冰里也一样），睡着了什么也不拿；冰块里面的那团火在冰出现时消失
  // 充电也代替所有心情效果
  const moodEffects = charging ? '' : onFire ? (pose === 'sleep' ? '' : COCOA) : moodEffectsSvg(mood, pose, kite)
  // 右钳子旁拿着的东西跟着胳膊下移；节日小吃和灯笼只移半格，不出细条下沿；冰淇淋化下来的那滩留在地上
  const arms = drop && drop - 1
  const held =
    moodEffects === ICE_CREAM ? (drop ? ICE_CREAM_HATTED : ICE_CREAM)
      : moodEffects === GIFT || moodEffects === BELL || moodEffects === COCOA ? lower(moodEffects, arms)
        : mood?.holiday && moodEffects === HOLIDAY_ITEMS[mood.holiday] ? lower(moodEffects, drop && 1.5)
          : moodEffects === SNOWMAN || moodEffects === FLOWERS || moodEffects === KITE ? moodEffects
            : lower(moodEffects, arms) // 早晨的咖啡

  // The flames sit outside .clawd: a sleeping Clawd is faded as a whole, the fire is not
  const fireSvg = onFire ? `<g pointer-events="none" transform="translate(${MINI_X} ${MINI_Y}) scale(${MINI_U})">${!frozen ? FIRE : ice!.freezeMs! <= 0 ? FIRE_BESIDE_ICE : fireUntilIce(atSeconds(ice!.freezeMs!))}</g>` : ''

  // The battery sits outside .clawd for the same reason
  const chargeSvg = charging ? `<g pointer-events="none" transform="translate(${MINI_X} ${MINI_Y}) scale(${MINI_U})">${CHARGE(drop)}</g>` : ''

  // These reach into the space of the right two hearts (the sheet, the battery, the string, fishing's moved icon, the wide reaction scenes)
  const rightTaken = reactionScene?.wide || charging || kite || scene === 'review' || scene === 'fishing'

  const hearts = [
    [-2.4, 5.6, '0s', -0.8],
    [16.6, 6.2, '.45s', 0.8],
    [18.6, 4.4, '.9s', 0.3],
  ]
    .filter(([x]) => !rightTaken || (x as number) < 0)
    .map(
      ([x, y, delay, dx]) =>
        `<g transform="translate(${x} ${y}) scale(.75)"><path class="heart" d="${HEART}" fill="#FF7A93" style="animation-delay:${delay};--dx:${dx}"/></g>`,
    )
    .join('')

  // 点一下：原地转两下身 + 一圈火花（SMIL 事件，不需要脚本）。细条只有 10 格高，16 格宽的身子转不了圈
  const burst = Array.from({ length: 8 }, (_, k) => {
    const a = (k / 8) * Math.PI * 2
    const dx = (Math.cos(a) * 8).toFixed(2)
    const dy = (Math.sin(a) * 4).toFixed(2)

    return (
      `<rect x="7.6" y="4.6" width=".8" height=".8" fill="${k % 2 ? '#F3B18F' : '#E98D6E'}" opacity="0">` +
      `<animate attributeName="opacity" values="0;1;0" dur=".7s" begin="${flipOn}"/>` +
      `<animateTransform attributeName="transform" type="translate" from="0 0" to="${dx} ${dy}" dur=".7s" begin="${flipOn}" calcMode="spline" keyTimes="0;1" keySplines=".2 .8 .2 1"/>` +
      `</rect>`
    )
  }).join('')

  // 充电时不蹦：身子往下一蹲，接在右钳子上的电缆就脱开了（呼吸只下沉 1 像素，仍然接着）
  const hopClass = charging ? 'hop' : didChange || isDone ? 'hop once' : isSleeping ? 'hop sleep' : clawdWorking ? 'hop' : 'hop idle'

  // 冰块画在 .clawd 外面：睡着时 .clawd 整组半透明，冰要保持原来的浓度。汗珠跟着挪出来，盖在冰上
  const iceSvg = ice?.shatterMs !== undefined
    ? `<g class="ice-shatter" pointer-events="none" transform="translate(${MINI_X} ${MINI_Y})" style="--d:-${(ice.shatterMs / 1000).toFixed(2)}s">${ICE_SHATTER}</g>`
    : frozen
      ? `<g class="ice-block" pointer-events="none" transform="translate(${MINI_X} ${MINI_Y})" opacity="${ice.freezeMs! <= 0 ? 1 : 0}">` +
        (ice.freezeMs! <= 0 ? '' : `<set attributeName="opacity" to="1" begin="${atSeconds(ice.freezeMs!)}" fill="freeze"/>`) +
        `${ICE}</g>` +
        (sweat ? `<g transform="translate(${MINI_X} ${MINI_Y}) scale(${MINI_U})">${sweat}</g>` : '')
      : ''

  return (
    `<g class="clawd${clawdWorking ? ' working' : ''}${isStressed ? ' stressed' : ''}${skating ? ' skating' : ''} mini${activityClass}${charging ? ' charging' : ''}${isChill ? ' chill' : ''}" ` +
    `transform="translate(${MINI_X} ${MINI_Y}) scale(${MINI_U})">` +
    (pet ? `<title>${agentCount > 0 ? escapeXml(pet.title) : pet.title}</title>` : '') +
    `<circle cx="8" cy="5" r="9.5" fill="url(#aura)" class="aura"/>` +
    `<g class="pace">` +
    (skating ? SKATE_ICE + SKATE_CHIPS : scene || kite || reactionScene ? '' : `<g class="shadow ${charging ? '' : didChange ? 'once' : clawdWorking ? '' : 'idle'}">${c3(8, 29, 32, 1)}${c3(11, 28, 26, 1)}</g>`) +
    // 绕 x=8 镜像 = 平移 16 再水平翻转；两个动画叠加，discrete 让朝向瞬间切换
    `<g class="spin"><animateTransform attributeName="transform" type="translate" values="0 0;16 0;0 0;16 0;0 0" keyTimes="0;.25;.5;.75;1" calcMode="discrete" dur=".6s" begin="${flipOn}"/>` +
    `<animateTransform attributeName="transform" type="scale" values="1 1;-1 1;1 1;-1 1;1 1" keyTimes="0;.25;.5;.75;1" calcMode="discrete" dur=".6s" begin="${flipOn}" additive="sum"/>` +
    `<g>${candy?.jump ?? ''}<g>${candy?.stomp ?? ''}` +
    (reactionScene ? reactionScene.svg(head, tie) : kite ? KITE_CLAWD(head, tie) : scene ? SCENE_SVG[scene](head, tie) : `<g class="${hopClass}"><g class="breath">${body}${lower(reactionFace, drop)}${sleepEyes}${isHalloween && clawdWorking ? GHOST : ''}${lower(candy?.face ?? '', drop)}</g></g>`) +
    `</g></g>` +
    `</g>` +
    (frozen ? '' : sweat) +
    held +
    (activityIcon ? activityIconSvg(activityIcon, scene === 'fishing' ? FISHING_ICON_X : scene === 'review' ? REVIEW_ICON_X : reaction === 'pushed' || reaction === 'merged' ? ROCKET_ICON_X : undefined) : '') +
    `</g>` +
    (isDone ? doneSparklesSvg(moodEffects === GIFT) : '') +
    (isSleeping ? sleepZSvg() : '') +
    // 蒸汽从头两侧冒；彩纸不跟着头走
    lower(reactionEffectsSvg(reaction), reaction === 'tantrum' ? drop : 0) +
    hearts +
    burst +
    (candy ? candy.overlay + candy.hits : `<rect id="hit" ${HIT_RECT}/>`) +
    `</g>` +
    fireSvg +
    chargeSvg +
    iceSvg
  )
}

// ───────────────────────── 样式 ─────────────────────────

// 缩放自适应：SVG 自己用媒体查询读像素密度。120% 缩放（以及 2x、3x 屏上的 120%）时一格 3px 是 3.6 个屏幕像素，对不上像素网格，
// 所以把 Clawd（.zoomfit）和点阵（.zoomgrid）缩到 5/6：一格仍是 3 个屏幕像素。Clawd 绕细条左缘的上下中点缩，点阵绕左上角缩
const ZOOM_STYLE =
  `.zoomfit{transform-box:view-box;transform-origin:0 50%}.zoomgrid{transform-origin:0 0}` +
  `@media ${[1.2, 2.4, 3.6].map(d => `(min-resolution:${(d - 0.05).toFixed(2)}dppx) and (max-resolution:${(d + 0.05).toFixed(2)}dppx)`).join(',')}{.zoomfit,.zoomgrid{transform:scale(.83333)}}`
// 点阵画得比细条大这么多倍，缩到 5/6 之后仍然铺满
const ZOOM_OVERDRAW = 1.2

const BASE_STYLE =
  ZOOM_STYLE +
  `:root{color-scheme:light dark;background:transparent}text{font-family:-apple-system,"SF Pro Text","PingFang SC","Segoe UI","Microsoft YaHei UI","Microsoft YaHei",sans-serif}`

const STYLE =
  BASE_STYLE +
  // Clawd
  `.clawd *{transform-box:fill-box}` +
  // The click flip mirrors about a fixed axis, not about the drawing's own left edge, which differs from scene to scene
  `.clawd .spin{transform-box:view-box;transform-origin:0 0}` +
  // The walking turn (.pace mirrors about x 8) needs the same: what is drawn may be narrower than Clawd (a scene) or wider
  // (the hidden pumpkin pail, the ice line), and an axis measured from that box would throw him sideways
  `.clawd .pace{transform-box:view-box}` +
  // 像素矩形不做抗锯齿：呼吸、跳这些非整数缩放时边缘不发虚，相邻矩形之间也不露缝（圆角矩形除外）
  `.breath rect:not([rx]),.shadow rect{shape-rendering:crispEdges}` +
  // 动画不直接改 transform / opacity，而是改已注册的自定义属性（--tx/--ty 位移、--sx/--sy 缩放，单位是格；--r 旋转角度；--o 不透明度）：
  // 直接做 transform / opacity 动画时浏览器会把那一组单独合成一层再插值缩放，连带身体的像素边缘也糊了；改属性则每帧重画，边缘保持锐利。
  // SVG 是 XML，syntax 里的尖括号要转义
  ['tx', 'ty', 'r'].map(v => `@property --${v}{syntax:"&lt;number&gt;";inherits:false;initial-value:0}`).join('') +
  ['sx', 'sy', 'o'].map(v => `@property --${v}{syntax:"&lt;number&gt;";inherits:false;initial-value:1}`).join('') +
  // 呼吸：身体下沉 1/3 格（1 个屏幕像素）再回来，腿反向抵消所以留在原地、被身体盖住一行。
  // 不做缩放：缩放后每个像素各自取整，腿和领结会粗细不均。
  // 跳：细条没有头顶余量，所以不往上跳，而是「下蹲（--dip，身体压到腿上）→ 脚离地（--lift，腿缩进身体、阴影变窄）→ 落地（小幅下蹲）」。
  // --bob / --dip / --lift 要让腿继承，--face（朝向，1 或 -1）要让工具图标继承，所以注册成可继承
  ['bob', 'dip', 'lift'].map(v => `@property --${v}{syntax:"&lt;number&gt;";inherits:true;initial-value:0}`).join('') +
  `@property --face{syntax:"&lt;number&gt;";inherits:true;initial-value:1}` +
  `.breath{transform:translateY(calc((var(--bob,0) + var(--dip,0))*1px))}.legs{transform:translateY(calc((var(--bob,0) + var(--dip,0) + var(--lift,0))*-1px))}` +
  `.hop,.armL,.armR,.legA,.legB,.eye,.look,.shadow,.aura{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px)) scale(var(--sx,1),var(--sy,1))}` +
  `.hop,.breath{transform-origin:50% 100%}` +
  `.breath{animation:breath 3.2s steps(1,end) infinite}.working .breath{animation:breath .9s steps(1,end) infinite}` +
  `.hop.idle{animation:idlehop 9s steps(1,end) 2s infinite}.hop.once{animation:hop .8s steps(1,end) both}` +
  `.shadow{fill:#000;--o:.42;opacity:var(--o,.42);transform-origin:center}.shadow.idle{animation:idleshadow 9s steps(1,end) 2s infinite}.shadow.once{animation:shadow .8s steps(1,end) both}` +
  `.eye{transform-origin:center;animation:blink 4.6s infinite}.working .eye{animation-duration:3.3s}` +
  `.look{animation:look 7s ease-in-out infinite}.working .look{animation:focus 4s ease-in-out infinite}` +
  `.happy,.cheek{opacity:0;transition:opacity .18s ease}` +
  // 墨镜不全程戴：空闲时 9 秒一轮「戴着 → 摘下露出眼睛 → 戴回去」；Claude 干活时摘下专心敲代码（细条里没有地方往上推）
  `.shades{opacity:0;transition:opacity .18s ease}.chill .shades{--o:1;opacity:var(--o,1);transition:none;animation:shadesCycle 9s ease-in-out infinite}` +
  `.chill .eyes{--o:0;opacity:var(--o,0);animation:eyesPeek 9s ease-in-out infinite}` +
  `.chill.working .shades{animation:none;opacity:0}.chill.working .eyes{animation:none;opacity:1}` +
  `.chill .breath{animation-duration:5s}.chill .hop.idle{animation-duration:14s}` +
  `.working .armL{animation:tap .24s ease-in-out infinite alternate}.working .armR{animation:tap .24s ease-in-out .12s infinite alternate}` +
  `.working .legA,.working .legB{opacity:0}` +
  `.aura{--o:0;opacity:var(--o,0);transform-origin:center}.working .aura{animation:aura 2.4s ease-in-out infinite}` +
  `.heart{--o:0;opacity:var(--o,0);transform-origin:center;transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px)) scale(var(--sx,1),var(--sy,1))}` +
  `@media (hover:hover){.clawd:hover .hop{animation:bounce .55s steps(1,end) infinite}` +
  `.clawd:hover .shadow{animation:bshadow .55s steps(1,end) infinite}` +
  `.clawd:hover .eyes,.clawd:hover .shades{opacity:0;animation:none}.clawd:hover .happy{opacity:1}.clawd:hover .cheek{opacity:.9}` +
  `.clawd:hover .heart{animation:heart 1.35s ${OUT} infinite}}` +
  `#hit,#hit2,#hit3{cursor:pointer}` +
  // keyframes
  `@keyframes shadesCycle{0%,52%{--o:1}56%,80%{--o:0}84%,100%{--o:1}}` +
  `@keyframes eyesPeek{0%,52%{--o:0}56%,80%{--o:1}84%,100%{--o:0}}` +
  `@keyframes breath{0%,100%{--bob:0}50%{--bob:.34}}` +
  `@keyframes idlehop{0%{--dip:0;--lift:0}86%{--dip:.67;--lift:0}88.5%{--dip:0;--lift:.67}93%{--dip:.34;--lift:0}96%,100%{--dip:0;--lift:0}}` +
  `@keyframes hop{0%{--dip:.67;--lift:0}25%{--dip:0;--lift:.67}65%{--dip:.34;--lift:0}85%,100%{--dip:0;--lift:0}}` +
  `@keyframes idleshadow{0%{--sx:1;--o:.42}88.5%{--sx:.7;--o:.25}93%,100%{--sx:1;--o:.42}}` +
  `@keyframes shadow{0%{--sx:1}25%{--sx:.7}65%,100%{--sx:1}}` +
  `@keyframes bounce{0%{--dip:.34;--lift:0}35%,100%{--dip:0;--lift:.67}}` +
  `@keyframes bshadow{0%{--sx:1}35%,100%{--sx:.7}}` +
  `@keyframes blink{0%,91%,97%,100%{--sy:1}94%{--sy:.25}}` +
  `@keyframes look{0%,16%{--tx:0}22%,40%{--tx:.8}46%,62%{--tx:-.8}68%,100%{--tx:0}}` +
  `@keyframes focus{0%,70%{--tx:0;--ty:.55}76%,92%{--tx:.5;--ty:-.1}100%{--tx:0;--ty:.55}}` +
  `@keyframes tap{from{--ty:0}to{--ty:-.8}}` +
  `@keyframes aura{0%,100%{--o:.15;--sx:.92;--sy:.92}50%{--o:.4;--sx:1.06;--sy:1.06}}` +
  `@keyframes heart{0%{--o:0;--tx:0;--ty:0;--sx:.4;--sy:.4}20%{--o:1;--sx:1;--sy:1}100%{--o:0;--tx:var(--dx);--ty:-5;--sx:.8;--sy:.8}}` +
  `@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}` +
  `@media (prefers-color-scheme:light){` +
  `.shadow{--o:.16}@keyframes idleshadow{0%{--sx:1;--o:.16}88.5%{--sx:.7;--o:.1}93%,100%{--sx:1;--o:.16}}}`

const GAUGE_BASE_STYLE =
  BASE_STYLE +
  `@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}` +
  `@media (prefers-color-scheme:light){#grad-calm stop{stop-color:#A8A59C}#grad-calm stop+stop{stop-color:#B4B1A8}#grad-warn stop+stop{stop-color:#F2B04E}}`

const MINI_CLAWD_STYLE =
  // 转身绕 Clawd 自己的中心（x=8 格），不是连工具图标在内的整组中心：否则每次转身都会横跳一下，还会压到子代理徽章
  // The walk back turns round 1 unit short of x 0, or the mirrored tool icon would be cut off at the strip's left edge
  `.pace{transform-origin:8px 50%;transform:translateX(calc(var(--tx,0)*1px)) scaleX(var(--face,1))}.unflip{transform-origin:center;transform:scaleX(var(--face,1))}.mini.working .pace{animation:pace 3.2s ease-in-out infinite}` +
  `.mini.working .legA,.mini.working .legB{opacity:1}.mini.working .legA{animation:step .3s ease-in-out infinite alternate}.mini.working .legB{animation:step .3s ease-in-out .15s infinite alternate}` +
  `@keyframes pace{0%{--tx:0;--face:1}46%{--tx:${MINI_WALK_X};--face:1;animation-timing-function:steps(1,end)}50%{--tx:${MINI_WALK_X};--face:-1}96%{--tx:1;--face:-1;animation-timing-function:steps(1,end)}100%{--tx:0;--face:1}}` +
  `@keyframes step{from{--ty:0}to{--ty:-.9}}`

const MINI_GAUGE_STYLE =
  `.mlab{font-size:${MINI_LABEL_SIZE}px;fill:#A8A59C;text-anchor:end}.mval{font-size:${MINI_VALUE_SIZE}px;font-weight:700;fill:#ECEAE4;font-variant-numeric:tabular-nums}.mtrack{fill:none;stroke:#4A4843;stroke-width:${MINI_ARC_STROKE};stroke-linecap:round}.mval.mcost{font-weight:600;fill:#A8A59C}.mval.marc{font-size:${MINI_ARC_VALUE_SIZE}px;stroke:none}.mval.marc.w3{font-size:13px}.mfill.danger{animation:mpulse 1.6s ease-in-out infinite}.mval.marc.warn{fill:#FFCB7A}.mfill.ramp{stroke:var(--cd)}.mval.marc.ramp{fill:var(--cd)}` +
  `@keyframes mpulse{0%,100%{opacity:.6}50%{opacity:1}}` +
  `@media (prefers-color-scheme:light){.mtrack{stroke:#D9D6CC}.mlab{fill:#77746C}.mval{fill:#2D2C2A}.mval.mcost{fill:#77746C}.mval.marc.warn{fill:#B26E12}.mfill.ramp{stroke:var(--cl)}.mval.marc.ramp{fill:var(--cl)}}`

const TIMER_STYLE =
  `.tm{font-weight:600;fill:#A8A59C;font-variant-numeric:tabular-nums}.tm .warn{fill:#FFCB7A}.tm.cold,.tm .cold{fill:#6E6C66;font-weight:500}` +
  `@media (prefers-color-scheme:light){.tm{fill:#77746C}.tm.cold{fill:#C2603F}.tm .warn{fill:#B26E12}.tm .cold{fill:#B4B1A8}}` +
  `.tm .rst{fill:#A8A59C}@media (prefers-color-scheme:light){.tm .rst{fill:#77746C}}`

export const HALLOWEEN_COLOR_STYLE =
  `.halloween-paper{fill:#F4F2EC}.halloween-neutral{fill:#C9C6BE}.halloween-pink{fill:#F7909F}.halloween-gold{fill:#F2C14E}.halloween-orange{fill:#F28C28}.halloween-blue{fill:#5FB0F0}`
const HALLOWEEN_LIGHT_STYLE =
  `@media (prefers-color-scheme:light){.hw-q{fill:#C2603F}.halloween-paper{fill:#514E47}.halloween-neutral{fill:#77746C}.halloween-pink{fill:#A74254}.halloween-pink[opacity=".55"]{opacity:1}.halloween-gold{fill:#8A5B00}.halloween-orange{fill:#B65B00}.halloween-blue{fill:#276F9F}.hw-ghost{fill:#fff;stroke:#A8A59C;stroke-width:.3}}`
const HALLOWEEN_STYLE =
  // 万圣节：干活时南瓜桶收起来（手要敲电脑）；讨糖时桶摇、问号上下跳、青筋一跳一跳、头顶冒烟（细条太矮，问号和青筋会出上沿，不画）
  // 立起来的帽檐比床单宽，干活时整顶收起来，不从两边露出来
  `.working .hw-pail{opacity:0}.mini.working .mood-hat.witch{display:none}.mini .hw-q,.mini .hw-vein{display:none}` +
  `.hw-beg{transform-origin:50% 0;animation:beg .45s ease-in-out infinite alternate}` +
  `.hw-q{font-size:3.2px;font-weight:800;fill:#F2C14E;animation:qbob .8s ease-in-out infinite alternate}` +
  `.hw-vein{animation:vein .5s ease-in-out infinite alternate}` +
  `.hw-steam{opacity:0;transform-origin:center;animation:steam 1s ease-out infinite}` +
  `@keyframes beg{from{transform:rotate(-9deg)}to{transform:translateY(-.5px) rotate(9deg)}}` +
  `@keyframes qbob{from{transform:none}to{transform:translateY(-.7px)}}` +
  `@keyframes vein{from{transform:scale(.8)}to{transform:scale(1.15)}}` +
  `@keyframes steam{0%{opacity:0;transform:scale(.4)}30%{opacity:.8}100%{opacity:0;transform:translateY(-2.6px) scale(1.3)}}` +
  HALLOWEEN_COLOR_STYLE +
  HALLOWEEN_LIGHT_STYLE

const ACTIVITY_STYLE =
  `.activity-icon{shape-rendering:crispEdges}` +
  Object.entries(ACTIVITY_COLORS).map(([code, color]) => `.activity-pixel.pixel-${code.toLowerCase()}{fill:${color}}`).join('') +
  `@media (prefers-color-scheme:light){.activity-pixel.pixel-w,.activity-pixel.pixel-s{fill:#4D4A43}.activity-pixel.pixel-n{fill:#E8E5DC}.activity-pixel.pixel-t{fill:#377C60}.activity-pixel.pixel-p{fill:#A84F35}.activity-pixel.pixel-y,.activity-pixel.pixel-a{fill:#8A5B00}.activity-pixel.pixel-g{fill:#4B765D}.activity-pixel.pixel-b{fill:#3C6F92}.activity-pixel.pixel-l{fill:#C78500}.activity-pixel.pixel-h{fill:#FFE9A0}}` +
  `.activity-pixel.pixel-l,.activity-pixel.pixel-h{opacity:var(--o,1);animation:bulb-glow 1.6s ease-in-out infinite alternate}@keyframes bulb-glow{from{--o:1}to{--o:.55}}` +
  `.activity-spinner{transform-box:fill-box;transform-origin:center;transform:rotate(calc(var(--r,0)*1deg));animation:activity-spin .9s steps(8) infinite}@keyframes activity-spin{to{--r:360}}`
const NEEDS_STYLE =
  `.needs-you .eyes{opacity:1;animation:none;transform:scale(1.25);transform-origin:center}.needs-you .shades{opacity:0;animation:none}.needs-you .hop{animation:needs-hop .85s steps(1,end) infinite}.needs-you .activity-icon{opacity:var(--o,1);animation:needs-blink .7s steps(2,end) infinite}` +
  `@keyframes needs-hop{0%{--dip:0;--lift:0}50%,100%{--dip:0;--lift:.67}}@keyframes needs-blink{0%,49%{--o:1}50%,100%{--o:0}}`
const DONE_STYLE =
  `.done .eyes{opacity:0;animation:none}.done .happy{opacity:1}.done .shades{opacity:0;animation:none}.done-sparkle{--o:.75;opacity:var(--o,.75);transform:scale(var(--sx,1),var(--sy,1));animation:done-sparkle 1.1s ease-in-out infinite}.done-sparkle-pixel{fill:#F2C14E}@media (prefers-color-scheme:light){.done-sparkle-pixel{fill:#8A5B00}}` +
  `@keyframes done-sparkle{0%,100%{--o:.4}50%{--o:1;--sx:1.15;--sy:1.15}}`
const COMPACTING_STYLE =
  `.compacting .hop{--dip:.67;animation:compacting-squish .72s steps(1,end) infinite}` +
  `@keyframes compacting-squish{0%{--dip:.67}50%,100%{--dip:1}}`
const SLEEP_STYLE =
  `.clawd.sleep{opacity:.5}.sleep .eyes{opacity:0;animation:none}.sleep .shades{opacity:0;animation:none}.sleep-eyes{display:block}.sleep .hop,.sleep .pace{animation:none!important;transform:none}.sleep-z{--o:.8;opacity:var(--o,.8);transform:translateY(calc(var(--ty,0)*1px));animation:sleep-z 1.8s ease-out infinite}` +
  `.sleep-z-pixel{fill:#F0EEE6}@media (prefers-color-scheme:light){.sleep-z-pixel{fill:#4D4A43}}` +
  `@keyframes sleep-z{0%{--o:0;--ty:1}20%{--o:.8}100%{--o:0;--ty:-2.5}}`
const REACTION_STYLE =
  `.reaction .eyes,.reaction .shades{opacity:0;animation:none}.reaction .happy{opacity:0}` +
  `.reaction.test-pass .armL rect,.reaction.test-pass .armR rect{shape-rendering:auto}` +
  `.reaction.test-pass .happy{opacity:1}.reaction.test-pass .armL{transform-origin:100% 100%;transform:rotate(42deg) translateY(-.45px)}.reaction.test-pass .armR{transform-origin:0 100%;transform:rotate(-42deg) translateY(-.45px)}` +
  `.reaction.test-pass .hop{animation:reaction-hop .78s steps(1,end) infinite}.reaction.test-fail .reaction-x-eyes,.reaction.oops .reaction-x-eyes,.reaction.tantrum .angry-eyes{display:block}` +
  `.clawd.reaction.test-fail .happy,.clawd.reaction.oops .happy,.clawd.reaction.tantrum .happy{opacity:0}` +
  `.reaction.oops .hop{animation:oops-shake .32s ease-in-out infinite}.reaction.tantrum .hop{animation:tantrum-stomp .42s steps(1,end) infinite}` +
  `.reaction.tantrum .legA,.reaction.tantrum .legB{animation:stomp-leg .42s steps(1,end) infinite}.reaction.tantrum .legB{animation-delay:.21s}` +
  `.reaction-confetti{shape-rendering:crispEdges}.confetti-piece{transform-origin:center;animation:confetti-float 1.2s ease-in-out infinite alternate}.tantrum-steam{opacity:.95;shape-rendering:crispEdges}.tantrum-steam .puff{--o:.5;opacity:var(--o,.5);transform:translateY(calc(var(--ty,0)*1px));animation:steam-puff 1s steps(2,end) infinite alternate}` +
  `.tantrum-steam .steam-pixel-mid{fill:#B4B1A8}.tantrum-steam .steam-pixel-dark{fill:#8C8A84}.tantrum-steam .steam-pixel-light{fill:#D4D1C9}` +
  `.reaction-pixel-blue{fill:#69A9D0}.reaction-pixel-gold{fill:#F2C14E}.reaction-pixel-green{fill:#91BDA2}` +
  `@media (prefers-color-scheme:light){.tantrum-steam .steam-pixel-mid{fill:#6C6962}.tantrum-steam .steam-pixel-dark{fill:#77746C}.tantrum-steam .steam-pixel-light{fill:#5E5B54}.reaction-pixel-blue{fill:#3C6F92}.reaction-pixel-gold{fill:#8A5B00}.reaction-pixel-green{fill:#4B765D}}` +
  `@keyframes reaction-hop{0%{--dip:0;--lift:.67}50%,100%{--dip:.34;--lift:0}}@keyframes oops-shake{0%,100%{--tx:0}25%{--tx:-.55}75%{--tx:.55}}` +
  `@keyframes tantrum-stomp{0%{--dip:0}50%,100%{--dip:.34}}@keyframes stomp-leg{0%{--ty:0}50%,100%{--ty:-.67}}` +
  `@keyframes confetti-float{from{transform:translateY(0) rotate(0)}to{transform:translateY(-1px) rotate(18deg)}}@keyframes steam-puff{from{--o:.5;--ty:0}to{--o:1;--ty:-.67}}`
const MOOD_STYLE =
  `.mood-coffee{shape-rendering:crispEdges}.mood-steam{transform-origin:center;animation:mood-steam 2.6s ease-in-out infinite}` +
  `.mood-gold{fill:#F2C14E}.mood-blue{fill:#69A9D0}.mood-cake-rim{fill:#D9A441}.mood-string{stroke:#E8DCC0}.mood-string-fill{fill:#E8DCC0}` +
  `.mood-paper-white{fill:#F4F2EC}.mood-coffee-cup{fill:#E7DDD0}.mood-coffee-handle{stroke:#E7DDD0}.mood-steam{stroke:#D4D1C9}` +
  `@media (prefers-color-scheme:light){.mood-gold{fill:#8A5B00}.mood-cake-rim{fill:#B07A1E}.mood-string{stroke:#8A7A55}.mood-string-fill{fill:#8A7A55}.mood-blue{fill:#3C6F92}.mood-paper-white{fill:#514E47}.mood-coffee-cup{fill:#5A4638}.mood-coffee-handle{stroke:#5A4638}.mood-steam{stroke:#6B6862}}` +
  `@keyframes mood-steam{0%,100%{opacity:.35;transform:translateY(0)}50%{opacity:.8;transform:translateY(-.7px)}}` +
  `.mood-fluff{fill:#F4F2EC}.cocoa-steam{fill:#B4B1A8;animation:mood-steam 2.6s ease-in-out infinite}.mood-cocoa{shape-rendering:crispEdges}.bell-gold{fill:#F2C14E}.mood-gold-dk{fill:#C99A2E}.mood-note{fill:#B4B1A8}` +
  `@media (prefers-color-scheme:light){.bell-gold{fill:#E3A600}.mood-gold-dk{fill:#8A5B00}.mood-note{fill:#6B6862}.mood-fluff{fill:#B9A47F}.cocoa-steam{fill:#6B6862}}` +
  `.mood-bell,.mood-gift,.mood-cocoa{transform-box:view-box;transform-origin:0 0}.bell-swing{transform-origin:50% 0;transform:rotate(calc(var(--r,0)*1deg));animation:bell-swing .9s steps(1,end) infinite}` +
  `.bell-note{opacity:var(--o,1);transform:translateY(calc(var(--ty,0)*1px));animation:bell-note 1.8s ease-out infinite}` +
  `.gift-bob{transform:translateY(calc(var(--ty,0)*1px));animation:gift-bob 1s steps(1,end) infinite}` +
  `@keyframes bell-swing{0%{--r:-10}25%,75%{--r:0}50%{--r:10}}@keyframes bell-note{0%{--o:0;--ty:0}20%{--o:1}100%{--o:0;--ty:-4}}@keyframes gift-bob{0%{--ty:0}50%{--ty:-2}}`
// 只在细条里有白绒球的帽子时带上，别的画面一个字节都不变
const HAT_FUR_STYLE = `.hat-fur{fill:#F4F2EC}@media (prefers-color-scheme:light){.hat-fur{fill:#B9B3A6}}`
const SWEAT_STYLE =
  `.sweat{fill:#8FD0FF}.sweat{opacity:var(--o,1);transform:translateY(calc(var(--ty,0)*1px));animation:drip 1.5s ease-in infinite}` +
  `@keyframes drip{0%{--o:0;--ty:0}20%{--o:1}100%{--o:0;--ty:2.4}}` +
  `@media (prefers-color-scheme:light){.sweat{fill:#2D7FB8}}`

function activityStyle(activity?: Activity, showIcon = true): string {
  if (!activity || activity.kind === 'idle') return ''
  return (
    (activity.icon && showIcon ? ACTIVITY_STYLE : '') +
    (activity.kind === 'needs-you' ? NEEDS_STYLE : '') +
    (activity.kind === 'done' ? DONE_STYLE : '') +
    (activity.kind === 'compacting' ? COMPACTING_STYLE : '') +
    (activity.kind === 'sleep' ? SLEEP_STYLE : '') +
    (activity.kind === 'reaction' ? REACTION_STYLE : '') +
    (activity.kind === 'reaction' && activity.reaction === 'test-fail' ? SWEAT_STYLE : '') +
    (activity.kind === 'reaction' && activity.reaction ? REACTION_SCENES[activity.reaction]?.style ?? '' : '')
  )
}

const GAUGE_DEFS =
  `<defs>` +
  `<linearGradient id="grad-calm" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8C8A84"/><stop offset="1" stop-color="#B4B1A8"/></linearGradient>` +
  `<linearGradient id="grad-warn" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E9963F"/><stop offset="1" stop-color="#FFD58A"/></linearGradient>` +
  `</defs>`

const CLAWD_DEFS =
  `<defs><radialGradient id="aura"><stop offset="0" stop-color="#D97757" stop-opacity=".22"/><stop offset="1" stop-color="#D97757" stop-opacity="0"/></radialGradient></defs>`

// 干活时用三张固定种子的图案轮流闪烁；单元格按密度拆成常亮底层和渐变显出的高密度层。
// 一格 3px、点 2px，一块图案 10 格 = 30px = 细条高度；120% 缩放时跟着 .zoomgrid 缩到 5/6
const ditherHash = (n: number) => {
  let x = n + 0x9e3779b9
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad)
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97)
  return (x ^ (x >>> 15)) >>> 0
}

const DITHER_CELLS = Array.from({ length: 100 }, (_, i) => i).sort((a, b) => ditherHash(a) - ditherHash(b))
const DITHER_BASE = new Set(DITHER_CELLS.slice(0, 22))
const ditherPath = (cells: number[]) =>
  cells.map(i => `M${(i % 10) * 3} ${Math.floor(i / 10) * 3}h2v2h-2z`).join('')

const DITHER_FADE = 40

const DITHER_STYLE =
  // 闪烁是在两档亮度之间跳变（和 Clawd 的像素动作一致），不做渐变。读数那张 SVG 没有 Clawd 的样式，所以 --o 在这里也注册一次
  `@property --o{syntax:"&lt;number&gt;";inherits:false;initial-value:1}` +
  `@media (prefers-color-scheme:dark){` +
  `.ultra-dither{opacity:.4}` +
  `.ultra-dither .layer-0{--o:.8;opacity:var(--o,.8);animation:ultra-dither-twinkle-0 2.4s steps(1,end) -.4s infinite}` +
  `.ultra-dither .layer-1{--o:.8;opacity:var(--o,.8);animation:ultra-dither-twinkle-1 4s steps(1,end) -1.1s infinite}` +
  `.ultra-dither .layer-2{--o:.8;opacity:var(--o,.8);animation:ultra-dither-twinkle-2 5.6s steps(1,end) -2.2s infinite}` +
  `@keyframes ultra-dither-twinkle-0{0%{--o:.6}50%,100%{--o:1}}` +
  `@keyframes ultra-dither-twinkle-1{0%{--o:1}50%,100%{--o:.6}}` +
  `@keyframes ultra-dither-twinkle-2{0%{--o:.6}50%,100%{--o:1}}` +
  `}@media (prefers-color-scheme:light){.ultra-dither{display:none}}`

const DITHER_GAUGE_STYLE =
  `@media (prefers-color-scheme:dark){.gauges text{paint-order:stroke;stroke:#1C1B1A;stroke-width:2px;stroke-linejoin:round}.mlab{fill:#E5E5E5}.mval.mcost{fill:#E5E5E5}}`

function ditherSvg(width: number, height: number): string {
  // 点阵本身（图案、遮罩、色带）按放大后的尺寸画，放在 .zoomgrid 里；裁切和四边渐隐留在外面，按细条的真实尺寸
  const w = width * ZOOM_OVERDRAW
  const h = height * ZOOM_OVERDRAW
  const patterns = Array.from({ length: 3 }, (_, layer) => {
    const base = DITHER_CELLS.filter(i => DITHER_BASE.has(i) && i % 3 === layer)
    const added = DITHER_CELLS.filter(i => !DITHER_BASE.has(i) && i % 3 === layer)
    return (
      `<pattern id="ultra-dither-pattern-${layer}" width="30" height="30" patternUnits="userSpaceOnUse">` +
      `<path fill="#fff" shape-rendering="crispEdges" d="${ditherPath(base)}"/></pattern>` +
      `<pattern id="ultra-dither-pattern-add-${layer}" width="30" height="30" patternUnits="userSpaceOnUse">` +
      `<path fill="#fff" shape-rendering="crispEdges" d="${ditherPath(added)}"/>` +
      `</pattern>`
    )
  }).join('')
  const masks = Array.from(
    { length: 3 },
    (_, layer) =>
      `<mask id="ultra-dither-mask-${layer}"><rect width="${w}" height="${h}" fill="url(#ultra-dither-pattern-${layer})"/></mask>` +
      `<mask id="ultra-dither-mask-add-${layer}"><rect width="${w}" height="${h}" fill="url(#ultra-dither-pattern-add-${layer})"/></mask>`,
  ).join('')
  const layers = Array.from({ length: 3 }, (_, layer) =>
    `<g class="layer-${layer}">` +
    `<rect width="${w}" height="${h}" fill="url(#ultra-dither-color)" mask="url(#ultra-dither-mask-${layer})"/>` +
    `<g mask="url(#ultra-dither-density-mask)"><rect width="${w}" height="${h}" fill="url(#ultra-dither-color)" mask="url(#ultra-dither-mask-add-${layer})"/></g>` +
    `</g>`,
  ).join('')

  return (
    `<defs>` +
    `<linearGradient id="ultra-dither-color" x1="0" y1="0" x2="1" y2="0">` +
    `<stop offset="0" stop-color="#5a4fb0" stop-opacity=".8"/><stop offset="25%" stop-color="#6f60d6" stop-opacity=".8"/>` +
    `<stop offset="50%" stop-color="#8a76e8" stop-opacity=".8"/><stop offset="75%" stop-color="#b9a3ff" stop-opacity=".9"/>` +
    `<stop offset="100%" stop-color="#d0b4ff"/></linearGradient>` +
    `<linearGradient id="ultra-dither-density" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="0">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="25%" stop-color="#fff" stop-opacity=".33"/>` +
    `<stop offset="50%" stop-color="#fff" stop-opacity=".57"/><stop offset="75%" stop-color="#fff" stop-opacity=".79"/>` +
    `<stop offset="100%" stop-color="#fff"/></linearGradient>` +
    patterns + masks +
    `<mask id="ultra-dither-density-mask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#ultra-dither-density)"/></mask>` +
    `<clipPath id="ultra-dither-clip"><rect width="${width}" height="${height}" rx="7"/></clipPath>` +
    // 四边都渐隐（左右各 40px，上下各 3 行点）：点阵不再以硬边收尾（点本身还是实心的，只是越靠边越淡）
    `<linearGradient id="ultra-dither-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${width}" y2="0">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="${(DITHER_FADE / width).toFixed(4)}" stop-color="#fff"/>` +
    `<stop offset="${(1 - DITHER_FADE / width).toFixed(4)}" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="ultra-dither-fade-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="url(#ultra-dither-fade)"/></mask>` +
    `<linearGradient id="ultra-dither-fade-v" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${height}">` +
    `<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff"/><stop offset=".7" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<mask id="ultra-dither-fade-v-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="url(#ultra-dither-fade-v)"/></mask>` +
    `</defs><g mask="url(#ultra-dither-fade-mask)"><g mask="url(#ultra-dither-fade-v-mask)"><g class="ultra-dither" clip-path="url(#ultra-dither-clip)"><g class="zoomgrid">${layers}</g></g></g></g>`
  )
}

// 扫光（dither 设为 sweep 时叠在点阵上）：一道亮带按格子从 Clawd 一侧扫到右端，亮头在前、后面拖一段渐暗的尾巴；
// 有子代理在跑时两道、快一半。只画在读数那张 SVG 里：Clawd 那张每次换姿势都会重载、动画从头播，两边会对不上
const SWEEP_BAND = 150
const SWEEP_STEP = 9 // 每步 3 格
const SWEEP_SPEED = 420 // px/s

function sweepTiming(width: number, cut: number, bands: number): { distance: number; duration: number } {
  const distance = width + SWEEP_BAND - cut

  return { distance, duration: distance / (SWEEP_SPEED * (bands > 1 ? 1.5 : 1)) }
}

function sweepStyle(width: number, cut: number, bands: number): string {
  const { distance, duration } = sweepTiming(width, cut, bands)

  return (
    `@property --tx{syntax:"&lt;number&gt;";inherits:false;initial-value:0}` +
    `@media (prefers-color-scheme:dark){` +
    `.ultra-sweep-band{transform:translateX(calc(var(--tx,0)*1px));animation:ultra-sweep ${duration.toFixed(2)}s steps(${Math.round(distance / SWEEP_STEP)},end) infinite}` +
    `@keyframes ultra-sweep{from{--tx:${cut}}to{--tx:${width + SWEEP_BAND}}}` +
    `}@media (prefers-color-scheme:light){.ultra-sweep{display:none}}`
  )
}

function sweepSvg(width: number, height: number, cut: number, bands: number): string {
  const { duration } = sweepTiming(width, cut, bands)
  const heads = Array.from(
    { length: bands },
    (_, k) =>
      `<rect class="ultra-sweep-band" style="animation-delay:${((-duration * k) / bands).toFixed(2)}s" x="${-SWEEP_BAND}" width="${SWEEP_BAND}" height="${height}" fill="url(#ultra-sweep-head)"/>`,
  ).join('')

  return (
    `<defs>` +
    `<linearGradient id="ultra-sweep-head" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/>` +
    `<stop offset=".8" stop-color="#fff" stop-opacity=".75"/><stop offset=".96" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>` +
    `<pattern id="ultra-sweep-pattern" width="30" height="30" patternUnits="userSpaceOnUse">` +
    `<path fill="#fff" shape-rendering="crispEdges" d="${ditherPath(Array.from({ length: 100 }, (_, i) => i))}"/></pattern>` +
    `<mask id="ultra-sweep-dots" maskUnits="userSpaceOnUse" x="0" y="0" width="${width * ZOOM_OVERDRAW}" height="${height * ZOOM_OVERDRAW}"><rect width="${width * ZOOM_OVERDRAW}" height="${height * ZOOM_OVERDRAW}" fill="url(#ultra-sweep-pattern)"/></mask>` +
    `<mask id="ultra-sweep-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${height}">${heads}</mask>` +
    `</defs>` +
    // 亮带只点亮它经过的那些点；外面两层沿用点阵的四边渐隐
    `<g class="ultra-sweep" mask="url(#ultra-dither-fade-mask)"><g mask="url(#ultra-dither-fade-v-mask)"><g mask="url(#ultra-sweep-mask)">` +
    `<g class="zoomgrid"><rect width="${width * ZOOM_OVERDRAW}" height="${height * ZOOM_OVERDRAW}" fill="#E6D9FF" opacity=".8" mask="url(#ultra-sweep-dots)"/></g></g></g></g>`
  )
}

// ───────────────────────── 整条 ─────────────────────────

// Small text after an arc: same slot and baseline as the cache timer (centre lines aligned)
function noteSvg(x: number, texts: string, dy = 0): string {
  const y = (MINI_LABEL_BASELINE - (MINI_VALUE_SIZE - TIMER_SIZE) * 0.36 + dy).toFixed(2)

  return `<g class="tm" transform="translate(${x.toFixed(1)} ${y})" style="font-size:${TIMER_SIZE}px">${texts}</g>`
}

// Run-out time: cls is warn (amber) when it is close, rst (the reset time's grey) otherwise
const paceSvg = (x: number, text: string, cls: string) => noteSvg(x, `<text class="${cls}">${text}</text>`)

// With a reset time, two columns: mark right-aligned and time left-aligned at one boundary, so the first digits of both lines
// line up. Stacked, the run-out time is TAG_DY above the single-line baseline and the reset time TAG_DY below it
const TAG_TIME_X = 10
const TAG_DY = 6.2
const tagSvg = (x: number, mark: string, time: string, cls: string, dy: number) =>
  noteSvg(x, `<text class="${cls}" x="${TAG_TIME_X - 0.5}" text-anchor="end">${mark}</text><text class="${cls}" x="${TAG_TIME_X}">${time}</text>`, dy)

// 收起后的细条：所有可用读数的「标签 细进度条 百分比」，靠间距分组。
function miniGaugeContent(gauges: Gauge[], width: number, lang: Lang): {
  content: string
  canShowActivityIcon: boolean
  shown: Gauge[]
  hidden: Gauge[]
  hasNote: boolean
} {
  // 窄窗口同样逐级收：标签 + 细条 + 百分比 → 标签 + 百分比 → 短标签 + 百分比 → 只剩百分比（完整标签在悬停提示里）
  // notes: 0 = none, 1 = run-out time, 2 = run-out and reset time
  const measure = (shown: Gauge[], showBar: boolean, showLabel: boolean, isShort = false, notes: 0 | 1 | 2 = 0) =>
    shown.map(g => {
      const value = g.kind === 'cost' ? g.sub : g.to === undefined ? '—' : `${Math.round(g.to)}%`
      const label = isShort ? (g.short ?? g.label) : g.label
      const labelW = showLabel ? textWidth(label, MINI_LABEL_SIZE) : 0
      const valueW = textWidth(value, MINI_VALUE_SIZE) * 1.05
      const showProgress = showBar && g.kind !== 'cost'

      const pace = notes > 0 ? g.pace : undefined
      const reset = notes > 1 ? g.reset : undefined
      // The two lines share one slot, as wide as the wider one
      const noteW = Math.max(pace === undefined ? 0 : 6 + textWidth(`~${pace}`, TIMER_SIZE), reset === undefined ? 0 : 6 + textWidth(`↻${reset}`, TIMER_SIZE))

      return { g, value, label, labelW, valueW, showBar: showProgress, showLabel, pace, reset, w: (showLabel ? labelW + 8 : 0) + (showProgress ? MINI_ARC_W : valueW) + timerWidth(g, TIMER_SIZE, lang) + noteW }
    })
  // 间距至少 24px：Clawd 干活时会往右跑 20px，不能撞上第一项。图标空间一直预留。
  const fits = (list: { w: number }[]) =>
    2 * MINI_X + MINI_LAYOUT_W + MINI_ACTIVITY_RESERVE + list.reduce((a, b) => a + b.w, 0) + list.length * 24 <= width
  // 放不下时先收起次要的读数（费用、Fable、缓存命中、每周额度），保住剩下读数的标签和弧：
  // 少而清楚，好过全都在但只剩一排分不清的数字。只剩两项还放不下，才去掉弧、缩短标签
  const rich = (shown: Gauge[]) => [measure(shown, true, true, false, 2), measure(shown, true, true, false, 1), measure(shown, true, true)].find(list => fits(list))
  const selection = dropGauges(gauges, shown => rich(shown) !== undefined)
  const compact = measure(selection.shown, false, false)
  // The run-out and reset notes are drawn only in the label + arc and label + percent tiers, and go before the tier does:
  // each tier tries both, then without the reset time, then without either. They never push a gauge out
  const layouts = [
    measure(selection.shown, false, true, false, 2),
    measure(selection.shown, false, true, false, 1),
    measure(selection.shown, false, true),
    measure(selection.shown, false, true, true),
    compact,
  ]
  const items = rich(selection.shown) ?? layouts.find(list => fits(list))
  const canShowActivityIcon = items !== undefined
  const selected = items ?? compact
  const layoutWidth = MINI_LAYOUT_W + MINI_ACTIVITY_RESERVE
  const gap = Math.max(24, (width - 2 * MINI_X - layoutWidth - selected.reduce((a, b) => a + b.w, 0)) / selected.length)
  let x = MINI_X + layoutWidth + gap
  const parts: string[] = []
  selected.forEach(({ g, value, label, labelW, valueW, showBar, showLabel, pace, reset, w }, gi) => {
    // Colour, pulse and number tint follow the level: the percent, or for Context with a compaction mark the percent of
    // that mark, capped at orange because compacting is routine
    const level = g.to === undefined || g.tickAt === undefined ? (g.to ?? 0) : Math.min(90, g.to / g.tickAt)
    // Context and the limit gauges use a continuous colour ramp
    const ramp = g.tier === undefined && g.to !== undefined && g.kind !== 'cost' ? rampColors(level) : undefined
    const rampStyle = ramp ? ` style="--cd:${ramp.dark};--cl:${ramp.light}"` : ''
    const barX = x + (showLabel ? labelW + 8 : 0)
    const percent = Math.min(100, Math.max(0, g.to ?? 0))
    // Below the mark the round cap must not poke past the notch
    const fill = g.tickAt !== undefined && percent < g.tickAt * 100 ? Math.max(0.1, Math.min(percent, g.tickAt * 100 - MINI_CUT_CLEAR)) : percent
    const cx = barX + MINI_ARC_W / 2
    const arcValue = value.replace(/%$/, '')
    const arc = `M${(cx - MINI_ARC_DX).toFixed(2)} ${(MINI_ARC_CY + MINI_ARC_DY).toFixed(2)}A${MINI_ARC_R} ${MINI_ARC_R} 0 1 1 ${(cx + MINI_ARC_DX).toFixed(2)} ${(MINI_ARC_CY + MINI_ARC_DY).toFixed(2)}`
    const cutId = showBar && g.tickAt !== undefined ? `compact-cut-${gi}` : undefined
    const cutAttr = cutId ? ` mask="url(#${cutId})"` : ''
    const noteX = barX + (showBar ? MINI_ARC_W : valueW) + 6
    const paceCls = g.paceSoon ? 'warn' : 'rst'
    const note =
      reset === undefined
        ? pace === undefined ? '' : paceSvg(noteX, `~${pace}`, paceCls)
        : pace === undefined
          ? tagSvg(noteX, '↻', reset, 'rst', 0)
          : tagSvg(noteX, '~', pace, paceCls, -TAG_DY) + tagSvg(noteX, '↻', reset, 'rst', TAG_DY)
    const cutDeg = (MINI_ARC_START_DEG + 210 * Math.min(1, Math.max(0, g.tickAt ?? 0))).toFixed(2)
    parts.push(
      `<g><title>${g.title}</title>` +
        (cutId
          ? `<mask id="${cutId}" maskUnits="userSpaceOnUse" x="${(cx - MINI_ARC_W).toFixed(2)}" y="-2" width="${(2 * MINI_ARC_W).toFixed(2)}" height="${H_MINI + 4}"><rect x="${(cx - MINI_ARC_W).toFixed(2)}" y="-2" width="${(2 * MINI_ARC_W).toFixed(2)}" height="${H_MINI + 4}" fill="#fff"/><line x1="${cx.toFixed(2)}" y1="${(MINI_ARC_CY - MINI_ARC_R - MINI_ARC_STROKE).toFixed(2)}" x2="${cx.toFixed(2)}" y2="${(MINI_ARC_CY - MINI_ARC_R + MINI_ARC_STROKE).toFixed(2)}" stroke="#000" stroke-width="${MINI_CUT_W}" transform="rotate(${cutDeg} ${cx.toFixed(2)} ${MINI_ARC_CY})"/></mask>`
          : '') +
        `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${H_MINI}" fill="transparent"/>` +
        (showLabel ? `<text x="${(barX - 8).toFixed(1)}" y="${MINI_LABEL_BASELINE}" class="mlab">${label}</text>` : '') +
        (showBar ? `<path d="${arc}" pathLength="100" class="mtrack"${cutAttr}/>` : '') +
        (showBar && (g.to ?? 0) > 0.4
          ? `<path d="${arc}" pathLength="100" fill="none" ${ramp ? '' : `stroke="url(#grad-${g.tier})" `}stroke-width="${MINI_ARC_STROKE}" stroke-linecap="round" stroke-dasharray="${fill.toFixed(1)} 100" class="mfill ${ramp ? `ramp${level >= 95 ? ' danger' : ''}` : g.tier}"${rampStyle}${cutAttr}/>`
          : '') +
        (showBar
          ? `<text x="${cx.toFixed(1)}" y="${MINI_TEXT_BASELINE}" text-anchor="middle" class="mval marc${arcValue.length >= 3 ? ' w3' : ''}${ramp ? (level >= 80 ? ' ramp' : '') : g.tier === 'warn' ? ' warn' : ''}"${ramp && level >= 80 ? rampStyle : ''}>${arcValue}</text>`
          : `<text x="${barX.toFixed(1)}" y="${MINI_LABEL_BASELINE}" class="mval${g.kind === 'cost' ? ' mcost' : ''}">${value}</text>`) +
        (g.timerMs === undefined ? '' : cacheTimerSvg(barX + (showBar ? MINI_ARC_W : valueW) + 6, MINI_LABEL_BASELINE, g.timerMs, lang, TIMER_SIZE, MINI_VALUE_SIZE, g.timerStartedAt)) +
        note +
        `</g>`,
    )
    x += w + gap
  })

  return {
    content: `<g class="gauges">${parts.join('')}</g>`,
    canShowActivityIcon,
    shown: selection.shown,
    hidden: selection.hidden,
    hasNote: selected.some(item => item.pace !== undefined || item.reset !== undefined),
  }
}

// cacheTimer：离缓存过期的毫秒数和有效期（Claude 干活时不显示：那时缓存一直在用）
// thawedMs：一轮主对话在已过期的缓存上开始了多久（只有那一轮里有值），冰块碎开的动画靠它从中途接着播
export type CacheTimer = { remainMs: number; ttlMs: number; startedAt?: number; thawedMs?: number }

export type BandSvgParts = { clawd: string; gauges: string; cut: number; gaugesKey: string; hidden: string[] }

const AGENT_BADGE_STYLE =
  `.agent-count rect{fill:#7C6AE0;stroke:#1C1B1A;stroke-opacity:.35}.agent-count text{fill:#fff}` +
  `@media (prefers-color-scheme:light){.agent-count rect{fill:#6A58D6}}`

function escapeXml(text: string): string {
  const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }

  return text.replace(/[&<>"']/g, char => entities[char] ?? char)
}

function agentBadgeSvg(count: number): string {
  // 细条里 Clawd 干活时会走到 x≈96，工具图标跟着走（占 y≈1–15），徽章放在图标正下方，右缘对齐图标右缘
  const x = 96
  const y = 16
  const width = 14
  const height = 11
  const label = count > 99 ? '99+' : String(count)
  // 「×99+」比胶囊宽，字号缩小才放得下
  const fontSize = 7.5 * (label.length > 2 ? 0.75 : 1)
  const textY = (y + height / 2 + fontSize * 0.36).toFixed(2)

  return (
    `<g class="agent-count"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}"/>` +
    `<text x="${x + width / 2}" y="${textY}" text-anchor="middle" font-size="${fontSize}" font-weight="700" fill="#fff" font-family="-apple-system,'SF Pro Text','Segoe UI',sans-serif">×${label}</text></g>`
  )
}

function svgDocument(width: number, height: number, style: string, content: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" style="color-scheme:light dark;background:transparent">` +
    `<style>${style}</style>${content}</svg>`
  )
}

export function bandSvgParts(
  bars: Bars,
  isWorking: boolean,
  width: number,
  lang: Lang = 'zh',
  pet?: PetView,
  cacheTimer?: CacheTimer,
  activity?: Activity,
  now = Date.now(),
  agents = 0,
  dither: boolean | 'sweep' = true,
): BandSvgParts {
  const showDither = isWorking && dither !== false
  // 扫光的亮带数：没开是 0，平时 1 道，有子代理在跑时 2 道
  const sweepBands = showDither && dither === 'sweep' ? (agents > 0 ? 2 : 1) : 0
  // The host's live working flag outranks a lingering done/sleep pose.
  const livePose: Activity | undefined =
    isWorking && (activity?.kind === 'done' || activity?.kind === 'sleep') ? { kind: 'working' } : activity
  // Working with no tool running: a lightbulb takes the tool icon's spot
  const hasBulb = isWorking && (!livePose || livePose.kind === 'idle' || (livePose.kind === 'working' && !livePose.icon))
  const { from, to } = bars
  // A 5-hour reading whose window has already reset says nothing about now
  const isStressed = Math.max(isWindowOver(to?.session, now) ? 0 : to?.session?.percent ?? 0, to?.weekly?.percent ?? 0, to?.fable?.percent ?? 0) >= 90
  // At 90%+ no half-scale scene is drawn: a comeback, a push or a merge is the plain test-pass picture
  const displayActivity: Activity | undefined = hasBulb
    ? { kind: 'working', icon: 'bulb' }
    : isStressed && livePose?.reaction && REACTION_SCENES[livePose.reaction] ? { ...livePose, reaction: 'test-pass' } : livePose
  // $.state 存取会序列化，from/to 永远是两个对象，必须比内容
  const isChanged = JSON.stringify(from) !== JSON.stringify(to)
  const isFirst = from === null
  // 放松模式（@Joshua_WD 的点子）：缓存命中 ≥90% 且额度没告急 → 戴墨镜、呼吸变慢
  const isChill = !isStressed && (to?.cache?.rate ?? 0) >= 90
  const t = T[lang]
  const pct = (v: number | undefined) => (v === undefined ? '—' : `${Math.round(v)}%`)
  const timer = isWorking ? undefined : cacheTimer
  const chargeReading = isChargeReading(to?.session, now, isStressed, pet?.halloween === true)
  const ice = iceView(isClawdWorking(isWorking, displayActivity, agents), displayActivity?.kind, pet, cacheTimer, chargeReading)
  const sessionReset = resetText(to?.session?.resetsAt, lang, now)
  const weeklyReset = resetText(to?.weekly?.resetsAt, lang, now)
  const fableReset = resetText(to?.fable?.resetsAt, lang, now)
  const sessionLeft = leftText(to?.session?.resetsAt, lang, now)
  const weeklyLeft = leftText(to?.weekly?.resetsAt, lang, now)
  const fableLeft = leftText(to?.fable?.resetsAt, lang, now)
  const sessionPace = paceText(to?.session, FIVE_HOUR_MS, false, lang, now)
  const weeklyPace = paceText(to?.weekly, WEEK_MS, true, lang, now)
  const fablePace = paceText(to?.fable, WEEK_MS, true, lang, now)
  const sessionPaceShort = paceWhen(to?.session, FIVE_HOUR_MS, false, lang, now)
  const weeklyPaceShort = paceWhen(to?.weekly, WEEK_MS, true, lang, now)
  const fablePaceShort = paceWhen(to?.fable, WEEK_MS, true, lang, now)
  const isPaceSoon = (window: { percent: number; resetsAt?: string } | undefined, lengthMs: number, withinMs: number) => {
    const at = paceWarningAt(window, lengthMs, now)

    return at !== undefined && at - now <= withinMs
  }
  const sessionResetsAt = Date.parse(to?.session?.resetsAt ?? '')
  const sessionResetShort = sessionResetsAt > now ? clockText(new Date(sessionResetsAt)) : undefined
  const compactText = to?.contextTokens === undefined || to.compactAt === undefined
    ? undefined
    : to.contextTokens >= to.compactAt
      ? t.compactingSoon
      : t.toCompact(grouped(to.compactAt - to.contextTokens))
  const allGauges: Gauge[] = [
    {
      id: 'c',
      label: t.context,
      short: t.short.context,
      sub: to?.contextTokens !== undefined ? `${tokensText(to.contextTokens)} / ${tokensText(to.contextWindow)}` : t.waitingReply,
      detail: to?.contextTokens !== undefined ? compactText ?? t.tokens(grouped(to.contextTokens)) : t.waitingReply,
      title: to?.contextTokens !== undefined
        ? `${t.context} ${pct(to.contextPercent)} · ${grouped(to.contextTokens)} / ${grouped(to.contextWindow)} tokens${compactText === undefined ? '' : ` · ${compactText}`}`
        : `${t.context}: ${t.waitingReply}`,
      tickAt: to?.compactAt !== undefined && to.compactAt < to.contextWindow ? to.compactAt / to.contextWindow : undefined,
      from: from?.contextPercent,
      to: to?.contextPercent,
    },
    {
      id: 's',
      label: t.session,
      short: t.short.session,
      sub: sessionReset || t.noData,
      detail: sessionPace ?? (sessionLeft || t.noData),
      title: to?.session ? `${t.session} ${to.session.percent}% · ${sessionReset}${sessionPace ? ` · ${sessionPace}` : ''}` : `${t.session}: ${t.noData}`,
      from: from?.session?.percent,
      to: to?.session?.percent,
      pace: sessionPaceShort,
      paceSoon: isPaceSoon(to?.session, FIVE_HOUR_MS, 3600000),
      reset: sessionResetShort,
    },
    {
      id: 'w',
      label: t.weekly,
      short: t.short.weekly,
      sub: weeklyReset || t.noData,
      detail: weeklyPace ?? (weeklyLeft || t.noData),
      title: to?.weekly ? `${t.weekly} ${to.weekly.percent}% · ${weeklyReset}${weeklyPace ? ` · ${weeklyPace}` : ''}` : `${t.weekly}: ${t.noData}`,
      from: from?.weekly?.percent,
      to: to?.weekly?.percent,
      pace: weeklyPaceShort,
      paceSoon: isPaceSoon(to?.weekly, WEEK_MS, 86400000),
    },
    ...(to?.fable
      ? [
          {
            id: 'f',
            label: t.fable,
            short: t.short.fable,
            sub: fableReset || t.noData,
            detail: fablePace ?? (fableLeft || t.noData),
            title: `${t.fable} ${to.fable.percent}% · ${fableReset || t.noData}${fablePace ? ` · ${fablePace}` : ''}`,
            from: from?.fable?.percent,
            to: to.fable.percent,
            pace: fablePaceShort,
            paceSoon: isPaceSoon(to?.fable, WEEK_MS, 86400000),
          },
        ]
      : []),
    {
      id: 'k',
      // 命中越高越好：低于 50% 才提醒
      tier: (to?.cache?.rate ?? 100) < 50 ? 'warn' : 'calm',
      label: t.cache,
      short: t.short.cache,
      sub: to?.cache ? t.cacheRead(tokensText(to.cache.read)) : t.waitingReply,
      detail: to?.cache ? t.cacheTurn(pct(to.cache.turnRate)) : t.waitingReply,
      title:
        (to?.cache ? t.cacheTitle(to.cache.rate, grouped(to.cache.read), grouped(to.cache.write), grouped(to.cache.fresh)) : `${t.cache}: ${t.waitingReply}`) +
        (timer ? ` · ${t.cacheTimerTitle(timer.ttlMs >= 3600000 ? t.ttlHour : t.ttlFive)}` : ''),
      from: from?.cache?.rate,
      to: to?.cache?.rate,
      timerMs: timer?.remainMs,
      timerTtlMs: timer?.ttlMs,
      timerStartedAt: timer?.startedAt,
    },
    ...(to?.cost
      ? [
          {
            kind: 'cost' as const,
            id: 'cost',
            label: t.cost,
            short: t.short.cost,
            sub: formatCost(to.cost.usd),
            detail: t.thisSession,
            title: `${t.cost} ${formatCost(to.cost.usd)} · ${t.thisSession}`,
            from: from?.cost?.usd,
            to: to.cost.usd,
          },
        ]
      : []),
  ]
  // 没有 5 小时额度的套餐（已验证的 Ultra）不画这一项，免得永远显示「暂无读数」
  const gauges = to?.noFiveHour ? allGauges.filter(g => g.id !== 's') : allGauges
  const cut = Math.ceil(MINI_X + MINI_LAYOUT_W + MINI_ACTIVITY_RESERVE)
  const clawdChanged = isChanged && !isFirst
  const working = isClawdWorking(isWorking, displayActivity, agents)
  const mood = moodForClawd(isWorking || working, displayActivity, pet)
  const charging = isCharging(to?.session, now, isStressed, working, displayActivity?.kind, pet?.halloween === true)
  const onFire = isOnFire(to?.session, now, working, displayActivity?.kind, pet?.halloween === true)
  const { content: gaugesContent, canShowActivityIcon, shown: shownGauges, hidden, hasNote } = miniGaugeContent(gauges, width, lang)
  const showActivityIcon = displayActivity?.icon !== undefined && canShowActivityIcon
  const gaugesStyle =
    GAUGE_BASE_STYLE +
    MINI_GAUGE_STYLE +
    (hasNote || shownGauges.some(g => g.timerMs !== undefined) ? TIMER_STYLE : '') +
    (showDither ? DITHER_STYLE + DITHER_GAUGE_STYLE : '') +
    (sweepBands ? sweepStyle(width, cut, sweepBands) : '')

  const scene = workingScene(working, isStressed, pet, agents)
  // The mug is held only when awake (MOOD_STYLE colours it even with no mood); the flames replace every other effect
  const mug = onFire && displayActivity?.kind !== 'sleep'
  const moodFx = onFire || charging ? '' : moodEffectsSvg(mood, displayActivity?.kind)
  const clawdStyle =
    STYLE +
    MINI_CLAWD_STYLE +
    activityStyle(displayActivity, showActivityIcon) +
    (isStressed ? SWEAT_STYLE : '') +
    (mood && !charging || mug ? MOOD_STYLE : '') +
    (moodFx === SNOWMAN ? SNOWMAN_STYLE : '') +
    (moodFx === FLOWERS ? FLOWERS_STYLE : '') +
    (moodFx === ICE_CREAM ? ICE_CREAM_STYLE : '') +
    (onFire ? FIRE_STYLE : '') +
    (charging ? CHARGE_STYLE : '') +
    (hasSkates(working, pet, scene) ? SKATES_STYLE : '') +
    (hasKite(mood, displayActivity?.kind, isStressed, pet?.halloween === true, charging) ? KITE_STYLE : '') +
    (scene ? SCENE_STYLES[scene] : '') +
    (ice ? ICE_STYLE : '') +
    (pet?.halloween ? HALLOWEEN_STYLE : '') +
    (showDither ? DITHER_STYLE : '') +
    (agents > 0 ? AGENT_BADGE_STYLE : '')
  const height = H_MINI
  const clawdContent =
    CLAWD_DEFS +
    (showDither ? ditherSvg(width, height) : '') +
    `<g class="zoomfit">` +
    clawd(isWorking, isStressed, clawdChanged, isChill, pet, displayActivity, showActivityIcon, agents, ice, onFire, charging) +
    (agents > 0 ? agentBadgeSvg(agents) : '') +
    `</g>`
  const gaugesContentInFullCoordinates =
    `<g transform="translate(-${cut} 0)">` +
    (showDither ? ditherSvg(width, height) : '') +
    (sweepBands ? sweepSvg(width, height, cut, sweepBands) : '') +
    gaugesContent +
    `</g>`
  // 被省略的圆环数据变化不该让显示出来的圆环重画
  const HIDDEN_BAR_FIELDS: Record<string, string[]> = { cost: ['cost'], f: ['fable'], k: ['cache'], w: ['weekly'] }
  const barsForKey = (snap: typeof to) => {
    if (!snap) return snap
    const copy: Record<string, unknown> = { ...snap }
    for (const g of hidden) for (const field of HIDDEN_BAR_FIELDS[g.id] ?? []) delete copy[field]

    return copy
  }
  // 缓存依据只放原始数据和离散状态，不放按分钟变化的文字（还剩 N 分钟、约 HH:MM 用完），否则每分钟都会重画圆环
  const shownForKey = shownGauges.map(g => ({
    id: g.id,
    timer: g.timerMs === undefined ? null : { ttlMs: g.timerTtlMs ?? g.timerMs, expired: g.timerMs <= 0, startedAt: g.timerStartedAt },
    // The reset time goes out once it passes; the time itself is already in bars
    reset: g.reset !== undefined,
    // The run-out time turns from amber to grey (or back) without any bar changing
    paceSoon: g.paceSoon === true,
  }))
  const paceKey = (window: { percent: number; resetsAt?: string } | undefined, lengthMs: number, weekly: boolean) => {
    const at = paceWarningAt(window, lengthMs, now)
    if (at === undefined) return null
    if (!weekly) return false
    const date = new Date(at)

    return date.toDateString() === new Date(now).toDateString() ? false : date.getDay()
  }
  const shown = (id: string) => shownGauges.some(g => g.id === id)
  const gaugesKey = JSON.stringify({
    bars: { from: barsForKey(from), to: barsForKey(to) },
    gauges: shownForKey,
    isChanged: shownGauges.some(g => g.from !== g.to),
    isFirst,
    pace: {
      session: shown('s') ? paceKey(to?.session, FIVE_HOUR_MS, false) : null,
      weekly: shown('w') ? paceKey(to?.weekly, WEEK_MS, true) : null,
      fable: shown('f') ? paceKey(to?.fable, WEEK_MS, true) : null,
    },
    isWorking,
    dither,
    sweepBands,
    width,
    lang,
  })

  return {
    clawd: svgDocument(cut, height, clawdStyle + (clawdContent.includes('class="hat-fur"') ? HAT_FUR_STYLE : ''), clawdContent),
    gauges: svgDocument(width - cut, height, gaugesStyle, GAUGE_DEFS + gaugesContentInFullCoordinates),
    cut,
    gaugesKey,
    hidden: hidden.map(g => g.title),
  }
}

export function bandAlt(to: Snap | null, isWorking: boolean, lang: Lang = 'zh'): string {
  const t = T[lang]
  const pct = (v: number | undefined) => (v === undefined ? '—' : `${Math.round(v)}%`)
  const sep = lang === 'zh' ? '，' : ', '

  return (
    [
      `${t.context} ${pct(to?.contextPercent)}`,
      ...(to?.noFiveHour ? [] : [`${t.session} ${pct(to?.session?.percent)}`]),
      `${t.weekly} ${pct(to?.weekly?.percent)}`,
      ...(to?.fable ? [`${t.fable} ${pct(to.fable.percent)}`] : []),
      `${t.cache} ${pct(to?.cache?.rate)}`,
      ...(to?.cost ? [`${t.cost} ${formatCost(to.cost.usd)}`] : []),
    ].join(sep) +
    (lang === 'zh' ? '；' : '; ') +
    (isWorking ? t.working : t.resting)
  )
}
