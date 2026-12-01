/**
 * 阅读打卡的单元测试。
 *
 * 日期逻辑是"错了很难在界面上看出来"的典型：连续天数算错，界面照样显示 1 天，
 * 用户只会觉得"我明明天天读"。所以这里覆盖跨月、断签、今天没打但昨天打了等边界。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildMonthCells,
  countInMonth,
  currentStreak,
  elapsedDaysOfMonth,
  parseDayKey,
  streakMessage,
  toKey,
} from '../src/lib/checkin.ts'

test('toKey / parseDayKey：本地时区往返一致', () => {
  assert.equal(toKey(new Date(2026, 11, 1)), '2026-12-01')
  assert.equal(toKey(new Date(2026, 0, 5)), '2026-01-05')
  const d = parseDayKey('2026-12-01')
  assert.equal(d.getFullYear(), 2026)
  assert.equal(d.getMonth(), 11)
  assert.equal(d.getDate(), 1)
})

test('连续打卡：今天打了，从今天往前数', () => {
  const days = ['2026-11-29', '2026-11-30', '2026-12-01']
  assert.equal(currentStreak(days, '2026-12-01'), 3)
})

test('连续打卡：今天没打但昨天打了，不算断签', () => {
  const days = ['2026-11-29', '2026-11-30']
  assert.equal(currentStreak(days, '2026-12-01'), 2)
})

test('连续打卡：昨天也没打就是 0', () => {
  const days = ['2026-11-28', '2026-11-29']
  assert.equal(currentStreak(days, '2026-12-01'), 0)
})

test('连续打卡：中间断一天只数到断点', () => {
  const days = ['2026-11-26', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01']
  assert.equal(currentStreak(days, '2026-12-01'), 4, '11-27 断了，只算 28 到 12-01')
})

test('连续打卡：跨月也能正确数', () => {
  const days = ['2026-11-30', '2026-12-01']
  assert.equal(currentStreak(days, '2026-12-01'), 2)
  const days2 = ['2026-02-28', '2026-03-01']
  assert.equal(currentStreak(days2, '2026-03-01'), 2, '2 月底到 3 月初应连续')
})

test('连续打卡：空数据返回 0', () => {
  assert.equal(currentStreak([], '2026-12-01'), 0)
})

test('某月打卡天数按前缀统计', () => {
  const days = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-05']
  assert.equal(countInMonth(days, 2026, 12), 3)
  assert.equal(countInMonth(days, 2026, 11), 1)
  assert.equal(countInMonth(days, 2026, 10), 0)
})

test('本月已过天数', () => {
  assert.deepEqual(elapsedDaysOfMonth('2026-12-01'), { year: 2026, month: 12, elapsed: 1 })
  assert.deepEqual(elapsedDaysOfMonth('2026-12-18'), { year: 2026, month: 12, elapsed: 18 })
})

test('月历网格：42 格、首格是周日、今天与未来标记正确', () => {
  const days = ['2026-12-01']
  const cells = buildMonthCells(days, '2026-12-01')
  assert.equal(cells.length, 42)
  assert.equal(new Date(parseDayKey(cells[0].key)).getDay(), 0, '首格应是周日')

  const today = cells.find((c) => c.isToday)
  assert.ok(today)
  assert.equal(today.key, '2026-12-01')
  assert.equal(today.checked, true)

  const checked = cells.filter((c) => c.checked)
  assert.equal(checked.length, 1, '只应有 1 天打卡')

  // 今天之后的都是 future，之前都不是
  assert.ok(cells.some((c) => c.future))
  assert.ok(cells.some((c) => !c.future && !c.isToday))
})

test('月历网格：上月补齐的格子 inMonth 为 false', () => {
  const cells = buildMonthCells([], '2026-12-01')
  // 2026-12-01 是周二，所以前面有 2 个 11 月的格子
  assert.equal(cells[0].inMonth, false)
  assert.equal(cells[1].inMonth, false)
  assert.equal(cells[2].inMonth, true)
})

test('鼓励文案随连续天数变化，且不返回空串', () => {
  for (const n of [0, 1, 3, 10, 40]) {
    const msg = streakMessage(n)
    assert.ok(msg.length > 0)
  }
  assert.match(streakMessage(0), /还没读/)
  assert.match(streakMessage(10), /连续 10 天/)
})
