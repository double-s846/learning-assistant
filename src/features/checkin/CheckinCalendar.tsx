/**
 * 阅读打卡日历（赛题基础功能「阅读进度与打卡日历」）。
 *
 * 和「复习日历」的区别：复习日历看的是生词哪天复习了多少张（学习行为），
 * 这个看的是人哪天读了文章（阅读习惯）——赛题原文要的是后者。
 *
 * 数据源：`storage.checkinStore`（只存日期字符串，一天一条）。
 * 日期算法全部在 `lib/checkin.ts`，这里有 12 个单测兜着。
 */

import { useEffect, useState } from 'react'
import { checkinStore } from '@/lib/storage'
import {
  buildMonthCells,
  countInMonth,
  currentStreak,
  elapsedDaysOfMonth,
  streakMessage,
  toKey,
} from '@/lib/checkin'

export function CheckinCalendar() {
  const [days, setDays] = useState<string[]>(() => checkinStore.all())

  useEffect(() => checkinStore.subscribe(() => setDays(checkinStore.all())), [])

  const today = toKey(new Date())
  const { year, month, elapsed } = elapsedDaysOfMonth(today)
  const streak = currentStreak(days, today)
  const monthCount = countInMonth(days, year, month)
  const cells = buildMonthCells(days, today)
  const checkedToday = days.includes(today)

  return (
    <div className="checkin">
      <div className="checkin__head">
        <strong className="checkin__streak">连续 {streak} 天</strong>
        <span className="hint">
          本月 {monthCount}/{elapsed} 天
        </span>
      </div>

      <div className="checkin__grid" role="group" aria-label="本月阅读打卡">
        {['日', '一', '二', '三', '四', '五', '六'].map((w) => (
          <span key={w} className="checkin__week">
            {w}
          </span>
        ))}
        {cells.map((cell) => (
          <span
            key={cell.key}
            className="checkin__cell"
            data-out={!cell.inMonth}
            data-checked={cell.checked}
            data-today={cell.isToday}
            data-future={cell.future}
            title={`${cell.key}${cell.checked ? ' · 已打卡' : cell.future ? '' : ' · 未打卡'}`}
          >
            {cell.day}
          </span>
        ))}
      </div>

      <p className="hint checkin__msg">
        {checkedToday ? streakMessage(streak) : '打开任意一篇文章即自动打卡'}
      </p>
    </div>
  )
}
