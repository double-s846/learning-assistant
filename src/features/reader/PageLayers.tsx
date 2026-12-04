/** AI-assisted: 视觉装饰层（2026-12-04），数据接线版。 */
/**
 * 阅读页的「纸面装饰层」。
 * ============================================================================
 *  只画东西，不接交互：整层 pointer-events:none、aria-hidden，不参与正文 DOM，
 *  所以点词、句子高亮、刻度带、查词卡都不受影响。
 *
 *  ⚠️ 内容全部来自真实数据，没有一句是写死的：
 *    · 折线  ← Reader 已算好的 buildGauge(article, 12)（12 段难度）
 *    · LOOK UP ← 最近一张查词卡查到的词（App 记录，含释义与来源）
 *    · BREAKDOWN ← 最近一次点开的句子解析（getSentenceParse 的离线结果）
 *  哪块没有数据就不渲染，宁缺勿编。
 *
 *  查词卡打开时，这一列整体让位（CSS 里 .page-layers[data-cards='open']）：
 *  同一个页边不能同时站两套卡片。
 * ============================================================================
 */

import type { DictResult } from '@/types'
import type { GaugeTick } from '@/lib/difficulty'

/** 页边 LOOK UP 卡要的最小字段：够显示一个词的身份与释义 */
export interface MarginWord {
  word: string
  phonetic?: string
  pos?: string
  glossZh: string
  glossContextZh?: string
  sourceZh: string
  loading: boolean
}

/** 页边 BREAKDOWN 卡要的最小字段：句子的骨架信息 */
export interface MarginParse {
  paragraph: number
  sentence: string
  backbone: string
  clauseCount: number
  sourceZh: string
}

interface Props {
  /** Reader 传进来的 12 段难度数据；为空则不出折线 */
  gauge?: GaugeTick[]
  /** 最近一次查词（关掉卡片后仍然保留，代表"最近查过"） */
  word?: MarginWord | null
  /** 最近一次长句解析 */
  parse?: MarginParse | null
}

/** 折线图的坐标：把 12 段的 normalized 映射进 256×96 的 viewBox */
function buildChart(gauge: GaugeTick[]) {
  const points = gauge
    .map((tick, i) => `${8 + i * 22},${88 - Math.round(tick.normalized * 64)}`)
    .join(' ')
  const hardest = gauge.reduce(
    (best, tick, i) => (tick.score > gauge[best].score ? i : best),
    0,
  )
  return { points, hardest, hardestX: 8 + hardest * 22, hardestParagraph: gauge[hardest].paragraph }
}

/** DictResult → 页边卡的显示字段（source 的中文名在调用方已经映射好） */
export function toMarginWord(result: DictResult, sourceZh: string): MarginWord {
  return {
    word: result.word,
    phonetic: result.phonetic,
    pos: result.pos,
    glossZh: result.glossZh,
    glossContextZh: result.glossContextZh,
    sourceZh,
    loading: false,
  }
}

export function PageLayers({ gauge, word, parse }: Props) {
  const chart = gauge && gauge.length > 0 ? buildChart(gauge) : null

  return (
    <div className="page-layers" aria-hidden="true">
      {/* 网格纸：78px 竖线 + 更淡横线，二次径向遮罩让上半段清晰、下半段化掉 */}
      <div className="pl-grid" />

      {/* 右上浅蓝薄雾：把「左暖右冷」做实，压在地图底下 */}
      <div className="pl-haze" />

      {/* 半透明浅蓝几何色块：给右侧留白一点结构 */}
      <div className="pl-blocks">
        <i />
        <i />
        <i />
      </div>

      {/* 罗盘 + 黄铜指针（夜读为主，浅色极淡） */}
      <div className="pl-compass">
        <span className="pl-compass__dial" />
        <span className="pl-compass__needle" />
        <span className="pl-compass__n">N</span>
      </div>

      {/* 夜读：点阵 / 扫描线 / 右侧竖排页边小字 */}
      <div className="pl-dots" />
      <div className="pl-scan" />
      <div className="pl-rail">
        <i />
        <span>READING MATERIAL</span>
      </div>

      {/* 夜读：右下角的阅读模式说明（不是任何一个词的释义） */}
      <div className="pl-caption">
        <span className="pl-caption__bar" />
        <p>夜读模式</p>
        <p>纸面压暗，正文对比度优先</p>
      </div>

      {/* 浅色：右栏 —— 折线 / LOOK UP / BREAKDOWN，三块都按数据出 */}
      {(chart || word || parse) && (
        <div className="pl-side">
          {chart && (
            <div className="pl-chart">
              <div className="pl-chart__meta">
                <span>段落难度 · {gauge!.length} 段</span>
                <span>¶ {String(chart.hardestParagraph).padStart(2, '0')}</span>
              </div>
              <svg viewBox="0 0 256 96" preserveAspectRatio="none">
                <line x1="0" y1="0" x2="0" y2="96" className="pl-rule" />
                <line x1="0" y1="24" x2="256" y2="24" className="pl-rule--dash" />
                <line x1="0" y1="48" x2="256" y2="48" className="pl-rule--dash" />
                <line x1="0" y1="72" x2="256" y2="72" className="pl-rule--dash" />
                <line x1="0" y1="96" x2="256" y2="96" className="pl-rule" />
                <polyline points={chart.points} className="pl-chart__line" />
                <line x1={chart.hardestX} y1="0" x2={chart.hardestX} y2="96" className="pl-chart__mark" />
              </svg>
              <p className="pl-chart__note">每段按字符均分 · 越高越吃力</p>
            </div>
          )}

          {word && (
            <div className="pl-term">
              <p className="pl-term__kicker">LOOK UP · 最近查过</p>
              <p className="pl-term__word">{word.word}</p>
              {(word.phonetic || word.pos) && (
                <p className="pl-term__ipa">
                  {[word.phonetic, word.pos].filter(Boolean).join(' · ')}
                </p>
              )}
              <div className="pl-term__rule" />
              <p className="pl-term__def">{word.glossZh}</p>
              {word.glossContextZh && (
                <p className="pl-term__ctx">
                  <i />
                  本句中：{word.glossContextZh}
                </p>
              )}
              <p className="pl-term__foot">
                <span>{word.sourceZh}</span>
                <span>{word.loading ? '查询中' : '实时'}</span>
              </p>
            </div>
          )}

          {parse && (
            <div className="pl-note">
              <p className="pl-note__top">
                <span>¶ {String(parse.paragraph).padStart(2, '0')} · 长句解析</span>
                <span>{parse.sourceZh}</span>
              </p>
              <p>{parse.backbone}</p>
              <p className="pl-note__foot">识别到 {parse.clauseCount} 个从句</p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
