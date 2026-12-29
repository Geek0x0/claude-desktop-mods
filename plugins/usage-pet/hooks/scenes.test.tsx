import { expect, test } from 'claude-code/testing'

import { SMALL_HATS } from './hats'
import { BELL, CAKE as cakeArt, CAKE_STYLE, SI_CLAW, FISHING as fishingArt, FISHING_STYLE, CHARGE, CHARGE_STYLE, COCOA, FIRE, FIRE_BESIDE_ICE, FIRE_BOXES, FIRE_MAX_HEIGHT, FIRE_MAX_X, FIRE_MIN_X, FIRE_STYLE, FLOWERS, FLOWERS_MAX_HEIGHT, FLOWERS_MAX_X, FLOWERS_MIN_X, FLOWERS_STYLE, FRAMES_STYLE, GIFT, ICE_CREAM, ICE_CREAM_HATTED, ICE_CREAM_STYLE, ICE, ICE_SHATTER, ICE_STYLE, SLEIGH, JUGGLE, JUGGLE_STYLE, smallIdleClawd, REVIEW as reviewArt, REVIEW_STYLE, KITE, KITE_CLAWD as kiteClawdArt, KITE_STYLE, MERGED as mergedArt, MERGED_STYLE, RAINBOW as rainbowArt, RAINBOW_STYLE, ROCKET as rocketArt, ROCKET_STYLE, SLEIGH_WIDTH, SMALL_PALETTE, SNOWMAN, SNOWMAN_RIGHT, SKATE_CHIPS, SKATE_ICE, SNOWBOARD as snowboardArt, SNOWBOARD_STYLE, SURF as surfArt, SURF_STYLE, SKATES_STYLE, SNOWMAN_STYLE, framesSvg, skateSvg, spritePath } from './scenes'

// One head for the scenery of each scene; every reachable head is checked further down
const FISHING = fishingArt('cap', true)
const REVIEW = reviewArt('bare', true)
const SNOWBOARD = snowboardArt('beanie', true)
const SURF = surfArt('cap', true)
const RAINBOW = rainbowArt('cap', true)
const ROCKET = rocketArt('cap', true)
const MERGED = mergedArt('cap', true)
const CAKE = cakeArt('cap', true)
const KITE_CLAWD = kiteClawdArt('cap', true)
/** Clawd's own fill colours: the body's and the claw's */
const clawdFills = (head: Parameters<typeof smallIdleClawd>[0]) => [
  ...Object.values(SMALL_PALETTE), ...[...smallIdleClawd(head, true).matchAll(/fill="([^"]+)"/g)].map(m => m[1]!),
]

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

