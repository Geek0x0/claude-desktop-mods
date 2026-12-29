import { expect, test } from 'claude-code/testing'

import { isAutumnDay, isSummerDay, isWinterDay, lunarHoliday, moodAt, type Mood } from './mood'

const local = (year: number, month: number, day: number, hour = 12, minute = 0) => new Date(year, month - 1, day, hour, minute)

test('时段、季节和节日：按传入的本地日期选择对应装扮', () => {
  const cases: { at: Date; mood: Mood }[] = [
    { at: local(2026, 1, 2, 5, 59), mood: { season: 'winter', timeOfDay: 'night', snowboard: true } },
    { at: local(2026, 1, 2, 6), mood: { season: 'winter', timeOfDay: 'morning', snowboard: true } },
    { at: local(2026, 1, 2, 9, 59), mood: { season: 'winter', timeOfDay: 'morning', snowboard: true } },
    { at: local(2026, 1, 2, 10), mood: { season: 'winter', timeOfDay: 'day', snowboard: true } },
    { at: local(2026, 1, 2, 15, 59), mood: { season: 'winter', timeOfDay: 'day', snowboard: true } },
    { at: local(2026, 1, 2, 16), mood: { season: 'winter', timeOfDay: 'evening', snowboard: true } },
    { at: local(2026, 1, 2, 21, 59), mood: { season: 'winter', timeOfDay: 'evening', snowboard: true } },
    { at: local(2026, 1, 2, 22), mood: { season: 'winter', timeOfDay: 'night', snowboard: true } },
    { at: local(2026, 3, 1), mood: { season: 'spring', timeOfDay: 'day' } },
    { at: local(2026, 6, 1), mood: { season: 'summer', timeOfDay: 'day' } },
    { at: local(2026, 9, 1), mood: { season: 'autumn', timeOfDay: 'day' } },
    { at: local(2026, 12, 19), mood: { season: 'winter', timeOfDay: 'day' } },
    { at: local(2026, 12, 20), mood: { season: 'winter', timeOfDay: 'day', holiday: 'christmas' } },
    { at: local(2026, 12, 26, 23), mood: { season: 'winter', timeOfDay: 'night', holiday: 'christmas' } },
    { at: local(2026, 12, 27), mood: { season: 'winter', timeOfDay: 'day' } },
    { at: local(2026, 12, 31, 23), mood: { season: 'winter', timeOfDay: 'night', holiday: 'new-year' } },
    { at: local(2027, 1, 1), mood: { season: 'winter', timeOfDay: 'day', holiday: 'new-year' } },
    { at: local(2027, 1, 2), mood: { season: 'winter', timeOfDay: 'day', snowboard: true } },
  ]
  for (const current of cases) {
    expect(moodAt(current.at)).toEqual(current.mood)
  }
})

test('snowboard: set on even days of a plain winter day only', () => {
  expect(moodAt(local(2027, 1, 16))?.snowboard).toBe(true)
  for (const [y, m, d] of [[2027, 1, 15], [2026, 12, 24], [2027, 1, 1], [2027, 7, 2], [2027, 4, 10]]) expect(moodAt(local(y!, m!, d!))?.snowboard).toBeUndefined()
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

test('isAutumnDay：秋季且不是节日', () => {
  expect(isAutumnDay(moodAt(local(2027, 10, 10)))).toBe(true)
  expect(isAutumnDay(moodAt(local(2027, 9, 15)))).toBe(false)
  expect(moodAt(local(2027, 9, 15))?.holiday).toBe('mid-autumn')
  expect(isAutumnDay(moodAt(local(2027, 1, 15)))).toBe(false)
  expect(isAutumnDay(moodAt(local(2026, 7, 1)))).toBe(false)
  expect(isAutumnDay(undefined)).toBe(false)
})

test('isSummerDay：夏季且不是节日', () => {
  expect(isSummerDay(moodAt(local(2027, 6, 2)))).toBe(true)
  expect(isSummerDay(moodAt(local(2027, 6, 9)))).toBe(false)
  expect(moodAt(local(2027, 6, 9))?.holiday).toBe('dragon-boat')
  expect(isSummerDay(moodAt(local(2027, 5, 31)))).toBe(false)
  expect(isSummerDay(moodAt(local(2027, 9, 1)))).toBe(false)
  expect(isSummerDay(undefined)).toBe(false)
})

const festival = (y: number, m: number, d: number) => {
  const mood = moodAt(local(y, m, d))

  return mood?.holiday === 'spring-festival' ? mood.zodiac : undefined
}

test('spring festival: exact first and last day, eve to day 7', () => {
  const holiday = (y: number, m: number, d: number) => moodAt(local(y, m, d))?.holiday
  // [eve, day 7], then the days just outside
  for (const [first, last, before, after] of [
    [[2026, 2, 16], [2026, 2, 23], [2026, 2, 15], [2026, 2, 24]],
    [[2027, 2, 5], [2027, 2, 12], [2027, 2, 4], [2027, 2, 13]],
    [[2028, 1, 25], [2028, 2, 1], [2028, 1, 24], [2028, 2, 2]],
    [[2030, 2, 2], [2030, 2, 9], [2030, 2, 1], [2030, 2, 10]],
  ] as [number, number, number][][]) {
    const at = ([y, m, d]: number[]) => holiday(y!, m!, d!)
    expect([at(first!), at(last!)]).toEqual(['spring-festival', 'spring-festival'])
    expect([at(before!), at(after!)]).toEqual([undefined, undefined])
  }
})

test('spring festival: the zodiac animal of the year, eve included, and none outside', () => {
  // lunar new year's day of 2026 to 2037
  const days: [number, number, number][] = [
    [2026, 2, 17], [2027, 2, 6], [2028, 1, 26], [2029, 2, 13], [2030, 2, 3], [2031, 1, 23],
    [2032, 2, 11], [2033, 1, 31], [2034, 2, 19], [2035, 2, 8], [2036, 1, 28], [2037, 2, 15],
  ]
  expect(days.map(([y, m, d]) => festival(y, m, d))).toEqual(
    ['horse', 'goat', 'monkey', 'rooster', 'dog', 'pig', 'rat', 'ox', 'tiger', 'rabbit', 'dragon', 'snake'])
  expect([festival(2026, 2, 16), festival(2028, 1, 25), festival(2030, 2, 2)]).toEqual(['horse', 'monkey', 'dog'])
  for (const at of [local(2026, 2, 24), local(2026, 6, 19), local(2026, 12, 31), local(2027, 3, 6)]) expect(moodAt(at)).not.toHaveProperty('zodiac')
})

// this machine's runtime already has these two right, older Claude Code versions do not: hand in calendars that are wrong
test('spring festival: in 2027 and 2030 the published dates hold whatever the runtime calendar says', () => {
  for (const [y, first, last] of [[2027, 5, 12], [2030, 2, 9]] as const) {
    for (const d of [first, last]) expect(lunarHoliday(local(y, 2, d), () => ({ month: 12, day: 20 }))).toBe('spring-festival')
    for (const d of [first - 1, last + 1]) expect(lunarHoliday(local(y, 2, d), () => ({ month: 1, day: 3 }))).toBe(undefined)
  }
})
