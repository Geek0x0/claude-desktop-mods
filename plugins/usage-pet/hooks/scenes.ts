// 节日小场景的像素画：用字符网格写 sprite，转成紧凑的 SVG path。
// 1 个 sprite 像素 = 1/3 格 = 细条上的 1 个 CSS 像素。

import { HAT_PALETTE, SMALL_HATS, SMALL_SPROUT, type SpriteHat } from './hats'

/** 字符 → `#hex` 填色，或 CSS class 名（需要浅色模式配色时用 class） */
export type Palette = Record<string, string>

/** 每种颜色一个 <path>，同一行连续的像素合并成一段；`.` 是透明；调色板里没有的字符直接抛错 */
export function spritePath(rows: string[], palette: Palette): string {
  const runs = new Map<string, string>()
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const ch = row[x]!
      let w = 1
      while (row[x + w] === ch) w++
      if (ch !== '.') {
        if (!(ch in palette)) throw new Error(`spritePath: no colour for "${ch}"`)
        runs.set(ch, `${runs.get(ch) ?? ''}M${x} ${y}h${w}v1h-${w}z`)
      }
      x += w
    }
  })

  return [...runs]
    .map(([ch, d]) => {
      const paint = palette[ch]!
      return `<path ${paint.startsWith('#') ? 'fill' : 'class'}="${paint}" d="${d}"/>`
    })
    .join('')
}

// 放到 Clawd 的格坐标里：(x, y) 是 sprite 左上角，单位是 sprite 像素
export const atPx = (x: number, y: number) => `translate(${+(x / 3).toFixed(3)} ${+(y / 3).toFixed(3)}) scale(.33333)`

const BELL_ROWS = [
  '.....BB.....',
  '.....BB.....',
  '.....BB.....',
  '....GGGG....',
  '...GGGGGD...',
  '...GGGGGD...',
  '..GGGGGGGD..',
  '..GGGGGGGD..',
  '..GGGGGGGD..',
  '..GGGGGGGD..',
  '.GGGGGGGGGD.',
  '.GGGGGGGGGD.',
  'GGGGGGGGGGGD',
  'DDDDDDDDDDDD',
  '.....BB.....',
]
const NOTE_ROWS = ['..NN', '..N.', '..N.', 'NNN.', 'NN..']

// 金铃铛：握在右钳子上（身子右缘 41px，钳尖 46px），绕把手顶端小幅摆动；右边飘一个灰音符
export const BELL =
  `<g class="mood-bell" transform="${atPx(41, 11)}">` +
  `<g class="bell-swing">${spritePath(BELL_ROWS, { B: '#A9703A', G: 'bell-gold', D: 'mood-gold-dk' })}</g>` +
  `<g transform="translate(13 -3)"><g class="bell-note">${spritePath(NOTE_ROWS, { N: 'mood-note' })}</g></g></g>`

const GIFT_ROWS = [
  '...GGG..GGG...',
  '..G..GGGG..G..',
  '.....GGGG.....',
  'LLLLLLGGLLLLLL',
  'RRRRRRGGRRRRRR',
  'DDDDDDGGDDDDDD',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.RRRRRGGRRRRD.',
  '.DDDDDGGDDDDD.',
]

// 红礼盒配金丝带和蝴蝶结：举在右钳子旁，上下轻晃（最多 2 像素，不到 1 格）
export const GIFT =
  `<g class="mood-gift" transform="${atPx(45, 8)}"><g class="gift-bob">` +
  spritePath(GIFT_ROWS, { R: '#D94343', L: '#EE6A6A', D: '#A82A2A', G: 'mood-gold' }) +
  `</g></g>`

const COCOA_ROWS = [
  '..S....S...',
  '...S....S..',
  '..WW..WW...',
  '.CCCCCCCC..',
  '.RRRRRRRR..',
  '.RLRRRRRRRR',
  '.RLRRRRRR.R',
  '.RLRRRRRR.R',
  '.RRRRRRRRRR',
  '..DDDDDD...',
]

// 热可可：握在右钳子旁的红马克杯，杯口两颗棉花糖、上面两缕热气（11 × 10 个 sprite 像素，右缘 54px）
export const COCOA =
  `<g class="mood-cocoa" transform="${atPx(43, 13)}">` +
  spritePath(COCOA_ROWS, { S: 'cocoa-steam', W: 'mood-fluff', C: '#6B3A1E', R: '#D94343', L: '#EE6A6A', D: '#A82A2A' }) +
  `</g>`

// 雪人：15 × 28 个 sprite 像素，分成几层，每层都是整幅 28 行的画，叠起来就是完整的雪人
const SM_W = 15
const SM_H = 28
const smPart = (y: number, rows: string[]) => [...Array<string>(y).fill('.'.repeat(SM_W)), ...rows, ...Array<string>(SM_H - y - rows.length).fill('.'.repeat(SM_W))]
const SM_HAT = ['....HHHHHHH....', '....HHHHHHH....', '....RRRRRRR....', '..HHHHHHHHHHH..']
const SM_HEAD = ['....eeeeeee....', '...essssssse...', '...esKsssKse...', '...essssssse...', '...essssssse...', '....eeeeeee....']
const SM_MID = [
  '...eeeeeeeee...', '..essssssssse..', '..essssKsssse..', '..essssssssse..',
  '..essssKsssse..', '..essssssssse..', '..essssssssse..', '...eeeeeeeee...',
]
const SM_BASE = [
  '....eeeeeee....', '..essssssssse..', '.essssssssssse.', 'essssssssssssse', 'essssssssssssse',
  'essssssssssssse', 'essssssssssssse', '.essssssssssse.', '..essssssssse..', '....eeeeeee....',
]
const SM_PUDDLE = ['..essKsssNNse..', 'essssssKsssssse', '.eeeeeeeeeeeee.']
const SM_PALETTE: Palette = { e: 'snow-edge', s: 'snow', H: 'snow-hat', R: '#D94343', K: '#231511', N: '#E8832A' }

/** 雪人的循环长度（毫秒）：先停 3 秒，塌成一滩，再一个球一个球堆回来，最后帽子和鼻子 */
const SM_MS = 9000
// 每个部件在 [起始秒, 9) 和 [0, 3) 可见：完整的雪人从第 8 秒到下一轮的第 3 秒；--o 的静止值 1 就是减少动态时看到的画面
const smPartSvg = (rows: string[], from: number) =>
  `<g class="sm" style="--o:1;animation-name:sm${from}">${spritePath(rows, SM_PALETTE)}</g>`

// 放在 Clawd 右边、脚踩在细条下沿；右缘 75px，离右钳尖（48px）12px，离仪表（92px）17px
const SNOWMAN_X = 60
export const SNOWMAN_RIGHT = SNOWMAN_X + Math.max(...[...SM_HAT, ...SM_HEAD, ...SM_MID, ...SM_BASE, ...SM_PUDDLE].map(r => r.replace(/\.+$/, '').length))
export const SNOWMAN =
  `<g class="mood-snowman" transform="${atPx(SNOWMAN_X, 30 - SM_H)}">` +
  smPartSvg(smPart(18, SM_BASE), 4) +
  smPartSvg(smPart(10, SM_MID), 5) +
  smPartSvg(smPart(4, SM_HEAD), 6) +
  smPartSvg(smPart(0, SM_HAT), 7) +
  smPartSvg(smPart(7, ['.......NNN.....']), 8) +
  `<g class="sm" style="--o:0;animation-name:smp">${spritePath(smPart(21, [...SM_HAT, ...SM_PUDDLE]), SM_PALETTE)}</g></g>`

const pct = (ms: number) => +((ms / SM_MS) * 100).toFixed(3)
export const SNOWMAN_STYLE =
  // 同 .sleigh：根节点要按整张画布算 transform；雪片用 snow 类，浅色模式换成白底上看得见的蓝灰，边线更深，三个球才分得开
  `.mood-snowman{transform-box:view-box;transform-origin:0 0;shape-rendering:crispEdges}` +
  `.sm{opacity:var(--o,1);animation:${SM_MS}ms steps(1,end) infinite}` +
  `.snow{fill:#F2F7FB}.snow-edge{fill:#9DB3C6}.snow-hat{fill:#6A6A76}` +
  `@media (prefers-color-scheme:light){.snow{fill:#CBDBE8}.snow-edge{fill:#547089}.snow-hat{fill:#2B2B30}}` +
  [4, 5, 6, 7, 8].map(s => `@keyframes sm${s}{0%{--o:1}${pct(3000)}%{--o:0}${pct(s * 1000)}%,100%{--o:1}}`).join('') +
  `@keyframes smp{0%{--o:0}${pct(3000)}%{--o:1}${pct(4000)}%,100%{--o:0}}`

/** 帧循环：每帧一个 <g class="fr">，只有第 i 帧在 [i/n, (i+1)/n) 的时间窗里不透明；--o 的静止值就是减少动态时看到的那一帧（只有第 0 帧可见） */
export function framesSvg(frames: string[], durationMs: number): string {
  return frames
    .map((f, i) => {
      const delay = Math.round((i * durationMs) / frames.length - durationMs) % durationMs

      return `<g class="fr" style="--o:${i === 0 ? 1 : 0};animation-duration:${durationMs}ms;animation-delay:${delay}ms">${f}</g>`
    })
    .join('')
}

export const FRAMES_STYLE = (count: number): string =>
  `.fr{opacity:var(--o,1);animation:fr steps(1,end) infinite}@keyframes fr{0%{--o:1}${+(100 / count).toFixed(3)}%,100%{--o:0}}`

// 驯鹿雪橇：朝右，戴圣诞帽的 Clawd 坐在红雪橇里，身后一袋礼物，缰绳连到前面红鼻子驯鹿的挽具上。48 × 26 个 sprite 像素，脚踩在细条下沿
const SLEIGH_STATIC = [
  ...Array<string>(7).fill('.'.repeat(30)),
  '..........WW..................',
  '..........WRR.................',
  '....k......RRRR...............',
  '...KKK.....RRRRRR.............',
  '..KKKKKK..WWWWWWWWWWW.........',
  'KKKKKKKKK...OOOOOOO...........',
  'KKKKKKKKK..OOOOOOOOO..........',
  'KKKKKKKKK..OOOOOEEOOOODD......',
  'KKKKKKKKK..OOOOOEEOO......r...',
  'KKKKKKKKK..OOOOOOOOO......r...',
  'KKKKKKKKK..OOOOOOOOO.....rr...',
  '.rrrrrrrrrrrrrrrrrrrrrrrrrr...',
  '.RRRRRRRRRRRRRRRRRRRRRRRRRRR..',
  '.RRRRRRRRRRRRRRRRRRRRRRRRRRRR.',
  '..RRGGGGGGGGGGGGGGGGGGGGGRRRR.',
  '..rrrrrrrrrrrrrrrrrrrrrrrrrrr.',
  '......G..............G.......G',
  '......G..............G......GG',
  '..GGGGGGGGGGGGGGGGGGGGGGGGGG..',
]
// 驯鹿图层从第 24 列开始：前 7 列只放缰绳，驯鹿自己 17 宽
const DEER_X = 24
const REIN = 7
const pad = (row: string) => '.'.repeat(REIN) + row

// 驯鹿上半身（头、角、脖子、身子），身子底在第 19 行；第 14 行的缰绳一路连到脖子上的金挽具
const DEER_UPPER = [
  '.................',
  '.................',
  '.................',
  '.........A...A...',
  '.........A..AA...',
  '.........AA.A....',
  '..........AAA....',
  '...........A.....',
  '..........BBBBB..',
  '..........BBEBBB.',
  '..........BBBBBBN',
  '..........BBBBBBN',
  '.........BBBBBB..',
  '........BBBBBB...',
  '.......BBGGBB....',
  'CBBBBBBBBBBBB....',
  'CBBBBBBBBBBBBB...',
  '.BBBBBBBBBBBBB...',
  '.BBBBBBBBBBBBB...',
  '.bbbbbbbbbbbbb...',
].map((row, y) => (y === 14 ? 'D'.repeat(REIN + 7) + row.slice(7) : pad(row)))

// 腿：每条腿一列一列连续（换列时补上相邻格），近侧 B、远侧 b（远的先画），前后、近远之间都留空
function legRows(hindNear: number[], hindFar: number[], frontNear: number[], frontFar: number[]): string[] {
  return hindNear.map((_, r) => {
    const row = Array<string>(REIN + 17).fill('.')
    for (const [cols, ch] of [[hindFar, 'b'], [frontFar, 'b'], [hindNear, 'B'], [frontNear, 'B']] as const) {
      const from = Math.min(cols[Math.max(r - 1, 0)]!, cols[r]!)
      for (let c = from; c <= Math.max(cols[Math.max(r - 1, 0)]!, cols[r]!); c++) row[REIN + c] = ch
    }

    return row.join('')
  })
}

// 4 帧奔跑：伸展着地 → 收腿腾空（上抬 1 像素）→ 蜷在身下腾空 → 前腿前伸落地；只有腿和上下 1 像素在变
const DEER_FRAMES = [
  [...DEER_UPPER, ...legRows([3, 2, 2, 1, 1, 0], [6, 5, 5, 4, 4, 3], [11, 12, 12, 13, 14, 15], [8, 8, 9, 10, 11, 12])],
  [...DEER_UPPER.slice(1), ...legRows([1, 2, 2, 3, 3, 3], [5, 5, 5, 6, 6, 6], [12, 12, 11, 11, 11, 11], [8, 8, 8, 9, 9, 9])],
  [...DEER_UPPER.slice(1), ...legRows([1, 2, 2, 3], [5, 5, 5, 6], [12, 12, 11, 11], [8, 8, 8, 9])],
  [...DEER_UPPER, ...legRows([3, 3, 3, 2, 2, 2], [6, 6, 6, 5, 5, 5], [11, 12, 13, 14, 15, 16], [8, 9, 10, 11, 12, 13])],
]

const extent = (rows: string[]) => Math.max(...rows.map(r => r.search(/\.*$/)))

