/**
 * ============================================================================
 *  文章难度标注（赛题 1 基础功能第 5 项）
 * ============================================================================
 *
 *  为什么值得做：赛题的基础功能里明确写了「文章难度标注」，而市面上的阅读器
 *  大多只给"词汇量估算"。我们的做法是**可解释的三层难度**：
 *
 *    ① 文章级：CEFR 等级（A2–C2）+ 中文等级名 + 预计阅读分钟
 *    ② 段落级：每段一个难度分（哪段最吃力，读者可以先跳过）
 *    ③ 句子级：标出"长难句"（词数多 + 从句多），点击可直接看解析
 *
 *  **全部离线、零依赖、可解释**：每个分数都由下面 4 个指标加权得出，
 *  界面上会把这 4 个指标也显示出来，读者知道"为什么这篇被判定为 C1"。
 *
 *  ⚠️ 这是启发式估算，不是语言学测量。文档与界面都如实标注"估算"。
 * ============================================================================
 */

import type { Article } from '@/types'
import { countWords, splitSentences, tokenizeWords } from './tokenize.ts'

export type CefrLevel = 'A2' | 'B1' | 'B2' | 'C1' | 'C2'

export interface DifficultyMetrics {
  /** 总词数 */
  words: number
  /** 句子总数 */
  sentences: number
  /** 平均句长（词/句） */
  avgSentenceWords: number
  /** 长词占比：≥ 8 个字母的词 */
  longWordRatio: number
  /** 学术/书面词占比：常见学术后缀 + 高频外刊词 */
  academicRatio: number
  /** 从句密度：每句平均从属连词数 */
  clauseDensity: number
}

export interface ParagraphDifficulty {
  paragraphId: string
  index: number
  /** 0–100 */
  score: number
  level: CefrLevel
}

export interface HardSentence {
  sentenceId: string
  paragraphId: string
  text: string
  words: number
  /** 为什么被标为长难句（给读者看的短句） */
  reasons: string[]
}

export interface DifficultyReport {
  /** 0–100 */
  score: number
  level: CefrLevel
  /** 中文等级名，如「中高级」 */
  labelZh: string
  /** 预计阅读分钟（按 200 词/分钟） */
  minutes: number
  metrics: DifficultyMetrics
  paragraphs: ParagraphDifficulty[]
  hardSentences: HardSentence[]
  /** 一句话解释为什么是这个等级（可展示给读者） */
  summary: string
}

const LEVEL_LABEL: Record<CefrLevel, string> = {
  A2: '初级',
  B1: '中级偏易',
  B2: '中级',
  C1: '中高级',
  C2: '高级',
}

/** 从属连词：用来估算从句密度（比跑完整解析便宜得多） */
const SUBORDINATORS = new Set([
  'that', 'which', 'who', 'whom', 'whose', 'when', 'where', 'why', 'while',
  'because', 'although', 'though', 'unless', 'until', 'since', 'whereas',
  'whether', 'if', 'as', 'once',
])

/** 书面/学术词的常见后缀 —— 命中越多，文本越正式 */
const ACADEMIC_SUFFIX = /(tion|sion|ity|ous|ive|ical|ment|ance|ence|ism|ize|ise)$/

/** 高频外刊学术词（与离线词表互补，只放最容易判定的） */
const ACADEMIC_WORDS = new Set([
  'economic', 'economy', 'policy', 'evidence', 'analysis', 'significant',
  'approach', 'impact', 'assume', 'assumption', 'consequence', 'therefore',
  'however', 'moreover', 'furthermore', 'nevertheless', 'whereas', 'regulate',
  'regulator', 'infrastructure', 'sustainable', 'distribution', 'mechanism',
])

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** 把 0–100 的分数映射到 CEFR 等级 */
export function scoreToLevel(score: number): CefrLevel {
  if (score < 35) return 'A2'
  if (score < 50) return 'B1'
  if (score < 65) return 'B2'
  if (score < 80) return 'C1'
  return 'C2'
}

export function levelLabel(level: CefrLevel): string {
  return LEVEL_LABEL[level]
}

