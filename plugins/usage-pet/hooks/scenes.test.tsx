import { expect, test } from 'claude-code/testing'

import { BELL, CAKE, CAKE_STYLE, HOURGLASS, HOURGLASS_STYLE, CHARGE, CHARGE_STYLE, chargeClawd, COCOA, FIRE, FIRE_BESIDE_ICE, FIRE_BOXES, FIRE_MAX_HEIGHT, FIRE_MAX_X, FIRE_MIN_X, FIRE_STYLE, FLOWERS, FLOWERS_MAX_HEIGHT, FLOWERS_MAX_X, FLOWERS_MIN_X, FLOWERS_STYLE, FRAMES_STYLE, GIFT, ICE_CREAM, ICE_CREAM_STYLE, ICE, ICE_SHATTER, ICE_STYLE, SLEIGH, JUGGLE, JUGGLE_STYLE, REVIEW, REVIEW_STYLE, KITE, KITE_CLAWD, KITE_STYLE, MERGED, MERGED_STYLE, RAINBOW, RAINBOW_STYLE, ROCKET, ROCKET_STYLE, SLEIGH_WIDTH, SMALL_CLAWD, SNOWMAN, SNOWMAN_RIGHT, SKATE_CHIPS, SKATE_ICE, SNOWBOARD, SNOWBOARD_STYLE, SURF, SURF_STYLE, SKATES_STYLE, SNOWMAN_STYLE, framesSvg, skateSvg, spritePath } from './scenes'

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
    jb: { x: range('jbx', 'tx'), y: range('jby', 'ty') },
    jc: { x: [0, 0], y: range('jcy', 'ty') },
    sbj: { x: [0, 0], y: range('sbj', 'ty') },
    sbc: { x: [0, 0], y: range('sbc', 'ty') },
    sbs: { x: range('sbs', 'tx'), y: range('sbs', 'ty') },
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