/** 雪橇最宽的一处（sprite 像素）：带工具图标时必须在 48 以内 */
export const SLEIGH_WIDTH = Math.max(extent(SLEIGH_STATIC), DEER_X + Math.max(...DEER_FRAMES.map(extent)))

const SLEIGH_PALETTE: Palette = {
  O: '#D97757', E: '#231511', R: '#D94343', r: '#A82A2A', G: 'sleigh-gold', K: 'sleigh-sack', k: '#7A5230', W: 'sleigh-white', D: 'sleigh-rein',
}
const DEER_PALETTE: Palette = { B: 'deer', b: 'deer-dk', A: 'deer-antler', C: 'sleigh-white', N: '#E5484D', E: '#231511', G: 'sleigh-gold', D: 'sleigh-rein' }

// 放在 .pace 里替代 Clawd 的身子；左缘贴 x=0（镜像绕 x=24px，48 宽的雪橇镜像后仍在原地），底边落在细条下沿
export const SLEIGH =
  `<g class="scene sleigh" transform="${atPx(0, 4)}">` +
  spritePath(SLEIGH_STATIC, SLEIGH_PALETTE) +
  `<g transform="translate(${DEER_X} 0)">${framesSvg(DEER_FRAMES.map(f => spritePath(f, DEER_PALETTE)), 600)}</g></g>`

export const SCENE_STYLE =
  // .clawd * 把 transform-box 设成 fill-box：根节点的 transform 要按整张画布算，不然原点会落到内容框上
  `.sleigh{transform-box:view-box;transform-origin:0 0}.sleigh,.sleigh *{shape-rendering:crispEdges}` +
  `.sleigh-gold{fill:#F2C14E}.sleigh-sack{fill:#B98A55}.sleigh-rein{fill:#D9B27A}.sleigh-white{fill:#F4F2EC}.deer{fill:#A9743F}.deer-dk{fill:#7A5230}.deer-antler{fill:#E8CF9A}` +
  `@media (prefers-color-scheme:light){.sleigh-gold{fill:#B07A1E}.sleigh-sack{fill:#8A6638}.sleigh-rein{fill:#7A5230}.sleigh-white{fill:#514E47}.deer{fill:#7A4E26}.deer-dk{fill:#5A3818}.deer-antler{fill:#8A6A3A}}`

// Clawd 场景共用的配色
export const SMALL_PALETTE: Palette = { O: '#D97757', H: '#E99B80', D: '#BC6448', E: '#231511', W: '#F6E7DC', L: '#B9644A', F: '#A8553C' }

// ───────── 3/4 大小的发呆 Clawd（大多数场景里的 Clawd）：和细条里发呆时同一个样子（宽扁身子、同一顶帽子和领结） ─────────
// 身子 36 × 20 个 sprite 像素、不带钳子：头顶有帽子时从第 5 行起（小芽第 3 行），露在帽子外的两列是绒球
export type SmallHead = 'bare' | 'sprout' | 'cap' | 'nightcap' | 'santa' | 'beanie' | SpriteHat
const SI_PALETTE: Palette = {
  ...SMALL_PALETTE, d: '#C96B4D', R: '#E5484D', r: '#B83238', U: 'hat-fur', N: '#2E9E7E', M: '#3DB08F', I: '#8FD9C2', J: '#5FB79C',
  a: '#5B7BC8', b: '#4766B2', c: '#354F91', i: '#C9D6F5', j: '#A9BCE8', y: '#F2C14E',
  s: '#E86A6A', t: '#D94343', w: '#F4F2EC', x: '#D8D4CA',
  p: '#6C97EE', P: '#3E6FD8', m: '#8FB0F2', n: '#3260C4', z: '#234A9C', e: '#2B57B3',
}
/** 一只钳子（5 宽 4 高） */
export const SI_CLAW = ['HHHHH', 'OOOOO', 'ddddd', 'DDDDD']
/** 一只单独的钳子，(x, y) 是左上角；attrs 给要自己动的那只外面包一层 */
const clawAt = (x: number, y: number, attrs = '') => {
  const claw = `<g transform="translate(${x} ${y})">${spritePath(SI_CLAW, SI_PALETTE)}</g>`

  return attrs ? `<g ${attrs}>${claw}</g>` : claw
}
/** 眼睛的顶行：头顶没有东西时高两行 */
const eyeRow = (head: SmallHead) => (head === 'bare' ? 5 : 7)
// 笑眼 "^"（5 × 4）
const SI_HAPPY = ['..E..', '.EEE.', 'EE.EE', 'E...E']

type Face = 'open' | 'kite' | 'happy'

/** 身子（不带钳子）。part 只给彩虹用：上半身（第 0–15 行，连帽子）和腿（第 16–19 行，画在原地高 16 行处）分开动。
 *  tall 只给杂耍用（不和 part 同用）：眼睛上下各多一行身子，共 22 行；帽子（连垂下的尖和绒球）不变 */
export function smallIdleClawd(head: SmallHead, tie: boolean, face: Face = 'open', part?: 'upper' | 'legs', tall = false): string {
  const add = tall ? 1 : 0
  const g = Array.from({ length: 20 + 2 * add }, () => Array<string>(36).fill('.'))
  const f = (x: number, y: number, w: number, h: number, c: string) => g.slice(y, y + h).forEach(row => row.fill(c, x, x + w))
  const bare = head === 'bare'
  const top = bare ? 0 : head === 'sprout' ? 3 : 5
  const eye = eyeRow(head) + add
  // 眼睛以下的部分整体下移两行
  const low = 2 * add
  f(5, top, 26, 14 + low - top, 'O')
  // 帽子只到第 5 行以上时露出头顶的高光和圆角
  const open = top < 5 ? 1 : 0
  if (open) {
    f(5, top, 1, 1, '.')
    f(30, top, 1, 1, '.')
    f(6, top, 24, 1, 'H')
  }
  f(30, top + open, 1, 14 + low - top - open, 'd')
  f(5, 13 + low, 26, 1, 'd')
  f(5, 14 + low, 26, 2, 'D')
  for (const x of [7, 11, 23, 27]) {
    f(x, 16 + low, 2, 2, 'L')
    f(x, 18 + low, 2, 2, 'F')
  }
  for (const x of [9, 24]) {
    if (face === 'happy') SI_HAPPY.forEach((row, dy) => [...row].forEach((c, dx) => c === 'E' && f(x - 1 + dx, eye + dy, 1, 1, 'E')))
    else {
      f(x, eye, 3, 4, 'E')
      // 看风筝时高光换到右上角：他抬头看着右边
      const glint = face === 'kite' ? 1 : 0
      f(x + glint, eye, 2, 1, 'W')
      f(x + 2 * glint, eye + 1, 1, 1, 'W')
    }
  }
  if (tie) {
    const y = (bare ? 10 : 11) + low
    f(14, y, 2, 3, 'R')
    f(16, y + 1, 1, 1, 'R')
    f(17, y + 1, 2, 1, 'r')
    f(19, y + 1, 1, 1, 'R')
    f(20, y, 2, 3, 'R')
  }
  if (head === 'beanie') {
    f(16, 0, 4, 2, 'U')
    f(11, 1, 5, 1, 'M')
    f(20, 1, 5, 1, 'N')
    f(7, 2, 22, 1, 'N')
    f(5, 3, 26, 1, 'N')
    f(7, 3, 4, 1, 'M')
    f(4, 4, 28, 2, 'I')
    for (let x = 6; x < 31; x += 4) f(x, 4, 1, 2, 'J')
  } else if (head === 'cap') {
    f(16, 0, 4, 1, 'e')
    f(11, 1, 14, 1, 'p')
    f(7, 2, 22, 1, 'P')
    f(6, 3, 24, 1, 'P')
    f(9, 2, 4, 1, 'm')
    f(5, 4, 26, 2, 'n')
    f(24, 4, 12, 2, 'z')
  } else if (head === 'nightcap') {
    f(12, 0, 13, 1, 'a')
    f(8, 1, 21, 1, 'b')
    f(6, 2, 25, 1, 'b')
    f(5, 3, 28, 1, 'b')
    f(31, 3, 3, 3, 'c')
    f(32, 6, 3, 3, 'U')
    f(11, 1, 2, 2, 'y')
    f(18, 2, 1, 1, 'y')
    f(24, 1, 2, 2, 'y')
    f(4, 4, 28, 1, 'i')
    f(4, 5, 28, 1, 'j')
  } else if (head === 'santa') {
    f(14, 0, 11, 1, 's')
    f(9, 1, 19, 1, 't')
    f(7, 2, 24, 1, 't')
    f(5, 3, 28, 1, 't')
    f(31, 3, 3, 3, 'r')
    f(32, 6, 3, 3, 'U')
    f(4, 4, 28, 1, 'w')
    f(4, 5, 28, 1, 'x')
  }

  const rows = g.map(row => row.join(''))
  if (part === 'legs') return spritePath(rows.slice(16), SI_PALETTE)
  const body = spritePath(part === 'upper' ? rows.slice(0, 16) : rows, SI_PALETTE)
  if (head === 'sprout') return `${body}<g transform="translate(12 0)">${spritePath(SMALL_SPROUT, HAT_PALETTE)}</g>`

  // the sprite hats have their own palette and paint over rows 0-5
  return head in SMALL_HATS ? body + spritePath(SMALL_HATS[head as SpriteHat], HAT_PALETTE) : body
}

/** 身子放在 (x, y)：场景里的 Clawd 只有身子这一块每次现画（帽子和领结不同） */
const bodyAt = (x: number, y: number, head: SmallHead, tie: boolean, face?: Face, tall?: boolean) =>
  `<g transform="translate(${x} ${y})">${smallIdleClawd(head, tie, face, undefined, tall)}</g>`

// ───────── 杂耍：两个以上子代理时，3/4 大小的发呆 Clawd 在头顶上方抛三个球 ─────────
// 48 宽、从 y=0 起：Clawd 在正中（身子 x 11–36、y 8–29，比别的场景高 2 行，不显得扁），两只钳子举着随抛接上下。
// 一个循环 1.2 秒：三个球在两只钳子间交替抛接，每 0.2 秒有一次抛出，每只钳子每 0.4 秒抛一次。
// 球走整像素、每 25 毫秒一步：高弧去、低弧回。低弧要擦到帽子和头顶（到不了眼睛），两条弧上的球才不会叠在一起
const JG_MS = 1200
const JG_STEPS = 48
const JG_X = 4 // 左手处球的左缘；右手处是它关于 x=24 的镜像
const JG_Y = 11 // 钳子处球的顶边
const JG_HAND = 35 // 两手之间球走的水平距离
const JG_RISE = [11, 5] as const // 去程、回程的弧顶比钳子高多少；去程球顶到 y=0
const JG_START = 100 // 循环开始时第 0 个球已经飞出的毫秒数：开场就是三个球分散在弧上
const JG_BALL = ['.BBB.', 'BHHBB', 'BHBBB', 'BBBBB', '.BBB.']
const JG_BALLS: Palette[] = [{ B: '#E5484D', H: '#FF9A9E' }, { B: '#3B8EEA', H: '#9ACBFF' }, { B: 'jg-y', H: 'jg-yh' }]
const jgLocal = (k: number) => (JG_START - (k * JG_MS) / 3 + JG_MS) % JG_MS
/** 球在循环里 ms 处相对左手位置的偏移：前半程左 → 右，后半程右 → 左 */
const jgAt = (ms: number): [number, number] => {
  const out = ms < JG_MS / 2
  const f = (ms % (JG_MS / 2)) / (JG_MS / 2)

  return [Math.round((out ? f : 1 - f) * JG_HAND), 0 - Math.round(JG_RISE[out ? 0 : 1] * 4 * f * (1 - f))]
}

export const JUGGLE = (head: SmallHead, tie: boolean): string =>
  `<g class="scene juggle" transform="${atPx(0, 0)}">` +
  bodyAt(6, 8, head, tie, 'open', true) +
  // 左钳在循环开始前 0.1 秒抛过，右钳在开始后 0.1 秒抛
  [6, 37].map((x, i) => clawAt(x, 17, `class="jc" style="--ty:0;animation-delay:-${i ? JG_MS / 3 - JG_START : JG_START}ms"`)).join('') +
  JG_BALLS.map((pal, k) => {
    const [tx, ty] = jgAt(jgLocal(k))

    // 延时停在这一步的正中，取整不会落到上一步
    return (
      `<g class="jb" style="--tx:${tx};--ty:${ty};animation-delay:-${jgLocal(k) + JG_MS / JG_STEPS / 2}ms">` +
      `<g transform="translate(${JG_X} ${JG_Y})">${spritePath(JG_BALL, pal)}</g></g>`
    )
  }).join('') +
  `</g>`

export const JUGGLE_STYLE =
  `.clawd .juggle{transform-box:view-box;transform-origin:0 0}.juggle,.juggle *{shape-rendering:crispEdges}` +
  `.jg-y{fill:#F2C14E}.jg-yh{fill:#FFE59A}@media (prefers-color-scheme:light){.jg-y{fill:#C98A0A}.jg-yh{fill:#F0C45A}}` +
  `.jb,.jc{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px))}` +
  `.jb{animation:jb ${JG_MS}ms steps(1,end) infinite}` +
  `.jc{animation:jcy ${JG_MS / 3}ms ease-in-out infinite}` +
  `@keyframes jb{` +
  Array.from({ length: JG_STEPS + 1 }, (_, i) => {
    const [tx, ty] = jgAt(((i % JG_STEPS) * JG_MS) / JG_STEPS)

    return `${+((i * 100) / JG_STEPS).toFixed(3)}%{--tx:${tx};--ty:${ty}}`
  }).join('') +
  `}` +
  `@keyframes jcy{0%,100%{--ty:-1}50%{--ty:2}}`

