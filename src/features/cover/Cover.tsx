/**
 * 封面 / 首页视图。
 *
 * 设计依据：docs/design/cool-paper/DESIGN-SPEC.md 第 6 节
 * 数据全部来自真实状态：文章标题与时长取自文章库，难度按正文实算，
 * 连续打卡取自 checkin 存储 —— 没有一处写死。
 */

import { useMemo } from 'react'
import type { Article } from '@/types'
import { analyzeDifficulty } from '@/lib/difficulty'
import { currentStreak, toKey } from '@/lib/checkin'

interface Props {
  articles: Article[]
  /** 已打卡的日期（YYYY-MM-DD） */
  checkinDays: string[]
  onStart: (articleId?: string) => void
  onOpenVocab: () => void
  onOpenReview: () => void
  onOpenSettings: () => void
}

function monthLabel(date: Date): string {
  const months = [
    'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE',
    'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER',
  ]
  return months[date.getMonth()]
}

export function Cover({
  articles,
  checkinDays,
  onStart,
  onOpenVocab,
  onOpenReview,
  onOpenSettings,
}: Props) {
  const today = useMemo(() => new Date(), [])
  const todayKey = toKey(today)
  const streak = useMemo(() => currentStreak(checkinDays, todayKey), [checkinDays, todayKey])

  /* 最近 28 天的打卡点阵（封面右下角的小装饰，同时是真数据） */
  const dots = useMemo(() => {
    const set = new Set(checkinDays)
    return Array.from({ length: 28 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (27 - i))
      return { key: toKey(d), on: set.has(toKey(d)) }
    })
  }, [checkinDays, today])

  const picks = useMemo(
    () =>
      articles.slice(0, 3).map((article) => ({
        id: article.id,
        title: article.title,
        minutes: article.readingMinutes,
        level: analyzeDifficulty(article).level,
      })),
    [articles],
  )

  return (
    <div className="cover">
      <header className="cover__top">
        <span className="cover__brand">
          <i className="cover__compass" aria-hidden="true" />
          THE MARGIN READER
        </span>
        <nav className="cover__nav">
          <button onClick={() => onStart()}>文章库</button>
          <span className="cover__sep" aria-hidden="true" />
          <button onClick={onOpenVocab}>生词本</button>
          <span className="cover__sep" aria-hidden="true" />
          <button onClick={onOpenReview}>复习</button>
          <span className="cover__sep" aria-hidden="true" />
          <button onClick={onOpenSettings}>设置</button>
        </nav>
      </header>

      <div className="cover__main">
        <div className="cover__left">
          <p className="cover__issue">
            ISSUE {String(today.getMonth() + 1).padStart(2, '0')} — {monthLabel(today)}{' '}
            {today.getFullYear()}
          </p>

          <h1 className="cover__title">
            <span className="cover__title-solid">The Margin</span>
            <span className="cover__title-outline">Reader</span>
          </h1>

          <div className="cover__rule" aria-hidden="true" />

          <p className="cover__lede">同一篇文章，两种读法。</p>
          <p className="cover__sub">流畅地读完，或者停下来读深。</p>

          <p className="cover__modes">
            FLOW MODE
            <i aria-hidden="true" />
            STUDY MODE
          </p>

          <button className="cover__cta" onClick={() => onStart()}>
            开始阅读 <span aria-hidden="true">→</span>
          </button>
        </div>

        <div className="cover__right" aria-hidden="true">
          <div className="cover__plate">
            <div className="cover__swatch cover__swatch--tl" />
            <div className="cover__swatch cover__swatch--br" />
            {/* 1761 年加勒比海雕版海图（public/plate-map.jpg）。
                矢量的 PlateMap 在 1:1 下能看，但做「整块雕版」撑不住版面。 */}
            <img className="plate" src="/plate-map.jpg" alt="" />
          </div>
        </div>
      </div>

      <footer className="cover__foot">
        <ul className="cover__list">
          {picks.map((item, index) => (
            <li key={item.id}>
              <button onClick={() => onStart(item.id)}>
                <span className="cover__no">{String(index + 1).padStart(2, '0')}</span>
                <span className="cover__pick">{item.title}</span>
                <span className="cover__meta">
                  {item.minutes} MIN · CEFR {item.level}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="cover__streak">
          <span className="cover__streak-label">连续 {streak} 天</span>
          <div className="cover__dots">
            {dots.map((dot) => (
              <i key={dot.key} data-on={dot.on} />
            ))}
          </div>
        </div>
      </footer>
    </div>
  )
}
