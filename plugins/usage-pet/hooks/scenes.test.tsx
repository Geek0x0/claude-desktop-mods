import { expect, test } from 'claude-code/testing'

import { BELL, COCOA, FLOWERS, FLOWERS_MAX_HEIGHT, FLOWERS_MAX_X, FLOWERS_MIN_X, FLOWERS_STYLE, FRAMES_STYLE, GIFT, ICE, ICE_SHATTER, ICE_STYLE, SLEIGH, JUGGLE, JUGGLE_STYLE, KITE, KITE_CLAWD, KITE_STYLE, RAINBOW, RAINBOW_STYLE, SLEIGH_WIDTH, SMALL_CLAWD, SNOWMAN, SNOWMAN_RIGHT, SKATE_CHIPS, SKATE_ICE, SNOWBOARD, SNOWBOARD_STYLE, SKATES_STYLE, SNOWMAN_STYLE, framesSvg, skateSvg, spritePath } from './scenes'

test('spritePath merges runs and groups by colour', () => {
  const svg = spritePath(['AA.B', 'A..B'], { A: '#111111', B: 'mood-gold' })
  expect((svg.match(/<path/g) ?? []).length).toBe(2)
  expect(svg).toContain('fill="#111111"')
  expect(svg).toContain('class="mood-gold"')
  expect(svg).toContain('M0 0h2v1h-2z')
})

test('spritePath rejects a character missing from the palette', () => {
  expect(() => spritePath(['X'], {})).toThrow()
})

test('BELL and GIFT are rooted at their mood classes', () => {
  expect(BELL.startsWith('<g class="mood-bell" ')).toBe(true)
  expect(GIFT.startsWith('<g class="mood-gift" ')).toBe(true)
})

test('COCOA is rooted at its mood class', () => {
  expect(COCOA.startsWith('<g class="mood-cocoa" ')).toBe(true)
})

test('framesSvg shows only frame 0 at rest', () => {
  const svg = framesSvg(['a', 'b', 'c'], 600)
  expect((svg.match(/class="fr"/g) ?? []).length).toBe(3)
  expect((svg.match(/--o:1/g) ?? []).length).toBe(1)
  expect((svg.match(/--o:0/g) ?? []).length).toBe(2)
  expect(FRAMES_STYLE(3)).toContain('33.333%')
})

test('SLEIGH is a view-box rooted scene that fits in 48px', () => {
  expect(SLEIGH.startsWith('<g class="scene sleigh" transform="')).toBe(true)
  expect(SLEIGH_WIDTH).toBeLessThanOrEqual(48)
  expect((SLEIGH.match(/class="fr"/g) ?? []).length).toBe(4)
})

test('SNOWMAN is a view-box rooted scene right of the claw and shows only the finished snowman at rest', () => {
  expect(SNOWMAN.startsWith('<g class="mood-snowman" transform="')).toBe(true)
  expect(SNOWMAN_RIGHT).toBeLessThanOrEqual(92)
  expect(SNOWMAN_STYLE).toContain('.mood-snowman{transform-box:view-box;transform-origin:0 0')
  expect((SNOWMAN.match(/--o:1/g) ?? []).length).toBe(5)
  expect((SNOWMAN.match(/--o:0/g) ?? []).length).toBe(1)
  for (const name of SNOWMAN.match(/animation-name:(\w+)/g) ?? []) expect(SNOWMAN_STYLE).toContain(`@keyframes ${name.slice(15)}{`)
})