// ───────── 滑雪板：冬天偶数日干活时，Clawd 在雪坡上滑 ─────────
// 48 宽的场景：他往右滑（板头在右，雪沫在左），整张画布被 .pace 绕 x=24 镜像时坡也跟着翻，所以坡画在场景里：向前下坡一级一级降 1 像素。
// 从后往前：经过的松树和雪花（裁在场景内，进出画面不会突然出现）、雪坡（挡住雪花下落到底再回到顶上的那一下）、Clawd、雪沫、板（雪沫从板后面扬起，不盖在板上）。
// 跳跃一个循环 2 秒，松树和雪花 4 秒，都按整像素走；静止（减少动态）时他站在板上，松树在右边，没有雪沫
const SB_MS = 2000
const SB_Y = 5 // Clawd 身子的顶行：脚底在 y=25，踩着板的上沿
const SB_JUMP = 3 // 板离开雪面的高度
const SB_CROUCH = 2 // 腾空时缩腿：身子只升 1 像素；缩进去的腿被板挡住
const SB_TREE_MS = 2 * SB_MS
const SB_TREE_REST = 39
const SB_TREE_W = 9
const SB_FALL = 32 // 雪花每轮从 y=-2 落 32 像素、向左漂一半
const SB_PAINT: Palette = {
  R: 'sb-red', r: 'sb-red2', S: 'sb-snow', N: 'sb-snow2', k: 'sb-speck', f: 'sb-flake',
  Y: 'sb-gold', B: 'sb-lens', b: 'sb-lens2', g: 'sb-glint',
  G: 'sb-pine', w: 'sb-frost', K: 'sb-trunk',
}
// 推到毛线帽帽顶上的滑雪镜（20 × 3）；帽子本身是身子的一部分，别的帽子不加镜子
const SB_GOGGLES = [
  '.YYYYYYYYYYYYYYYYYY.',
  'YBggggBBBBBBBBBBBBBY',
  'YbbbbbbbbbbbbbbbbbbY',
]
const SB_TREE = [
  '....G....',
  '...GGG...',
  '...wGG...',
  '..GGGGG..',
  '..wwGGG..',
  '...GGG...',
  '..GGGGG..',
  '.wwGGGGG.',
  '.GGGGGGG.',
  '..wGGGG..',
  '.GGGGGGG.',
  'GGGGGGGGG',
  '...KKK...',
]
const SB_SLOPE = (x: number) => (x < 16 ? 25 : x < 32 ? 26 : 27)
const snowCell = (x: number, y: number) => (y < SB_SLOPE(x) ? '.' : y === SB_SLOPE(x) ? 'S' : (x * 3 + y * 5) % 17 === 0 ? 'k' : 'N')
// 板：第 25 行红色上沿、第 26 行深红下沿，两头各翘起 1 像素
const boardCell = (x: number, y: number) =>
  y === 24 ? (x === 3 || x === 4 || x === 43 || x === 44 ? 'R' : '.') : y === 25 ? (x >= 4 && x < 44 ? 'R' : '.') : x >= 5 && x < 43 ? 'r' : '.'
/** 48 列的逐格画：第 y0 到 y1-1 行 */
const cellRows = (cell: (x: number, y: number) => string, y0: number, y1: number) =>
  Array.from({ length: y1 - y0 }, (_, i) => Array.from({ length: 48 }, (_, x) => cell(x, y0 + i)).join(''))
/** 身后经过的东西（松树、小岛）：按整像素从画面右外走到左外。延时停在静止位置 rest 那一步的正中 */
const passDelay = (rest: number, width: number, ms: number) => +(((48 - rest + 0.5) * ms) / (48 + width)).toFixed(1)
const passKeyframes = (name: string, width: number) => `@keyframes ${name}{0%{--tx:48}100%{--tx:-${width}}}`
// 雪花：[起点 x, 静止时已落下的步数, 边长]
const SB_FLAKES: [number, number, number][] = [[11, 2, 2], [44, 7, 1], [9, 12, 2], [52, 18, 1], [12, 23, 1], [48, 28, 2]]
// 雪沫：[x, y, 宽]，从板尾甩向左上；循环里错开
const SB_SPRAY: [number, number, number][] = [[5, 23, 2], [3, 24, 1], [7, 22, 1], [4, 22, 1]]
// 松树树根跟着雪坡走：树走到第几步时（x = 48 - 步数）树干中心落到高一级的坡上
const sbTreeStep = (x: number) => +(((48 - x) / (48 + SB_TREE_W)) * 100).toFixed(3)

const SB_BACK =
  `<g class="scene snowboard" transform="${atPx(0, 0)}">` +
  `<clipPath id="sb-clip"><rect width="48" height="30"/></clipPath><g clip-path="url(#sb-clip)">` +
  `<g class="sbt" style="--tx:${SB_TREE_REST}"><g transform="translate(0 14)">${spritePath(SB_TREE, SB_PAINT)}</g></g>` +
  SB_FLAKES.map(([x, step, size]) =>
    // 延时停在这一步的正中，取整不会落到上一步
    `<g class="sbf" style="--tx:-${Math.floor(step / 2)};--ty:${step};animation-delay:-${((step + 0.5) * SB_TREE_MS) / SB_FALL}ms">` +
    `<g transform="translate(${x} -2)">${spritePath(Array<string>(size).fill('f'.repeat(size)), SB_PAINT)}</g></g>`,
  ).join('') +
  `</g>` +
  `<g transform="translate(0 25)">${spritePath(cellRows(snowCell, 25, 30), SB_PAINT)}</g>`
const SB_FRONT =
  SB_SPRAY.map(([x, y, w], i) =>
    `<g class="sbs" style="animation-delay:-${(i * SB_MS) / 4 + 100}ms"><g transform="translate(${x} ${y})">${spritePath([('S').repeat(w)], SB_PAINT)}</g></g>`,
  ).join('') +
  `<g class="sbj"><g transform="translate(0 24)">${spritePath(cellRows(boardCell, 24, 27), SB_PAINT)}</g></g>` +
  `</g>`

export const SNOWBOARD = (head: SmallHead, tie: boolean): string =>
  SB_BACK +
  `<g class="sbb">${bodyAt(6, SB_Y, head, tie)}` +
  (head === 'beanie' ? `<g transform="translate(14 ${SB_Y + 1})">${spritePath(SB_GOGGLES, SB_PAINT)}</g>` : '') +
  // 两只钳子张开保持平衡，一高一低，轮流上下 1 像素
  [[6, SB_Y + 8], [37, SB_Y + 11]].map(([x, y], i) => clawAt(x!, y!, `class="sbc" style="animation-delay:-${(i * SB_MS) / 4}ms"`)).join('') +
  `</g>` +
  SB_FRONT

// 上升减速、下落加速；起点是站在板上
const sbHop = (name: string, up: number) =>
  `@keyframes ${name}{0%,100%{--ty:0}40%{--ty:0;animation-timing-function:cubic-bezier(.3,.7,.5,1)}57%{--ty:-${up};animation-timing-function:cubic-bezier(.5,0,.7,.3)}75%{--ty:0}}`

export const SNOWBOARD_STYLE =
  `.clawd .snowboard{transform-box:view-box;transform-origin:0 0}.snowboard,.snowboard *{shape-rendering:crispEdges}` +
  `.sb-red{fill:#E5484D}.sb-red2{fill:#A8282E}.sb-snow{fill:#FFFFFF}.sb-snow2{fill:#E3F0FA}.sb-speck{fill:#B9D6EC}.sb-flake{fill:#EAF5FF}` +
  `.sb-gold{fill:#F2C14E}.sb-lens{fill:#58B0F0}.sb-lens2{fill:#2F6FD8}.sb-glint{fill:#DDF1FF}` +
  `.sb-pine{fill:#2F7D5B}.sb-frost{fill:#F4FAFF}.sb-trunk{fill:#8A5A33}` +
  `@media (prefers-color-scheme:light){.sb-red{fill:#D23B40}.sb-red2{fill:#8E2025}.sb-snow{fill:#79AED8}.sb-snow2{fill:#B5D3EC}.sb-speck{fill:#6A9CCB}.sb-flake{fill:#6FA3CF}` +
  `.sb-gold{fill:#B07A1E}.sb-lens{fill:#3C8FD0}.sb-lens2{fill:#2458AE}.sb-glint{fill:#A9D4F5}` +
  `.sb-pine{fill:#24664A}.sb-frost{fill:#8FBADF}.sb-trunk{fill:#6B4326}}` +
  `.sbj,.sbb,.sbc,.sbs,.sbt,.sbf{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px))}` +
  `.sbj{animation:sbj ${SB_MS}ms infinite}.sbb{animation:sbb ${SB_MS}ms infinite}.sbc{animation:sbc ${SB_MS / 2}ms ease-in-out infinite}` +
  `.sbs{--o:0;opacity:var(--o);animation:sbs ${SB_MS / 2}ms ease-out infinite}` +
  // 松树的静止位置在循环里第 9 步，延时停在这一步正中
  `.sbt{animation:sbtx ${SB_TREE_MS}ms steps(${48 + SB_TREE_W},end) infinite,sbty ${SB_TREE_MS}ms steps(1,end) infinite;` +
  `animation-delay:-${passDelay(SB_TREE_REST, SB_TREE_W, SB_TREE_MS)}ms}` +
  `.sbf{animation-name:sbfx,sbfy;animation-duration:${SB_TREE_MS}ms;animation-timing-function:steps(${SB_FALL / 2},end),steps(${SB_FALL},end);animation-iteration-count:infinite}` +
  sbHop('sbj', SB_JUMP) +
  sbHop('sbb', SB_JUMP - SB_CROUCH) +
  `@keyframes sbc{0%,100%{--ty:0}50%{--ty:-1}}` +
  `@keyframes sbs{0%{--o:0;--tx:0;--ty:0}10%{--o:1}70%,100%{--o:0;--tx:-3;--ty:-3}}` +
  passKeyframes('sbtx', SB_TREE_W) +
  `@keyframes sbty{0%{--ty:0}${sbTreeStep(27)}%{--ty:-1}${sbTreeStep(11)}%,100%{--ty:-2}}` +
  `@keyframes sbfx{0%{--tx:0}100%{--tx:-${SB_FALL / 2}}}@keyframes sbfy{0%{--ty:0}100%{--ty:${SB_FALL}}}`

// ───────── 冲浪：夏天（非节日）干活时，Clawd 戴墨镜踩着冲浪板 ─────────
// 48 宽的场景，整张画布被 .pace 绕 x=24 镜像时浪也跟着翻：和他一样高的浪头在身后左侧（x 0–18），板头在右。
// 从后往前：经过的棕榈树小岛（裁在场景内，进出画面不会突然出现）、浪和浪花卷、水、Clawd、板尾的水花、板。
// 浪、水、人、板在同一组里每秒上下 1 像素，所以脚不离板、板不离水；小岛不动，停在水线上。
// 静止（减少动态）和每个循环的开头是同一幅：浪在低处，小岛在右边
const SF_MS = 2000
const SF_Y = 4 // Clawd 身子的顶行：脚底在 y=23，踩着板的上沿
const SF_ISLE_MS = 3 * SF_MS
const SF_ISLE_REST = 39
const SF_ISLE_W = 9
const SF_PAINT: Palette = {
  B: 'sf-deep', b: 'sf-lite', w: 'sf-foam', Y: 'sf-y', R: 'sf-red', S: 'sf-sand', G: 'sf-leaf', T: 'sf-trunk', K: 'sf-lens', g: 'sf-glint',
}
const SF_PALM = [
  '..GG.GG..',
  '.GGGGGGG.',
  'GG.GTG.GG',
  'G..GT...G',
  '....T....',
  '...TT....',
  '...T.....',
  '...T.....',
  '..TT.....',
  '..T......',
  '.SSSSSS..',
  'SSSSSSSSS',
  'SSSSSSSSS', // 水涨起 1 像素时，上面还露着一行沙
]
// 浪头顶上往前卷的白沫
const SF_LIP = ['..www....', 'wwwwwww..', 'wwwwwwwww', '.....wwww', '.......ww', '........w']
// 墨镜（24 宽）：一道横梁、两片镜片盖住眼睛；高度跟着眼睛走
const SF_SHADES = [
  'K'.repeat(24),
  '..KggKKKK......KggKKKK..',
  '..KKKKKKK......KKKKKKK..',
  '..KKKKKKK......KKKKKKK..',
  '...KKKKK........KKKKK...',
]
// 浪：从板下的水面升到 x=0 的浪尖，顶上是白沫，里面是顺着浪面的浅色水纹
const waveTop = (x: number) => Math.round(26 - 22 * ((19 - x) / 19) ** 1.9)
const waveCell = (x: number, y: number) => {
  const top = waveTop(x)
  if (x >= 19 || y < top) return '.'
  if (y === top || (y === top + 1 && x < 7)) return 'w'

  return (y - top) % 5 === 3 && x < 14 ? 'b' : 'B'
}
// 水：第 26 行起，右下角削成台阶；多画一行到 30，涨起时底下不露空
const waterCell = (x: number, y: number) => ((y >= 29 && x > 44) || (y === 28 && x > 46) ? '.' : 'B')
// 水纹：两行浅蓝短条，周期 12，整组每轮向左走一个周期
const SF_STREAKS = [[27, 0], [29, 6]].map(([y, off]) =>
  `<g transform="translate(0 ${y})">${spritePath([Array.from({ length: 60 }, (_, x) => ((x + off!) % 12 < 4 ? 'b' : '.')).join('')], SF_PAINT)}</g>`,
).join('')
// 板：第 24、25 行，下面一行带红条，板头翘起两级
const surfCell = (x: number, y: number) => {
  if (y === 22) return x === 44 || x === 45 ? 'Y' : '.'
  if (y === 23) return x >= 41 && x < 44 ? 'Y' : '.'
  if (x < 5 || x >= 42) return '.'

  return y === 25 && x < 7 ? '.' : y === 25 && x >= 16 && x < 33 ? 'R' : 'Y'
}
// 板尾水花的两幅
const SF_SPRAY = [
  ['.w...', '...w.', 'w.ww.', '.wwww'],
  ['..w..', 'w..w.', '.ww.w', 'wwwww'],
]

