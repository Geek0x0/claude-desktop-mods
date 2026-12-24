export type Season = 'winter' | 'spring' | 'summer' | 'autumn'
export type TimeOfDay = 'morning' | 'day' | 'evening' | 'night'
export type HolidayMood = 'christmas' | 'new-year' | 'spring-festival' | 'dragon-boat' | 'mid-autumn'
export type Mood = { season: Season; timeOfDay?: TimeOfDay; holiday?: HolidayMood; snowboard?: true }

// Lunar month/day via the runtime's Chinese calendar; leap months ("5bis") and any failure give undefined.
function lunarOf(date: Date): { month: number; day: number } | undefined {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }).formatToParts(date)
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
    const [m, d] = [get('month'), get('day')]
    return /^\d+$/.test(m) && /^\d+$/.test(d) ? { month: +m, day: +d } : undefined
  } catch {
    return undefined
  }
}

function lunarHoliday(date: Date): HolidayMood | undefined {
  const l = lunarOf(date)
  if (!l) return undefined
  if (l.month === 1 && l.day <= 7) return 'spring-festival'
  if (l.month === 5 && l.day >= 4 && l.day <= 6) return 'dragon-boat'
  if (l.month === 8 && l.day >= 14 && l.day <= 16) return 'mid-autumn'
  // Eve is the last day of lunar month 12 (29th or 30th): tomorrow is 1/1.
  const next = lunarOf(new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 12))
  return next?.month === 1 && next.day === 1 ? 'spring-festival' : undefined
}

/** Winter and no holiday: the beanie and cocoa scenes. */
export const isWinterDay = (mood?: Mood): boolean => mood?.season === 'winter' && mood.holiday === undefined

/** Spring and no holiday: the flower scenes. */
export const isSpringDay = (mood?: Mood): boolean => mood?.season === 'spring' && mood.holiday === undefined

/** Autumn and no holiday: the kite scene. */
export const isAutumnDay = (mood?: Mood): boolean => mood?.season === 'autumn' && mood.holiday === undefined

/** Summer and no holiday: the ice cream scene. */
export const isSummerDay = (mood?: Mood): boolean => mood?.season === 'summer' && mood.holiday === undefined

// Date uses the host's local timezone, matching the clock-based Halloween check.
export function moodAt(date: Date, seasonal = true): Mood | undefined {
  if (!seasonal) return undefined

  const month = date.getMonth() + 1
  const day = date.getDate()
  const hour = date.getHours()
  const season: Season =
    month === 12 || month <= 2 ? 'winter' : month <= 5 ? 'spring' : month <= 8 ? 'summer' : 'autumn'
  const mood: Mood = { season }

  mood.timeOfDay = hour >= 22 || hour < 6 ? 'night' : hour < 10 ? 'morning' : hour < 16 ? 'day' : 'evening'

  if (month === 12 && day >= 20 && day <= 26) mood.holiday = 'christmas'
  else if ((month === 12 && day === 31) || (month === 1 && day === 1)) mood.holiday = 'new-year'
  else {
    const lunar = lunarHoliday(date)
    if (lunar) mood.holiday = lunar
  }

  // Even days of a plain winter day: snowboarding instead of ice skating while Claude works
  if (season === 'winter' && mood.holiday === undefined && day % 2 === 0) mood.snowboard = true

  return mood
}
