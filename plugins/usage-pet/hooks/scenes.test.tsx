import { expect, test } from 'claude-code/testing'

import { BELL, FRAMES_STYLE, GIFT, SLEIGH, SLEIGH_WIDTH, framesSvg, spritePath } from './scenes'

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