const SF_BACK =
  `<g class="scene surf" transform="${atPx(0, 0)}">` +
  `<clipPath id="sf-clip"><rect width="48" height="30"/></clipPath><g clip-path="url(#sf-clip)">` +
  `<g class="sfi" style="--tx:${SF_ISLE_REST}"><g transform="translate(0 14)">${spritePath(SF_PALM, SF_PAINT)}</g></g>` +
  `<g class="sfb">` +
  spritePath(Array.from({ length: 30 }, (_, y) => Array.from({ length: 19 }, (_, x) => waveCell(x, y)).join('')), SF_PAINT) +
  `<g class="sfl"><g transform="translate(0 3)">${spritePath(SF_LIP, SF_PAINT)}</g></g>` +
  `<g transform="translate(0 26)">${spritePath(cellRows(waterCell, 26, 31), SF_PAINT)}</g>` +
  `<clipPath id="sf-water"><rect width="45" height="31"/></clipPath><g clip-path="url(#sf-water)"><g class="sfw">${SF_STREAKS}</g></g>`
const SF_FRONT =
  SF_SPRAY.map((rows, i) => `<g class="sfs sfs${i}" style="--o:${1 - i}"><g transform="translate(0 22)">${spritePath(rows, SF_PAINT)}</g></g>`).join('') +
  `<g transform="translate(0 22)">${spritePath(cellRows(surfCell, 22, 26), SF_PAINT)}</g>` +
  `</g></g></g>`

export const SURF = (head: SmallHead, tie: boolean): string =>
  SF_BACK +
  bodyAt(7, SF_Y, head, tie) +
  `<g transform="translate(13 ${SF_Y + eyeRow(head) - 1})">${spritePath(SF_SHADES, SF_PAINT)}</g>` +
  // 两只钳子张开保持平衡：静止时右边高一点，一只往上时另一只往下
  clawAt(7, SF_Y + 9, 'class="sfc"') +
  clawAt(38, SF_Y + 8, 'class="sfd"') +
  SF_FRONT

export const SURF_STYLE =
  `.clawd .surf{transform-box:view-box;transform-origin:0 0}.surf,.surf *{shape-rendering:crispEdges}` +
  `.sf-deep{fill:#2F6FD8}.sf-lite{fill:#58AEEF}.sf-foam{fill:#F4FAFF}.sf-y{fill:#F2C14E}.sf-red{fill:#E5484D}` +
  `.sf-sand{fill:#E9D8A6}.sf-leaf{fill:#3E9B5F}.sf-trunk{fill:#A8692F}.sf-lens{fill:#141414}.sf-glint{fill:#F6E7DC}` +
  `@media (prefers-color-scheme:light){.sf-deep{fill:#1F58B8}.sf-lite{fill:#3C96DE}.sf-foam{fill:#8CC4F0}.sf-y{fill:#C98A0A}.sf-red{fill:#C4363B}` +
  `.sf-sand{fill:#C9A24A}.sf-leaf{fill:#2F7D4A}.sf-trunk{fill:#7A4A1E}.sf-lens{fill:#141414}.sf-glint{fill:#F6E7DC}}` +
  `.sfi,.sfb,.sfl,.sfw,.sfc,.sfd{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px))}` +
  `.sfi{animation:sfi ${SF_ISLE_MS}ms steps(${48 + SF_ISLE_W},end) infinite;animation-delay:-${passDelay(SF_ISLE_REST, SF_ISLE_W, SF_ISLE_MS)}ms}` +
  `.sfb{animation:sfb ${SF_MS / 2}ms steps(1,end) infinite}.sfl{animation:sfl ${SF_MS / 2}ms steps(1,end) -${SF_MS / 8}ms infinite}` +
  `.sfw{animation:sfw ${SF_MS}ms steps(12,end) infinite}` +
  `.sfc{animation:sfc ${SF_MS / 2}ms steps(2,end) infinite}.sfd{animation:sfd ${SF_MS / 2}ms steps(2,end) infinite}` +
  `.sfs{opacity:var(--o,1);animation-duration:${SF_MS / 4}ms;animation-timing-function:steps(1,end);animation-iteration-count:infinite}` +
  `.sfs0{animation-name:sfs0}.sfs1{animation-name:sfs1}` +
  passKeyframes('sfi', SF_ISLE_W) +
  `@keyframes sfb{0%,100%{--ty:0}50%{--ty:-1}}` +
  `@keyframes sfl{0%,100%{--tx:0}50%{--tx:1}}` +
  `@keyframes sfw{0%{--tx:0}100%{--tx:-12}}` +
  `@keyframes sfc{0%,100%{--ty:0}50%{--ty:-2}}@keyframes sfd{0%,100%{--ty:0}50%{--ty:2}}` +
  `@keyframes sfs0{0%,100%{--o:1}50%{--o:0}}@keyframes sfs1{0%,100%{--o:0}50%{--o:1}}`

// ───────── 彩虹：主对话的测试在失败之后通过时，Clawd 在彩虹前庆祝 ─────────
// 48 宽、从 y=0 起：五道 2 像素宽的色带，顶部是半椭圆（宽 24、高 20），往下是竖直的两条腿，每只脚踩一朵云。
// Clawd（身子 x 11–36，钳子到 x 6 和 41）在彩虹前面，头顶 y=10 正好在内圈下面；他只往下蹲 1 像素（腿不动），不盖住头顶的色带。
// 彩虹一开始就是完整的，只有 Clawd 和几颗星星在动
const RB_KEYS = 'ROYGB'
const RB_PALETTE: Palette = { R: 'rb-r', O: 'rb-o', Y: 'rb-y', G: 'rb-g', B: 'rb-b', C: 'rb-c', c: 'rb-c2', S: 'rb-y' }
/** 像素 (x, y) 在第 k 道椭圆（每道往里收 2 像素）里吗 */
const rbIn = (k: number, x: number, y: number) => {
  const dx = Math.abs(x + 0.5 - 24)
  const rx = 24 - 2 * k
  if (y + 0.5 >= 20) return y < 27 && dx < rx

  return (dx / rx) ** 2 + ((y + 0.5 - 20) / (20 - 2 * k)) ** 2 < 1
}
const RB_ARCH = Array.from({ length: 27 }, (_, y) =>
  Array.from({ length: 48 }, (_, x) => {
    const k = [0, 1, 2, 3, 4].find(k => rbIn(k, x, y) && !rbIn(k + 1, x, y))

    return k === undefined ? '.' : RB_KEYS[k]!
  }).join(''),
)
const RB_CLOUD = ['....CCC....', '..CCCCCCCC.', '.CCCCCCCCCC', 'CCCCCCCCCCC', '.ccccccccc.']
const RB_SPARKS: [number, number, string[], number][] = [
  [1, 1, ['.S.', 'SSS', '.S.'], 0],
  [44, 1, ['.S.', 'SSS', '.S.'], 300],
  [1, 6, ['S'], 600],
  [46, 6, ['S'], 150],
]

const RB_BACK =
  `<g class="scene rainbow" transform="${atPx(0, 0)}">` +
  spritePath(RB_ARCH, RB_PALETTE) +
  `<g transform="translate(0 25)">${spritePath(RB_CLOUD, RB_PALETTE)}</g>` +
  `<g transform="translate(37 25)">${spritePath(RB_CLOUD.map(r => [...r].reverse().join('')), RB_PALETTE)}</g>`
const RB_FRONT =
  RB_SPARKS.map(([x, y, rows, d]) => `<g class="rbs" style="animation-delay:-${d}ms"><g transform="translate(${x} ${y})">${spritePath(rows, RB_PALETTE)}</g></g>`).join('') +
  `</g>`

export const RAINBOW = (head: SmallHead, tie: boolean): string =>
  RB_BACK +
  // 腿（最后 4 行）站着不动
  `<g transform="translate(6 26)">${smallIdleClawd(head, tie, 'happy', 'legs')}</g>` +
  `<g class="rbh"><g transform="translate(6 10)">${smallIdleClawd(head, tie, 'happy', 'upper')}</g>` +
  [6, 37].map((x, i) => clawAt(x, 11, `class="rbc" style="animation-delay:-${i * 150}ms"`)).join('') +
  `</g>` +
  RB_FRONT

export const RAINBOW_STYLE =
  `.clawd .rainbow{transform-box:view-box;transform-origin:0 0}.rainbow,.rainbow *{shape-rendering:crispEdges}` +
  `.rb-r{fill:#E5484D}.rb-o{fill:#F28C28}.rb-y{fill:#F2C14E}.rb-g{fill:#3DBE7A}.rb-b{fill:#3B8EEA}.rb-c{fill:#F4F2EC}.rb-c2{fill:#C9D3DD}` +
  `@media (prefers-color-scheme:light){.rb-o{fill:#E0720F}.rb-y{fill:#C98A0A}.rb-g{fill:#2E9E62}.rb-b{fill:#2B6FC4}.rb-c{fill:#C9D6E3}.rb-c2{fill:#8FA6BC}}` +
  `.rbh,.rbc{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px))}.rbs{opacity:var(--o,1)}` +
  `.rbh{animation:rbh .6s steps(1,end) infinite}.rbc{animation:rbc .3s ease-in-out infinite alternate}.rbs{animation:rbs .9s steps(1,end) infinite}` +
  // 起点都是静止的样子：站直，钳子举高，星星全亮（也是减少动态时看到的画面）
  `@keyframes rbh{0%{--ty:0}50%,100%{--ty:1}}@keyframes rbc{from{--ty:0}to{--ty:1}}@keyframes rbs{0%{--o:1}50%,100%{--o:.25}}`

// ───────── 火箭：主对话 git push 真的推出去之后，Clawd 按下发射钮，火箭升空 ─────────
// 61 宽、从 y=0 起：Clawd 在左（钳子到 x -3 和 32，身子 y 10–29），右钳子按在红色发射钮上（x 30–33、y 26–27）；火箭 11 × 23（x 40–50、y 2–24）站在发射台上
// （x 37–53，台顶 y=28）。翻身时以 x=24 为轴镜像，右缘不超过 63 就不会出细条左缘。
// 一个循环 3 秒：静止点着火 → 抖一下 → 加速冲出上沿（只有火箭可以飞出上沿）→ 台两侧冒烟，Clawd 举起双钳 → 火箭淡入回到台上。
// 起点和减少动态时看到的都是火箭站在台上、火苗亮着、钳子按着钮，没有烟
const RK_MS = 3000
const RK_X = 40
const RK_Y = 2
const RK_PALETTE: Palette = { R: '#E5484D', W: 'rk-w', S: 'rk-s', L: 'rk-l', B: '#3B8EEA', b: '#9ACBFF', D: 'rk-p2', F: '#F28C28', Y: '#F2C14E', P: 'rk-p', Q: 'rk-sm' }
const RK_BODY = [
  '.....R.....',
  ...Array<string>(2).fill('....RRR....'),
  ...Array<string>(2).fill('...RRRRR...'),
  ...Array<string>(2).fill('..RRRRRRR..'),
  ...Array<string>(2).fill('.LWWWWWWSL.'),
  '.LWWBBBWSL.',
  '.LWBbbBBSL.',
  '.LWBbBBBSL.',
  '.LWWBBBWSL.',
  ...Array<string>(6).fill('.LWWWWWWSL.'),
  ...Array<string>(2).fill('RLWWWWWWSLR'),
  'RRWWWWWWSRR',
  'RRLLLLLLLRR',
  '....DDD....',
]
// 火苗 5 宽，贴在喷口下面
const RK_FLAME = [['.FYF.', '.FYF.', '..F..'], ['.FYF.', '..Y..']]
// 起飞后火苗拉长；起飞那一刻还在台上，最长到细条下沿
const RK_FLAME_LONG = ['.FFF.', 'FYYYF', 'FYYYF', '.FYF.', '..F..']
const RK_PUFF = ['.QQQ.', 'QQQQQ']
// [x, y, 往哪边飘, 延迟]
const RK_PUFFS: [number, number, 1 | 2, number][] = [[33, 24, 1, 0], [34, 21, 1, 250], [51, 24, 2, 0], [52, 21, 2, 250]]

const RK_BACK =
  `<g class="scene rocket" transform="${atPx(0, 0)}">` +
  // 发射钮（红帽 x 30–33，灰座 x 29–34）、线和发射台
  `<g transform="translate(30 26)">${spritePath(['RRRR', 'RRRR'], RK_PALETTE)}</g>` +
  `<g transform="translate(29 28)">${spritePath(['PPPPPP'], RK_PALETTE)}</g>` +
  `<g transform="translate(31 29)">${spritePath(['D'.repeat(30)], RK_PALETTE)}</g>` +
  `<g transform="translate(37 28)">${spritePath(['P'.repeat(17)], RK_PALETTE)}</g>` +
  RK_PUFFS.map(([x, y, side, d]) => `<g class="rks${side}" style="animation-delay:-${d}ms"><g transform="translate(${x} ${y})">${spritePath(RK_PUFF, RK_PALETTE)}</g></g>`).join('')
const RK_FRONT =
  `<g class="rkr"><g transform="translate(${RK_X} ${RK_Y})">${spritePath(RK_BODY, RK_PALETTE)}` +
  `<g class="rkfa" transform="translate(3 23)">${spritePath(RK_FLAME[0]!, RK_PALETTE)}</g>` +
  `<g class="rkfb" transform="translate(3 23)">${spritePath(RK_FLAME[1]!, RK_PALETTE)}</g>` +
  `<g class="rkfl" transform="translate(3 23)">${spritePath(RK_FLAME_LONG, RK_PALETTE)}</g></g></g>` +
  `</g>`

export const ROCKET = (head: SmallHead, tie: boolean): string =>
  RK_BACK +
  bodyAt(-3, 10, head, tie, 'happy') +
  clawAt(-3, 18, 'class="rkc" style="animation-delay:-0ms"') +
  clawAt(28, 22, 'class="rkd" style="animation-delay:-80ms"') +
  RK_FRONT

