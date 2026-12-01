/**
 * ============================================================================
 *  阅读打卡（赛题基础功能：阅读进度与打卡日历）
 * ============================================================================
 *
 *  和「复习日历」的区别（两个日历很容易混）：
 *    · 复习日历（模块 C）看的是**生词**哪天复习了多少张 —— 学习行为
 *    · 打卡日历（本文件）看的是**人**哪天读了文章 —— 阅读习惯
 *  赛题原文写的是"阅读进度与打卡日历"，指的是后者。
 *
 *  这里只放纯函数：连续天数、当月覆盖率等。读写存储交给 `storage.checkinStore`，
 *  这样逻辑可以单测，界面也不会因为日期算法写错而显示诡异数字。
 * ============================================================================
 */

/** 把 YYYY-MM-DD 解析成**本地时区**的 Date（不要用 new Date('2026-12-01')，那是 UTC） */
export function parseDayKey(day: string): Date {
  const [y, m, d] = day.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

/**
 * 当前连续打卡天数。
 *
 * 规则（和大多数打卡应用一致）：
 *   · 今天打过卡 → 从今天往前数连续天数
 *   · 今天没打，但昨天打了 → 从昨天往前数（今天还有机会补上，不算断）
 *   · 今天没打、昨天也没打 → 0
 *
 * @param days 已打卡的日期集合（YYYY-MM-DD），顺序不限
 * @param today 今天的日期（YYYY-MM-DD，本地时区）
 */
export function currentStreak(days: string[], today: string): number {
  const set = new Set(days)
  if (set.size === 0) return 0

  // 从今天或昨天开始算起点
  let cursor = parseDayKey(today)
  if (!set.has(today)) {
    const yesterday = new Date(cursor)
    yesterday.setDate(yesterday.getDate() - 1)
    if (!set.has(toKey(yesterday))) return 0
    cursor = yesterday
  }

  let streak = 0
  // 一直往前数，直到某天没打卡
  for (;;) {
    if (!set.has(toKey(cursor))) break
    streak += 1
    cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() - 1)
    // 安全阀：最多数 10 年，防止数据异常导致死循环
    if (streak > 3650) break
  }
  return streak
}

/** 本地时区的 YYYY-MM-DD（与 srs.dayKey 同规则，但这里独立实现以保持纯函数无依赖） */
export function toKey(date: Date): string {
  const y = date.getFullYear()
  const m = `${date.getMonth() + 1}`.padStart(2, '0')
  const d = `${date.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 某个月（1–12）里的打卡天数 */
export function countInMonth(days: string[], year: number, month: number): number {
  const prefix = `${year}-${`${month}`.padStart(2, '0')}-`
  return days.filter((d) => d.startsWith(prefix)).length
}

/** 本月已过去的天数（用于算覆盖率；今天算在已过里） */
export function elapsedDaysOfMonth(today: string): { year: number; month: number; elapsed: number } {
  const date = parseDayKey(today)
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    elapsed: date.getDate(),
  }
}

/**
 * 打卡日历网格：6 行 × 7 列（周日起），每格给出日期与状态。
 * 返回 42 项，便于固定高度渲染。
 */
export interface CheckinCell {
  /** YYYY-MM-DD */
  key: string
  /** 日（1–31） */
  day: number
  /** 是否属于本月（补齐的前后空格为 false） */
  inMonth: boolean
  /** 是否已打卡 */
  checked: boolean
  /** 是否今天 */
  isToday: boolean
  /** 是否未来（未来日期不可打卡） */
  future: boolean
}

export function buildMonthCells(days: string[], today: string): CheckinCell[] {
  const todayDate = parseDayKey(today)
  const set = new Set(days)
  const first = new Date(todayDate.getFullYear(), todayDate.getMonth(), 1)
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay())

  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    const key = toKey(d)
    return {
      key,
      day: d.getDate(),
      inMonth: d.getMonth() === first.getMonth(),
      checked: set.has(key),
      isToday: key === today,
      future: d.getTime() > todayDate.getTime(),
    }
  })
}

/** 一句鼓励（按连续天数给不同的话，让打卡有反馈） */
export function streakMessage(streak: number): string {
  if (streak === 0) return '今天还没读，打开一篇文章就算打卡'
  if (streak === 1) return '今天已打卡，明天再来就能连上'
  if (streak < 7) return `连续 ${streak} 天，保持住`
  if (streak < 30) return `连续 ${streak} 天，已经很稳了`
  return `连续 ${streak} 天，这个习惯算是养成了`
}
