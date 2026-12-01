/**
 * 文章难度标注的单元测试。
 *
 * 难度是启发式估算，最容易出的问题是"所有文章都算出同一个分"或"短句被判定很难"，
 * 所以这里断言的是**相对关系**，而不是某个具体数字 —— 具体数字会随权重微调变化。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import {
  analyzeDifficulty,
  levelLabel,
  metricsForText,
  normalizeParagraphScores,
  scoreMetrics,
  scoreToLevel,
} from '../src/lib/difficulty.ts'

function makeArticle(paragraphs) {
  return {
    id: 'art_test',
    title: 'Test',
    source: 'test',
    license: 'CC BY 4.0',
    importedAt: new Date().toISOString(),
    readingMinutes: 1,
    paragraphs: paragraphs.map((text, index) => ({ id: `p${index}`, index, text })),
  }
}

const EASY =
  'The fox jumped over the dog. The dog ran away. It was a hot day. The fox was thirsty.'

const HARD =
  'The companies that understand this best have therefore stopped trying to expand the total pool of attention and started competing instead on the quality of the minutes they obtain, which is a far more difficult thing to measure and an even more difficult thing to defend.'

test('难度等级映射：分数越高等级越高', () => {
  assert.equal(scoreToLevel(20), 'A2')
  assert.equal(scoreToLevel(45), 'B1')
  assert.equal(scoreToLevel(60), 'B2')
  assert.equal(scoreToLevel(75), 'C1')
  assert.equal(scoreToLevel(90), 'C2')
  assert.equal(levelLabel('B2'), '中级')
})

test('简单短句的文章难度低于长难句文章', () => {
  const easy = analyzeDifficulty(makeArticle([EASY, EASY]))
  const hard = analyzeDifficulty(makeArticle([HARD, HARD]))
  assert.ok(hard.score > easy.score, `长难句文章应更难：${hard.score} vs ${easy.score}`)
  assert.ok(easy.metrics.avgSentenceWords < hard.metrics.avgSentenceWords)
})

test('指标能反映句长与长词占比', () => {
  const easy = metricsForText(EASY)
  const hard = metricsForText(HARD)
  assert.ok(easy.avgSentenceWords < 10, `简单句平均长度应偏短：${easy.avgSentenceWords}`)
  assert.ok(hard.avgSentenceWords > 20, `长句平均长度应偏长：${hard.avgSentenceWords}`)
  assert.ok(hard.longWordRatio > easy.longWordRatio)
  assert.ok(hard.clauseDensity > easy.clauseDensity, '长句的从属连词应更多')
})

test('分数落在合理区间，不会出现 0 或 100 这种不可信数字', () => {
  const easy = analyzeDifficulty(makeArticle([EASY]))
  const hard = analyzeDifficulty(makeArticle([HARD]))
  for (const score of [easy.score, hard.score]) {
    assert.ok(score >= 20 && score <= 95, `分数越界：${score}`)
  }
})

test('段落难度：每段都有分，且能被归一化到 0–100', () => {
  const article = makeArticle([EASY, HARD, EASY])
  const report = analyzeDifficulty(article)
  assert.equal(report.paragraphs.length, 3)

  const normalized = normalizeParagraphScores(report.paragraphs)
  assert.equal(normalized.length, 3)
  assert.ok(normalized.some((p) => p.score === 0), '最易段落应归一化为 0')
  assert.ok(normalized.some((p) => p.score === 100), '最难段落应归一化为 100')
})

test('长难句：长句被标出，并给出可读的原因', () => {
  const report = analyzeDifficulty(makeArticle([HARD]))
  assert.ok(report.hardSentences.length >= 1, '应至少标出一个长难句')
  const first = report.hardSentences[0]
  assert.ok(first.words >= 20)
  assert.ok(first.reasons.length >= 2, '应至少给两条原因')
  assert.match(first.reasons.join(' '), /词的长句|从句/)
})

test('短句不会被误判为长难句', () => {
  const report = analyzeDifficulty(makeArticle([EASY]))
  assert.equal(report.hardSentences.length, 0)
})

test('PDF 图片占位段落不参与难度计算', () => {
  const article = makeArticle([EASY])
  article.paragraphs.push({ id: 'img', index: 1, text: '', pdfFigure: 1 })
  const report = analyzeDifficulty(article)
  assert.equal(report.paragraphs.length, 1, '空文本的图片段落应被排除')
})

test('阅读分钟数按 200 词/分钟估算，最少 1 分钟', () => {
  const report = analyzeDifficulty(makeArticle([EASY]))
  assert.equal(report.minutes, 1)
})

test('scoreMetrics 对极端输入不崩（空文本）', () => {
  const empty = metricsForText('')
  const score = scoreMetrics(empty)
  assert.ok(Number.isFinite(score))
  assert.equal(empty.words, 0)
})