test('冰鞋：每个动画名都有关键帧，刀刃和冰线不低于细条下沿', () => {
  for (const name of SKATES_STYLE.match(/animation:(\w+)/g) ?? []) expect(SKATES_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
  for (const y of (skateSvg(9) + SKATE_ICE + SKATE_CHIPS).matchAll(/y="([\d.]+)" [^>]*height="([\d.]+)"/g)) expect(+y[1]! + +y[2]!).toBeLessThanOrEqual(10)
})

test('ICE_SHATTER is six shards and ICE_STYLE keeps clear of the skating ice line', () => {
  expect((ICE_SHATTER.match(/class="ib-shard"/g) ?? []).length).toBe(6)
  expect(ICE).not.toContain('class="ice"')
  expect(ICE_STYLE).toContain('transform-box:fill-box')
  expect(ICE_STYLE).toContain('light')
})

test('FLOWERS stay in x −15…92, at most 16px high, and rest in full bloom', () => {
  expect(FLOWERS.startsWith('<g class="mood-flowers" transform="')).toBe(true)
  expect(FLOWERS_MIN_X).toBeGreaterThanOrEqual(-15)
  expect(FLOWERS_MAX_X).toBeLessThanOrEqual(92)
  expect(FLOWERS_MAX_HEIGHT).toBeLessThanOrEqual(16)
  expect(FLOWERS_STYLE).toContain('.mood-flowers{transform-box:view-box;transform-origin:0 0')
  // four flowers, each with bloom visible and half-open and bud hidden when animation is off
  expect((FLOWERS.match(/--o:1/g) ?? []).length).toBe(4)
  expect((FLOWERS.match(/--o:0/g) ?? []).length).toBe(8)
  for (const name of FLOWERS.match(/animation-name:([\w-]+)/g) ?? []) expect(FLOWERS_STYLE).toContain(`@keyframes ${name.slice(15)}{`)
})

// Walks the scene's tags and returns the bounding box of every painted pixel, including how far the balls and claws travel in the keyframes
function measure(svg: string, style: string) {
  const range = (name: string, prop: string) => {
    const body = style.match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1]
    if (body === undefined) return [0, 0] as const // another scene's animation
    const vals = [...body.matchAll(new RegExp(`--${prop}:(-?[\\d.]+)`, 'g'))].map(m => +m[1]!)

    return [Math.min(...vals), Math.max(...vals)] as const
  }
  const travel: Record<string, { x: readonly [number, number]; y: readonly [number, number] }> = {
    jb: { x: range('jbx', 'tx'), y: range('jby', 'ty') },
    jc: { x: [0, 0], y: range('jcy', 'ty') },
    sbj: { x: [0, 0], y: range('sbj', 'ty') },
    sbc: { x: [0, 0], y: range('sbc', 'ty') },
    sbs: { x: range('sbs', 'tx'), y: range('sbs', 'ty') },
    rbh: { x: [0, 0], y: range('rbh', 'ty') },
    rbc: { x: [0, 0], y: range('rbc', 'ty') },
  }
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const stack: { dx: number; dy: number; cls: string }[] = [{ dx: 0, dy: 0, cls: '' }]
  for (const tag of svg.match(/<\/g>|<g [^>]*>|<path [^>]*>/g)!) {
    const top = stack[stack.length - 1]!
    if (tag === '</g>') stack.pop()
    else if (tag.startsWith('<g')) {
      const t = tag.match(/transform="translate\(([\d.-]+) ([\d.-]+)\)(?! scale)"/)
      stack.push({ dx: top.dx + (t ? +t[1]! : 0), dy: top.dy + (t ? +t[2]! : 0), cls: tag.match(/class="(\w+)"/)?.[1] ?? '' })
    } else {
      // every animated ancestor adds its own range
      const lv = { x: [0, 0], y: [0, 0] }
      for (const s of stack.filter(s => s.cls in travel)) {
        lv.x = [lv.x[0]! + travel[s.cls]!.x[0], lv.x[1]! + travel[s.cls]!.x[1]]
        lv.y = [lv.y[0]! + travel[s.cls]!.y[0], lv.y[1]! + travel[s.cls]!.y[1]]
      }
      for (const [, x, y, w] of tag.match(/d="([^"]*)"/)![1]!.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) {
        box.x0 = Math.min(box.x0, top.dx + +x! + lv.x[0]!)
        box.x1 = Math.max(box.x1, top.dx + +x! + +w! + lv.x[1]!)
        box.y0 = Math.min(box.y0, top.dy + +y! + lv.y[0]!)
        box.y1 = Math.max(box.y1, top.dy + +y! + 1 + lv.y[1]!)
      }
    }
  }

  return box
}

test('JUGGLE stays inside x 0–48 and y 0–30 at every moment of the loop, and the range is measured from the art', () => {
  const box = measure(JUGGLE, JUGGLE_STYLE)
  expect(box.x0).toBeGreaterThanOrEqual(0)
  expect(box.x1).toBeLessThanOrEqual(48)
  expect(box.y0).toBeGreaterThanOrEqual(0)
  expect(box.y1).toBeLessThanOrEqual(30)
  // the balls really do reach the top of the strip, so the check above would fail with a taller arc
  expect(box.y0).toBeLessThan(4)
  // the measurement can fail: a ball that travels further than the hands are apart is caught
  expect(measure(JUGGLE, JUGGLE_STYLE.replace('50%{--tx:20}', '50%{--tx:40}')).x1).toBeGreaterThan(48)
  expect(JUGGLE.startsWith('<g class="scene juggle" transform="')).toBe(true)
  expect(JUGGLE_STYLE).toContain('.clawd .juggle{transform-box:view-box;transform-origin:0 0}')
})

