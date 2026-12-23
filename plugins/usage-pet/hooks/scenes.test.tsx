import { expect, test } from 'claude-code/testing'

import { BELL, COCOA, FLOWERS, FLOWERS_MAX_HEIGHT, FLOWERS_MAX_X, FLOWERS_MIN_X, FLOWERS_STYLE, FRAMES_STYLE, GIFT, ICE, ICE_SHATTER, ICE_STYLE, SLEIGH, SLEIGH_WIDTH, SNOWMAN, SNOWMAN_RIGHT, SKATE_CHIPS, SKATE_ICE, SKATES_STYLE, SNOWMAN_STYLE, framesSvg, skateSvg, spritePath } from './scenes'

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