export const ROCKET_STYLE =
  `.clawd .rocket{transform-box:view-box;transform-origin:0 0}.rocket,.rocket *{shape-rendering:crispEdges}` +
  // 机身近白：深色底上用奶白，浅色底上换成淡蓝灰并加一圈深色描边
  `.rk-w{fill:#F4F2EC}.rk-s{fill:#B9C4CF}.rk-l{fill:#8D98A4}.rk-p{fill:#A19E96}.rk-p2{fill:#77746C}.rk-sm{fill:#F4F2EC}` +
  `@media (prefers-color-scheme:light){.rk-w{fill:#D9E2EB}.rk-s{fill:#9FB0C2}.rk-l{fill:#4E6378}.rk-p{fill:#6F6D67}.rk-p2{fill:#4A4843}.rk-sm{fill:#7F93A8}}` +
  `.rkr,.rkc,.rkd,.rks1,.rks2{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px))}.rkr,.rkfa,.rkfb,.rkfl,.rks1,.rks2{opacity:var(--o,1)}` +
  `.rkr{animation:rkr ${RK_MS}ms linear infinite}.rkc{animation:rkc ${RK_MS}ms ease-in-out infinite}.rkd{animation:rkd ${RK_MS}ms ease-in-out infinite}` +
  `.rkfa{animation:rkfa .2s steps(1,end) infinite}.rkfb{--o:0;animation:rkfb .2s steps(1,end) infinite}.rkfl{--o:0;animation:rkfl ${RK_MS}ms steps(1,end) infinite}` +
  `.rks1{--o:0;animation:rks1 ${RK_MS}ms ease-out infinite}.rks2{--o:0;animation:rks2 ${RK_MS}ms ease-out infinite}` +
  // 0–0.54 秒静止，之后抖三下，0.9 秒起飞（先慢后快），1.86 秒飞出上沿，2.7 秒起淡入回到台上
  `@keyframes rkr{0%,18%{--tx:0;--ty:0;--o:1}21%{--tx:1}24%{--tx:-1}27%{--tx:1}30%{--tx:0;--ty:0;animation-timing-function:cubic-bezier(.55,0,1,.6)}62%{--tx:0;--ty:-40;--o:1}62.1%,90%{--tx:0;--ty:0;--o:0}100%{--tx:0;--ty:0;--o:1}}` +
  `@keyframes rkfa{0%{--o:1}50%,100%{--o:0}}@keyframes rkfb{0%{--o:0}50%,100%{--o:1}}` +
  `@keyframes rkfl{0%,29.9%{--o:0}30%,62%{--o:1}62.1%,100%{--o:0}}` +
  // 钳子：按着钮 → 发射时举起 → 回来按钮；右钳从按钮上起步，要多抬 4 格，两只钳子才一样高（顶都在 y=14）
  `@keyframes rkc{0%,28%{--ty:0}36%,86%{--ty:-4}100%{--ty:0}}@keyframes rkd{0%,28%{--ty:0}36%,86%{--ty:-8}100%{--ty:0}}` +
  `@keyframes rks1{0%,29.9%{--o:0;--tx:0;--ty:0}30%{--o:1}70%,100%{--o:0;--tx:-3;--ty:-3}}@keyframes rks2{0%,29.9%{--o:0;--tx:0;--ty:0}30%{--o:1}70%,100%{--o:0;--tx:3;--ty:-3}}`

// ───────── PR 已合并：主对话 gh pr merge 成功后，Clawd 挥着 GitHub 紫色的「已合并」旗子 ─────────
// 59 宽、从 y=0 起：笑眼 Clawd 在左（钳子到 x -3 和 32，身子 y 10–29），右钳子多伸出 1 像素握住旗杆（x 32–33，顶上一颗金色小球）。
// 旗子 25 × 17（x 34–58，静止时 y 1–17）：实心紫布（四个角各缺一格，最下一行深一点），正中是近白的 git-merge 图标（13 × 13，四周至少留两格紫）。
// 旗面分三段，按整像素上下起伏，图标跟着布走，4 帧一轮。左钳子跟着举起挥动，彩纸只在他头顶上方（y 0–9）。
// 翻身时以 x=24 为轴镜像，右缘不超过 63 就不会出细条左缘。起点和减少动态时看到的就是静止的样子
const MG_PALETTE: Palette = { P: 'mg-p', D: 'mg-d', X: 'mg-w', G: 'mg-g', Y: 'mg-y', Q: 'mg-q', B: '#3B8EEA', R: '#E5484D' }
const MG_W = 25
const MG_CLOTH = ['.' + 'P'.repeat(MG_W - 2) + '.', ...Array<string>(15).fill('P'.repeat(MG_W)), '.' + 'D'.repeat(MG_W - 2) + '.']
// GitHub 的 git-merge 图标：左边上下两个点用一条竖线连起来，从竖线顶端分出一条斜线，接到右边稍低的第三个点上
const MG_SIGN = [
  '.XXX.........',
  'XXXXX........',
  'XXXXX........',
  'XXXXX........',
  '.XXXX........',
  '..XXXX...XXX.',
  '..XX.XXXXXXXX',
  '..XX..XXXXXXX',
  '..XX.....XXXX',
  '.XXX......XX.',
  'XXXXX........',
  'XXXXX........',
  '.XXX.........',
]
const MG_SIGN_AT = [6, 2] as const // 图标在旗面里的左上角
// 每帧里左、中、右三段旗面的上下偏移
const MG_WAVE: [number, number, number][] = [[0, -1, 0], [0, 0, -1], [0, 1, 0], [0, 0, 1]]
/** 一帧旗子（25 × 19，静止时布在第 1–17 行），图标逐列跟着布偏移 */
const mgFlag = (wave: [number, number, number]) =>
  Array.from({ length: MG_CLOTH.length + 2 }, (_, y) =>
    Array.from({ length: MG_W }, (_, x) => {
      const row = y - 1 - wave[x < 8 ? 0 : x < 17 ? 1 : 2]
      const sign = MG_SIGN[row - MG_SIGN_AT[1]]?.[x - MG_SIGN_AT[0]]

      return sign === 'X' ? 'X' : (MG_CLOTH[row]?.[x] ?? '.')
    }).join(''),
  )
const MG_CONFETTI: [number, number, string, number][] = [
  [1, 1, 'G', 0], [6, 3, 'Y', 600], [11, 0, 'B', 1200],
  [17, 2, 'R', 300], [23, 0, 'G', 900], [28, 2, 'Y', 1500],
]

const MG_BACK =
  `<g class="scene merged" transform="${atPx(0, 0)}">` +
  MG_CONFETTI.map(([x, y, c, d]) => `<g class="mgf" style="animation-delay:-${d}ms"><g transform="translate(${x} ${y})">${spritePath([c + c, c + c], MG_PALETTE)}</g></g>`).join('') +
  `<g transform="translate(32 0)">${spritePath(['YY', 'YY', ...Array<string>(28).fill('QQ')], MG_PALETTE)}</g>` +
  `<g transform="translate(34 0)">${framesSvg(MG_WAVE.map(w => spritePath(mgFlag(w), MG_PALETTE)), 1200)}</g>`

export const MERGED = (head: SmallHead, tie: boolean): string =>
  MG_BACK +
  bodyAt(-3, 10, head, tie, 'happy') +
  // 右钳子是叠着错开 1 像素的两只，够到旗杆
  clawAt(28, 19) +
  clawAt(29, 19) +
  clawAt(-3, 18, 'class="mgh"') +
  `</g>`

export const MERGED_STYLE =
  `.clawd .merged{transform-box:view-box;transform-origin:0 0}.merged,.merged *{shape-rendering:crispEdges}` +
  // GitHub 的合并紫：浅色底上 #8250DF，深色底上稍亮一点；旗上的图标近白；绿、金和旗杆在浅色底上换深一点
  `.mg-p{fill:#8957E5}.mg-d{fill:#6E40C9}.mg-w{fill:#F4F2EC}.mg-g{fill:#3DBE7A}.mg-y{fill:#F2C14E}.mg-q{fill:#8A6A4A}` +
  `@media (prefers-color-scheme:light){.mg-p{fill:#8250DF}.mg-d{fill:#6639BA}.mg-g{fill:#2E9E62}.mg-y{fill:#C98A0A}.mg-q{fill:#6B4F35}}` +
  FRAMES_STYLE(4) +
  `.mgh,.mgf{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px))}.mgf{opacity:var(--o,1)}` +
  `.mgh{animation:mgh .6s steps(1,end) infinite}.mgf{animation:mgf 1.8s linear infinite}` +
  `@keyframes mgh{0%{--ty:0}50%,100%{--ty:-2}}` +
  `@keyframes mgf{0%{--ty:0;--tx:0;--o:1}35%{--tx:1}70%{--tx:-1;--ty:4;--o:1}100%{--tx:0;--ty:5;--o:0}}`

// ───────── 红笔：主对话在审代码时，Clawd 拿红笔批一张写满代码的纸 ─────────
// 56 宽、从 y=0 起：Clawd 在左（钳子到 x -3 和 32，身子 y 10–29），右钳子举起（x 28–32、y 13–16）握着笔；纸在右边（外框 x 38–55、y 4–28）。
// 笔 2 格粗：红色笔身从钳子斜着伸到 x 37，深色笔尖 x 38–39 落在纸上，顶着红线的起点（x 40）。
// 纸上的灰条是代码，每条 2 格高：第 2 条（y 11–12）被红线划掉（红线 y 12–13，比灰条右边多出一格），红线下面隔一行（y 15–16）冒出一条绿条。
// 一个循环 4 秒：起点（和减少动态时）红线、绿条都在；1.8 秒时两样一起消失，2 秒起笔，红线一段一段划出来，2.8 秒绿条出现，之后停着看。Clawd 站着不动（.pace 不走也不翻）
const RV_MS = 4000
const RV_PALETTE: Palette = { ...SMALL_PALETTE, e: 'rv-e', P: 'rv-p', G: 'rv-g', R: 'rv-r', T: '#2A211F', N: 'rv-n' }
const RV_W = 18
const RV_H = 25
const RV_SHEET = Array.from({ length: RV_H }, (_, y) =>
  Array.from({ length: RV_W }, (_, x) => {
    const edgeX = x === 0 || x === RV_W - 1
    const edgeY = y === 0 || y === RV_H - 1

    return edgeX && edgeY ? '.' : edgeX || edgeY ? 'e' : 'P'
  }).join(''),
)
// [左缘 x, 顶边 y, 长度]：灰条，第 2 条是被划掉的
const RV_BARS: [number, number, number][] = [[40, 7, 8], [40, 11, 11], [42, 19, 9], [40, 23, 6]]
const rvBar = (len: number, ch: string) => spritePath([ch.repeat(len), ch.repeat(len)], RV_PALETTE)
// 笔：左上角在 (31, 12)；笔身 2 格粗、每 2 列升 1 行，最右两列是深色笔尖
const RV_PEN = ['....RRRTT', '..RRRRRTT', 'RRRR.....', 'RR.......']

const RV_BACK =
  `<g class="scene review" transform="${atPx(0, 0)}">` +
  `<g transform="translate(38 4)">${spritePath(RV_SHEET, RV_PALETTE)}</g>` +
  RV_BARS.map(([x, y, len]) => `<g transform="translate(${x} ${y})">${rvBar(len, 'G')}</g>`).join('') +
  // 动画用的 CSS transform 会盖掉 transform 属性，所以位置放在里面一层
  `<g class="rvl"><g transform="translate(40 12)">${rvBar(12, 'R')}</g></g>` +
  `<g class="rvg"><g transform="translate(42 15)">${rvBar(9, 'N')}</g></g>`

export const REVIEW = (head: SmallHead, tie: boolean): string =>
  RV_BACK +
  bodyAt(-3, 10, head, tie) +
  clawAt(-3, 18) +
  // 举起的右钳子和笔一起动：划线时上下抖一格
  `<g class="rvp">${clawAt(28, 13, 'class="rv-claw"')}` +
  `<g transform="translate(31 12)">${spritePath(RV_PEN, RV_PALETTE)}</g></g>` +
  `</g>`

export const REVIEW_STYLE =
  `.clawd .review{transform-box:view-box;transform-origin:0 0}.review,.review *{shape-rendering:crispEdges}` +
  // Clawd 站着看：不走、不转身（只对这个场景），工具图标和子代理徽章因此留在原处
  `.clawd.mini.working .pace{animation:none}` +
  // 纸近白：深色底上奶白，浅色底上换淡蓝灰并加深色外框；灰条、红、绿在两种底上都和纸拉开
  `.rv-p{fill:#F4F2EC}.rv-e{fill:#B9C4CF}.rv-g{fill:#6B7683}.rv-r{fill:#E5484D}.rv-n{fill:#1F9D55}` +
  `@media (prefers-color-scheme:light){.rv-p{fill:#E6ECF2}.rv-e{fill:#4E6378}.rv-g{fill:#55606C}.rv-r{fill:#D1242F}.rv-n{fill:#1A7F37}}` +
  `.rvl,.rvp,.rvg{transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px)) scaleX(var(--sx,1))}.rvg{opacity:var(--o,1)}` +
  `.rvl{transform-box:fill-box;transform-origin:0 50%;animation:rvl ${RV_MS}ms linear infinite}` +
  `.rvp{animation:rvp ${RV_MS}ms steps(1,end) infinite}.rvg{animation:rvg ${RV_MS}ms steps(1,end) infinite}` +
  // 起点都是完成的样子：红线画满，绿条在
  `@keyframes rvl{0%,44.9%{--sx:1}45%{--sx:0}50%{--sx:0;animation-timing-function:steps(7,end)}66%,100%{--sx:1}}` +
  `@keyframes rvp{0%,50%{--ty:0}54%{--ty:-1}58%{--ty:0}62%{--ty:-1}66%,100%{--ty:0}}` +
  `@keyframes rvg{0%{--o:1}45%{--o:0}70%,100%{--o:1}}`