test('ICE_CREAM is four whole pictures, rests on the whole cone, and stays inside the ice block', () => {
  expect(ICE_CREAM.startsWith('<g class="cone" transform="')).toBe(true)
  expect((ICE_CREAM.match(/class="fr"/g) ?? []).length).toBe(4)
  expect((ICE_CREAM.match(/--o:1/g) ?? []).length).toBe(1)
  expect(ICE_CREAM_STYLE).toContain(FRAMES_STYLE(4))
  expect(ICE_CREAM_STYLE).toContain('@media (prefers-color-scheme:light)')
  // placed at x=43, 11 wide: the right edge (54) is inside the ice wall (56) and clear of Clawd's shadow (right edge 40)
  expect(ICE_CREAM).toContain('translate(14.333 3)')
  // origin y=9: the lowest painted row of every frame (row 19) is y=28, so the puddle stays inside the ice block's bottom edge
  for (const d of ICE_CREAM.matchAll(/d="([^"]+)"/g)) for (const y of d[1]!.matchAll(/M\d+ (\d+)h/g)) expect(9 + +y[1]!).toBeLessThanOrEqual(28)
  // held 3px lower under a hat: the cone moves, the puddle stays on the ground line
  expect(ICE_CREAM_HATTED).toContain('translate(14.333 4)')
  for (const d of ICE_CREAM_HATTED.matchAll(/d="([^"]+)"/g)) for (const y of d[1]!.matchAll(/M\d+ (\d+)h/g)) expect(12 + +y[1]!).toBeLessThanOrEqual(29)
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
function measure(svg: string, style: string, skip: string[] = []) {
  const range = (name: string, prop: string) => {
    const body = style.match(new RegExp(`@keyframes ${name}\\{(.*?)\\}\\}`))?.[1]
    if (body === undefined) return [0, 0] as const // another scene's animation
    const vals = [...body.matchAll(new RegExp(`--${prop}:(-?[\\d.]+)`, 'g'))].map(m => +m[1]!)

    return [Math.min(...vals), Math.max(...vals)] as const
  }
  const travel: Record<string, { x: readonly [number, number]; y: readonly [number, number] }> = {
    jb: { x: range('jb', 'tx'), y: range('jb', 'ty') },
    jc: { x: [0, 0], y: range('jcy', 'ty') },
    rbh: { x: [0, 0], y: range('rbh', 'ty') },
    rbc: { x: [0, 0], y: range('rbc', 'ty') },
    rkr: { x: range('rkr', 'tx'), y: range('rkr', 'ty') },
    rkc: { x: [0, 0], y: range('rkc', 'ty') },
    rkd: { x: [0, 0], y: range('rkd', 'ty') },
    rks1: { x: range('rks1', 'tx'), y: range('rks1', 'ty') },
    rks2: { x: range('rks2', 'tx'), y: range('rks2', 'ty') },
    mgh: { x: [0, 0], y: range('mgh', 'ty') },
    rvp: { x: [0, 0], y: range('rvp', 'ty') },
    mgf: { x: range('mgf', 'tx'), y: range('mgf', 'ty') },
  }
  const box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }
  const stack: { dx: number; dy: number; cls: string }[] = [{ dx: 0, dy: 0, cls: '' }]
  for (const tag of svg.match(/<\/g>|<g [^>]*>|<path [^>]*>/g)!) {
    const top = stack[stack.length - 1]!
    if (tag === '</g>') stack.pop()
    else if (tag.startsWith('<g')) {
      const t = tag.match(/transform="translate\(([\d.-]+) ([\d.-]+)\)(?! scale)"/)
      stack.push({ dx: top.dx + (t ? +t[1]! : 0), dy: top.dy + (t ? +t[2]! : 0), cls: tag.match(/class="(\w+)"/)?.[1] ?? '' })
    } else if (!stack.some(s => skip.includes(s.cls))) {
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

// Every painted cell of a piece of a scene, moved by (dx, dy)
const cellsAt = (part: string, dx = 0, dy = 0) =>
  paintedBoxes(part).flatMap(b => Array.from({ length: b.right - b.x }, (_, i) => ({ x: b.x + i + dx, y: b.y + dy, cls: b.cls })))
// Clawd's own colours as they are, every other class with a fill in both themes
function themed(svg: string, style: string) {
  const [dark, light] = style.split('@media (prefers-color-scheme:light){')
  for (const [, cls] of svg.matchAll(/<path class="([\w-]+)"/g)) {
    expect(dark).toContain(`.${cls}{fill:`)
    // the pale faces of the colour shared by both themes are the only ones allowed to stay
    if (cls !== 'mg-w' && cls !== 'rb-r') expect(light).toContain(`.${cls}{fill:`)
  }
}

// Every head he can wear idle, with and without the bow tie
const JUGGLERS = (['bare', 'sprout', 'cap', 'nightcap', 'santa', 'tophat', 'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig', 'beanie'] as const).flatMap(head =>
  [false, true].map(tie => ({ head, tie, svg: JUGGLE(head, tie) })),
)

test('JUGGLE stays inside x 0–48 and y 0–30 at every moment of the loop, and the range is measured from the art', () => {
  // the balls swing wider than the claws (x 6–41) and the pompom
  for (const { svg } of JUGGLERS) expect(measure(svg, JUGGLE_STYLE)).toEqual({ x0: 4, x1: 44, y0: 0, y1: 30 })
  // the measurement can fail: a ball thrown further or higher leaves the strip
  const { svg } = JUGGLERS[0]!
  expect(measure(svg, JUGGLE_STYLE.replace('--tx:35;', '--tx:49;')).x1).toBeGreaterThan(48)
  expect(measure(svg, JUGGLE_STYLE.replace('--ty:-11}', '--ty:-20}')).y0).toBeLessThan(0)
  expect(JUGGLE_STYLE).toContain('.clawd .juggle{transform-box:view-box;transform-origin:0 0}')
  for (const { head, tie, svg } of JUGGLERS) {
    expect(svg.startsWith('<g class="scene juggle" transform="')).toBe(true)
    // hat-fur's fill comes with the document, not with the scene (see band.test)
    themed(svg.replaceAll('<path class="hat-fur"', '<path'), JUGGLE_STYLE)
    expect(svg).toContain(`<g transform="translate(6 8)">${smallIdleClawd(head, tie, 'open', undefined, true)}</g>`)
    expect(svg).not.toContain('mood-hat')
  }
})

test('JUGGLE: at every step the three balls stay apart, under the top edge and off his eyes; at rest three points and one claw pose', () => {
  const table = [...JUGGLE_STYLE.match(/@keyframes jb\{(.*?\})\}/)![1]!.matchAll(/([\d.]+)%\{--tx:(-?\d+);--ty:(-?\d+)\}/g)].map(m => [+m[2]!, +m[3]!] as const)
  const steps = table.length - 1
  expect(table[steps]).toEqual(table[0])
  const ms = +/\.jb\{animation:jb (\d+)ms steps\(1,end\)/.exec(JUGGLE_STYLE)![1]!
  for (const { head, svg } of JUGGLERS) {
  const balls = [...svg.matchAll(/<g class="jb" style="--tx:(-?\d+);--ty:(-?\d+);animation-delay:-([\d.]+)ms"><g transform="translate\((\d+) (\d+)\)">(.*?)<\/g><\/g>/g)]
  expect(balls.length).toBe(3)
  // two 3 × 4 eyes, two rows higher on the bare head
  const top = 8 + (head === 'bare' ? 6 : 8)
  const eyes = new Set([15, 30].flatMap(x => Array.from({ length: 12 }, (_, i) => `${x + (i % 3)},${top + Math.floor(i / 3)}`)))
  const dark = new Set(cellsAt(/<g transform="translate\(6 8\)">(.*?)<\/g>/.exec(svg)![1]!, 6, 8).filter(c => (c.cls === '#231511' || c.cls === '#F6E7DC') && (!(head in SMALL_HATS) || c.y >= 14)).map(c => `${c.x},${c.y}`))
  expect(dark).toEqual(eyes)
  const at = (i: number, step: number) => {
    const [, , , delay, x, y, art] = balls[i]!
    const [tx, ty] = table[(step + Math.floor((+delay! / ms) * steps)) % steps]!

    return cellsAt(art!, +x! + tx, +y! + ty)
  }
  const bad: string[] = []
  for (let step = 0; step < steps; step++) {
    const taken = new Set<string>()
    for (let i = 0; i < 3; i++) for (const c of at(i, step)) {
      // collected, not asserted cell by cell: 16 scenes of that many expects time the test out
      if (c.x < 0 || c.x > 47 || c.y < 0 || c.y > 29 || eyes.has(`${c.x},${c.y}`) || taken.has(`${c.x},${c.y}`)) bad.push(`${step}: ${c.x},${c.y}`)
      taken.add(`${c.x},${c.y}`)
    }
  }
  expect(bad).toEqual([])
  // the rest picture is frame 0 of the loop
  const rest = balls.map(m => `${m[1]},${m[2]}`)
  expect(new Set(rest).size).toBe(3)
  balls.forEach((m, i) => expect(at(i, 0)).toEqual(cellsAt(m[6]!, +m[4]! + +m[1]!, +m[5]! + +m[2]!)))
  expect((svg.match(/class="jc" style="--ty:0;/g) ?? []).length).toBe(2)
  expect(svg).not.toContain('class="fr"')
  }
})

// The snowboard scene read back from its markup and style: every moving layer's offsets come from the CSS, so a changed keyframe changes what is checked
function snowboard(svg = SNOWBOARD, style = SNOWBOARD_STYLE) {
  const cells = (part: string) => paintedBoxes(part).flatMap(b => Array.from({ length: b.right - b.x }, (_, i) => ({ x: b.x + i, y: b.y, cls: b.cls })))
  // every <g class="name">…</g> with its whole content
  const layers = (name: string) =>
    [...svg.matchAll(new RegExp(`<g class="${name}"[^>]*>`, 'g'))].map(m => {
      const tag = /<g [^>]*>|<\/g>/g
      tag.lastIndex = m.index!
      let depth = 0
      for (let t = tag.exec(svg)!; ; t = tag.exec(svg)!) if ((depth += t[0] === '</g>' ? -1 : 1) === 0) return svg.slice(m.index!, tag.lastIndex)
    })
  const num = (re: RegExp, from = style) => +re.exec(from)![1]!
  const move = <T extends { x: number; y: number }>(list: T[], dx: number, dy: number) => list.map(c => ({ ...c, x: c.x + dx, y: c.y + dy }))
  const clip = /<clipPath id="sb-clip"><rect width="(\d+)" height="(\d+)"\/><\/clipPath><g clip-path="url\(#sb-clip\)">/.exec(svg)
  const inClip = (c: { x: number; y: number }) => !clip || (c.x >= 0 && c.x < +clip[1]! && c.y >= 0 && c.y < +clip[2]!)
  // snow is the only layer that neither moves nor sits in a named group
  const snow = cells(svg).filter(c => ['sb-snow', 'sb-snow2', 'sb-speck'].includes(c.cls) && c.y >= 25)
  const lift = (name: string) => -num(new RegExp(`@keyframes ${name}\\{.*?57%\\{--ty:(-?\\d+)`))
  const body = cells(layers('sbb')[0]!)
  const board = cells(layers('sbj')[0]!)
  const tree = layers('sbt')[0]!
  const treeSteps = num(/sbtx \d+ms steps\((\d+),end\)/)
  const from = num(/@keyframes sbtx\{0%\{--tx:(-?\d+)\}/)
  const to = num(/@keyframes sbtx\{0%\{--tx:-?\d+\}100%\{--tx:(-?\d+)\}/)
  const [, t1, t2] = /@keyframes sbty\{0%\{--ty:0\}([\d.]+)%\{--ty:-1\}([\d.]+)%,100%\{--ty:-2\}\}/.exec(style)!
  // the whole path, one entry per step
  const treePath = Array.from({ length: treeSteps }, (_, n) => {
    const dy = (n / treeSteps) * 100 >= +t2! - 0.01 ? -2 : (n / treeSteps) * 100 >= +t1! - 0.01 ? -1 : 0

    return move(cells(tree), from + ((to - from) * n) / treeSteps, dy)
  })
  const [, xSteps, ySteps] = /animation-timing-function:steps\((\d+),end\),steps\((\d+),end\)/.exec(style)!
  const drift = num(/@keyframes sbfx\{0%\{--tx:0\}100%\{--tx:(-?\d+)\}/)
  const fall = num(/@keyframes sbfy\{0%\{--ty:0\}100%\{--ty:(-?\d+)\}/)
  const flakes = layers('sbf')
  const flakePaths = flakes.map(f => Array.from({ length: +ySteps! }, (_, n) => move(cells(f), (drift * Math.floor((n * +xSteps!) / +ySteps!)) / +xSteps!, (fall * n) / +ySteps!)))
  // what is on screen with no animation: the inline --tx/--ty
  const resting = (part: string) => move(cells(part), num(/--tx:(-?\d+)/, part), /--ty:/.test(part) ? num(/--ty:(-?\d+)/, part) : 0)
  const still = [...snow, ...body, ...board, ...layers('sbc').flatMap(cells)]

  return { cells, layers, num, move, clip, inClip, snow, lift, body, board, tree, treePath, treeSteps, from, to, flakes, flakePaths, resting, still }
}
const covers = (list: { x: number; y: number }[], c: { x: number; y: number }) => list.some(o => o.x === c.x && o.y === c.y)
const inside = (list: { x: number; y: number }[]) => list.every(c => c.x >= 0 && c.x <= 47 && c.y >= 0 && c.y <= 29)

test('SNOWBOARD: every painted cell stays in x 0–47 and y 0–29, at the top of the jump and along the whole tree and flake paths', () => {
  const s = snowboard()
  expect(SNOWBOARD.startsWith('<g class="scene snowboard" transform="')).toBe(true)
  expect(SNOWBOARD_STYLE).toContain('.clawd .snowboard{transform-box:view-box;transform-origin:0 0}')
  const spray = s.layers('sbs').map(s.cells)
  const [tx, ty] = [s.num(/@keyframes sbs\{.*?70%,100%\{--o:0;--tx:(-?\d+)/), s.num(/@keyframes sbs\{.*?70%,100%\{[^}]*--ty:(-?\d+)/)]
  for (const t of [0, 1]) expect(inside(spray.flatMap(c => s.move(c, t * tx, t * ty)))).toBe(true)
  expect(inside(s.snow)).toBe(true)
  // the jump: body and claws rise together (the claws 1px more while they bob), the board further
  const claws = s.layers('sbc').flatMap(s.cells)
  for (const up of [0, 1]) {
    expect(inside(s.move(s.body, 0, -s.lift('sbb') * up))).toBe(true)
    expect(inside(s.move(claws, 0, -s.lift('sbb') * up - 1))).toBe(true)
    expect(inside(s.move(s.board, 0, -s.lift('sbj') * up))).toBe(true)
  }
  expect(s.lift('sbj')).toBe(3)
  // the pompom is 4px under the top at the height of the jump; a much higher jump would cut it off
  expect(Math.min(...s.move(s.body, 0, -s.lift('sbb')).map(c => c.y))).toBe(4)
  const higher = snowboard(SNOWBOARD, SNOWBOARD_STYLE.replace('57%{--ty:-1', '57%{--ty:-6'))
  expect(inside(higher.move(higher.body, 0, -higher.lift('sbb')))).toBe(false)
  // tree and flakes are cut at the edges of the picture, so they slide in and out
  expect(s.clip!.slice(1)).toEqual(['48', '30'])
  const moving = SNOWBOARD.slice(SNOWBOARD.indexOf('<g clip-path'), SNOWBOARD.indexOf('<g transform="translate(0 25)">'))
  expect(moving).toContain(s.tree)
  for (const f of s.flakes) expect(moving).toContain(f)
  for (const path of [s.treePath, ...s.flakePaths]) for (const step of path) expect(inside(step.filter(s.inClip))).toBe(true)
  const unclipped = snowboard(SNOWBOARD.replace('<clipPath id="sb-clip">', '<clipPath id="other">'))
  expect(unclipped.treePath.every(step => inside(step.filter(unclipped.inClip)))).toBe(false)
  // the tree starts wholly right of the picture and ends wholly left of it, so the loop closes unseen
  expect(s.treeSteps).toBe(s.from - s.to)
  expect(s.move(s.cells(s.tree), s.from, 0).every(c => c.x > 47)).toBe(true)
  expect(s.move(s.cells(s.tree), s.to, -2).every(c => c.x < 0)).toBe(true)
  // a flake starts above the picture and ends off it or behind the snow
  const hidden = (step: { x: number; y: number }[]) => step.every(c => !s.inClip(c) || covers(s.snow, c))
  for (const path of s.flakePaths) {
    expect(path[0]!.every(c => c.y < 0)).toBe(true)
    expect(hidden(path.at(-1)!)).toBe(true)
  }
  const short = snowboard(SNOWBOARD, SNOWBOARD_STYLE.replace('100%{--ty:32}', '100%{--ty:16}'))
  expect(short.flakePaths.every(path => hidden(path.at(-1)!))).toBe(false)
})

test('SNOWBOARD: 3/4 Clawd centred on x 24 with his feet on the board through the jump, hat and goggles above his eyes', () => {
  const s = snowboard()
  expect(SNOWBOARD).toContain(`<g transform="translate(6 5)">${smallIdleClawd('beanie', true)}</g>`)
  const claws = s.layers('sbc').map(s.cells)
  expect(claws.map(c => [Math.min(...c.map(p => p.x)), Math.min(...c.map(p => p.y))])).toEqual([[6, 13], [37, 16]])
  const skin = s.body.filter(c => c.cls.startsWith('#'))
  const feet = Math.max(...skin.map(c => c.y))
  const legs = [...new Set(skin.filter(c => c.y === feet).map(c => c.x))]
  expect(legs.length).toBe(8)
  // at rest the board starts in the row under his feet; in the air it hides at most 2px of leg and never drops below it
  for (const x of legs) expect(s.board.some(c => c.x === x && c.y === feet + 1)).toBe(true)
  const curve = (name: string) => SNOWBOARD_STYLE.match(new RegExp(`@keyframes ${name}\\{.*?\\}\\}`))![0].replace(name, '').replace(/--ty:-\d+/, '')
  expect(curve('sbb')).toBe(curve('sbj'))
  const tucked = s.lift('sbj') - s.lift('sbb')
  expect(tucked).toBeGreaterThanOrEqual(0)
  expect(tucked).toBeLessThanOrEqual(2)
  const air = s.move(s.board, 0, -s.lift('sbj'))
  for (const x of legs) for (let y = feet - s.lift('sbb') - tucked + 1; y <= feet - s.lift('sbb'); y++) expect(air.some(c => c.x === x && c.y === y)).toBe(true)
  // the goggles sit on the beanie's crown, above its brim; the eyes are well below
  const xs = (cls: string) => s.body.filter(c => c.cls === cls)
  const brim = xs('#8FD9C2')
  expect([Math.min(...brim.map(c => c.x)), Math.max(...brim.map(c => c.x))]).toEqual([10, 37])
  for (const cls of ['sb-gold', 'sb-lens', 'sb-lens2', 'sb-glint']) expect(xs(cls).length).toBeGreaterThan(0)
  const goggles = s.body.filter(c => c.cls.startsWith('sb-'))
  expect(Math.max(...goggles.map(c => c.y))).toBe(Math.min(...brim.map(c => c.y)) - 1)
  const eyes = Math.min(...s.body.filter(c => c.cls === '#231511' || c.cls === '#F6E7DC').map(c => c.y))
  expect(Math.max(...goggles.map(c => c.y))).toBeLessThan(eyes - 2)
  // any other head is drawn without them
  expect(snowboardArt('nightcap', true)).not.toContain('sb-lens')
})

test('SNOWBOARD: snow 3–5px thick stepping down, pine and flakes behind him, resting picture, whole-pixel loops and light colours', () => {
  const s = snowboard()
  const depth = Array.from({ length: 48 }, (_, x) => s.snow.filter(c => c.x === x).length)
  expect(depth).toEqual(depth.map((_, x) => (x < 16 ? 5 : x < 32 ? 4 : 3)))
  expect(s.snow.filter(c => c.cls === 'sb-snow').length).toBe(48)
  // drawn back to front
  const order = ['class="sbt"', 'class="sbf"', 'translate(0 25)', 'class="sbb"', 'class="sbs"', 'class="sbj"'].map(m => SNOWBOARD.indexOf(m))
  expect(order).toEqual([...order].sort((a, b) => a - b))
  expect(order[0]).toBeGreaterThan(0)
  expect(s.flakes.length).toBe(6)
  for (const f of s.flakes) expect([1, 4]).toContain(s.cells(f).length)
  // resting (also reduced motion): the tree stands clear of him and at least four flakes show
  const seen = (part: string) => s.resting(part).filter(c => s.inClip(c) && !covers(s.still, c))
  expect(seen(s.tree).length).toBeGreaterThan(s.cells(s.tree).length / 2)
  expect(s.flakes.filter(f => seen(f).length > 0).length).toBeGreaterThanOrEqual(4)
  expect(SNOWBOARD_STYLE).toContain('.sbs{--o:0;opacity:var(--o)')
  expect(SNOWBOARD_STYLE).toContain('@keyframes sbj{0%,100%{--ty:0}')
  // the first animated frame is that same picture: each delay lands in the step the inline offsets show
  const duration = s.num(/sbtx (\d+)ms/)
  const at = (delay: number, steps: number) => Math.floor((delay / duration) * steps)
  expect(s.from + ((s.to - s.from) * at(s.num(/\.sbt\{[^}]*animation-delay:-([\d.]+)ms/), s.treeSteps)) / s.treeSteps).toBe(s.num(/--tx:(-?\d+)/, s.tree))
  for (const f of s.flakes) {
    const delay = s.num(/animation-delay:-([\d.]+)ms/, f)
    expect([-Math.floor(at(delay, 32) / 2), at(delay, 32)]).toEqual([s.num(/--tx:(-?\d+)/, f), s.num(/--ty:(-?\d+)/, f)])
  }
  // whole pixels, and every loop fits a whole number of times into the longest
  expect(s.treeSteps).toBe(Math.abs(s.to - s.from))
  expect(SNOWBOARD_STYLE).toContain('animation-timing-function:steps(16,end),steps(32,end)')
  expect(duration % s.num(/animation:sbj (\d+)ms/)).toBe(0)
  const names = [...SNOWBOARD_STYLE.matchAll(/(?<=animation(?:-name)?:|infinite,|sbfx,)sb\w+/g)].map(m => m[0])
  expect(new Set(names)).toEqual(new Set(['sbj', 'sbb', 'sbc', 'sbs', 'sbtx', 'sbty', 'sbfx', 'sbfy']))
  for (const name of names) expect(SNOWBOARD_STYLE).toContain(`@keyframes ${name}{`)
  // colours: Clawd's own, everything else a class with a dark and a light value
  const [dark, light] = SNOWBOARD_STYLE.split('@media (prefers-color-scheme:light)')
  for (const [, hex] of SNOWBOARD.matchAll(/fill="([^"]+)"/g)) expect(clawdFills('beanie')).toContain(hex)
  const used = new Set([...SNOWBOARD.matchAll(/class="(sb-[\w]+)"/g)].map(m => m[1]!))
  expect(used.size).toBe(13)
  for (const cls of used) {
    expect(dark).toContain(`.${cls}{fill:`)
    expect(light).toContain(`.${cls}{fill:`)
  }
})

// The surf scene read back from its markup and style, like the snowboard: offsets come from the CSS, so a changed keyframe changes what is checked
function surf(svg = SURF, style = SURF_STYLE) {
  const cells = (part: string) => paintedBoxes(part).flatMap(b => Array.from({ length: b.right - b.x }, (_, i) => ({ x: b.x + i, y: b.y, cls: b.cls })))
  const layers = (name: string) =>
    [...svg.matchAll(new RegExp(`<g class="${name}(?: [^"]*)?"[^>]*>`, 'g'))].map(m => {
      const tag = /<g [^>]*>|<\/g>/g
      tag.lastIndex = m.index!
      let depth = 0
      for (let t = tag.exec(svg)!; ; t = tag.exec(svg)!) if ((depth += t[0] === '</g>' ? -1 : 1) === 0) return svg.slice(m.index!, tag.lastIndex)
    })
  const num = (re: RegExp, from = style) => +re.exec(from)![1]!
  const move = <T extends { x: number; y: number }>(list: T[], dx: number, dy: number) => list.map(c => ({ ...c, x: c.x + dx, y: c.y + dy }))
  // the two ends of an animation that goes 0 → end → 0
  const reach = (name: string, prop = 'ty') => num(new RegExp(`@keyframes ${name}\\{0%,100%\\{--${prop}:0\\}50%\\{--${prop}:(-?\\d+)\\}`))
  const clip = /<clipPath id="sf-clip"><rect width="(\d+)" height="(\d+)"\/><\/clipPath><g clip-path="url\(#sf-clip\)">/.exec(svg)
  const inClip = (c: { x: number; y: number }) => !clip || (c.x >= 0 && c.x < +clip[1]! && c.y >= 0 && c.y < +clip[2]!)
  const island = layers('sfi')[0]!
  const bob = layers('sfb')[0]!
  const all = cells(bob)
  // the streaks are wider than the picture: their clip keeps them off the stepped corner
  const streakWidth = num(/<clipPath id="sf-water"><rect width="(\d+)"/, svg)
  const streaks = cells(layers('sfw')[0]!)
  const water = [...cells(bob.replace(layers('sfw')[0]!, '')), ...streaks.filter(c => c.x < streakWidth)].filter(c => (c.cls === 'sf-deep' || c.cls === 'sf-lite') && c.y >= 26)
  const skin = all.filter(c => c.cls.startsWith('#'))
  const board = all.filter(c => c.y >= 22 && c.y <= 25 && (c.cls === 'sf-y' || c.cls === 'sf-red'))
  const claws = [...layers('sfc'), ...layers('sfd')]
  const steps = num(/sfi \d+ms steps\((\d+),end\)/)
  const [from, to] = [num(/@keyframes sfi\{0%\{--tx:(-?\d+)\}/), num(/@keyframes sfi\{0%\{--tx:-?\d+\}100%\{--tx:(-?\d+)\}/)]
  const path = Array.from({ length: steps }, (_, n) => move(cells(island), from + ((to - from) * n) / steps, 0))

  return { cells, layers, num, move, reach, clip, inClip, island, bob, all, water, skin, board, claws, steps, from, to, path }
}

test('SURF: every painted cell stays in x 0–47 and y 0–29 at both ends of the bob and along the island path, which starts and ends unseen', () => {
  const s = surf()
  expect(SURF.startsWith('<g class="scene surf" transform="')).toBe(true)
  expect(SURF_STYLE).toContain('.clawd .surf{transform-box:view-box;transform-origin:0 0}')
  expect(SURF.length).toBeLessThan(16000)
  expect(s.clip!.slice(1)).toEqual(['48', '30'])
  const up = s.reach('sfb')
  expect(up).toBe(-1)
  const spray = s.layers('sfs').flatMap(s.cells)
  const lip = s.cells(s.layers('sfl')[0]!)
  const claws = s.claws.map(s.cells)
  for (const dy of [0, up]) {
    // the water is drawn one row past the picture and the clip trims it, everything else fits by itself
    expect(inside(s.move([...s.skin, ...s.board, ...spray], 0, dy))).toBe(true)
    for (const dx of [0, s.reach('sfl', 'tx')]) expect(inside(s.move(lip, dx, dy))).toBe(true)
    claws.forEach((c, i) => expect(inside(s.move(c, 0, dy + s.reach(i ? 'sfd' : 'sfc')))).toBe(true))
  }
  for (const step of s.path) expect(inside(step.filter(s.inClip))).toBe(true)
  // the island starts wholly right of the picture and ends wholly left of it, so it enters and leaves at the edges
  expect(s.steps).toBe(s.from - s.to)
  expect(s.move(s.cells(s.island), s.from, 0).every(c => c.x > 47)).toBe(true)
  expect(s.move(s.cells(s.island), s.to, 0).every(c => c.x < 0)).toBe(true)
  // the measurement can fail
  const high = surf(SURF, SURF_STYLE.replace('50%{--ty:-1}', '50%{--ty:-5}'))
  expect(inside(high.move(high.skin, 0, high.reach('sfb')))).toBe(false)
  const near = surf(SURF, SURF_STYLE.replace('100%{--tx:-9}', '100%{--tx:0}'))
  expect(near.move(near.cells(near.island), near.to, 0).every(c => c.x < 0)).toBe(false)
  const unclipped = surf(SURF.replace('<clipPath id="sf-clip">', '<clipPath id="other">'))
  expect(unclipped.path.every(step => inside(step.filter(unclipped.inClip)))).toBe(false)
})

test('SURF: 3/4 Clawd in sunglasses, feet on the board and the board on the water through the bob, claws taking turns', () => {
  const s = surf()
  expect(s.bob).toContain(`<g transform="translate(7 4)">${smallIdleClawd('cap', true)}</g>`)
  const claws = s.claws.map(s.cells)
  expect(claws.map(c => [Math.min(...c.map(p => p.x)), Math.min(...c.map(p => p.y))])).toEqual([[7, 13], [38, 12]])
  expect([s.reach('sfc'), s.reach('sfd')]).toEqual([-2, 2])
  const feet = Math.max(...s.skin.map(c => c.y))
  const legs = [...new Set(s.skin.filter(c => c.y === feet).map(c => c.x))]
  expect(legs.length).toBe(8)
  // Clawd, board and water are one bobbing group, so these rows hold at every moment
  for (const x of legs) {
    for (const y of [feet + 1, feet + 2]) expect(s.board.some(c => c.x === x && c.y === y)).toBe(true)
    for (let y = feet + 3; y <= 29 - s.reach('sfb'); y++) expect(s.water.some(c => c.x === x && c.y === y)).toBe(true)
  }
  for (const part of ['translate(7 4)', 'translate(0 26)', 'translate(0 22)']) expect(s.bob).toContain(part)
  // both eyes, glints included, are behind a dark lens, and the lenses are drawn over him
  const eyes = s.skin.filter(c => c.cls === '#231511' || c.cls === '#F6E7DC')
  expect(eyes.length).toBe(24)
  const shades = s.all.filter(c => c.cls === 'sf-lens' || c.cls === 'sf-glint')
  for (const e of eyes) expect(covers(shades, e)).toBe(true)
  expect(s.bob.indexOf('class="sf-lens"')).toBeGreaterThan(s.bob.indexOf('translate(7 4)'))
  // the measurement can fail: Clawd a row higher leaves the board, shifted lenses bare an eye, water a row lower leaves a gap under the board
  const lifted = surf(SURF.replace('translate(7 4)', 'translate(7 3)'))
  const liftedFeet = Math.max(...lifted.skin.map(c => c.y))
  expect(legs.every(x => covers(lifted.board, { x, y: liftedFeet + 1 }) && covers(lifted.board, { x, y: liftedFeet + 2 }))).toBe(false)
  const sunk = surf(SURF.replace('translate(0 26)', 'translate(0 27)'))
  expect(legs.every(x => covers(sunk.water, { x, y: feet + 3 }))).toBe(false)
  const slipped = surf(SURF.replace('translate(13 10)', 'translate(13 15)'))
  expect(eyes.every(e => covers(slipped.all.filter(c => c.cls === 'sf-lens' || c.cls === 'sf-glint'), e))).toBe(false)
  // the wave behind him is as tall as he is, and the water's right end steps in instead of a wall
  const head = Math.min(...s.skin.map(c => c.y))
  expect(Math.min(...s.all.filter(c => c.x < 9).map(c => c.y))).toBeLessThanOrEqual(head)
  const wet = (x: number, y: number) => covers(s.water, { x, y })
  expect([wet(47, 29), wet(45, 29), wet(47, 28)]).toEqual([false, false, false])
  expect([wet(47, 27), wet(46, 28), wet(44, 29)]).toEqual([true, true, true])
  const wide = surf(SURF.replace('<rect width="45" height="31"/>', '<rect width="60" height="31"/>'))
  expect(covers(wide.water, { x: 45, y: 29 })).toBe(true)
})

test('SURF: island behind the wave and Clawd on the waterline, resting picture, whole-pixel loops and light colours', () => {
  const s = surf()
  // back to front: island, wave, lip, water, streaks, Clawd, sunglasses, spray, board
  const marks = ['class="sfi"', 'class="sfb"', 'class="sfl"', 'translate(0 26)', 'class="sfw"', 'translate(7 4)', 'class="sf-lens"', 'class="sfs ', 'translate(0 22)']
  const inOrder = (svg: string) => marks.map(m => svg.indexOf(m)).every((at, i, list) => at > (list[i - 1] ?? 0))
  expect(inOrder(SURF)).toBe(true)
  expect(inOrder(SURF.replace(s.island, '').replace('<g class="sfb">', `<g class="sfb">${s.island}`))).toBe(false)
  // the sand reaches the waterline and still shows above the water at its highest; the island itself does not move up or down
  const sand = s.cells(s.island).filter(c => c.cls === 'sf-sand')
  expect(Math.max(...sand.map(c => c.y))).toBe(26)
  expect(Math.min(...sand.map(c => c.y))).toBeLessThan(26 + s.reach('sfb'))
  expect(SURF_STYLE).not.toContain('@keyframes sfi{0%{--ty')
  // resting (also reduced motion, and the start of every loop): palm right of him, one splash at the board's tail, foam on the wave
  const still = [...s.all, ...s.claws.flatMap(s.cells)]
  const seen = s.move(s.cells(s.island), s.num(/--tx:(-?\d+)/, s.island), 0).filter(c => s.inClip(c) && !covers(still, c))
  expect(seen.filter(c => c.cls === 'sf-leaf' && c.x > 40).length).toBeGreaterThan(5)
  const spray = s.layers('sfs')
  expect(spray.map(f => s.num(/--o:(\d)/, f))).toEqual([1, 0])
  expect(s.cells(spray[0]!).every(c => c.cls === 'sf-foam' && c.x < 5 && c.y >= 22)).toBe(true)
  expect(SURF_STYLE).toContain('@keyframes sfs0{0%,100%{--o:1}')
  expect(SURF_STYLE).toContain('@keyframes sfs1{0%,100%{--o:0}')
  // the first animated frame is that same picture
  const duration = s.num(/sfi (\d+)ms/)
  const firstX = (style: string) => s.from + ((s.to - s.from) * Math.floor((s.num(/\.sfi\{[^}]*animation-delay:-([\d.]+)ms/, style) / duration) * s.steps)) / s.steps
  expect(firstX(SURF_STYLE)).toBe(s.num(/--tx:(-?\d+)/, s.island))
  expect(firstX(SURF_STYLE.replace('animation-delay:-1000ms', 'animation-delay:-2000ms'))).not.toBe(firstX(SURF_STYLE))
  expect(duration).toBeGreaterThanOrEqual(4000)
  expect(s.steps).toBe(Math.abs(s.to - s.from))
  // water streaks move left by one period, so the loop closes, and every loop fits a whole number of times into the island's
  expect(SURF_STYLE).toContain('@keyframes sfw{0%{--tx:0}100%{--tx:-12}}')
  expect(SURF_STYLE).toContain('steps(12,end)')
  const streak = (x: number) => s.cells(s.layers('sfw')[0]!).some(c => c.x === x && c.y === 27)
  for (let x = 0; x < 48; x++) expect(streak(x + 12)).toBe(streak(x))
  const times = [...SURF_STYLE.matchAll(/(?:animation:sf\w+ |animation-duration:)(\d+)ms/g)].map(m => +m[1]!)
  expect(times.length).toBe(7)
  for (const t of times) expect(duration % t).toBe(0)
  const names = [...SURF_STYLE.matchAll(/(?<=animation(?:-name)?:)sf\w+/g)].map(m => m[0])
  expect(new Set(names)).toEqual(new Set(['sfi', 'sfb', 'sfl', 'sfw', 'sfc', 'sfd', 'sfs0', 'sfs1']))
  for (const name of names) expect(SURF_STYLE).toContain(`@keyframes ${name}{`)
  // colours: Clawd's own, everything else a class with a dark and a light value; nothing shares a name with the snowboard's
  const [dark, light] = SURF_STYLE.split('@media (prefers-color-scheme:light)')
  for (const [, hex] of SURF.matchAll(/fill="([^"]+)"/g)) expect(clawdFills('cap')).toContain(hex)
  const used = new Set([...SURF.matchAll(/class="(sf-[\w]+)"/g)].map(m => m[1]!).filter(c => c !== 'sf-clip'))
  expect(used.size).toBe(10)
  for (const cls of used) {
    expect(dark).toContain(`.${cls}{fill:`)
    expect(light).toContain(`.${cls}{fill:`)
  }
  for (const cls of ['sf-foam{fill:#8CC4F0}', 'sf-sand{fill:#C9A24A}']) expect(light).toContain(cls)
  const ids = (part: string) => [...part.matchAll(/(?:class|id)="([^"]+)"/g)].flatMap(m => m[1]!.split(' '))
  expect(ids(SURF).filter(n => n !== 'scene' && ids(SNOWBOARD).includes(n))).toEqual([])
})

test('RAINBOW stays inside x 0–48 and y 0–30 at every moment, bob and claws included, and the arch starts at the top of the strip', () => {
  const box = measure(RAINBOW, RAINBOW_STYLE)
  expect(box).toEqual({ x0: 0, x1: 48, y0: 0, y1: 30 })
  // five bands of rainbow, the cloud and the sparkle classes all exist in the art and the style
  for (const cls of ['rb-r', 'rb-o', 'rb-y', 'rb-g', 'rb-b', 'rb-c', 'rb-c2']) {
    expect(RAINBOW).toContain(`class="${cls}"`)
    expect(RAINBOW_STYLE).toContain(`.${cls}{fill:`)
  }
  themed(RAINBOW, RAINBOW_STYLE)
  // the measurement can fail: a high jump or a long claw drop leaves the strip
  expect(measure(RAINBOW, RAINBOW_STYLE.replace('50%,100%{--ty:1}', '50%,100%{--ty:-20}')).y0).toBeLessThan(0)
  expect(measure(RAINBOW, RAINBOW_STYLE.replace('to{--ty:1}', 'to{--ty:20}')).y1).toBeGreaterThan(30)
  // he only ducks: nothing of him rises into the bands over his head, so all five show there
  expect([...RAINBOW_STYLE.matchAll(/@keyframes rbh\{.*?--ty:(-?\d+)\}\}/g)].map(m => +m[1]!)).toEqual([1])
  const overHead = paintedBoxes(RAINBOW).filter(b => b.x <= 24 && b.right > 24 && b.y < 10)
  expect(new Set(overHead.map(b => b.cls))).toEqual(new Set(['rb-r', 'rb-o', 'rb-y', 'rb-g', 'rb-b']))
  expect(overHead.length).toBe(10)
  expect(RAINBOW).toContain(smallIdleClawd('cap', true, 'happy', 'upper'))
  // his eyes (rows 14–16) are painted last there: no band, cloud or star covers them
  const eyes = cellsAt(smallIdleClawd('cap', true, 'happy'), 6, 10).filter(c => c.cls === '#231511')
  expect(eyes.length).toBe(20)
  for (const e of eyes) for (const dy of [0, 1]) expect(cellsAt(RAINBOW).filter(c => c.x === e.x && c.y === e.y + dy).at(-1)!.cls).toMatch(/^#/)
  // one cloud on each foot, mirror images about x 24
  const cloud = paintedBoxes(RAINBOW).filter(b => b.cls === 'rb-c' || b.cls === 'rb-c2')
  const key = (l: { x: number; y: number; right: number }[]) => l.map(b => `${b.x},${b.right},${b.y}`).sort()
  expect(key(cloud)).toEqual(key(cloud.map(b => ({ x: 48 - b.right, right: 48 - b.x, y: b.y }))))
  expect(RAINBOW.startsWith('<g class="scene rainbow" transform="')).toBe(true)
  expect(RAINBOW_STYLE).toContain('.clawd .rainbow{transform-box:view-box;transform-origin:0 0}')
  // light mode colours for the pale cloud and the yellow
  expect(RAINBOW_STYLE).toContain('@media (prefers-color-scheme:light){')
  for (const name of RAINBOW_STYLE.match(/animation:(\w+)/g) ?? []) expect(RAINBOW_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
})

test('RAINBOW rests complete: Clawd standing with his claws up, every sparkle lit, and no confetti', () => {
  expect(RAINBOW_STYLE).toContain('@keyframes rbh{0%{--ty:0}')
  expect(RAINBOW_STYLE).toContain('@keyframes rbc{from{--ty:0}')
  expect(RAINBOW_STYLE).toContain('@keyframes rbs{0%{--o:1}')
  expect(RAINBOW_STYLE).toContain('.rbs{opacity:var(--o,1)}')
  expect(RAINBOW).not.toContain('confetti')
  expect(RAINBOW).not.toContain('class="fr"')
})

test('smallIdleClawd faces: the idle eyes, the glints turned to the kite, "^" when happy', () => {
  for (const [head, eye] of [['bare', 5], ['sprout', 7], ['cap', 7]] as const) {
    const rows = (face: 'open' | 'kite' | 'happy') => {
      const at = new Map(cellsAt(smallIdleClawd(head, true, face)).map(c => [`${c.x},${c.y}`, c.cls]))
      const mark = (c?: string) => (c === '#231511' ? 'E' : c === '#F6E7DC' ? 'W' : '.')

      // both eyes, columns 8-12 and 23-27
      return Array.from({ length: 4 }, (_, dy) => [8, 23].map(x => Array.from({ length: 5 }, (_, dx) => mark(at.get(`${x + dx},${eye + dy}`))).join('')).join('|'))
    }
    const both = (...r: string[]) => r.map(row => `${row}|${row}`)
    expect(rows('open')).toEqual(both('.WWE.', '.WEE.', '.EEE.', '.EEE.'))
    expect(rows('kite')).toEqual(both('.EWW.', '.EEW.', '.EEE.', '.EEE.'))
    expect(rows('happy')).toEqual(both('..E..', '.EEE.', 'EE.EE', 'E...E'))
  }
})

// Flipped on click, a scene mirrors around x=24 (sprite pixels) and starts MINI_X = 15 px into the strip
const MIRROR_LIMIT = 15 + 48

test('ROCKET stays in y 0–30 and within reach of the mirrored strip at every moment; only the rocket leaves, over the top edge', () => {
  // everything but the rocket and its flame, with claws, puffs and shake all measured from the keyframes
  const rest = measure(ROCKET, ROCKET_STYLE, ['rkr'])
  expect(rest).toEqual({ x0: -3, x1: 61, y0: 10, y1: 30 })
  expect(rest.x1).toBeLessThanOrEqual(MIRROR_LIMIT)
  // the rocket itself: sideways only by the shake, never below the strip, and it does leave over the top
  const all = measure(ROCKET, ROCKET_STYLE)
  expect(all.x0).toBe(-3)
  expect(all.x1).toBe(61)
  expect(all.y1).toBe(30)
  expect(all.y0).toBeLessThan(0)
  // nearly the whole strip high at rest (y 2 down to the pad), and far enough up in flight that nothing is left of it
  expect(ROCKET).toContain('<g class="rkr"><g transform="translate(40 2)">')
  const top = +ROCKET_STYLE.match(/62%\{--tx:0;--ty:(-\d+);--o:1\}/)![1]!
  expect(measure(ROCKET.slice(ROCKET.indexOf('<g class="rkr">')), '').y1 + top).toBeLessThanOrEqual(0)
  // the measurement can fail: a wider shake, a longer puff drift, higher claws or a rocket sinking below the pad are caught
  expect(measure(ROCKET, ROCKET_STYLE.replace('27%{--tx:1}', '27%{--tx:20}')).x1).toBeGreaterThan(MIRROR_LIMIT)
  expect(measure(ROCKET, ROCKET_STYLE.replaceAll('--tx:3;', '--tx:9;'), ['rkr']).x1).toBeGreaterThan(MIRROR_LIMIT)
  expect(measure(ROCKET, ROCKET_STYLE.replace('36%,86%{--ty:-4}', '36%,86%{--ty:-40}'), ['rkr']).y0).toBeLessThan(0)
  expect(measure(ROCKET, ROCKET_STYLE.replace('0%,18%{--tx:0;--ty:0;--o:1}', '0%,18%{--tx:0;--ty:5;--o:1}')).y1).toBeGreaterThan(30)
  expect(measure(ROCKET, ROCKET_STYLE.replace('36%,86%{--ty:-8}', '36%,86%{--ty:-30}'), ['rkr']).y0).toBeLessThan(0)
  // happy 3/4 Clawd, and his right claw rests on the button: claw bottom = button top, overlapping sideways
  expect(ROCKET).toContain(`<g transform="translate(-3 10)">${smallIdleClawd('cap', true, 'happy')}</g>`)
  expect(ROCKET).toMatch(/class="rkd"[^>]*><g transform="translate\(28 22\)">/)
  expect(ROCKET).toContain('<g transform="translate(30 26)">')
  expect(22 + SI_CLAW.length).toBe(26)
  // both claws end at the same height in the air: left top row 18 - 4, right top row 22 - 8
  const lift = (name: string, rest: number) => rest + +ROCKET_STYLE.match(new RegExp(`@keyframes ${name}\\{.*?36%,86%\\{--ty:(-?\\d+)`))![1]!
  expect([lift('rkc', 18), lift('rkd', 22)]).toEqual([14, 14])
  expect(ROCKET).toContain('class="rkd"')
  expect(ROCKET.startsWith('<g class="scene rocket" transform="')).toBe(true)
  expect(ROCKET_STYLE).toContain('.clawd .rocket{transform-box:view-box;transform-origin:0 0}')
  for (const name of ROCKET_STYLE.match(/animation:(\w+)/g) ?? []) expect(ROCKET_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
  // only registered properties are animated
  expect(ROCKET_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
})

test('ROCKET rests on the pad with its flame lit, claws on the button, no smoke and no confetti', () => {
  // frame 0 and reduced motion: the rocket is on the pad and fully visible, the long flame and the smoke are hidden
  expect(ROCKET_STYLE).toContain('@keyframes rkr{0%,18%{--tx:0;--ty:0;--o:1}')
  expect(ROCKET_STYLE).toContain('@keyframes rkc{0%,28%{--ty:0}')
  expect(ROCKET_STYLE).toContain('@keyframes rkfa{0%{--o:1}')
  for (const cls of ['rkfb', 'rkfl', 'rks1', 'rks2']) expect(ROCKET_STYLE).toContain(`.${cls}{--o:0;`)
  expect(ROCKET).not.toContain('confetti')
  expect(ROCKET).not.toContain('class="fr"')
  // the near-white body has a light-mode colour and an outline that is darker than it
  for (const cls of ['rk-w', 'rk-s', 'rk-l', 'rk-sm']) {
    expect(ROCKET).toContain(`class="${cls}"`)
    expect(ROCKET_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  }
  expect(ROCKET_STYLE).toContain('@media (prefers-color-scheme:light){.rk-w{fill:#D9E2EB}')
})

test('MERGED stays in y 0–30 and within reach of the mirrored strip at every moment, the flag right of Clawd and the confetti over his head', () => {
  const all = measure(MERGED, MERGED_STYLE)
  expect(all).toEqual({ x0: -3, x1: 59, y0: 0, y1: 30 })
  expect(all.x1).toBeLessThanOrEqual(MIRROR_LIMIT)
  // the measurement can fail: a wider sway or a longer fall or a higher wave of the claw is caught
  expect(measure(MERGED, MERGED_STYLE.replace('35%{--tx:1}', '35%{--tx:40}')).x1).toBeGreaterThan(59)
  expect(measure(MERGED, MERGED_STYLE.replace('--ty:5;', '--ty:40;')).y1).toBeGreaterThan(30)
  expect(measure(MERGED, MERGED_STYLE.replace('50%,100%{--ty:-2}', '50%,100%{--ty:-30}')).y0).toBeLessThan(0)
  // confetti along its whole fall (--ty up to 5, --tx ±1): above his head (y 10), left of the pole (x 32)
  const confetti = [...MERGED.matchAll(/<g class="mgf"[^>]*><g transform="translate\((\d+) (\d+)\)">/g)]
  expect(confetti.length).toBe(6)
  const travel = [...MERGED_STYLE.match(/@keyframes mgf\{(.*?\})\}/)![1]!.matchAll(/--ty:(\d+)/g)].map(m => +m[1]!)
  for (const [, x, y] of confetti) {
    expect(+x! - 1).toBeGreaterThanOrEqual(0)
    expect(+x! + 2 + 1).toBeLessThan(32)
    expect(+y! + 2 + Math.max(...travel)).toBeLessThanOrEqual(10)
  }
  expect(MERGED).toContain(`<g transform="translate(-3 10)">${smallIdleClawd('cap', true, 'happy')}</g>`)
  expect(MERGED.startsWith('<g class="scene merged" transform="')).toBe(true)
  expect(MERGED_STYLE).toContain('.clawd .merged{transform-box:view-box;transform-origin:0 0}')
  for (const name of MERGED_STYLE.match(/animation:(\w+)/g) ?? []) expect(MERGED_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
  expect(MERGED_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  themed(MERGED, MERGED_STYLE)
})

test('MERGED: four flag frames on the pole, each within x 63 with the whole icon inside the cloth; frame 0 is the rest picture', () => {
  expect(MERGED_STYLE).toContain(FRAMES_STYLE(4))
  expect((MERGED.match(/class="fr"/g) ?? []).length).toBe(4)
  expect((MERGED.match(/--o:1/g) ?? []).length).toBe(1)
  const frames = [...MERGED.matchAll(/<g class="fr"[^>]*>(.*?)<\/g>/g)].map(m => cellsAt(m[1]!, 34, 0))
  expect(new Set(frames.map(f => JSON.stringify(f))).size).toBe(4)
  const icon = frames.map(f => f.filter(c => c.cls === 'mg-w'))
  for (const [i, cells] of frames.entries()) {
    const cloth = new Set(cells.map(c => `${c.x},${c.y}`))
    for (const c of cells) expect(c.x >= 34 && c.x <= 63 && c.y >= 0 && c.y <= 29).toBe(true)
    expect(icon[i]!.length).toBe(icon[0]!.length)
    expect(icon[i]!.length).toBeGreaterThan(50)
    // purple (or more of the icon) on all eight sides: the icon never reaches the edge of the cloth
    for (const c of icon[i]!) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) expect(cloth.has(`${c.x + dx},${c.y + dy}`)).toBe(true)
    // every column is 17 rows of cloth in one piece: the wave shifts columns, it does not tear them
    for (let x = 35; x < 58; x++) {
      const ys = cells.filter(c => c.x === x).map(c => c.y)
      expect([ys.length, Math.max(...ys) - Math.min(...ys)]).toEqual([17, 16])
    }
  }
  // the pole with its gold knob
  expect(MERGED).toContain(`<g transform="translate(32 0)">${spritePath(['YY', 'YY', ...Array<string>(28).fill('QQ')], { Y: 'mg-y', Q: 'mg-q' })}</g>`)
})

test('CAKE: six pictures over a still cake, inside the strip even mirrored, 3/4 Clawd never touching the plate, confetti never touching anything', () => {
  expect(CAKE.startsWith('<g class="scene cake" transform="')).toBe(true)
  expect(CAKE_STYLE).toContain('.clawd .cake{transform-box:view-box;transform-origin:0 0}')
  expect(CAKE_STYLE).toContain(FRAMES_STYLE(6))
  expect((CAKE.match(/class="fr"/g) ?? []).length).toBe(6)
  expect((CAKE.match(/--o:1/g) ?? []).length).toBe(1)
  expect(CAKE).toContain('animation-duration:3000ms')
  expect(CAKE.length).toBeLessThan(12000)
  const box = measure(CAKE, CAKE_STYLE)
  expect([box.x0, box.x1, box.y1]).toEqual([-3, MIRROR_LIMIT, 30])
  expect(box.y0).toBeGreaterThanOrEqual(0)
  expect(measure(CAKE.replace(/M61 (\d+)h2v1h-2z/, 'M62 $1h2v1h-2z'), CAKE_STYLE).x1).toBeGreaterThan(MIRROR_LIMIT)
  const paint = (g: Map<string, string>, part: string) => {
    for (const [, fill, cls, d] of part.matchAll(/<path (?:fill="(#\w+)"|class="([\w-]+)") d="([^"]*)"/g))
      for (const [, x, y, w] of d!.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) for (let i = 0; i < +w!; i++) {
        const key = `${+x! + i},${y}`
        // nothing is painted twice
        expect(g.has(key)).toBe(false)
        g.set(key, cls ?? fill!)
      }
    return g
  }
  const [drawn, ...frames] = CAKE.split('<g class="fr"')
  const [stillPart, clawdPart] = drawn!.split('<g class="ckh">')
  const still = paint(new Map(), stillPart!)
  // he has his own group over the still cake; .ckh leans it 2px for the third and fourth sixth of the loop, the same beat as frames 2 and 3
  expect(CAKE_STYLE).toContain('animation:ckh 3000ms steps(1,end) infinite}@keyframes ckh{0%{--tx:0}33.333%{--tx:2}66.667%,100%{--tx:0}}')
  const leans = (i: number) => i === 2 || i === 3
  const grids = frames.map((frame, i) => {
    const g = new Map(still)
    for (const c of cellsAt(`<g>${clawdPart}`, leans(i) ? 2 : 0)) {
      const key = `${c.x},${c.y}`
      expect(still.has(key)).toBe(false)
      g.set(key, `clawd${c.cls}`)
    }
    // the frame never paints over him or the cake
    return paint(g, frame)
  })
  const xy = (k: string) => k.split(',').map(Number) as [number, number]
  const cellsOf = (g: Map<string, string>, test: (c: string) => boolean) => [...g].filter(([, c]) => test(c)).map(([k]) => xy(k))
  // confetti is everything a frame paints above y 9
  const confettiOf = (g: Map<string, string>) => [...g].filter(([k, c]) => !still.has(k) && c !== 'ck-q' && xy(k)[1] < 10)
  // confetti cells with Clawd or cake in one of the eight cells around them (or under them)
  const crowded = (g: Map<string, string>) => {
    const loose = new Set(confettiOf(g).map(([k]) => k))
    return [...loose].filter(k => {
      const [x, y] = xy(k)
      return [-1, 0, 1].some(dx => [-1, 0, 1].some(dy => g.has(`${x + dx},${y + dy}`) && !loose.has(`${x + dx},${y + dy}`)))
    })
  }
  const lit = (g: Map<string, string>) => cellsOf(g, c => c === 'ck-y' || c === 'ck-n').filter(([, y]) => y >= 10).length
  grids.forEach((g, i) => {
    const clawd = cellsOf(g, c => c.startsWith('clawd'))
    // 3/4 Clawd: 20 rows, feet and plate on the ground line y=29, nothing below it
    expect([Math.min(...clawd.map(([, y]) => y)), Math.max(...clawd.map(([, y]) => y))]).toEqual([10, 29])
    expect([...new Set(cellsOf(g, c => c === 'clawd#A8553C').map(([, y]) => y))].sort()).toEqual([28, 29])
    expect(cellsOf(g, c => c === 'ck-t').map(([x, y]) => `${x},${y}`).sort()).toEqual(Array.from({ length: 26 }, (_, k) => `${36 + k},29`).sort())
    expect(Math.max(...[...g.keys()].map(k => xy(k)[1]))).toBe(29)
    // two tiers: 24 wide at the bottom, 14 wide above, three 2px candles on top
    expect(cellsOf(g, c => c === 'ck-p').filter(([, y]) => y === 22).length).toBe(24)
    expect(cellsOf(g, c => c === 'ck-p').filter(([, y]) => y === 17).length).toBe(14)
    expect(cellsOf(g, c => c === 'ck-b' || c === '#E5484D').filter(([x, y]) => y === 14 && x >= 44 && x <= 53).map(([x]) => x).sort((a, b) => a - b)).toEqual([44, 45, 48, 49, 52, 53])
    // he leans in by two pixels in frames 2 and 3; his right claw stays clear of the plate (x 36)
    expect([Math.min(...clawd.map(([x]) => x)), Math.max(...clawd.map(([x]) => x))]).toEqual(leans(i) ? [-1, 34] : [-3, 32])
    // confetti in the first picture and from frame 3 on, never touching Clawd or the cake
    expect(confettiOf(g).length).toBe(i === 1 || i === 2 ? 0 : 24)
    expect(crowded(g)).toEqual([])
  })
  // the check can fail: a piece right above his head is caught
  expect(crowded(new Map(grids[0]).set('15,9', 'ck-g'))).toEqual(['15,9'])
  // the loop closes: the first picture's confetti is where the last one's fell to
  expect(confettiOf(grids[0]!)).toEqual(confettiOf(grids[5]!))
  // first frame and reduced motion: three lit 2px flames, no smoke
  const first = grids[0]!
  expect(cellsOf(first, c => c === 'ck-y').filter(([, y]) => y === 10).map(([x]) => x).sort((a, b) => a - b)).toEqual([44, 45, 48, 49, 52, 53])
  expect(cellsOf(first, c => c === 'ck-q')).toEqual([])
  expect(grids.map(lit)).toEqual([18, 12, 18, 0, 0, 12])
  // the flames go out with a puff (frames 3 and 4), the puffs are 2 wide and drift apart
  for (const i of [3, 4]) {
    const puffs = cellsOf(grids[i]!, c => c === 'ck-q')
    expect(puffs.length).toBe(12)
    expect([...new Set(puffs.map(([x]) => x))].sort()).toEqual(i === 3 ? [44, 45, 48, 49, 52, 53] : [43, 44, 48, 49, 53, 54])
  }
  // every colour that is pale on white has its own light-mode value
  for (const cls of ['ck-p', 'ck-c', 'ck-s', 'ck-t', 'ck-b', 'ck-y', 'ck-n', 'ck-q', 'ck-g']) expect(CAKE_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  expect(CAKE_STYLE).toContain('@media (prefers-color-scheme:light){.ck-p{')
  expect(CAKE_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  // flames, smoke and confetti are never narrower than 2px
  for (const [, , d] of CAKE.matchAll(/<path class="(ck-y|ck-n|ck-q|ck-g)" d="([^"]*)"/g))
    for (const [, w] of d!.matchAll(/h(\d+)v1/g)) expect(+w!).toBeGreaterThanOrEqual(2)
})

test('MERGED: the right claw holds the pole, the claws never reach his eyes, and confetti touches nothing on its whole fall', () => {
  const rest = cellsAt(MERGED)
  const confettiParts = [...MERGED.matchAll(/<g class="mgf"[^>]*>(.*?)<\/g><\/g>/g)].map(m => cellsAt(`${m[1]}</g>`))
  expect(confettiParts.length).toBe(6)
  // everything that is not confetti: the pole, all four flag frames, Clawd, and the raised left claw at both ends of its wave
  const still = cellsAt(MERGED.replace(/<g class="mgf".*?<\/g><\/g>/g, ''))
  const raised = cellsAt(spritePath(SI_CLAW, { ...SMALL_PALETTE, d: '#C96B4D' }), -3, 18 - 2)
  const frames = [...MERGED.matchAll(/<g class="fr"[^>]*>(.*?)<\/g>/g)].flatMap(m => cellsAt(m[1]!, 34, 0))
  const taken = new Set([...still, ...raised, ...frames].map(c => `${c.x},${c.y}`))
  for (const piece of confettiParts)
    for (const c of piece) for (const tx of [-1, 0, 1]) for (let ty = 0; ty <= 5; ty++) expect(taken.has(`${c.x + tx},${c.y + ty}`)).toBe(false)
  // the last thing painted at a pole cell beside his right side is the claw, reaching past the body to hold it
  for (const x of [32, 33]) for (let y = 19; y <= 22; y++) expect(rest.filter(c => c.x === x && c.y === y).at(-1)!.cls).toMatch(/^#/)
  // eyes (curved, rows 17–20 under the cap) are painted and nothing lands on them
  const eyes = cellsAt(smallIdleClawd('cap', true, 'happy'), -3, 10).filter(c => c.cls === '#231511')
  expect(eyes.length).toBe(20)
  for (const e of eyes) expect([...rest, ...raised].filter(c => c.x === e.x && c.y === e.y).map(c => c.cls)).toEqual(['#231511'])
  // confetti is never the flag's purple or the icon's white
  for (const piece of confettiParts) for (const c of piece) expect(['mg-p', 'mg-d', 'mg-w']).not.toContain(c.cls)
  // purple with a darker light mode, and confetti fully visible when animation is off
  expect(MERGED_STYLE).toContain('@media (prefers-color-scheme:light){.mg-p{fill:#8250DF}')
  for (const cls of ['mg-p', 'mg-d', 'mg-g', 'mg-y', 'mg-q']) expect(MERGED_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  expect(MERGED_STYLE).toContain('@keyframes mgf{0%{--ty:0;--tx:0;--o:1}')
  expect(MERGED_STYLE).toContain('.mgf{opacity:var(--o,1)}')
  expect(MERGED).not.toContain('class="reaction-confetti"')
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
  // the string starts at his claw (x 37–41) and the art really reaches near the top, so a taller kite would be caught
  expect(all.x0).toBeLessThan(40)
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
  // the claw top is the string start: his raised right claw is x 37–41 from row 14, above the left one, and he does not animate
  const clawArt = spritePath(SI_CLAW, { ...SMALL_PALETTE, d: '#C96B4D' })
  for (const [x, y] of [[6, 18], [37, 14]]) expect(KITE_CLAWD).toContain(`<g transform="translate(${x} ${y})">${clawArt}</g>`)
  expect([+claw[1]!, +claw[2]!]).toEqual([39, 14])
  // 3/4 Clawd: claws x 6–41 around the same centre (x 24), 20 high on the ground line, catchlights to the upper right of each eye
  const painted = paintedBoxes(KITE_CLAWD)
  expect([Math.min(...painted.map(b => b.x)), Math.max(...painted.map(b => b.right)), Math.max(...painted.map(b => b.bottom))]).toEqual([6, 42, 30])
  const glints = painted.filter(b => b.cls === '#F6E7DC')
  expect(glints.map(b => [b.x, b.y, b.right])).toEqual([[16, 17, 18], [31, 17, 33], [17, 18, 18], [32, 18, 33]])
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

test('REVIEW stays inside x 0–56 and y 0–30 at every moment, measured with the pen moving; the check can fail', () => {
  const box = measure(REVIEW, REVIEW_STYLE)
  expect(box.x0).toBe(-3)
  expect(box.x1).toBeLessThanOrEqual(56)
  expect(box.y0).toBeGreaterThanOrEqual(0)
  expect(box.y1).toBeLessThanOrEqual(30)
  // the sheet reaches its right edge and the feet the bottom, so a wider or taller picture would be caught
  expect(box.x1).toBe(56)
  expect(box.y1).toBe(30)
  // the pen and claw really move: a bigger jiggle puts the raised claw above the strip
  expect(measure(REVIEW, REVIEW_STYLE.replace('54%{--ty:-1}', '54%{--ty:-20}')).y0).toBeLessThan(0)
  expect(box.y0).toBe(4)
  // the line only ever scales down from full width
  for (const sx of REVIEW_STYLE.matchAll(/--sx:([\d.]+)/g)) expect(+sx[1]!).toBeLessThanOrEqual(1)
  expect(REVIEW.startsWith('<g class="scene review" transform="')).toBe(true)
  expect(REVIEW_STYLE).toContain('.clawd .review{transform-box:view-box;transform-origin:0 0}')
  for (const name of (REVIEW_STYLE.match(/animation:(\w+)/g) ?? []).filter(n => n !== 'animation:none')) expect(REVIEW_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
  expect(REVIEW_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
})

test('REVIEW rests with the red line and the green bar both shown, shows on white, and the sheet is drawn once', () => {
  expect(REVIEW_STYLE).toContain('@keyframes rvl{0%,44.9%{--sx:1}')
  expect(REVIEW_STYLE).toContain('@keyframes rvg{0%{--o:1}')
  expect(REVIEW_STYLE).toContain('@keyframes rvp{0%,50%{--ty:0}')
  for (const cls of ['rv-p', 'rv-e', 'rv-g', 'rv-r', 'rv-n']) {
    expect(REVIEW).toContain(`class="${cls}"`)
    expect(REVIEW_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  }
  // the CSS transform of an animated group would replace a transform attribute on it
  for (const tag of REVIEW.match(/<g class="(?:rvl|rvg|rvp)"[^>]*>/g)!) expect(tag).not.toContain('transform=')
  expect(REVIEW).not.toContain('class="fr"')
  expect(REVIEW_STYLE).toContain('.clawd.mini.working .pace{animation:none}')
})

test('REVIEW: 3/4 Clawd beside an 18 × 25 sheet; the pen tip meets the start of the red line and its butt stays in the raised claw', () => {
  const all = paintedBoxes(REVIEW)
  const span = (boxes: typeof all) => [Math.min(...boxes.map(b => b.x)), Math.min(...boxes.map(b => b.y)), Math.max(...boxes.map(b => b.right)), Math.max(...boxes.map(b => b.bottom))]
  expect(span(all.filter(b => b.cls === 'rv-e'))).toEqual([38, 4, 56, 29])
  // orange body and claws x -3–32 from row 11 (under the highlight), feet on the ground line
  expect(span(all.filter(b => b.cls === '#D97757'))).toEqual([-3, 11, 33, 23])
  expect(span(all.filter(b => b.cls === '#A8553C'))[3]).toBe(30)
  // the moving group holds both the claw and the pen, so they cannot part
  const moving = REVIEW.slice(REVIEW.indexOf('<g class="rvp">'))
  const held = paintedBoxes(moving)
  const claw = held.filter(b => ['#D97757', '#E99B80', '#C96B4D', '#BC6448'].includes(b.cls))
  expect(span(claw)).toEqual([28, 13, 33, 17])
  const pen = held.filter(b => !claw.includes(b))
  expect(pen.some(p => p.x < 33 && p.y >= 13 && p.y < 17)).toBe(true)
  // tip: the dark pixels end exactly where the red line starts, on the same two rows
  const tip = pen.filter(b => b.cls === '#2A211F')
  const line = paintedBoxes(/<g class="rvl">.*?<\/g><\/g>/.exec(REVIEW)![0])
  expect(span(line)).toEqual([40, 12, 52, 14])
  expect([span(tip)[2], span(tip)[1], span(tip)[3]]).toEqual([40, 12, 14])
})

test('FIRE stays in x −15…75, 8 to 20px high, rests on the first frame, and nothing overlaps in it', () => {
  expect(FIRE.startsWith('<g class="fire" transform="')).toBe(true)
  expect(FIRE_STYLE).toContain('.fire{transform-box:view-box;transform-origin:0 0')
  expect(FIRE_MIN_X).toBeGreaterThanOrEqual(-15)
  expect(FIRE_MAX_X).toBeLessThanOrEqual(75)
  expect(FIRE_MAX_HEIGHT).toBeLessThanOrEqual(20)
  expect(Math.min(...FIRE_BOXES.map(b => 30 - b.top))).toBeGreaterThanOrEqual(8)
  // three frames per flame, only the first visible at rest; no transform or opacity animated directly
  expect((FIRE.match(/class="fr"/g) ?? []).length).toBe(FIRE_BOXES.length * 3)
  expect((FIRE.match(/--o:1/g) ?? []).length).toBe(FIRE_BOXES.length)
  expect(FIRE_STYLE).toContain('@keyframes fr{')
  // first frame: flames do not touch each other, Clawd (x 0–47), the mug (x 43–54, y 13–23) or the ice wall (x −8.5 and 56.5, before the 1.5px edge stroke)
  const mug = { x: 43, right: 55, top: 13, bottom: 23 }
  for (const [i, a] of FIRE_BOXES.entries()) {
    expect(a.top).toBeGreaterThanOrEqual(0)
    expect(a.right <= 0 || a.x >= 48).toBe(true)
    expect(a.right <= mug.x || a.x >= mug.right).toBe(true)
    for (const b of FIRE_BOXES.slice(i + 1)) expect(a.right <= b.x || b.right <= a.x).toBe(true)
  }
  // beside the ice only the flames outside the block are drawn
  const outside = FIRE_BOXES.filter(b => b.outside)
  expect(outside.length).toBeLessThan(FIRE_BOXES.length)
  for (const b of outside) expect(b.right <= -8.5 || b.x >= 56.5).toBe(true)
  expect((FIRE_BESIDE_ICE.match(/class="fr"/g) ?? []).length).toBe(outside.length * 3)
  // light mode colours for all three layers
  for (const c of ['fire-r', 'fire-o', 'fire-y']) expect(FIRE_STYLE.split('@media (prefers-color-scheme:light)')[1]).toContain(`.${c}{`)
})

test('every frame of every flame stands on y=29; only the tip moves', () => {
  const frames = FIRE.split('<g class="fr"').slice(1)
  expect(frames.length).toBe(FIRE_BOXES.length * 3)
  frames.forEach((frame, j) => {
    const rows = [...frame.matchAll(/M-?\d+ (\d+)h/g)].map(m => Number(m[1]))
    expect(Math.max(...rows) + FIRE_BOXES[Math.floor(j / 3)]!.top).toBe(29)
    // nothing is drawn above the box either
    expect(Math.min(...rows)).toBeGreaterThanOrEqual(0)
  })
})

// Painted pixels of a sprite scene in sprite pixels: every "M x y h w v1" run, with the translate(x y) groups around it added up (the root's atPx scale is ignored)
function paintedBoxes(svg: string) {
  const boxes: { x: number; y: number; right: number; bottom: number; cls: string }[] = []
  const stack: [number, number][] = [[0, 0]]
  for (const tag of svg.matchAll(/<g ([^>]*)>|<\/g>|<path (?:class|fill)="([^"]+)" d="([^"]+)"\/>/g)) {
    if (tag[0] === '</g>') stack.pop()
    else if (tag[1] !== undefined) {
      const at = /transform="translate\((-?\d+) (-?\d+)\)"/.exec(tag[1])
      const [x, y] = stack.at(-1)!
      stack.push(at ? [x + +at[1]!, y + +at[2]!] : [x, y])
    } else {
      const [ox, oy] = stack.at(-1)!
      for (const m of tag[3]!.matchAll(/M(\d+) (\d+)h(\d+)/g)) boxes.push({ x: ox + +m[1]!, y: oy + +m[2]!, right: ox + +m[1]! + +m[3]!, bottom: oy + +m[2]! + 1, cls: tag[2]! })
    }
  }

  return boxes
}

test('CHARGE: a 17 × 24 battery at x 54 on the ground line, a 6px cable from x 48 at the claw’s height, the bolt sprite at x 73; nothing overlaps', () => {
  expect(CHARGE_STYLE).toContain('.charge{transform-box:view-box;transform-origin:0 0')
  // bare head, and the arms 3 lower under a hat (head drop 4)
  for (const [drop, cableY] of [[0, 14], [4, 17]] as const) {
    const svg = CHARGE(drop)
    expect(svg.startsWith('<g class="scene charge" transform="')).toBe(true)
    const boxes = paintedBoxes(svg)
    const bounds = (b: typeof boxes) => [Math.min(...b.map(c => c.x)), Math.min(...b.map(c => c.y)), Math.max(...b.map(c => c.right)), Math.max(...b.map(c => c.bottom))]
    expect(bounds(boxes)).toEqual([48, 6, 81, 30])
    const cable = boxes.filter(b => b.cls === 'cg-k' && b.x < 54)
    expect(cable.map(b => [b.x, b.right, b.y])).toEqual([[48, 54, cableY], [48, 54, cableY + 1]])
    // the shell stands on y=29 like his feet: 17 × 24, a 9 × 2 cap, a 2px frame
    const shell = boxes.filter(b => b.cls === 'cg-k' && b.x >= 54)
    expect(bounds(shell)).toEqual([54, 6, 71, 30])
    const row = (y: number) => shell.filter(b => b.y === y).map(b => [b.x, b.right])
    for (const y of [6, 7]) expect(row(y)).toEqual([[58, 67]])
    for (const y of [8, 9, 28, 29]) expect(row(y)).toEqual([[54, 71]])
    for (let y = 10; y < 28; y++) expect(row(y)).toEqual([[54, 56], [69, 71]])
    // exactly three blocks, 11 × 4, 1px apart and 1px inside the frame at the sides and bottom
    const blocks = boxes.filter(b => b.cls === 'cg-g')
    expect(blocks.map(b => b.y).sort((a, b) => a - b)).toEqual([13, 14, 15, 16, 18, 19, 20, 21, 23, 24, 25, 26])
    for (const b of blocks) expect([b.x, b.right]).toEqual([57, 68])
    expect((svg.match(/class="cgb cg\d"/g) ?? []).length).toBe(3)
    // block 0 is the bottom one
    expect([...svg.matchAll(/class="cgb cg(\d)"><g transform="translate\(\d+ (\d+)\)"/g)].map(m => [+m[1]!, +m[2]!])).toEqual([[0, 17], [1, 12], [2, 7]])
    expect(bounds(boxes.filter(b => b.cls === 'cg-y'))).toEqual([75, 12, 81, 20])
    const pixels = boxes.flatMap(b => Array.from({ length: b.right - b.x }, (_, i) => `${b.x + i},${b.y}`))
    expect(new Set(pixels).size).toBe(pixels.length)
  }
  // light-mode colours for the outline, the blocks and the bolt
  for (const c of ['cg-k', 'cg-g', 'cg-y']) expect(CHARGE_STYLE.split('@media (prefers-color-scheme:light)')[1]).toContain(`.${c}{`)
})

test('CHARGE: rests full, empties at 1.5 s and refills one block every half second on a 3 s loop; no transform or opacity is animated directly', () => {
  // at rest (the 0% key and reduced motion) every block shows
  for (const i of [0, 1, 2]) {
    const key = CHARGE_STYLE.match(new RegExp(`@keyframes cg${i}\\{([^@]*)\\}`))![1]!
    expect(key.startsWith('0%{--o:1}50%{--o:0}')).toBe(true)
    // block i is back at 2 + 0.5 i seconds
    expect(key).toContain(`${+(((2000 + 500 * i) / 3000) * 100).toFixed(3)}%,100%{--o:1}`)
    expect(CHARGE_STYLE).toContain(`.cg${i}{animation:cg${i} 3000ms`)
  }
  expect(CHARGE_STYLE).not.toContain('cg3')
  expect(CHARGE_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  for (const tag of CHARGE(0).match(/<g class="cgb[^>]*>/g)!) expect(tag).not.toContain('transform=')
})

const fishingFrames = () => FISHING.split('<g class="fsf ').slice(1).map(f => f.replace(/<\/g>(<\/g>)?$/, ''))
// Every painted cell of a piece of the scene, one entry per 1 px cell
const fishingCells = (svg: string) => paintedBoxes(svg).flatMap(b => Array.from({ length: b.right - b.x }, (_, i) => ({ x: b.x + i, y: b.y, cls: b.cls })))
// Clawd, rod and pond: everything that is always shown
const fishingStill = () => fishingCells(FISHING.split('<g class="fsf ')[0]!)

test('FISHING: every cell of every frame stays in x 0–53 and y 0–29, left of the icon (x 57) and the badge (x 81)', () => {
  const frames = fishingFrames()
  expect(frames.length).toBe(9)
  for (const frame of ['', ...frames]) {
    const cells = [...fishingStill(), ...fishingCells(frame)]
    expect(Math.min(...cells.map(c => c.x))).toBe(-3)
    expect(Math.max(...cells.map(c => c.x))).toBeLessThanOrEqual(53)
    expect(Math.min(...cells.map(c => c.y))).toBeGreaterThanOrEqual(0)
    expect(Math.max(...cells.map(c => c.y))).toBe(29)
  }
  // the check can fail: a frame pushed right leaves the box
  expect(Math.max(...fishingCells(`<g transform="translate(10 0)">${frames[0]}</g>`).map(c => c.x))).toBeGreaterThan(53)
})

test('FISHING: 3/4 Clawd stands on y=29, the rod leaves his right claw and the line hangs from its tip', () => {
  expect(FISHING).toContain(`<g transform="translate(-3 10)">${smallIdleClawd('cap', true)}</g>`)
  const clawArt = spritePath(SI_CLAW, { ...SMALL_PALETTE, d: '#C96B4D' })
  for (const x of [-3, 28]) expect(FISHING).toContain(`<g transform="translate(${x} 18)">${clawArt}</g>`)
  const rod = fishingStill().filter(c => c.cls === 'fs-rod')
  expect(rod.length).toBe(30)
  expect(rod.some(c => c.x === 29 && c.y === 18)).toBe(true)
  expect(Math.min(...rod.map(c => c.y))).toBe(4)
  expect(Math.max(...rod.filter(c => c.y === 4).map(c => c.x))).toBe(44)
  for (const frame of fishingFrames()) {
    const line = fishingCells(frame).filter(c => c.cls === 'fs-line')
    expect(line.every(c => c.x === 45)).toBe(true)
    expect(line.map(c => c.y)).toEqual(line.map((_, i) => 4 + i))
  }
})

test('FISHING: rests with the float on the water, then bobs, bites, and holds a fish clear of Clawd and the rod for about a second', () => {
  const frames = fishingFrames().map(fishingCells)
  const of = (i: number, ...cls: string[]) => frames[i]!.filter(c => cls.includes(c.cls))
  const ys = (cells: { y: number }[]) => [...new Set(cells.map(c => c.y))]
  expect(FISHING.match(/style="--o:1"/g)!.length).toBe(1)
  expect(FISHING).toContain('class="fsf fs0" style="--o:1"')
  // resting: a red over white float 3 wide, sitting on the pond surface at y=26
  expect(ys(of(0, 'fs-red'))).toEqual([22, 23])
  expect(ys(of(0, 'fs-white'))).toEqual([24, 25])
  expect(of(0, 'fs-red').length).toBe(6)
  expect(of(0, 'fs-line').length).toBe(18)
  expect(of(0, 'fs-fish', 'fs-splash').length).toBe(0)
  // bob by 1px, then the bite: the float is under, with a splash
  expect(ys(of(1, 'fs-red'))).toEqual([23, 24])
  expect(ys(of(5, 'fs-red'))).toEqual([25])
  expect(of(5, 'fs-white').length).toBe(0)
  expect(of(5, 'fs-splash').length).toBeGreaterThan(0)
  // the fish: 5 wide, one eye, a forked tail, hanging from the end of the line
  const fish = of(7, 'fs-fish', 'fs-eye')
  expect(Math.max(...fish.map(c => c.x)) - Math.min(...fish.map(c => c.x))).toBe(4)
  expect(of(7, 'fs-eye').length).toBe(1)
  const top = Math.min(...fish.map(c => c.y))
  expect(Math.max(...of(7, 'fs-line').map(c => c.y))).toBe(top - 1)
  expect(fish.filter(c => c.y === Math.max(...fish.map(f => f.y))).map(c => c.x)).toEqual([43, 44, 46, 47])
  // at least one empty cell between the fish and Clawd or the rod or the pond, in every frame
  const still = fishingStill()
  for (const cells of frames)
    for (const f of cells.filter(c => c.cls === 'fs-fish' || c.cls === 'fs-eye'))
      expect(still.some(c => Math.abs(c.x - f.x) <= 1 && Math.abs(c.y - f.y) <= 1)).toBe(false)
  // held from 3.9 s to 5.1 s
  expect(FISHING_STYLE).toContain('@keyframes fs7{0%{--o:0}65%{--o:1}85%,100%{--o:0}}')
})

test('FISHING: a 6 s loop of frame opacity that ends on the resting frame, every colour has a light value, Clawd does not pace', () => {
  expect(FISHING.startsWith('<g class="scene fishing" transform="')).toBe(true)
  expect(FISHING_STYLE).toContain('.clawd .fishing{transform-box:view-box;transform-origin:0 0}')
  expect(FISHING_STYLE).toContain('.clawd.mini.working .pace{animation:none}')
  expect(FISHING_STYLE).toContain('animation-duration:6000ms;animation-timing-function:steps(1,end)')
  expect(FISHING_STYLE).toContain('@keyframes fs0{0%{--o:1}30%,100%{--o:0}}')
  expect(FISHING_STYLE).toContain('@keyframes fs8{0%{--o:0}85%{--o:1}100%{--o:1}}')
  for (let i = 0; i < 9; i++) expect(FISHING_STYLE).toContain(`.fs${i}{animation-name:fs${i}}@keyframes fs${i}{`)
  expect(FISHING_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  const [dark, light] = FISHING_STYLE.split('@media (prefers-color-scheme:light)')
  const used = new Set([...FISHING.matchAll(/class="(fs-\w+)"/g)].map(m => m[1]!))
  expect(used.size).toBe(9)
  for (const cls of used) {
    expect(dark).toContain(`.${cls}{fill:`)
    expect(light).toContain(`.${cls}{fill:`)
  }
  expect(FISHING.length).toBeLessThan(15000)
})

// ── Every scene drawn as the 3/4 idle Clawd, on every head band.ts can give it ──
const ALL_HEADS = ['bare', 'sprout', 'cap', 'nightcap', 'santa', 'tophat', 'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake', 'horse', 'goat', 'monkey', 'rooster', 'dog', 'pig', 'beanie'] as const
const LEVEL_HEADS = ['bare', 'sprout', 'cap'] as const
type Art = (head: (typeof ALL_HEADS)[number], tie: boolean) => string
// art, the heads it can meet, where the body stands, its face, the claws' top-left corners as drawn; tall is the juggler's 22-row body
const SCENES: Record<string, { art: Art; heads: readonly (typeof ALL_HEADS)[number][]; at: [number, number]; face: 'open' | 'kite' | 'happy'; claws: [number, number][]; tall?: boolean }> = {
  review: { art: reviewArt, heads: ALL_HEADS, at: [-3, 10], face: 'open', claws: [[-3, 18], [28, 13]] },
  fishing: { art: fishingArt, heads: ALL_HEADS, at: [-3, 10], face: 'open', claws: [[-3, 18], [28, 18]] },
  juggle: { art: JUGGLE, heads: ALL_HEADS, at: [6, 8], face: 'open', claws: [[6, 17], [37, 17]], tall: true },
  // winter non-holiday days only: the beanie, or the nightcap after 22:00
  snowboard: { art: snowboardArt, heads: ['beanie', 'nightcap'], at: [6, 5], face: 'open', claws: [[6, 13], [37, 16]] },
  surf: { art: surfArt, heads: [...LEVEL_HEADS, 'nightcap'], at: [7, 4], face: 'open', claws: [[7, 13], [38, 12]] },
  // autumn days 10:00-16:00 only
  kite: { art: (h, t) => kiteClawdArt(h, t) + KITE, heads: LEVEL_HEADS, at: [6, 10], face: 'kite', claws: [[6, 18], [37, 14]] },
  rainbow: { art: rainbowArt, heads: ALL_HEADS, at: [6, 10], face: 'happy', claws: [[6, 11], [37, 11]] },
  rocket: { art: rocketArt, heads: ALL_HEADS, at: [-3, 10], face: 'happy', claws: [[-3, 18], [28, 22]] },
  merged: { art: mergedArt, heads: ALL_HEADS, at: [-3, 10], face: 'happy', claws: [[28, 19], [29, 19], [-3, 18]] },
  cake: { art: cakeArt, heads: ALL_HEADS, at: [-3, 10], face: 'happy', claws: [[-3, 18], [28, 18]] },
}
// the topmost colour of every painted pixel
const picture = (svg: string) => new Map(cellsAt(svg).map(c => [`${c.x},${c.y}`, c.cls]))

for (const [name, { art, heads, at: [bx, by], face, claws, tall }] of Object.entries(SCENES)) {
  test(`${name}: the idle Clawd at 3/4 size with the current hat and tie, eyes showing, claws on the body`, () => {
    const bad: string[] = []
    for (const head of heads) for (const tie of [false, true]) {
      const svg = art(head, tie)
      const at = `${head}${tie ? '+tie' : ''}`
      const eye = (head === 'bare' ? 5 : 7) + (tall ? 1 : 0)
      // the body appears once, where the scene puts it (the rainbow draws it as upper body and legs)
      const parts = name === 'rainbow'
        ? [`<g transform="translate(6 10)">${smallIdleClawd(head, tie, face, 'upper')}</g>`, `<g transform="translate(6 26)">${smallIdleClawd(head, tie, face, 'legs')}</g>`]
        : [`<g transform="translate(${bx} ${by})">${smallIdleClawd(head, tie, face, undefined, tall)}</g>`]
      for (const part of parts) if (svg.split(part).length !== 2) bad.push(`${at}: body`)
      // the same hat, tie and body as the idle picture: only the eye boxes may differ
      const idle = picture(smallIdleClawd(head, tie, 'open', undefined, tall))
      const own = picture(smallIdleClawd(head, tie, face, undefined, tall))
      for (const key of new Set([...idle.keys(), ...own.keys()])) {
        const [x, y] = key.split(',').map(Number) as [number, number]
        const inEye = ((x >= 8 && x <= 12) || (x >= 23 && x <= 27)) && y >= eye && y <= eye + 3
        if (!inEye && idle.get(key) !== own.get(key)) bad.push(`${at}: differs from idle at ${key}`)
      }
      // nothing lands on his eyes; the surfer's sunglasses cover them all instead
      const seen = picture(svg)
      const eyes = [...own].filter(([key, c]) => c === '#231511' && +key.split(',')[1]! >= eye && +key.split(',')[1]! <= eye + 3)
      if (eyes.length < 16) bad.push(`${at}: no eyes`)
      for (const [key, c] of eyes) {
        const [x, y] = key.split(',').map(Number) as [number, number]
        const top = seen.get(`${x + bx},${y + by}`)
        if (name === 'surf' ? top !== 'sf-lens' && top !== 'sf-glint' : top !== c) bad.push(`${at}: eye ${key} under ${top}`)
      }
      // claws: drawn where listed, each against or over the body
      const clawArt = spritePath(SI_CLAW, { ...SMALL_PALETTE, d: '#C96B4D' })
      const drawn = [...svg.matchAll(/<g transform="translate\((-?\d+) (-?\d+)\)">(<path[^>]*\/>(?:<path[^>]*\/>)*)<\/g>/g)].filter(m => m[3] === clawArt).map(m => [+m[1]!, +m[2]!])
      if (JSON.stringify(drawn) !== JSON.stringify(claws)) bad.push(`${at}: claws ${JSON.stringify(drawn)}`)
      const body = new Set([...own.keys()].map(k => { const [x, y] = k.split(',').map(Number) as [number, number]; return `${x + bx},${y + by}` }))
      for (const [cx, cy] of claws) {
        // the merged flag's second claw is held on to the first, not to the body
        if (name === 'merged' && cx === 29) continue
        const touches = cellsAt(clawArt, cx, cy).some(c => [[0, 0], [1, 0], [-1, 0]].some(([dx, dy]) => body.has(`${c.x + dx!},${c.y + dy!}`)))
        if (!touches) bad.push(`${at}: claw ${cx},${cy} floats`)
      }
      // body and claws stay in x -3..63, y 0..30
      for (const c of [...cellsAt(parts.join('')), ...claws.flatMap(([x, y]) => cellsAt(clawArt, x, y))])
        if (c.x < -3 || c.x >= 63 || c.y < 0 || c.y >= 30) bad.push(`${at}: out at ${c.x},${c.y}`)
      if (svg.includes('mood-hat')) bad.push(`${at}: strip hat`)
      if (svg.length >= 45000) bad.push(`${at}: ${svg.length} chars`)
    }
    expect([...new Set(bad)].slice(0, 12)).toEqual([])
  })
}

// What separates a 22-row body from the 20-row one besides a plain row above the eyes (row e of the short body) and one below them
function tallDiff(short: Map<string, string>, tall: Map<string, string>, e: number) {
  const want = new Map<string, string>()
  for (const [key, cls] of short) {
    const [x, y] = key.split(',').map(Number) as [number, number]
    // the body is columns 5-30; the hat's tip and pompom hang right of it and must not move
    want.set(`${x},${x > 30 || y < e ? y : y < e + 4 ? y + 1 : y + 2}`, cls)
  }
  // the added rows are bare body with its shaded side: no gap, no face, no tie
  for (const y of [e, e + 5]) for (let x = 5; x <= 30; x++) want.set(`${x},${y}`, x === 30 ? '#C96B4D' : '#D97757')

  return [...new Set([...want.keys(), ...tall.keys()])].filter(key => want.get(key) !== tall.get(key))
}

test('smallIdleClawd tall: two plain rows more, around the eyes; hat, pompom, eyes, tie and legs unchanged', () => {
  for (const head of ALL_HEADS) for (const tie of [false, true]) {
    const e = head === 'bare' ? 5 : 7
    const short = picture(smallIdleClawd(head, tie))
    expect(tallDiff(short, picture(smallIdleClawd(head, tie, 'open', undefined, true)), e)).toEqual([])
  }
  // the comparison can fail: repeating whole rows would also stretch the pompom (rows 6-8, columns 32-34)
  for (const head of ['nightcap', 'santa'] as const) {
    const short = picture(smallIdleClawd(head, true))
    const stretched = new Map([...short].flatMap(([key, cls]) => {
      const [x, y] = key.split(',').map(Number) as [number, number]

      return (y < 7 ? [y] : y === 7 ? [7, 8] : y < 10 ? [y + 1] : y === 10 ? [11, 12] : [y + 2]).map(to => [`${x},${to}`, cls] as const)
    }))
    expect(tallDiff(short, stretched, 7).some(key => +key.split(',')[0]! > 30)).toBe(true)
  }
})

test('each prop still meets the claw that holds it', () => {
  const has = (cells: { x: number; y: number }[], x: number, y: number) => cells.some(c => c.x === x && c.y === y)
  const fishing = cellsAt(fishingArt('cap', true))
  // rod over the right claw (x 28-32, y 18-21)
  expect(fishing.some(c => c.cls === 'fs-rod' && c.x >= 28 && c.x <= 32 && c.y === 18)).toBe(true)
  // kite string from the middle of the right claw's top
  expect(KITE).toContain('<g transform="translate(39 14)"><g class="kt">')
  // the pole: the second claw covers both its columns
  expect([has(cellsAt(mergedArt('cap', true)), 32, 20), has(cellsAt(mergedArt('cap', true)), 33, 20)]).toEqual([true, true])
  // the button: claw bottom row 25, button top row 26
  expect(rocketArt('cap', true)).toContain('<g transform="translate(28 22)">')
  expect(22 + SI_CLAW.length).toBe(26)
})