test('SMALL_CLAWD is a plain front-facing Clawd of at most 24 × 16 with a claw on each side', () => {
  expect(SMALL_CLAWD.length).toBeLessThanOrEqual(16)
  expect(Math.max(...SMALL_CLAWD.map(r => r.length))).toBeLessThanOrEqual(24)
  const mid = SMALL_CLAWD[8]!
  expect(mid.slice(0, 3)).not.toBe('...')
  expect(mid.slice(21)).not.toBe('...')
  expect(SMALL_CLAWD.filter(r => r.includes('E')).length).toBeGreaterThan(0)
  // four legs on the last row
  expect((SMALL_CLAWD[SMALL_CLAWD.length - 1]!.match(/F+/g) ?? []).length).toBe(4)
})

test('JUGGLE rests with three balls at three separate points and one claw pose', () => {
  const balls = [...JUGGLE.matchAll(/class="jb" style="--tx:([\d.-]+);--ty:([\d.-]+)/g)].map(m => `${m[1]},${m[2]}`)
  expect(balls.length).toBe(3)
  expect(new Set(balls).size).toBe(3)
  // the way there and the way back have different heights, so two balls never merge into one when they cross
  const [, there, back] = JUGGLE_STYLE.match(/@keyframes jby\{.*?25%\{--ty:-(\d+);.*?75%\{--ty:-(\d+);/)!
  expect(+there! - +back!).toBeGreaterThanOrEqual(5)
  expect((JUGGLE.match(/class="jc" style="--ty:-2/g) ?? []).length).toBe(2)
  expect(JUGGLE).not.toContain('class="fr"')
})

test('SNOWBOARD stays inside x 0–48 and y 0–30 at every moment, spray and jump included, and rests on the board with no spray', () => {
  const box = measure(SNOWBOARD, SNOWBOARD_STYLE)
  expect(box.x0).toBeGreaterThanOrEqual(0)
  expect(box.x1).toBeLessThanOrEqual(48)
  expect(box.y0).toBeGreaterThanOrEqual(0)
  expect(box.y1).toBeLessThanOrEqual(30)
  // the art really uses the width and the jump really lifts him: a bigger jump or a longer spray would be caught
  expect(box.x1).toBeGreaterThanOrEqual(46)
  expect(box.y1).toBe(30)
  expect(measure(SNOWBOARD, SNOWBOARD_STYLE.replace('--ty:-5', '--ty:-12')).y0).toBeLessThan(measure(SNOWBOARD, SNOWBOARD_STYLE).y0)
  expect(measure(SNOWBOARD, SNOWBOARD_STYLE.replace('--tx:-3', '--tx:-9')).x0).toBeLessThan(0)
  expect(measure(SNOWBOARD, SNOWBOARD_STYLE.replace('--ty:-5', '--ty:-14')).y0).toBeLessThan(0)
  expect(SNOWBOARD.startsWith('<g class="scene snowboard" transform="')).toBe(true)
  expect(SNOWBOARD_STYLE).toContain('.clawd .snowboard{transform-box:view-box;transform-origin:0 0}')
  // no animation: spray is invisible, the jump is at rest height
  expect(SNOWBOARD_STYLE).toContain('.sbs{--o:0;opacity:var(--o)')
  expect(SNOWBOARD_STYLE).toContain('@keyframes sbj{0%,100%{--ty:0}')
  // light mode colours for the pale snow
  expect(SNOWBOARD_STYLE).toContain('@media (prefers-color-scheme:light){.sb-snow{')
  for (const name of SNOWBOARD_STYLE.match(/animation:(\w+)/g) ?? []) expect(SNOWBOARD_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
})

test('RAINBOW stays inside x 0–48 and y 0–30 at every moment, hop and claws included, and the arch starts at the top of the strip', () => {
  const box = measure(RAINBOW, RAINBOW_STYLE)
  expect(box.x0).toBe(0)
  expect(box.x1).toBe(48)
  expect(box.y0).toBe(0)
  expect(box.y1).toBe(30)
  // five bands of rainbow, the cloud and the sparkle classes all exist in the art and the style
  for (const cls of ['rb-r', 'rb-o', 'rb-y', 'rb-g', 'rb-b', 'rb-c', 'rb-c2']) {
    expect(RAINBOW).toContain(`class="${cls}"`)
    expect(RAINBOW_STYLE).toContain(`.${cls}{fill:`)
  }
  // the measurement can fail: a higher hop or taller claws leave the strip, and a hop that is not a pixel or two is caught
  expect(measure(RAINBOW, RAINBOW_STYLE.replace('50%,100%{--ty:-1}', '50%,100%{--ty:-20}')).y0).toBeLessThan(0)
  expect(measure(RAINBOW, RAINBOW_STYLE.replace('to{--ty:1}', 'to{--ty:20}')).y1).toBeGreaterThan(30)
  expect([...RAINBOW_STYLE.matchAll(/@keyframes rbh\{.*?--ty:(-?\d+)\}\}/g)].map(m => +m[1]!)).toEqual([-1])
  expect(RAINBOW.startsWith('<g class="scene rainbow" transform="')).toBe(true)
  expect(RAINBOW_STYLE).toContain('.clawd .rainbow{transform-box:view-box;transform-origin:0 0}')
  // light mode colours for the pale cloud and the yellow
  expect(RAINBOW_STYLE).toContain('@media (prefers-color-scheme:light){')
  for (const name of RAINBOW_STYLE.match(/animation:(\w+)/g) ?? []) expect(RAINBOW_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
})

test('RAINBOW rests complete: Clawd on the ground with his claws up, every sparkle lit, and no confetti', () => {
  expect(RAINBOW_STYLE).toContain('@keyframes rbh{0%{--ty:0}')
  expect(RAINBOW_STYLE).toContain('@keyframes rbc{from{--ty:0}')
  expect(RAINBOW_STYLE).toContain('@keyframes rbs{0%{--o:1}')
  expect(RAINBOW_STYLE).toContain('.rbs{opacity:var(--o,1)}')
  expect(RAINBOW).not.toContain('confetti')
  expect(RAINBOW).not.toContain('class="fr"')
})

// Bounding box of the kite scene (sprite px) over its whole motion: every point of every path (control points included) is pushed through
// the nested translates and the three rotating groups, each sampled across the range its keyframes reach
function measureKite(svg: string, style: string) {
  const angles = (name: string) => {
    const vals = [...(style.match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1] ?? '').matchAll(/--r:(-?[\d.]+)/g)].map(m => +m[1]!)
    const [lo, hi] = [Math.min(...vals), Math.max(...vals)]

    return Array.from({ length: 9 }, (_, i) => lo + ((hi - lo) * i) / 8)
  }
  const spin: Record<string, number[]> = { kt: angles('ktr'), kk: angles('kkr'), kl: angles('klr') }
  const all = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const kite = { ...all }
  const stack: ({ dx: number; dy: number } | { cls: string })[] = []
  for (const tag of svg.match(/<\/g>|<g [^>]*>|<path [^>]*>/g)!) {
    if (tag === '</g>') stack.pop()
    else if (tag.startsWith('<g')) {
      const t = tag.match(/transform="translate\(([\d.-]+) ([\d.-]+)\)"/)
      const cls = tag.match(/class="(\w+)"/)?.[1] ?? ''
      stack.push(cls in spin ? { cls } : { dx: t ? +t[1]! : 0, dy: t ? +t[2]! : 0 })
    } else {
      const pts: [number, number][] = []
      let cx = 0
      let cy = 0
      for (const [, cmd, rest] of tag.match(/d="([^"]*)"/)![1]!.matchAll(/([MLHVQCSZ])([^MLHVQCSZ]*)/g)) {
        const n = (rest!.match(/-?\d*\.?\d+/g) ?? []).map(Number)
        if (cmd === 'H') cx = n.at(-1)!
        else if (cmd === 'V') cy = n.at(-1)!
        if (cmd === 'H' || cmd === 'V') pts.push([cx, cy])
        else for (let i = 0; i + 1 < n.length; i += 2) pts.push([(cx = n[i]!), (cy = n[i + 1]!)])
      }
      const rot = stack.filter((s): s is { cls: string } => 'cls' in s).map(s => spin[s.cls]!)
      const combos = rot.reduce<number[][]>((acc, list) => acc.flatMap(a => list.map(v => [...a, v])), [[]])
      for (const combo of combos)
        for (const [px, py] of pts) {
          let [x, y] = [px, py]
          let k = rot.length
          for (let i = stack.length - 1; i >= 0; i--) {
            const s = stack[i]!
            if ('cls' in s) {
              const a = (combo[--k]! * Math.PI) / 180
              ;[x, y] = [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
            } else [x, y] = [x + s.dx, y + s.dy]
          }
          for (const box of stack.some(s => 'cls' in s && s.cls === 'kk') ? [all, kite] : [all]) {
            box.x0 = Math.min(box.x0, x - 0.5)
            box.x1 = Math.max(box.x1, x + 0.5)
            box.y0 = Math.min(box.y0, y - 0.5)
            box.y1 = Math.max(box.y1, y + 0.5)
          }
        }
    }
  }

  return { all, kite }
}

test('KITE: the kite stays in x 60–92 and the scene in y 0–30 at every moment, measured from the art with its motion', () => {
  const { all, kite } = measureKite(KITE, KITE_STYLE)
  expect(kite.x0).toBeGreaterThanOrEqual(60)
  expect(kite.x1).toBeLessThanOrEqual(92)
  expect(all.y0).toBeGreaterThanOrEqual(0)
  expect(all.y1).toBeLessThanOrEqual(30)
  // the string starts at his claw (x 33–36) and the art really reaches near the top, so a taller kite would be caught
  expect(all.x0).toBeLessThan(36)
  expect(all.y0).toBeLessThan(3)
  // the measurement can fail: a wider swing pushes the scene out of the strip, a wider tilt widens the kite's range
  expect(measureKite(KITE, KITE_STYLE.replace('25%{--r:2}75%{--r:-2}', '25%{--r:40}75%{--r:-40}')).all.y0).toBeLessThan(0)
  expect(measureKite(KITE, KITE_STYLE.replace('25%{--r:6}75%{--r:-6}', '25%{--r:90}75%{--r:-90}')).kite.x1).toBeGreaterThan(kite.x1 + 3)
})

test('KITE: the string ends exactly at the kite tip inside the same swinging group, and he does not move', () => {
  expect(KITE.startsWith('<g class="mood-kite" transform="')).toBe(true)
  expect(KITE_CLAWD.startsWith('<g class="kite-clawd" transform="')).toBe(true)
  const claw = KITE.match(/<g transform="translate\(([\d.]+) ([\d.]+)\)"><g class="kt">/)!
  const string = KITE.match(/class="kt-string" d="M0 0Q[\d.]+ [\d.]+ ([\d.-]+) ([\d.-]+)"/)!
  const tip = KITE.match(/<g transform="translate\(([\d.-]+) ([\d.-]+)\)"><g class="kk">/)!
  expect(tip.slice(1)).toEqual(string.slice(1))
  // string and kite are both inside .kt, which pivots on the claw: its pivot is the translate right outside it
  expect(KITE.indexOf('class="kt-string"')).toBeGreaterThan(KITE.indexOf('class="kt"'))
  expect(KITE.indexOf('class="kk"')).toBeGreaterThan(KITE.indexOf('class="kt"'))
  // the claw top is the string start: his raised right claw is in x 33–35, rows 15–18, and the small Clawd does not animate
  expect(+claw[1]!).toBeGreaterThanOrEqual(33)
  expect(+claw[1]!).toBeLessThanOrEqual(36)
  expect(+claw[2]!).toBe(15)
  expect(KITE_CLAWD).not.toContain('class="jc"')
  expect(KITE_STYLE).not.toMatch(/\.kite-clawd\{[^}]*animation/)
  // reduced motion and rest: every spin starts at 0, and scaled roots use the whole canvas
  for (const name of ['ktr', 'kkr', 'klr']) expect(KITE_STYLE).toContain(`@keyframes ${name}{0%,100%{--r:0}`)
  expect(KITE_STYLE).toContain('.clawd .kite-clawd,.clawd .mood-kite{transform-box:view-box;transform-origin:0 0}')
  expect(KITE_STYLE).toContain('.clawd .kt,.clawd .kk,.clawd .kl{transform-box:view-box;transform-origin:0 0')
  // colours that show on white as well as on dark
  expect(KITE_STYLE).toContain('@media (prefers-color-scheme:light){.kt-string,.kt-tail{stroke:')
  expect(KITE_STYLE).toContain('.kt-gold{fill:#C98A0A}')
})