// ───────── 钓鱼：主对话的 Bash / PowerShell 命令跑满 1 分钟后，Clawd 站着钓鱼 ─────────
// 单位是细条像素：Clawd 的钳子在 x -3–1 和 28–32（脚踩 y=29），鱼竿从右钳子斜到竿尖 (43, 4)，鱼线在 x=45，小水塘在 x 33–49、y 26–29。
// 所有格子都在 x 54 以内，工具图标在这个场景里挪到 x=57（band.ts）。
// 一个循环 6 秒：起点（和减少动态时）浮漂在水面、鱼线垂着；浮漂点两下 → 沉下去溅起水花（咬钩）→ 收短鱼线把鱼提出水面 → 举着 1.2 秒 → 回到起点
const FS_MS = 6000
const FS_W = 72 // 画布比场景宽：画过界的格子照样画出来（测试能抓到），不会被悄悄裁掉
const FS_PALETTE: Palette = { R: 'fs-rod', L: 'fs-line', T: 'fs-red', F: 'fs-white', W: 'fs-water', V: 'fs-ripple', S: 'fs-splash', G: 'fs-fish', E: 'fs-eye' }
// 吊在嘴上的鱼：嘴朝上，一只眼睛，分叉的尾鳍朝下
const FS_FISH = ['..G..', '.GGG.', 'GEGGG', 'GGGGG', 'GGGGG', '.GGG.', '..G..', '.GGG.', 'GG.GG']
// [x, y, 宽, 调色板字符]
type FsRun = [number, number, number, string]
const fsSprite = (runs: FsRun[]) => {
  const grid = Array.from({ length: 30 }, () => Array<string>(FS_W).fill('.'))
  for (const [x, y, w, c] of runs) grid[y]!.fill(c, x, x + w)

  return spritePath(grid.map(r => r.join('')), FS_PALETTE)
}
/** 鱼线从竿尖垂到第 to 行（不含） */
const fsLine = (to: number): FsRun[] => Array.from({ length: to - 4 }, (_, i): FsRun => [45, 4 + i, 1, 'L'])
/** 浮漂：上红下白，y 是顶边 */
const fsFloat = (y: number): FsRun[] => [...fsLine(y), [44, y, 3, 'T'], [44, y + 1, 3, 'T'], [44, y + 2, 3, 'F'], [44, y + 3, 3, 'F']]
/** 线头挂着鱼，鱼嘴在第 y 行 */
const fsCatch = (y: number): FsRun[] => [
  ...fsLine(y),
  ...FS_FISH.flatMap((row, dy) => [...row].flatMap((c, dx): FsRun[] => (c === '.' ? [] : [[43 + dx, y + dy, 1, c]]))),
]
const FS_SPLASH: FsRun[] = [[40, 23, 1, 'S'], [41, 24, 1, 'S'], [49, 24, 1, 'S'], [50, 23, 1, 'S']]
const FS_REST = fsFloat(22)
const FS_BOB = fsFloat(23)
// [开始 ms, 画面]
const FS_FRAMES: [number, FsRun[]][] = [
  [0, FS_REST],
  [1800, FS_BOB],
  [2100, FS_REST],
  [2400, FS_BOB],
  [2700, FS_REST],
  [3100, [...fsLine(25), [44, 25, 3, 'T'], ...FS_SPLASH]],
  [3500, [...fsCatch(16), ...FS_SPLASH]],
  [3900, fsCatch(9)],
  [5100, FS_REST],
]
// 竿（2 像素宽，从右钳子到竿尖）和水塘不动
const FS_STILL: FsRun[] = [
  ...Array.from({ length: 15 }, (_, i): FsRun => [29 + i, 18 - i, 2, 'R']),
  [34, 26, 15, 'V'],
  [33, 27, 17, 'W'],
  [33, 28, 17, 'W'],
  [34, 29, 15, 'W'],
  [36, 28, 4, 'V'],
  [43, 28, 4, 'V'],
]

const FS_SCENERY =
  fsSprite(FS_STILL) +
  FS_FRAMES.map(([, runs], i) => `<g class="fsf fs${i}" style="--o:${i === 0 ? 1 : 0}">${fsSprite(runs)}</g>`).join('') +
  `</g>`

export const FISHING = (head: SmallHead, tie: boolean): string =>
  `<g class="scene fishing" transform="${atPx(0, 0)}">` +
  bodyAt(-3, 10, head, tie) +
  clawAt(-3, 18) +
  clawAt(28, 18) +
  FS_SCENERY

export const FISHING_STYLE =
  `.clawd .fishing{transform-box:view-box;transform-origin:0 0}.fishing,.fishing *{shape-rendering:crispEdges}` +
  // Clawd 站着钓鱼：不走、不转身（只对这个场景）
  `.clawd.mini.working .pace{animation:none}` +
  `.fs-rod{fill:#A8692F}.fs-line{fill:#D8DEE4}.fs-red{fill:#E5484D}.fs-white{fill:#F4F2EC}.fs-water{fill:#2F6FD8}.fs-ripple{fill:#58B0F0}.fs-splash{fill:#CFE8FF}.fs-fish{fill:#F2C14E}.fs-eye{fill:#231511}` +
  `@media (prefers-color-scheme:light){.fs-rod{fill:#7A4A1E}.fs-line{fill:#4E6378}.fs-red{fill:#C4363B}.fs-white{fill:#8C8A84}.fs-water{fill:#2862B8}.fs-ripple{fill:#3C8FD0}.fs-splash{fill:#2D7FB8}.fs-fish{fill:#C98A10}.fs-eye{fill:#10201A}}` +
  `.fsf{opacity:var(--o,1);animation-duration:${FS_MS}ms;animation-timing-function:steps(1,end);animation-iteration-count:infinite}` +
  FS_FRAMES.map(([from], i) => {
    const to = FS_FRAMES[i + 1]?.[0] ?? FS_MS
    const pct = (ms: number) => +((ms / FS_MS) * 100).toFixed(3)

    return `.fs${i}{animation-name:fs${i}}@keyframes fs${i}{${from === 0 ? '0%' : `0%{--o:0}${pct(from)}%`}{--o:1}${to === FS_MS ? '100%{--o:1}' : `${pct(to)}%,100%{--o:0}`}}`
  }).join('')

// ───────── 风筝：秋天（非节日）白天空闲时，Clawd 站在地上放风筝 ─────────
// 单位是 sprite 像素；Clawd 的钳子在 x 6–10 和 37–41，右钳子举在头旁（y 14–17），线从钳子顶端拉到右边 x=70 的风筝尖。
// 风筝在 x 63–77，细条左边的冰块墙在 57.25，所以冰块不会盖到风筝，只有线从墙里穿出去
// 眼神光换到右上角：他抬头看着风筝。
// 线和风筝尖在同一个转动的组里：整组绕钳子转（钳子不动），线始终两头连着；风筝再绕自己的尖摆，尾巴再绕尖甩
const KT_CLAW = [39, 14] as const // 线的起点：钳子顶边中点
const KT_TIP = [31, -2] as const // 风筝尖，相对钳子
export const KITE_CLAWD = (head: SmallHead, tie: boolean): string =>
  `<g class="kite-clawd" transform="${atPx(0, 0)}">` + bodyAt(6, 10, head, tie, 'kite') + clawAt(6, 18) + clawAt(37, 14) + `</g>`

const KT_BOW = (y: number, cls: string) => `<path class="${cls}" d="M-1.5 ${y}L0 ${y - 1}L1.5 ${y}L0 ${y + 1}Z"/>`
export const KITE =
  `<g class="mood-kite" transform="${atPx(0, 0)}"><g transform="translate(${KT_CLAW[0]} ${KT_CLAW[1]})"><g class="kt">` +
  `<path class="kt-string" d="M0 0Q${KT_TIP[0] / 2} 3.5 ${KT_TIP[0]} ${KT_TIP[1]}"/>` +
  `<g transform="translate(${KT_TIP[0]} ${KT_TIP[1]})"><g class="kk">` +
  // 四块：左上红、右上金、左下金、右下红；十字骨架和外框
  `<path class="kt-red" d="M0-10 -4.5-6 0-6ZM0-6 4.5-6 0 0Z"/><path class="kt-gold" d="M0-10 4.5-6 0-6ZM0-6-4.5-6 0 0Z"/>` +
  `<path class="kt-line" d="M0-10 4.5-6 0 0-4.5-6ZM0-10V0M-4.5-6H4.5"/>` +
  `<g class="kl"><path class="kt-tail" d="M0 0C-2 2-2 4 0 6S2 10 0 12 -2 14 0 15"/>` +
  `${KT_BOW(4, 'kt-red')}${KT_BOW(8.5, 'kt-gold')}${KT_BOW(13, 'kt-blue')}</g></g></g></g></g></g>`

export const KITE_STYLE =
  // 带缩放的根节点按整张画布算（.clawd * 把 transform-box 设成了 fill-box）；转动的三组各自的原点就是它们外面那层 translate 的原点
  `.clawd .kite-clawd,.clawd .mood-kite{transform-box:view-box;transform-origin:0 0}.kite-clawd,.mood-kite{shape-rendering:crispEdges}` +
  `.clawd .kt,.clawd .kk,.clawd .kl{transform-box:view-box;transform-origin:0 0;transform:rotate(calc(var(--r,0)*1deg))}` +
  `.kt{animation:ktr 4s ease-in-out infinite}.kk{animation:kkr 2s ease-in-out infinite}.kl{animation:klr 1.3s ease-in-out infinite}` +
  // 起点都是静止位置（也是减少动态时看到的画面）
  `@keyframes ktr{0%,100%{--r:0}25%{--r:2}75%{--r:-2}}@keyframes kkr{0%,100%{--r:0}25%{--r:6}75%{--r:-6}}@keyframes klr{0%,100%{--r:0}25%{--r:8}75%{--r:-8}}` +
  `.kt-string{fill:none;stroke:#E6E0D4;stroke-width:.7}.kt-tail{fill:none;stroke:#E6E0D4;stroke-width:.6}.kt-line{fill:none;stroke:#FFF3D6;stroke-width:.5}` +
  `.kt-red{fill:#E5484D}.kt-gold{fill:#F2C14E}.kt-blue{fill:#3B8EEA}` +
  `@media (prefers-color-scheme:light){.kt-string,.kt-tail{stroke:#6B645A}.kt-line{stroke:#7A3B1D}.kt-gold{fill:#C98A0A}.kt-blue{fill:#2B6FC4}}`

// ───────── 滑冰：冬天干活时 Clawd 穿冰鞋在细条上来回滑 ─────────
// 坐标按 1/3 格写，和 clawdBody 的 c3 一致；刀刃和冰线都不低于 y=30（细条下沿）
const r3 = (x: number, y: number, w: number, h: number, cls: string, extra = '') =>
  `<rect x="${+(x / 3).toFixed(3)}" y="${+(y / 3).toFixed(3)}" width="${+(w / 3).toFixed(3)}" height="${+(h / 3).toFixed(3)}" class="${cls}"${extra}/>`

/** 一只冰鞋：白靴 + 灰刀刃，套在 x 处那条腿的脚上（腿宽 3、脚底在 y=27） */
export const skateSvg = (x: number): string => `<g class="skates">${r3(x - 1, 24, 4, 3, 'sk-boot')}${r3(x - 1, 27, 5, 1, 'sk-blade')}</g>`

/** 脚下一条浅蓝冰线（代替影子），画在 .pace 里跟着 Clawd；两头淡出 */
export const SKATE_ICE = `<g class="ice">${r3(6, 28, 36, 1, 'sk-ice')}${r3(3, 28, 3, 1, 'sk-ice2')}${r3(42, 28, 3, 1, 'sk-ice2')}</g>`

/** 冰屑：每次蹬冰在身后（朝向的反方向）溅几粒；静止时 --o 为 0 不可见 */
export const SKATE_CHIPS =
  `<g class="chips">` +
  [[5, 26, 2, 1, 0], [3, 27, 1, 1, 0], [6, 27, 1, 1, 0], [5, 26, 2, 1, 1], [3, 27, 1, 1, 1], [6, 27, 1, 1, 1]]
    .map(([x, y, w, h, b]) => r3(x!, y!, w!, h!, b ? 'sk-chip b' : 'sk-chip'))
    .join('') +
  `</g>`

export const SKATES_STYLE =
  `.sk-boot{fill:#F4F7FA}.sk-blade{fill:#98A3AE}.sk-ice{fill:#8FD0F5}.sk-ice2{fill:#8FD0F5;opacity:.45}.sk-chip{fill:#E6F4FF}` +
  `@media (prefers-color-scheme:light){.sk-boot{fill:#AFC0CF}.sk-blade{fill:#4F5964}.sk-ice{fill:#3F9AD6}.sk-ice2{fill:#3F9AD6;opacity:.45}.sk-chip{fill:#4F9FD6}}` +
  // 每对腿 1.6 秒一轮：往后蹬约 1 格，抬起收回，另一对错开半轮；起点（和减少动态时）是四只脚都落在冰上的站姿
  `.skating .breath{animation-duration:1.6s}.mini.working.skating .armL,.mini.working.skating .armR{animation-duration:.8s}.mini.working.skating .armR{animation-delay:-.8s}` +
  `.mini.working.skating .legA{animation:skp 1.6s ease-in-out infinite}.mini.working.skating .legB{animation:skp 1.6s ease-in-out .8s infinite}` +
  `@keyframes skp{0%{--tx:0;--ty:0}25%,40%{--tx:-1;--ty:0}45%{--tx:-1;--ty:-.33}55%{--tx:0;--ty:-.33}60%,100%{--tx:0;--ty:0}}` +
  `.sk-chip{--o:0;opacity:var(--o);transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px));animation:skc 1.6s ease-out infinite}.sk-chip.b{animation-delay:.8s}` +
  `@keyframes skc{0%{--o:0;--tx:0;--ty:0}6%{--o:1}40%{--o:0;--tx:-1.1;--ty:-.5}100%{--o:0;--tx:-1.1;--ty:-.5}}`

// ───────── 冰块：缓存过期后 Clawd 冻在冰里；下一轮开始时碎开 ─────────
// 像素坐标（原点是 Clawd 的左上角，不缩放）。块底在 y=29（影子那一行），描边 1.5 也不出细条
const ICE_SHARDS: [string, number, number, number][] = [
  ['M-8.5 4.5-5.5 1.5H16L11 18-8.5 15Z', -6, -2, -35],
  ['M16 1.5H37L34 13 11 18Z', -2, -3, 20],
  ['M37 1.5H53.5L56.5 4.5V16L34 13Z', 9, -2, 40],
  ['M-8.5 15 11 18 19 29H-8.5Z', -7, 1.5, -50],
  ['M11 18 34 13 40 29H19Z', 1, 2, 25],
  ['M34 13 56.5 16V29H40Z', 10, 1.5, 55],
]

