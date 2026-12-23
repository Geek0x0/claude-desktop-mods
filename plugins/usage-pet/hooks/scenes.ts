// 节日小场景的像素画：用字符网格写 sprite，转成紧凑的 SVG path。
// 1 个 sprite 像素 = 1/3 格 = 细条上的 1 个 CSS 像素。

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
const atPx = (x: number, y: number) => `translate(${+(x / 3).toFixed(3)} ${+(y / 3).toFixed(3)}) scale(.33333)`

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