/** 单段文本的指标（文章级是段落的加权汇总） */
function metricsOf(text: string): DifficultyMetrics {
  const words = tokenizeWords(text).filter((t) => t.isWord)
  const sentences = splitSentences(text)
  const wordCount = words.length
  const sentenceCount = Math.max(1, sentences.length)

  const longWords = words.filter((w) => w.text.length >= 8).length
  const academicWords = words.filter(
    (w) => ACADEMIC_WORDS.has(w.text.toLowerCase()) || ACADEMIC_SUFFIX.test(w.text.toLowerCase()),
  ).length
  const subordinateCount = words.filter((w) => SUBORDINATORS.has(w.text.toLowerCase())).length

  return {
    words: wordCount,
    sentences: sentences.length,
    avgSentenceWords: Number((wordCount / sentenceCount).toFixed(1)),
    longWordRatio: Number((longWords / Math.max(1, wordCount)).toFixed(3)),
    academicRatio: Number((academicWords / Math.max(1, wordCount)).toFixed(3)),
    clauseDensity: Number((subordinateCount / sentenceCount).toFixed(2)),
  }
}

/**
 * 难度打分（0–100）。四个指标各自归一到 0–1 后加权：
 *   句长 40% · 长词 25% · 学术词 20% · 从句密度 15%
 * 权重偏句长，因为"句子长"是外刊阅读最直接的障碍。
 */
export function scoreMetrics(metrics: DifficultyMetrics): number {
  // 平均句长 8 词 → 0，35 词 → 1
  const sentenceScore = clamp((metrics.avgSentenceWords - 8) / 27, 0, 1)
  // 长词占比 8% → 0，35% → 1
  const longWordScore = clamp((metrics.longWordRatio - 0.08) / 0.27, 0, 1)
  // 学术词占比 3% → 0，20% → 1
  const academicScore = clamp((metrics.academicRatio - 0.03) / 0.17, 0, 1)
  // 从句密度 0.2/句 → 0，1.6/句 → 1
  const clauseScore = clamp((metrics.clauseDensity - 0.2) / 1.4, 0, 1)

  const raw =
    sentenceScore * 0.4 + longWordScore * 0.25 + academicScore * 0.2 + clauseScore * 0.15

  // 再映射到 20–95，避免出现"0 分"这种不可信的数字
  return Math.round(20 + raw * 75)
}

/** 文章级难度分析。结果会缓存在调用方（同一个 article 只需算一次） */
export function analyzeDifficulty(article: Article): DifficultyReport {
  const fullText = article.paragraphs.map((p) => p.text).join(' ')
  const metrics = metricsOf(fullText)
  const score = scoreMetrics(metrics)
  const level = scoreToLevel(score)

  const paragraphs: ParagraphDifficulty[] = article.paragraphs
    .filter((p) => (p.text ?? '').trim().length > 0 && !p.pdfFigure)
    .map((p) => {
      const m = metricsOf(p.text)
      const s = scoreMetrics(m)
      return { paragraphId: p.id, index: p.index, score: s, level: scoreToLevel(s) }
    })

  /** 长难句：≥ 28 词，或 20 词以上且含 2 个以上从属连词 */
  const hardSentences: HardSentence[] = []
  for (const paragraph of article.paragraphs) {
    if (paragraph.pdfFigure) continue
    splitSentences(paragraph.text).forEach((span, index) => {
      const words = countWords(span.text)
      const subordinates = tokenizeWords(span.text).filter(
        (t) => t.isWord && SUBORDINATORS.has(t.text.toLowerCase()),
      ).length

      const reasons: string[] = []
      if (words >= 28) reasons.push(`${words} 词的长句`)
      if (subordinates >= 2) reasons.push(`${subordinates} 处从句引导词`)
      if (words >= 18 && /\b(which|who|that)\b/i.test(span.text)) reasons.push('含定语从句')

      if (reasons.length >= 2 && words >= 20) {
        hardSentences.push({
          sentenceId: `${paragraph.id}#${index}`,
          paragraphId: paragraph.id,
          text: span.text,
          words,
          reasons,
        })
      }
    })
  }

  return {
    score,
    level,
    labelZh: LEVEL_LABEL[level],
    minutes: Math.max(1, Math.round(metrics.words / 200)),
    metrics,
    paragraphs,
    hardSentences: hardSentences.slice(0, 8),
    summary:
      `${level}（${LEVEL_LABEL[level]}）· 平均句长 ${metrics.avgSentenceWords} 词 · ` +
      `长词 ${Math.round(metrics.longWordRatio * 100)}% · 从属连词 ${metrics.clauseDensity}/句`,
  }
}

