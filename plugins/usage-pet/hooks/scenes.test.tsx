import { expect, test } from 'claude-code/testing'

import { BELL, COCOA, FRAMES_STYLE, GIFT, SLEIGH, SLEIGH_WIDTH, SNOWMAN, SNOWMAN_RIGHT, SKATE_CHIPS, SKATE_ICE, SKATES_STYLE, SNOWMAN_STYLE, framesSvg, skateSvg, spritePath } from './scenes'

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