/** 冰块里面的图形；外面的 <g class="ice-block"> 由 band.ts 按是否已过期来包。块宽 x −8.5…56.5，连手里拿的东西（x 41–55）一起冻进去，x=60 的雪人在外面 */
export const ICE =
  `<path class="ib-fill" d="M-5.5 1.5H53.5L56.5 4.5V29H-8.5V4.5Z"/>` +
  `<path class="ib-berg" d="M-1 1.5V7L1 1.5ZM15 1.5 17 9 19 1.5ZM31 1.5 33 7 35 1.5ZM47 1.5V6L51 1.5Z"/>` +
  `<rect class="ib-berg" x="-8.5" y="26" width="65" height="3"/>` +
  `<path class="ib-crack" d="M30 29 33 23 31 18 35 13M12 29 14 24 11 20M50 29 52 24 49 21"/>` +
  `<path class="ib-edge" d="M-5.5 1.5H53.5L56.5 4.5V29H-8.5V4.5Z"/>` +
  `<rect class="ib-glint" x="-5" y="6" width="2" height="9"/><rect class="ib-glint" x="-2" y="6" width="2" height="4"/>`

/** 碎开：六块碎片从拼成冰块的位置向外飞并淡出；每块的去向放在行内变量里 */
export const ICE_SHATTER = ICE_SHARDS.map(
  ([d, dx, dy, dr]) => `<path class="ib-shard" style="--dx:${dx};--dy:${dy};--dr:${dr}" d="${d}"/>`,
).join('')

export const ICE_SHATTER_MS = 1000

export const ICE_STYLE =
  `.ib-fill{fill:#BFE6FF;fill-opacity:.3}.ib-berg{fill:#DDF3FF;fill-opacity:.55}.ib-edge{fill:none;stroke:#E4F5FF;stroke-width:1.5;stroke-opacity:.95}` +
  `.ib-glint{fill:#fff;fill-opacity:.9}.ib-crack{fill:none;stroke:#F2FAFF;stroke-width:.8;stroke-opacity:.9}.ib-shard{fill:#CDEBFF;fill-opacity:.55;stroke:#E4F5FF;stroke-width:1.5}` +
  `@media (prefers-color-scheme:light){.ib-fill{fill:#3F9AD6;fill-opacity:.22}.ib-berg{fill:#3F9AD6;fill-opacity:.3}.ib-edge{stroke:#5AA9DC}.ib-glint{fill:#fff;fill-opacity:1}.ib-crack{stroke:#5AA9DC}.ib-shard{fill:#6DB6E8;fill-opacity:.5;stroke:#5AA9DC}}` +
  // 碎片绕自己的中心飞；减少动态时不播动画，--o 为 0 即整个碎开不显示
  `.ib-shard{transform-box:fill-box;transform-origin:center;--o:0;opacity:var(--o);` +
  `transform:translate(calc(var(--tx,0)*1px),calc(var(--ty,0)*1px)) rotate(calc(var(--r,0)*1deg)) scale(var(--sx,1));animation:ib-shatter .8s ease-out var(--d,0s) both}` +
  `@keyframes ib-shatter{0%{--o:1;--tx:0;--ty:0;--r:0;--sx:1}35%{--o:1}100%{--o:0;--tx:var(--dx);--ty:var(--dy);--r:var(--dr);--sx:.45}}`

// ───────── 春天的花：空闲时 Clawd 两边各长两株，摇摆、合成花苞、再开 ─────────
// 每株 5 宽的 sprite：下面是茎和叶（常驻），上面 3 行的花头有三种样子（盛开 / 半开 / 花苞），用 --o 轮流显示
const FL_BLOOM = ['.PPP.', 'PPCPP', '.PPP.']
const FL_HALF = ['P.C.P', 'PPPPP', '.PPP.']
const FL_BUD = ['..P..', '.PPP.', '.GGG.']
const flBase = (n: number) =>
  Array.from({ length: n }, (_, i) => (i === n - 4 ? '..SLL' : i === n - 3 ? '..SL.' : i === n - 2 ? 'LLS..' : i === n - 1 ? '.LS..' : '..S..'))

// [左缘 x, 高度, 花瓣, 花心]；x 单位是 sprite 像素，0 是 Clawd 左缘；冰块墙在 x −9.25 和 57.25，花都不跨墙
const FLOWER_SPECS: [number, number, string, string][] = [
  [-15, 11, 'fl-pink', '#FFD23F'],
  [-7, 15, 'fl-yellow', 'fl-brown'],
  [49, 13, 'fl-violet', '#FFD23F'],
  [60, 16, 'fl-coral', '#FFD23F'],
]
export const FLOWERS_MIN_X = Math.min(...FLOWER_SPECS.map(f => f[0]))
export const FLOWERS_MAX_X = Math.max(...FLOWER_SPECS.map(f => f[0])) + 5
export const FLOWERS_MAX_HEIGHT = Math.max(...FLOWER_SPECS.map(f => f[1]))

/** 一个循环 6 秒：盛开（摇摆）→ 半开 → 花苞 → 半开 → 盛开 */
const FL_MS = 6000
const flFrame = (rows: string[], pal: Palette, on: number, from: number, to: number, delay: number) =>
  `<g class="fl-h" style="--o:${on};animation-name:flh${from}-${to};animation-delay:${delay}ms">${spritePath(rows, pal)}</g>`

export const FLOWERS =
  `<g class="mood-flowers" transform="${atPx(0, 0)}">` +
  FLOWER_SPECS.map(([x, h, petal, heart], i) => {
    const pal: Palette = { P: petal, C: heart, G: '#2FA84F', S: '#2FA84F', L: '#5BD16A' }
    // 左右两边错开半个循环，同一边的两株再错开一点
    const delay = (i >= 2 ? -3000 : 0) - (i % 2) * 1000
    return (
      `<g transform="translate(${x} ${30 - h})"><g class="fl-sway" style="animation-delay:${delay}ms${i === 0 ? ';animation-name:fl-sway-in' : ''}">` +
      spritePath([...FL_BLOOM.map(() => '.....'), ...flBase(h - 3)], pal) +
      flFrame(FL_BLOOM, pal, 1, 0, 1, delay) +
      flFrame(FL_HALF, pal, 0, 1, 2, delay) +
      flFrame(FL_BUD, pal, 0, 2, 3, delay) +
      `</g></g>`
    )
  }).join('') +
  `</g>`

const flPct = (ms: number) => +((ms / FL_MS) * 100).toFixed(3)
// 窗口 [a, b) 毫秒内显示；盛开 0–2.4s 和 4.7–6s（跨过循环末尾），半开 2.4–2.9s 和 4.2–4.7s，花苞 2.9–4.2s
const flKey = (name: string, on: [number, number][]) =>
  `@keyframes ${name}{` + on.map(([a, b]) => `${flPct(a)}%{--o:1}${flPct(b)}%{--o:0}`).join('') + `}`

export const FLOWERS_STYLE =
  `.mood-flowers{transform-box:view-box;transform-origin:0 0;shape-rendering:crispEdges}` +
  `.fl-pink{fill:#FF5FA2}.fl-yellow{fill:#FFC21A}.fl-brown{fill:#8A4B08}.fl-violet{fill:#A66BFF}.fl-coral{fill:#FF6A3D}` +
  `@media (prefers-color-scheme:light){.fl-pink{fill:#E83E8C}.fl-yellow{fill:#E3A008}.fl-violet{fill:#7C3AED}.fl-coral{fill:#E8481C}}` +
  `.fl-h{opacity:var(--o,1);animation:${FL_MS}ms steps(1,end) infinite}` +
  // 绕脚摇摆：组的底边中点就是脚（茎在正中间）
  `.fl-sway{transform-box:fill-box;transform-origin:50% 100%;transform:rotate(calc(var(--r,0)*1deg));animation:fl-sway 3s ease-in-out infinite}` +
  // 最左边那株贴着细条左缘，只往里摇，不然花瓣会被裁掉
  `@keyframes fl-sway{0%,100%{--r:-4}50%{--r:4}}@keyframes fl-sway-in{0%,100%{--r:0}50%{--r:4}}` +
  flKey('flh0-1', [[0, 2400], [4700, 6000]]) +
  flKey('flh1-2', [[2400, 2900], [4200, 4700]]) +
  flKey('flh2-3', [[2900, 4200]])

// ───────── 「This is fine」：5 小时额度快用完时，Clawd 神色自若地坐在火里 ─────────
// 每团火是 [左缘 x, 宽, 高, 是否在冰块外]；x 单位是 sprite 像素，0 是 Clawd 左缘。冰块的边在 x −8.5 和 56.5（边线 1.5 宽，画在火上面，最左那团的最后一列被它盖掉 0.25），
// 「冰外」的火不跨墙，冻在冰里时只画这些。右钳尖在 x=47，热可可杯在 x 43–54、y 13–23，所以右边的火从 x=58 起
const FIRE_SPECS: [number, number, number, boolean][] = [
  [-15, 6, 13, true],
  [-8, 7, 19, false],
  [58, 8, 18, true],
  [67, 8, 11, true],
]
export const FIRE_MIN_X = Math.min(...FIRE_SPECS.map(f => f[0]))
export const FIRE_MAX_X = Math.max(...FIRE_SPECS.map(f => f[0] + f[1]))
export const FIRE_MAX_HEIGHT = Math.max(...FIRE_SPECS.map(f => f[2]))
export const FIRE_BOXES = FIRE_SPECS.map(([x, w, h, outside]) => ({ x, right: x + w, top: 30 - h, outside }))

/** 一团火的一帧，共 h 行，脚都落在最后一行（y=29），只有尖会动：红色外焰、橙色中焰、黄色焰心，三层叠起来；尖往 lean 的方向歪。
 *  左右边缘各自按连续的曲线取整，歪的那几帧轮廓才会一格一格平滑地挪。窄火的外焰和中焰各 1 格厚，宽 8 起外焰 2 格，宽 10 起中焰也是 2 格，焰心至少 2 格 */
function flameRows(w: number, h: number, lean: number, top = 0): string[] {
  const red = w >= 8 ? 2 : 1
  const mid = w >= 10 ? 2 : 1
  const rows = Array.from({ length: h }, (_, i) => {
    const t = i / (h - 1)
    const cw = i === h - 1 ? w - 2 : w * Math.min(1, (0.12 + t * 1.15) ** 0.75)
    const shift = lean * (1 - t) ** 2
    let left = Math.round((w - cw) / 2 + shift)
    let right = Math.max(left + 2, Math.round((w + cw) / 2 + shift))
    if (right > w) [left, right] = [left - (right - w), w]
    left = Math.max(0, left)
    const width = right - left
    const orange = t > 0.18 && width - 2 * red >= 2
    const yellow = t > 0.45 && width - 2 * (red + mid) >= 2
    return Array.from({ length: w }, (_, x) => {
      const k = x - left
      if (k < 0 || k >= width) return '.'
      if (yellow && k >= red + mid && k < width - red - mid) return 'Y'
      if (orange && k >= red && k < width - red) return 'O'
      return 'R'
    }).join('')
  })

  return [...Array<string>(top).fill('.'.repeat(w)), ...rows]
}

const FIRE_PALETTE: Palette = { R: 'fire-r', O: 'fire-o', Y: 'fire-y' }
const FIRE_MS = [1000, 900, 1100, 950]

// 三种样子轮流：全高的（也是减少动态时看到的）、矮 2 行歪向右的、矮 1 行歪向左的；矮的帧上面补空行，脚始终在 y=29。每团火的循环长度略不同，邻居不同步
// inner：false = 画全部；true = 不画冰块里面的那团；字符串 = 冰块要在这个时刻出现，那团火同时消失（和 <g class="ice-block"> 的 <set> 同一个时刻）
const fireSvg = (inner: boolean | string) =>
  `<g class="fire" transform="${atPx(0, 0)}">` +
  FIRE_SPECS.map(([x, w, h, outside], i) => {
    if (inner === true && !outside) return ''
    const flame = `<g transform="translate(${x} ${30 - h})">${framesSvg([flameRows(w, h, 0), flameRows(w, h - 2, 2, 2), flameRows(w, h - 1, -2, 1)].map(rows => spritePath(rows, FIRE_PALETTE)), FIRE_MS[i]!)}</g>`

    return typeof inner === 'string' && !outside ? `<g class="fire-in" opacity="1"><set attributeName="opacity" to="0" begin="${inner}" fill="freeze"/>${flame}</g>` : flame
  }).join('') +
  `</g>`

/** 四团火；冰块已经在时用 FIRE_BESIDE_ICE（只有冰块外面的那几团），冰块之后才出现时用 fireUntilIce(出现的时刻) */
export const FIRE = fireSvg(false)
export const FIRE_BESIDE_ICE = fireSvg(true)
export const fireUntilIce = (begin: string) => fireSvg(begin)

export const FIRE_STYLE =
  `.fire{transform-box:view-box;transform-origin:0 0;shape-rendering:crispEdges}` +
  `.fire-r{fill:#E5381F}.fire-o{fill:#FF8A1F}.fire-y{fill:#FFE45C}` +
  `@media (prefers-color-scheme:light){.fire-r{fill:#C92A12}.fire-o{fill:#F26A0A}.fire-y{fill:#F7B500}}` +
  FRAMES_STYLE(3)