test('SURF: four whole pictures inside x 0–48 and y 0–30, he stands on the board and the board lies on the water in every one, the loop closes', () => {
  expect(SURF.startsWith('<g class="scene surf" transform="')).toBe(true)
  expect(SURF_STYLE).toContain('.clawd .surf{transform-box:view-box;transform-origin:0 0}')
  expect(SURF_STYLE).toContain(FRAMES_STYLE(4))
  expect((SURF.match(/class="fr"/g) ?? []).length).toBe(4)
  expect((SURF.match(/--o:1/g) ?? []).length).toBe(1)
  expect(SURF.length).toBeLessThan(16000)
  const box = measure(SURF, SURF_STYLE)
  expect([box.x0, box.x1, box.y1]).toEqual([0, 47, 30])
  expect(box.y0).toBeGreaterThanOrEqual(0)
  // paint every frame into a grid of colour keys
  const grids = SURF.split('<g class="fr"').slice(1).map(frame => {
    const g = new Map<string, string>()
    for (const [, fill, cls, d] of frame.matchAll(/<path (?:fill="(#\w+)"|class="([\w-]+)") d="([^"]*)"/g))
      for (const [, x, y, w] of d!.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) for (let i = 0; i < +w!; i++) g.set(`${+x! + i},${y}`, cls ?? fill!)
    return g
  })
  const feet: number[] = []
  for (const g of grids) {
    const at = (x: number, y: number) => g.get(`${x},${y}`)
    const foot = Math.max(...[...g.keys()].filter(k => g.get(k) === '#A8553C').map(k => +k.split(',')[1]!))
    feet.push(foot)
    for (const x of [17, 18, 20, 21, 26, 27, 29, 30]) {
      // legs end on the board's top row, the board's second row is on the water, the water goes on down
      expect(at(x, foot)).toBeDefined()
      expect(at(x, foot + 1)).toBe('sf-y')
      expect(['sf-y', 'sf-red']).toContain(at(x, foot + 2)!)
      expect(['sf-deep', 'sf-lite']).toContain(at(x, foot + 3)!)
    }
    // no sprite pixel in the water, and the crest rises above his feet at the back
    for (const [k, c] of g) if (c.startsWith('#')) expect(+k.split(',')[1]!).toBeLessThanOrEqual(foot)
    expect(Math.min(...[...g.keys()].filter(k => g.get(k) === 'sf-lite' && +k.split(',')[0]! < 9).map(k => +k.split(',')[1]!))).toBeLessThan(foot - 5)
    // the water ends in steps, not a wall: the bottom rows stop short of both edges
    const wet = (x: number, y: number) => ['sf-deep', 'sf-lite', 'sf-foam'].includes(at(x, y) ?? '')
    expect([wet(0, 29), wet(47, 29), wet(0, 27), wet(46, 28), wet(47, 27)]).toEqual([false, false, false, false, false])
    expect([wet(0, 26), wet(45, 28), wet(3, 28), wet(4, 29), wet(43, 29)]).toEqual([true, true, true, true, true])
  }
  // 0, 1, 2, 1 px down from the top of the wave
  expect(feet.map(f => f - feet[0]!)).toEqual([0, 1, 2, 1])
  // first frame: spray above the board tail, foam on the crest
  const first = grids[0]!
  expect([...first.entries()].some(([k, c]) => c === 'sf-foam' && +k.split(',')[0]! >= 9 && +k.split(',')[0]! <= 11 && +k.split(',')[1]! < feet[0]! - 1)).toBe(true)
  // the ripples shift by 3 each frame, 4 frames = one period of 12, so the loop closes
  expect(SURF_STYLE).not.toContain('--tx')
  expect(SURF_STYLE).toContain('@media (prefers-color-scheme:light){.sf-deep{')
  expect(SURF_STYLE).toContain('.sf-foam{fill:#8CC4F0}')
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

test('ROCKET stays inside x 0–48 and y 0–30 at every moment; only the rocket leaves, over the top edge', () => {
  // everything but the rocket and its flame, with claws, puffs and shake all measured from the keyframes
  const rest = measure(ROCKET, ROCKET_STYLE, ['rkr'])
  expect(rest.x0).toBeGreaterThanOrEqual(0)
  expect(rest.x1).toBeLessThanOrEqual(48)
  expect(rest.y0).toBeGreaterThanOrEqual(0)
  expect(rest.y1).toBeLessThanOrEqual(30)
  expect(rest.x1).toBeGreaterThanOrEqual(46)
  expect(rest.y1).toBe(30)
  // the rocket itself: sideways only by the shake, never below the strip, and it does leave over the top
  const all = measure(ROCKET, ROCKET_STYLE)
  expect(all.x0).toBeGreaterThanOrEqual(0)
  expect(all.x1).toBeLessThanOrEqual(48)
  expect(all.y1).toBeLessThanOrEqual(30)
  expect(all.y0).toBeLessThan(0)
  // the measurement can fail: a wider shake, a longer puff drift, higher claws or a rocket sinking below the pad are caught
  expect(measure(ROCKET, ROCKET_STYLE.replace('27%{--tx:1}', '27%{--tx:9}')).x1).toBeGreaterThan(48)
  expect(measure(ROCKET, ROCKET_STYLE.replaceAll('--tx:3;', '--tx:9;'), ['rkr']).x1).toBeGreaterThan(48)
  expect(measure(ROCKET, ROCKET_STYLE.replace('36%,86%{--ty:-4}', '36%,86%{--ty:-40}'), ['rkr']).y0).toBeLessThan(0)
  expect(measure(ROCKET, ROCKET_STYLE.replace('0%,18%{--tx:0;--ty:0;--o:1}', '0%,18%{--tx:0;--ty:5;--o:1}')).y1).toBeGreaterThan(30)
  expect(measure(ROCKET, ROCKET_STYLE.replace('36%,86%{--ty:-8}', '36%,86%{--ty:-30}'), ['rkr']).y0).toBeLessThan(0)
  // both claws end at the same height in the air: left top row 5 - 4, right top row 9 - 8
  const lift = (name: string, rest: number) => rest + +ROCKET_STYLE.match(new RegExp(`@keyframes ${name}\\{.*?36%,86%\\{--ty:(-?\\d+)`))![1]!
  expect([lift('rkc', 5), lift('rkd', 9)]).toEqual([1, 1])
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

test('MERGED stays inside x 0–48 and y 0–30 at every moment, the plate inside y 0–14 even when it hops', () => {
  const all = measure(MERGED, MERGED_STYLE)
  expect(all.x0).toBeGreaterThanOrEqual(0)
  expect(all.x1).toBeLessThanOrEqual(48)
  expect(all.y0).toBeGreaterThanOrEqual(0)
  expect(all.y1).toBeLessThanOrEqual(30)
  // the plate (y 1–13 at rest) hops one pixel up and touches the top edge, so a higher hop is caught
  const hop = +MERGED_STYLE.match(/@keyframes mgh\{0%\{--ty:0\}50%,100%\{--ty:(-\d+)\}/)![1]!
  expect(hop).toBe(-1)
  expect(all.y0).toBe(0)
  // the measurement can fail: a higher hop, a wider sway and a longer fall are caught
  expect(measure(MERGED, MERGED_STYLE.replace('50%,100%{--ty:-1}', '50%,100%{--ty:-3}')).y0).toBeLessThan(0)
  expect(measure(MERGED, MERGED_STYLE.replace('35%{--tx:1}', '35%{--tx:20}')).x1).toBeGreaterThan(48)
  expect(measure(MERGED, MERGED_STYLE.replace('--ty:13;', '--ty:30;')).y1).toBeGreaterThan(30)
  expect(MERGED.startsWith('<g class="scene merged" transform="')).toBe(true)
  expect(MERGED_STYLE).toContain('.clawd .merged{transform-box:view-box;transform-origin:0 0}')
  for (const name of MERGED_STYLE.match(/animation:(\w+)/g) ?? []) expect(MERGED_STYLE).toContain(`@keyframes ${name.slice(10)}{`)
  expect(MERGED_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
})

test('CAKE: six whole pictures inside x 0–48 and y 0–30, the plate on the ground line, his feet on it, and he never touches the cake', () => {
  expect(CAKE.startsWith('<g class="scene cake" transform="')).toBe(true)
  expect(CAKE_STYLE).toContain('.clawd .cake{transform-box:view-box;transform-origin:0 0}')
  expect(CAKE_STYLE).toContain(FRAMES_STYLE(6))
  expect((CAKE.match(/class="fr"/g) ?? []).length).toBe(6)
  expect((CAKE.match(/--o:1/g) ?? []).length).toBe(1)
  expect(CAKE).toContain('animation-duration:3000ms')
  expect(CAKE.length).toBeLessThan(12000)
  const box = measure(CAKE, CAKE_STYLE)
  expect([box.x0, box.x1, box.y1]).toEqual([0, 48, 30])
  expect(box.y0).toBeGreaterThanOrEqual(0)
  const CLAWD = ['#D97757', '#E99B80', '#BC6448', '#231511', '#B9644A', '#A8553C']
  const grids = CAKE.split('<g class="fr"').slice(1).map(frame => {
    const g = new Map<string, string>()
    for (const [, fill, cls, d] of frame.matchAll(/<path (?:fill="(#\w+)"|class="([\w-]+)") d="([^"]*)"/g))
      for (const [, x, y, w] of d!.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) for (let i = 0; i < +w!; i++) {
        const key = `${+x! + i},${y}`
        // nothing is painted twice
        expect(g.has(key)).toBe(false)
        g.set(key, cls ?? fill!)
      }
    return g
  })
  const cellsOf = (g: Map<string, string>, test: (c: string) => boolean) => [...g].filter(([, c]) => test(c)).map(([k]) => k.split(',').map(Number) as [number, number])
  const lit = (g: Map<string, string>) => cellsOf(g, c => c === 'ck-y' || c === 'ck-n').filter(([x, y]) => y >= 14 && x >= 34).length
  grids.forEach((g, i) => {
    const clawd = cellsOf(g, c => CLAWD.includes(c))
    const cake = cellsOf(g, c => ['ck-p', 'ck-c', 'ck-s', 'ck-t'].includes(c))
    // feet and plate on the ground line y=29, nothing below it
    expect(Math.max(...clawd.map(([, y]) => y))).toBe(29)
    expect(cellsOf(g, c => c === '#A8553C').every(([, y]) => y === 29)).toBe(true)
    expect(cellsOf(g, c => c === 'ck-t').map(([x, y]) => `${x},${y}`).sort()).toEqual(Array.from({ length: 20 }, (_, k) => `${28 + k},29`).sort())
    expect(Math.max(...[...g.keys()].map(k => +k.split(',')[1]!))).toBe(29)
    // two tiers: 18 wide at the bottom, 10 wide above, three 2px candles on top
    expect(cellsOf(g, c => c === 'ck-p').filter(([, y]) => y === 24).length).toBe(18)
    expect(cellsOf(g, c => c === 'ck-p').filter(([, y]) => y === 20).length).toBe(10)
    expect(cellsOf(g, c => c === 'ck-b' || c === '#E5484D').filter(([x, y]) => y === 18 && x >= 34 && x <= 41).map(([x]) => x).sort((a, b) => a - b)).toEqual([34, 35, 37, 38, 40, 41])
    expect(Math.min(...cake.map(([x]) => x))).toBe(28)
    expect(Math.max(...cake.map(([x]) => x))).toBe(47)
    // he leans in by two pixels in frames 2 and 3; his right claw stays two pixels clear of the plate (x 28)
    const lean = i === 2 || i === 3
    expect(Math.min(...clawd.map(([x]) => x))).toBe(lean ? 2 : 0)
    expect(28 - Math.max(...clawd.map(([x]) => x)) - 1).toBeGreaterThanOrEqual(2)
    // confetti only in the open space above him and above the cake, from frame 3 on
    const confetti = [...g].filter(([k, c]) => ['ck-g', 'ck-b', '#E5484D', 'ck-y'].includes(c) && +k.split(',')[1]! < 14 && !(c === 'ck-y' && +k.split(',')[0]! >= 34 && +k.split(',')[0]! <= 41 && +k.split(',')[1]! >= 11))
    expect(confetti.length > 0).toBe(i >= 3)
  })
  // first frame and reduced motion: three lit 2px flames, no smoke, nothing out of place
  const first = grids[0]!
  expect(cellsOf(first, c => c === 'ck-y').filter(([, y]) => y === 14).map(([x]) => x).sort((a, b) => a - b)).toEqual([34, 35, 37, 38, 40, 41])
  expect(cellsOf(first, c => c === 'ck-q')).toEqual([])
  expect(grids.map(lit)).toEqual([18, 12, 18, 0, 0, 12])
  // the flames go out with a puff (frames 3 and 4), the puffs are 2 wide and drift apart
  for (const i of [3, 4]) {
    const puffs = cellsOf(grids[i]!, c => c === 'ck-q')
    expect(puffs.length).toBe(12)
    expect(new Set(puffs.map(([x]) => x)).size).toBe(6)
  }
  // every colour that is pale on white has its own light-mode value
  for (const cls of ['ck-p', 'ck-c', 'ck-s', 'ck-t', 'ck-b', 'ck-y', 'ck-n', 'ck-q', 'ck-g']) expect(CAKE_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  expect(CAKE_STYLE).toContain('@media (prefers-color-scheme:light){.ck-p{')
  expect(CAKE_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  // flames, smoke and confetti are never narrower than 2px
  for (const [, , d] of CAKE.matchAll(/<path class="(ck-y|ck-n|ck-q|ck-g)" d="([^"]*)"/g))
    for (const [, w] of d!.matchAll(/h(\d+)v1/g)) expect(+w!).toBeGreaterThanOrEqual(2)
})

test('MERGED rests with a symmetric plate held at its lower corners, a margin round the sign, and confetti that touches nothing', () => {
  // paint every pixel of the resting picture (animations off): each cell lists everything painted on it
  const grid = new Map<string, string[]>()
  const stack: { dx: number; dy: number; confetti: boolean }[] = [{ dx: 0, dy: 0, confetti: false }]
  for (const tag of MERGED.match(/<\/g>|<g [^>]*>|<path [^>]*>/g)!) {
    const top = stack[stack.length - 1]!
    if (tag === '</g>') stack.pop()
    else if (tag.startsWith('<g')) {
      const t = tag.match(/transform="translate\(([\d.-]+) ([\d.-]+)\)(?! scale)"/)
      stack.push({ dx: top.dx + (t ? +t[1]! : 0), dy: top.dy + (t ? +t[2]! : 0), confetti: top.confetti || tag.includes('class="mgf"') })
    } else {
      const who = top.confetti ? 'confetti' : (tag.match(/class="([\w-]+)"/)?.[1] ?? 'clawd')
      for (const [, x, y, w] of tag.match(/d="([^"]*)"/)![1]!.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) {
        for (let i = 0; i < +w!; i++) {
          const key = `${top.dx + +x! + i},${top.dy + +y!}`
          grid.set(key, [...(grid.get(key) ?? []), who])
        }
      }
    }
  }
  const cells = (kind: string) => [...grid].filter(([, v]) => v.includes(kind)).map(([k]) => k.split(',').map(Number) as [number, number])
  const at = (x: number, y: number) => grid.get(`${x},${y}`) ?? []
  // only the sign over its plate shares a pixel: Clawd, claws, plate and confetti never overlap
  for (const v of grid.values()) expect(v.length === 1 || (v.length === 2 && v[0] === 'mg-p' && v[1] === 'mg-w')).toBe(true)
  // the plate: x 12–35, y 1–13 with its four corners cut, symmetric about x=24, the last row darker
  const plate = [...cells('mg-p'), ...cells('mg-d')]
  const xs = plate.map(p => p[0]), ys = plate.map(p => p[1])
  expect([Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]).toEqual([12, 35, 1, 13])
  expect(plate.length).toBe(24 * 13 - 4)
  for (const [x, y] of plate) expect(plate.some(p => p[0] === 47 - x && p[1] === y)).toBe(true)
  for (const [x, y] of [[12, 1], [35, 1], [12, 13], [35, 13]]) expect(plate.some(p => p[0] === x && p[1] === y)).toBe(false)
  expect(cells('mg-d').every(p => p[1] === 13)).toBe(true)
  // the sign is near-white, 10 wide and 10 high, centred, with at least one purple pixel all round it
  const sign = cells('mg-w')
  const [sx0, sx1] = [Math.min(...sign.map(p => p[0])), Math.max(...sign.map(p => p[0]))]
  const [sy0, sy1] = [Math.min(...sign.map(p => p[1])), Math.max(...sign.map(p => p[1]))]
  expect([sx0, sx1, sy0, sy1]).toEqual([19, 28, 2, 11])
  expect(sx0 - 12).toBe(35 - sx1)
  for (let x = sx0 - 1; x <= sx1 + 1; x++) for (const y of [sy0 - 1, sy1 + 1]) expect(at(x, y)).toEqual(['mg-p'])
  for (let y = sy0 - 1; y <= sy1 + 1; y++) for (const x of [sx0 - 1, sx1 + 1]) expect(at(x, y)).toEqual(['mg-p'])
  // both claws touch the plate's lower edge at its two corners, and stand beside the body
  const claws = cells('clawd').filter(p => p[1] === 14)
  expect(claws.map(p => p[0]).sort((a, b) => a - b)).toEqual([12, 13, 14, 33, 34, 35])
  for (const x of [13, 14, 33, 34]) expect(at(x, 13)).toEqual(['mg-d'])
  expect(Math.max(...cells('clawd').filter(p => p[0] < 15).map(p => p[1]))).toBe(17)
  // confetti: six pieces beside the plate (with their sway still clear of it), never the plate's purple
  const pieces = cells('confetti')
  expect(pieces.length).toBe(6 * 4)
  for (const [x] of pieces) expect(x <= 10 || x >= 37).toBe(true)
  expect(MERGED.match(/<g class="mgf"/g)!.length).toBe(6)
  for (const group of MERGED.split('<g class="mgf"').slice(1)) expect(group.slice(0, 200)).not.toMatch(/class="mg-[pdw]"/)
  // purple with a darker light mode, near-white sign, and everything fully visible when animation is off
  expect(MERGED_STYLE).toContain('@media (prefers-color-scheme:light){.mg-p{fill:#8250DF}')
  for (const cls of ['mg-p', 'mg-d', 'mg-g', 'mg-y']) expect(MERGED_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  expect(MERGED_STYLE).toContain('@keyframes mgf{0%{--ty:0;--tx:0;--o:1}')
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

test('REVIEW stays inside x 0–48 and y 0–30 at every moment, measured with the pen moving; the check can fail', () => {
  const box = measure(REVIEW, REVIEW_STYLE)
  expect(box.x0).toBeGreaterThanOrEqual(0)
  expect(box.x1).toBeLessThanOrEqual(48)
  expect(box.y0).toBeGreaterThanOrEqual(0)
  expect(box.y1).toBeLessThanOrEqual(30)
  // the sheet reaches the top and the feet the bottom, so a wider or taller picture would be caught
  expect(box.x1).toBe(48)
  expect(box.y1).toBe(30)
  // the pen and claw really move: a bigger jiggle puts the raised claw above the strip
  expect(measure(REVIEW, REVIEW_STYLE.replace('54%{--ty:-1}', '54%{--ty:-20}')).y0).toBeLessThan(0)
  expect(box.y0).toBe(2)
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

test('CHARGE: x 0–75, y 0–30 with the battery on the ground line y=29; four green blocks, a cap, a 2px cable and a bolt, none overlapping', () => {
  expect(CHARGE.startsWith('<g class="scene charge" transform="')).toBe(true)
  expect(CHARGE_STYLE).toContain('.charge{transform-box:view-box;transform-origin:0 0')
  const boxes = paintedBoxes(CHARGE)
  expect(boxes.length).toBeGreaterThan(0)
  expect(Math.min(...boxes.map(b => b.x))).toBeGreaterThanOrEqual(24)
  expect(Math.max(...boxes.map(b => b.right))).toBeLessThanOrEqual(75)
  expect(Math.min(...boxes.map(b => b.y))).toBeGreaterThanOrEqual(0)
  // the battery stands on y=29 like Clawd's feet
  expect(Math.max(...boxes.filter(b => b.cls === 'cg-k').map(b => b.bottom))).toBe(30)
  // exactly four blocks, 3px high, with a gap between them; each lies inside the outline
  const blocks = boxes.filter(b => b.cls === 'cg-g')
  expect(new Set(blocks.map(b => b.y)).size).toBe(12)
  expect(new Set(blocks.map(b => b.y - (b.y % 4))).size).toBe(4)
  expect(blocks.length).toBe(12)
  expect((CHARGE.match(/class="cgb cg\d"/g) ?? []).length).toBe(4)
  // cable: two rows, 2px thick, from x 24 (next to the claw) to the battery
  const cable = boxes.filter(b => b.cls === 'cg-k' && b.x === 24 && b.right - b.x === 28)
  expect(cable.length).toBe(2)
  // light-mode colours for the outline, the blocks and the bolt
  for (const c of ['cg-k', 'cg-g', 'cg-y']) expect(CHARGE_STYLE.split('@media (prefers-color-scheme:light)')[1]).toContain(`.${c}{`)
})

test('CHARGE: rests full, empties at 1.5 s and refills one block every half second; no transform or opacity is animated directly', () => {
  // at rest (the 0% key and reduced motion) every block shows
  for (const i of [0, 1, 2, 3]) {
    const key = CHARGE_STYLE.match(new RegExp(`@keyframes cg${i}\\{([^@]*)\\}`))![1]!
    expect(key.startsWith('0%{--o:1}42.857%{--o:0}')).toBe(true)
    // block i is back at 2 + 0.5 i seconds
    expect(key).toContain(`${+(((2000 + 500 * i) / 3500) * 100).toFixed(3)}%,100%{--o:1}`)
  }
  expect(CHARGE_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  for (const tag of CHARGE.match(/<g class="cgb[^>]*>/g)!) expect(tag).not.toContain('transform=')
})

test('chargeClawd: small Clawd on x 0–24 resting on y=29, happy eyes awake and flat eyes asleep', () => {
  const awake = chargeClawd(false)
  const asleep = chargeClawd(true)
  expect(awake.startsWith('<g class="charge-clawd" transform="')).toBe(true)
  expect(awake).not.toBe(asleep)
  for (const svg of [awake, asleep]) {
    const boxes = paintedBoxes(svg)
    expect(Math.min(...boxes.map(b => b.x))).toBe(0)
    expect(Math.max(...boxes.map(b => b.right))).toBe(24)
    expect(Math.max(...boxes.map(b => b.bottom))).toBe(30)
  }
})

// Every painted cell of one hourglass frame in strip coordinates, after the frame's own translate and vertical scale
function hourglassCells(frame: string) {
  const [, tx, ty, sy] = frame.match(/<g transform="translate\(([\d.-]+) ([\d.-]+)\) scale\(1 ([\d.-]+)\)">/)!.map(Number) as [number, number, number, number]
  const cells: { cls: string; x: number; y0: number; y1: number }[] = []
  for (const [, cls, d] of frame.matchAll(/<path class="([\w-]+)" d="([^"]*)"/g))
    for (const [, x, y, w] of d!.matchAll(/M(\d+) (\d+)h(\d+)v1/g))
      for (let i = 0; i < +w!; i++) {
        const [a, b] = [ty! + sy! * +y!, ty! + sy! * (+y! + 1)]
        cells.push({ cls: cls!, x: tx! + +x! + i, y0: Math.min(a, b), y1: Math.max(a, b) })
      }

  return cells
}
const hourglassFrames = () => HOURGLASS.split('<g class="hgf ').slice(1).map(f => f.replace(/<\/g><\/g>.*$/s, '</g></g>'))

test('HOURGLASS: every frame stays in x 30–47 and y 0–30, clear of Clawd (x 0–24) and the icon (x 51); the plates stand on y=29 except in the turn', () => {
  const frames = hourglassFrames()
  expect(frames.length).toBe(9)
  for (const f of frames) {
    const cells = hourglassCells(f)
    const scale = Math.abs(+f.match(/scale\(1 ([\d.-]+)\)/)![1]!)
    expect(Math.min(...cells.map(c => c.x))).toBe(30)
    expect(Math.max(...cells.map(c => c.x))).toBeLessThanOrEqual(47)
    expect(Math.min(...cells.map(c => c.y0))).toBeGreaterThanOrEqual(0)
    expect(Math.max(...cells.map(c => c.y1))).toBeLessThanOrEqual(30)
    if (scale === 1) {
      // the bottom plate is the last 2 rows, 18 wide, on the ground line
      expect(Math.max(...cells.map(c => c.y1))).toBe(30)
      expect(Math.min(...cells.map(c => c.y0))).toBe(2)
      expect(cells.filter(c => c.cls === 'hg-p' && c.y1 === 30).length).toBe(18)
      expect(cells.filter(c => c.cls === 'hg-p' && c.y1 === 29).length).toBe(18)
    } else expect(Math.max(...cells.map(c => c.y1))).toBeLessThan(30)
  }
  // Clawd keeps to x 0–24 and the glass starts at x 30
  expect(HOURGLASS).toContain('<g transform="translate(0 15)">')
  // the check can fail: a plate pushed down by a row leaves the strip
  expect(Math.max(...hourglassCells(frames[0]!.replace('translate(30 2)', 'translate(30 3)')).map(c => c.y1))).toBe(31)
})

test('HOURGLASS: the first frame is the resting picture (sand in both halves, a 2px stream), no cell is painted twice, and the turn flips the sand', () => {
  const frames = hourglassFrames().map(hourglassCells)
  const rest = frames[0]!
  const at = (cells: typeof rest, y: number) => cells.filter(c => c.y0 === y)
  for (const cells of frames) {
    const seen = new Set(cells.map(c => `${c.x},${c.y0}`))
    expect(seen.size).toBe(cells.length)
  }
  const sand = rest.filter(c => c.cls === 'hg-s')
  expect(sand.some(c => c.y0 < 15)).toBe(true)
  expect(sand.some(c => c.y0 > 17)).toBe(true)
  // the waist (strip rows 15–16 in the first frame) holds exactly the 2px stream between the walls
  for (const y of [15, 16]) expect(at(rest, y).filter(c => c.cls === 'hg-s').map(c => c.x)).toEqual([38, 39])
  // the last resting frame has all its sand below the waist, the flipped one above
  const down = frames[4]!.filter(c => c.cls === 'hg-s')
  expect(Math.min(...down.map(c => c.y0))).toBeGreaterThan(16)
  // on screen, after the scale: sand below the middle (y=16) at 2900, above it in the three frames after, and no stream crosses the waist during the turn
  const sandOf = (i: number) => frames[i]!.filter(c => c.cls === 'hg-s')
  expect(Math.min(...sandOf(5).map(c => c.y0))).toBeGreaterThanOrEqual(16)
  for (const i of [6, 7]) expect(Math.max(...sandOf(i).map(c => c.y1))).toBeLessThanOrEqual(16)
  const mean = (cells: typeof rest) => cells.reduce((n, c) => n + (c.y0 + c.y1) / 2, 0) / cells.length
  expect(mean(sandOf(8))).toBeLessThan(16)
  // after the turn the sand has slid down to the waist: the stream starts right under it
  expect(Math.min(...sandOf(8).map(c => c.y0))).toBe(7)
  // in every frame with a stream (sand in the waist row) the row above is sand
  for (const [i, cells] of frames.entries()) {
    if (Math.abs(+hourglassFrames()[i]!.match(/scale\(1 ([\d.-]+)\)/)![1]!) !== 1) continue
    if (cells.some(c => c.cls === 'hg-s' && c.y0 === 15)) expect(cells.some(c => c.cls === 'hg-s' && c.y0 === 14 && c.x === 38)).toBe(true)
  }
  // glass walls are 2 cells thick at the widest row
  expect(at(rest, 4).filter(c => c.cls === 'hg-g').map(c => c.x)).toEqual([31, 32, 45, 46])
  expect(frames[1]!.length).not.toBe(rest.length)
})

test('HOURGLASS: animation is opacity of the frames only, rests on frame 0, every animation has keyframes, colours have a light-mode value, the pace is off', () => {
  expect(HOURGLASS.startsWith('<g class="scene hourglass" transform="')).toBe(true)
  expect(HOURGLASS_STYLE).toContain('.clawd .hourglass{transform-box:view-box;transform-origin:0 0}')
  expect(HOURGLASS_STYLE).toContain('.clawd.mini.working .pace{animation:none}')
  expect(HOURGLASS.match(/style="--o:1"/g)!.length).toBe(1)
  expect(HOURGLASS).toContain('class="hgf hg0" style="--o:1"')
  for (let i = 0; i < 9; i++) expect(HOURGLASS_STYLE).toContain(`@keyframes hg${i}{`)
  expect(HOURGLASS_STYLE).toContain('@keyframes hg0{0%{--o:1}')
  for (const [, name] of HOURGLASS_STYLE.matchAll(/animation-name:(\w+)/g)) expect(HOURGLASS_STYLE).toContain(`@keyframes ${name}{`)
  expect(HOURGLASS_STYLE).not.toMatch(/@keyframes[^}]*\{[^}]*(?:[^-]transform|[^-]opacity):/)
  // the loop is 4 s
  expect(HOURGLASS_STYLE).toContain('animation-duration:4000ms')
  for (const cls of ['hg-p', 'hg-g', 'hg-s']) {
    expect(HOURGLASS).toContain(`class="${cls}"`)
    expect(HOURGLASS_STYLE.match(new RegExp(`\\.${cls}\\{fill:`, 'g'))!.length).toBe(2)
  }
  expect(HOURGLASS.length).toBeLessThan(15000)
})