/** 段落难度归一化到 0–1，供进度条着色（最难的段落 = 1） */
export function normalizeParagraphScores(paragraphs: ParagraphDifficulty[]): ParagraphDifficulty[] {
  if (paragraphs.length === 0) return []
  const min = Math.min(...paragraphs.map((p) => p.score))
  const max = Math.max(...paragraphs.map((p) => p.score))
  const span = Math.max(1, max - min)
  return paragraphs.map((p) => ({ ...p, score: Math.round(((p.score - min) / span) * 100) }))
}

/** 给界面用的段落难度文字（不给数字，避免读者被 37 分这种数字困扰） */
export function describeParagraph(normalized: number): string {
  if (normalized >= 75) return '偏难'
  if (normalized >= 40) return '中等'
  return '偏易'
}

/** 仅用于测试与调试：拿到某段文本的指标 */
export function metricsForText(text: string): DifficultyMetrics {
  return metricsOf(text)
}

/* ------------------------------------------------------------ 刻度带 */

export interface GaugeTick {
  /** 0–1，用于映射刻线高度（5–22px） */
  normalized: number
  score: number
  level: CefrLevel
  words: number
  /** 落在第几段正文（1 起）——用来和正文左沟的 ¶ 序号对上 */
  paragraph: number
}

/**
 * 段落难度刻度带的数据。
 *
 * 设计稿要求「12 根刻线、纯线不填充」，而文章通常只有 4–6 段。
 * 所以按**字符数**把全文切成等长的 N 份（默认 12），每份单独算难度：
 * 刻线数量与段落数解耦，短文章也不会只剩两三根线。
 *
 * 每一份还会记住它落在第几段正文里，这样悬停提示能写成「¶ 03」，
 * 和正文左沟的页码一致 —— 用户不用在两种编号之间换算。
 *
 * 归一化只做一次：最易 = 0，最难 = 1，中间线性映射。
 */
export function buildGauge(article: Article, tickCount = 12): GaugeTick[] {
  const textParagraphs = article.paragraphs.filter(
    (p) => !p.pdfFigure && (p.text ?? '').trim().length > 0,
  )
  if (textParagraphs.length === 0) return []

  const text = textParagraphs.map((p) => p.text.trim()).join('\n')
  if (!text) return []

  /** 每个字符位置属于第几段（1 起）：把段落边界记下来，切片时二分查 */
  const starts: number[] = []
  let cursor = 0
  for (const paragraph of textParagraphs) {
    starts.push(cursor)
    cursor += paragraph.text.trim().length + 1 // +1 是连接用的换行
  }
  const paragraphAt = (offset: number) => {
    let index = 0
    for (let i = 0; i < starts.length; i += 1) {
      if (offset >= starts[i]) index = i
      else break
    }
    return index + 1
  }

  const size = Math.max(1, Math.ceil(text.length / tickCount))
  const chunks: Array<{ piece: string; paragraph: number }> = []
  for (let i = 0; i < tickCount; i += 1) {
    const start = i * size
    const piece = text.slice(start, start + size).trim()
    if (piece.length > 0) chunks.push({ piece, paragraph: paragraphAt(start) })
  }

  const raw = chunks.map(({ piece, paragraph }) => {
    const m = metricsOf(piece)
    const score = scoreMetrics(m)
    return { score, level: scoreToLevel(score), words: m.words, paragraph }
  })

  const min = Math.min(...raw.map((r) => r.score))
  const max = Math.max(...raw.map((r) => r.score))
  const span = Math.max(1, max - min)

  return raw.map((r) => ({ ...r, normalized: (r.score - min) / span }))
}