// ───────── 充电：5 小时窗口重置之后，Clawd 插着电池充电 ─────────
// 单位是 sprite 像素，x 从 Clawd 左缘算起。Clawd 就是细条里发呆的那只（右钳子到 x 48），电缆从钳子右边拉到电池：
// 2 格粗、x 48–53，光头时 y 14–15，戴帽子或小芽时跟着胳膊下移 3。电池 17 × 24（x 54–70），脚踩 y=29：顶上 2 行是帽，2 格粗的外框，
// 里面三块 11 × 4 的绿块（块间和左右、底下都留 1 格）。闪电在电池右边（sprite 放在 x 73，画到 x 75–80、y 12–19），停在子代理徽章（x 81）左边。
// 睡着时的 Zs 到 x 51、y 10 为止，在电池左边、电缆上面。电池、电缆和闪电画在 .clawd 外面：睡着时 .clawd 整组半透明，电池要保持原来的浓度
const CG_PALETTE: Palette = { ...SMALL_PALETTE, K: 'cg-k', G: 'cg-g', Y: 'cg-y' }
const CG_BATTERY_X = 54
const CG_BATTERY_Y = 6
const CG_BLOCK_TOPS = [17, 12, 7] // 相对电池顶边，从下往上
const CG_MS = 3000
const cgPct = (ms: number) => +((ms / CG_MS) * 100).toFixed(3)
const CG_BATTERY = [
  ...Array<string>(2).fill('....KKKKKKKKK....'),
  ...Array<string>(2).fill('K'.repeat(17)),
  ...Array<string>(18).fill('KK' + '.'.repeat(13) + 'KK'),
  ...Array<string>(2).fill('K'.repeat(17)),
]
const CG_BOLT = ['.....YYY', '....YYY.', '...YYY..', '..YYYYYY', '.....YY.', '....YY..', '...YY...', '...Y....']

/** 电缆、电池和闪电；drop 是细条里的头部下移（headDrop），电缆跟胳膊一样少移 1。第 0 块在最下面。
 * 一个循环 3 秒：起点（和减少动态时）三块都在，保持 1.5 秒，然后清空，每半秒多一块 */
export const CHARGE = (drop: number): string =>
  `<g class="scene charge" transform="${atPx(0, 0)}">` +
  `<g transform="translate(48 ${14 + (drop && drop - 1)})">${spritePath(['KKKKKK', 'KKKKKK'], CG_PALETTE)}</g>` +
  `<g transform="translate(${CG_BATTERY_X} ${CG_BATTERY_Y})">${spritePath(CG_BATTERY, CG_PALETTE)}` +
  CG_BLOCK_TOPS.map((top, i) => `<g class="cgb cg${i}"><g transform="translate(3 ${top})">${spritePath(Array<string>(4).fill('G'.repeat(11)), CG_PALETTE)}</g></g>`).join('') +
  `</g>` +
  `<g transform="translate(73 12)">${spritePath(CG_BOLT, CG_PALETTE)}</g>` +
  `</g>`

export const CHARGE_STYLE =
  `.charge{transform-box:view-box;transform-origin:0 0;shape-rendering:crispEdges}` +
  // 充电时醒着的 Clawd 和完成时一样眯眼笑，也不戴墨镜；睡着时照常
  `.charging:not(.sleep) .eyes{opacity:0;animation:none}.charging:not(.sleep) .happy{opacity:1}.charging:not(.sleep) .shades{opacity:0;animation:none}` +
  `.cg-k{fill:#D9D4C7}.cg-g{fill:#4CD27A}.cg-y{fill:#FFD43B}` +
  `@media (prefers-color-scheme:light){.cg-k{fill:#3F3B36}.cg-g{fill:#1F9D55}.cg-y{fill:#D99A00}}` +
  `.cgb{opacity:var(--o,1)}` +
  CG_BLOCK_TOPS.map((_, i) => `.cg${i}{animation:cg${i} ${CG_MS}ms steps(1,end) infinite}`).join('') +
  // 第 i 块在 1.5 秒时消失，在 2 + 0.5 i 秒回来
  CG_BLOCK_TOPS.map((_, i) => `@keyframes cg${i}{0%{--o:1}${cgPct(1500)}%{--o:0}${cgPct(2000 + 500 * i)}%,100%{--o:1}}`).join('')

// ───────── 夏天的冰淇淋：空闲时右钳子举着一支，上面的球一点点化掉，化成一滩再变回完整 ─────────
// 11 宽的 sprite，粉球在上、薄荷球在下、华夫脆筒收成尖；脆筒中段落在右钳子（x 43–47，y 17–20）里。冰淇淋占 y 9–26，一滩落在 y 27–28（比 y=29 的地面线高一格，冰块里底边不露出线外），
// 滩的 x 在 44–52：离影子（右缘 x=40）至少 4 格，右缘离冰块内壁（x=56）3 格
const IC_ROWS = 20
const IC_BLANK = '.'.repeat(11)
const icFrame = (rows: string[], y = 0): string[] => {
  const out = [...Array<string>(y).fill(IC_BLANK), ...rows]
  return [...out, ...Array<string>(IC_ROWS - out.length).fill(IC_BLANK)]
}
const IC_TOP = ['...PPPPP...', '..PLPPPPP..', '.PLPPPPPPP.', '.PPPPPPPPP.']
const IC_TOP_SAG = ['...PPPPP...', '.PLPPPPPPP.', 'PPPPPPPPPPP']
const IC_MINT = ['.MMMMMMMMM.', 'MMLMMMMMMMM', 'MMMMMMMMMMM', '.MMMMMMMMM.']
const IC_MINT_DRIP = ['.MMMMMMMPP.', 'MMLMMMMMPPM', 'MMMMMMMMPPM', '.MMMMMMPPM.']
const IC_MINT_STUMP = ['...MMMMM...', '.MMMMMMMMM.']
const IC_CONE = ['..WWWWWWW..', '..WDWDWDW..', '...DWDWD...', '...WDWDW...', '...DWDWD...', '...WDWDW...', '....DWD....', '....WDW....', '....DWD....', '.....W.....']
// down = 戴帽子时胳膊下移的 1/3 格数：脆筒跟着下移，地上那滩不动（脆筒尖插进滩里或被地面截掉）
const icPuddle = (rows: string[], down: number, r18: string, r19: string) => icFrame([...rows.slice(0, 18 - down), r18, r19])
const icFrames = (down: number) => [
  icFrame([...IC_TOP, ...IC_MINT, ...IC_CONE]),
  icFrame([...IC_TOP_SAG, ...IC_MINT_DRIP, ...IC_CONE], 1),
  icPuddle(icFrame([...IC_MINT_DRIP, ...IC_CONE], 4), down, '.....P.....', '...PPPPP...'),
  icPuddle(icFrame([...IC_MINT_STUMP, ...IC_CONE], 6), down, '....PMM....', '.PPPPMMMMM.'),
]
const IC_PALETTE: Palette = { P: 'ic-pink', L: 'ic-hi', M: 'ic-mint', W: 'ic-waffle', D: 'ic-waffle-dk' }
/** 一个循环 8 秒、四幅整图各 2 秒：完整 → 上面的球塌下来淌一道 → 剩一个球和一小滩 → 只剩一截和一大滩；下一轮又是完整的 */
const IC_MS = 8000

const iceCream = (down: number) =>
  `<g class="cone" transform="${atPx(43, 9 + down)}">` + framesSvg(icFrames(down).map(rows => spritePath(rows.slice(0, 21 - down), IC_PALETTE)), IC_MS) + `</g>`
export const ICE_CREAM = iceCream(0)
export const ICE_CREAM_HATTED = iceCream(3)

export const ICE_CREAM_STYLE =
  `.cone{transform-box:view-box;transform-origin:0 0;shape-rendering:crispEdges}` +
  `.ic-pink{fill:#FF8DB8}.ic-hi{fill:#FFC4DA}.ic-mint{fill:#6FE3B8}.ic-waffle{fill:#E0A34E}.ic-waffle-dk{fill:#A8702A}` +
  `@media (prefers-color-scheme:light){.ic-pink{fill:#E8458A}.ic-hi{fill:#F58DB6}.ic-mint{fill:#1DAF80}.ic-waffle{fill:#C98A2E}.ic-waffle-dk{fill:#80501A}}` +
  FRAMES_STYLE(4)

// ───────── 升级的蛋糕：主对话这一轮让 Clawd 升了级，Clawd 对着生日蛋糕吹蜡烛 ─────────
// 63 宽、从 y=0 起：Clawd 在左（钳子到 x -3 和 32，笑眼，身子 y 10–29）；右边两层蛋糕（x 37–60，y 17–28）放在盘子上（x 36–61，盘面就是 y=29 的地面线），
// 下层 24 × 7、上层 14 × 5（x 42–55），上层顶上三支 2 × 4 的蜡烛（x 44–45、48–49、52–53）各顶一朵 2 宽的火苗（y 10–12）。
// 盘子、蛋糕和蜡烛画一次，其余一个循环 3 秒、六幅各 0.5 秒：火苗高 → 火苗矮 → 凑过去（整个人往右挪 2 格，脚还在地上，右钳最右 x 34，离盘子 x 36 隔一格）→ 火灭冒烟 → 退回来、烟升高、彩纸往下落 → 火苗刚回来、彩纸落到最低。
// 第 0 幅（也是减少动态时看到的）是三朵火苗都亮着、彩纸停在最低处；彩纸只在 y < 9 落，从不碰人和蛋糕。6 秒正好两轮。翻身时右缘不超过 63 就不出细条
const CK_MS = 3000
const CK_PALETTE: Palette = { P: 'ck-p', C: 'ck-c', S: 'ck-s', T: 'ck-t', b: 'ck-b', r: '#E5484D', Y: 'ck-y', N: 'ck-n', Q: 'ck-q', g: 'ck-g' }
const CK_BODY = [
  'P'.repeat(24),
  'C'.repeat(24),
  'CrCC'.repeat(6),
  ...Array<string>(2).fill('C'.repeat(24)),
  ...Array<string>(2).fill('S'.repeat(24)),
]
const CK_TOP = ['P'.repeat(14), ...Array<string>(3).fill('C'.repeat(14)), 'S'.repeat(14)]
// 蜡烛 [x, 颜色]；火苗站在烛顶（y 13）上
const CK_CANDLES: [number, string][] = [[44, 'b'], [48, 'r'], [52, 'b']]
const CK_FLAME_TALL = ['YY', 'YY', 'NN']
const CK_FLAME_SHORT = ['YY', 'NN']
// 烟的横向漂移：左边那朵往左、右边那朵往右，三朵之间永远隔 2 格以上
const CK_DRIFT = [-1, 0, 1]
// [x, 第 0 档的 y, 颜色]：每档往下 3 格，最低一档的底边是 y 8
const CK_CONFETTI: [number, number, string][] = [[3, 1, 'r'], [10, 0, 'b'], [19, 1, 'g'], [28, 1, 'Y'], [38, 0, 'g'], [59, 1, 'b']]

/** 63 列的一层画：draw 里用 stamp 往上盖 */
function ckLayer(draw: (stamp: (rows: string[], x0: number, y0: number) => void) => void): string {
  const g = Array.from({ length: 30 }, () => Array<string>(63).fill('.'))
  draw((rows, x0, y0) => rows.forEach((row, y) => [...row].forEach((c, x) => c !== '.' && (g[y0 + y]![x0 + x] = c))))

  return spritePath(g.map(row => row.join('')), CK_PALETTE)
}

// 盘子、蛋糕和蜡烛不动，只画一次
const CK_STILL = ckLayer(stamp => {
  stamp(['T'.repeat(26)], 36, 29)
  stamp(CK_BODY, 37, 22)
  stamp(CK_TOP, 42, 17)
  for (const [x, c] of CK_CANDLES) stamp(Array<string>(4).fill(c.repeat(2)), x, 13)
})

const ckFrame = (i: number) => ckLayer(stamp => {
  const lit = i < 3 || i === 5
  CK_CANDLES.forEach(([x], k) => {
    if (lit) stamp(i === 1 || i === 5 ? CK_FLAME_SHORT : CK_FLAME_TALL, x, i === 1 || i === 5 ? 11 : 10)
    if (i === 3 || i === 4) stamp(['QQ', 'QQ'], x + CK_DRIFT[k]! * (i - 3), i === 3 ? 10 : 7)
  })
  // 彩纸分三档落下；第 0 幅接着第 5 幅，停在最低一档
  const fall = i === 0 ? 2 : i - 3
  if (fall >= 0) CK_CONFETTI.forEach(([x, y, c], k) => stamp([c.repeat(2), c.repeat(2)], x + (k % 2) * fall, y + 3 * fall))
})

const CK_FRAMES = framesSvg([0, 1, 2, 3, 4, 5].map(ckFrame), CK_MS)

// 他有自己的配色，不盖进蛋糕那几层里；凑过去的那 1 秒（第 2、3 幅）由 .ckh 挪
export const CAKE = (head: SmallHead, tie: boolean): string =>
  `<g class="scene cake" transform="${atPx(0, 0)}">` + CK_STILL +
  `<g class="ckh">` + bodyAt(-3, 10, head, tie, 'happy') + clawAt(-3, 18) + clawAt(28, 18) + `</g>` +
  CK_FRAMES + `</g>`

export const CAKE_STYLE =
  `.clawd .cake{transform-box:view-box;transform-origin:0 0}.cake,.cake *{shape-rendering:crispEdges}` +
  // 奶油色在白底上太淡：浅色模式换成自己的深一档；烟和盘子是灰的，也各有浅色配色
  `.ck-p{fill:#FF8DB8}.ck-c{fill:#F6E7C8}.ck-s{fill:#D9BE8A}.ck-t{fill:#E9E5DA}.ck-b{fill:#3B8EEA}.ck-y{fill:#F2C14E}.ck-n{fill:#F28C28}.ck-q{fill:#C9C5BC}.ck-g{fill:#3DBE7A}` +
  `@media (prefers-color-scheme:light){.ck-p{fill:#E8458A}.ck-c{fill:#E6C98C}.ck-s{fill:#B8935A}.ck-t{fill:#8A877F}.ck-b{fill:#2B6FC4}.ck-y{fill:#C98A0A}.ck-n{fill:#E0720F}.ck-q{fill:#8F8C84}.ck-g{fill:#2E9E62}}` +
  FRAMES_STYLE(6) +
  `.ckh{transform:translate(calc(var(--tx,0)*1px),0);animation:ckh ${CK_MS}ms steps(1,end) infinite}` +
  `@keyframes ckh{0%{--tx:0}33.333%{--tx:2}66.667%,100%{--tx:0}}`
