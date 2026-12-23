import { expect, test } from 'claude-code/testing'

import { isWinterDay, moodAt, type Mood } from './mood'

const local = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month - 1, day, hour, minute)

test('时段、季节和节日：按传入的本地日期选择对应装扮', () => {
  const cases: { at: Date; mood: Mood }[] = [
    { at: local(2026, 1, 2, 5, 59), mood: { season: 'winter', timeOfDay: 'night' } },
    { at: local(2026, 1, 2, 6), mood: { season: 'winter', timeOfDay: 'morning' } },
    { at: local(2026, 1, 2, 9, 59), mood: { season: 'winter', timeOfDay: 'morning' } },
    { at: local(2026, 1, 2, 10), mood: { season: 'winter', timeOfDay: 'day' } },
    { at: local(2026, 1, 2, 15, 59), mood: { season: 'winter', timeOfDay: 'day' } },
    { at: local(2026, 1, 2, 16), mood: { season: 'winter', timeOfDay: 'evening' } },
    { at: local(2026, 1, 2, 21, 59), mood: { season: 'winter', timeOfDay: 'evening' } },
    { at: local(2026, 1, 2, 22), mood: { season: 'winter', timeOfDay: 'night' } },
    { at: local(2026, 3, 1), mood: { season: 'spring', timeOfDay: 'day' } },
    { at: local(2026, 6, 1), mood: { season: 'summer', timeOfDay: 'day' } },
    { at: local(2026, 9, 1), mood: { season: 'autumn', timeOfDay: 'day' } },
    { at: local(2026, 12, 19), mood: { season: 'winter', timeOfDay: 'day' } },
    { at: local(2026, 12, 20), mood: { season: 'winter', timeOfDay: 'day', holiday: 'christmas' } },
    { at: local(2026, 12, 26, 23), mood: { season: 'winter', timeOfDay: 'night', holiday: 'christmas' } },
    { at: local(2026, 12, 27), mood: { season: 'winter', timeOfDay: 'day' } },
    { at: local(2026, 12, 31, 23), mood: { season: 'winter', timeOfDay: 'night', holiday: 'new-year' } },
    { at: local(2027, 1, 1), mood: { season: 'winter', timeOfDay: 'day', holiday: 'new-year' } },
    { at: local(2027, 1, 2), mood: { season: 'winter', timeOfDay: 'day' } },
  ]
  for (const current of cases) {
    expect(moodAt(current.at)).toEqual(current.mood)
  }
})

test('季节选项关闭：不返回时段、季节或节日状态', () => {
  expect(moodAt(local(2026, 12, 25, 8), false)).toBe(undefined)
})

test('农历节日：春节（含除夕）、端午、中秋；闰月不算', () => {
  const holiday = (y: number, m: number, d: number, h = 12) => moodAt(local(y, m, d, h))?.holiday
  expect(holiday(2026, 2, 16)).toBe('spring-festival')
  expect(holiday(2026, 2, 16, 23)).toBe('spring-festival')
  expect(holiday(2027, 2, 6)).toBe('spring-festival')
  expect(holiday(2026, 2, 17)).toBe('spring-festival')
  expect(holiday(2026, 2, 23)).toBe('spring-festival')
  expect(holiday(2026, 2, 24)).toBe(undefined)
  expect(holiday(2026, 2, 15)).toBe(undefined)
  for (const d of [18, 19, 20]) expect(holiday(2026, 6, d)).toBe('dragon-boat')
  expect(holiday(2026, 6, 17)).toBe(undefined)
  expect(holiday(2026, 6, 21)).toBe(undefined)
  for (const d of [24, 25, 26]) expect(holiday(2026, 9, d)).toBe('mid-autumn')
  expect(holiday(2026, 9, 23)).toBe(undefined)
  expect(holiday(2026, 9, 27)).toBe(undefined)
  expect(holiday(2026, 4, 10)).toBe(undefined)
  // 2009 has a leap 5th month: 2009-06-26 is lunar 5bis/4, which must not count
  expect(holiday(2009, 6, 26)).toBe(undefined)
  expect(moodAt(local(2026, 2, 17), false)).toBe(undefined)
})

test('isWinterDay：冬季且不是节日', () => {
  expect(isWinterDay(moodAt(local(2027, 1, 15)))).toBe(true)
  expect(isWinterDay(moodAt(local(2026, 12, 25)))).toBe(false)
  expect(isWinterDay(moodAt(local(2027, 2, 6)))).toBe(false)
  expect(isWinterDay(moodAt(local(2026, 7, 1)))).toBe(false)
  expect(isWinterDay(undefined)).toBe(false)
})
