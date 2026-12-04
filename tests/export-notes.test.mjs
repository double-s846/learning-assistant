/**
 * 导出笔记的单元测试。
 *
 * 导出是「数据带得走」这件事的唯一出口，格式错了用户拿到的就是一堆废文本，
 * 所以这里断言的是结构（标题行、表格列数、长难句条目），不是逐字文案。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { buildNotesMarkdown, notesFileName } from '../src/lib/export-notes.ts'
import { analyzeDifficulty } from '../src/lib/difficulty.ts'

const article = {
  id: 'a1',
  title: 'Why Cities Are Planting More Trees Than Ever',
  source: 'The Economist',
  author: 'E. Hollander',
  license: 'CC BY 4.0',
  readingMinutes: 6,
  paragraphs: [
    { id: 'p1', text: 'When city planners began mapping the urban canopy a decade ago, they discovered a surprise.' },
    { id: 'p2', text: 'Older streets, which had been laid out before the automobile, happened to leave room for trees.' },
  ],
  sentences: [],
}

const vocabEntry = (word, glossZh, box = 0) => ({
  id: `v-${word}`,
  word,
  lemma: word,
  phonetic: '/test/',
  pos: 'n.',
  glossZh,
  glossSource: 'local',
  context: { articleId: 'a1', sentenceId: 's1', sentence: 'ctx', paragraphId: 'p1' },
  createdAt: '2026-12-01T00:00:00.000Z',
  box,
  reviews: [],
})

test('导出的 Markdown 带标题、来源与难度等级', () => {
  const md = buildNotesMarkdown(article, [], analyzeDifficulty(article))
  assert.match(md, /^# Why Cities Are Planting More Trees Than Ever/)
  assert.match(md, /The Economist/)
  assert.match(md, /CEFR [ABC][12]/)
  assert.match(md, /## 正文/)
})

test('只导出属于当前文章的生词，并给出掌握度', () => {
  const mine = vocabEntry('canopy', '树冠', 2)
  const other = { ...vocabEntry('elsewhere', '别处'), context: { ...vocabEntry('x', 'y').context, articleId: 'a2' } }
  const md = buildNotesMarkdown(article, [mine, other], analyzeDifficulty(article))

  assert.match(md, /## 生词（1）/)
  assert.match(md, /canopy/)
  assert.match(md, /树冠/)
  assert.match(md, /2 天/, 'box=2 应显示为「2 天」而不是数字')
  assert.doesNotMatch(md, /elsewhere/, '其他文章的生词不应混进来')
})

test('表格列数与表头一致（三行分隔符）', () => {
  const md = buildNotesMarkdown(article, [vocabEntry('canopy', '树冠')], analyzeDifficulty(article))
  const header = md.split('\n').find((line) => line.startsWith('| 单词'))
  const divider = md.split('\n').find((line) => line.startsWith('| ---'))
  assert.equal(header.split('|').length, divider.split('|').length)
})

test('没有生词时给出提示而不是空表格', () => {
  const md = buildNotesMarkdown(article, [], analyzeDifficulty(article))
  assert.match(md, /还没有收藏的生词/)
  assert.doesNotMatch(md, /\| 单词 \|/)
})

test('文件名去掉 Windows 非法字符并带日期', () => {
  const name = notesFileName({ ...article, title: 'A/B: "test" <file>' })
  assert.doesNotMatch(name, /[\\/:*?"<>|]/)
  assert.match(name, /\.md$/)
  assert.match(name, /\d{8}/)
})

test('超长标题会截断，不会生成超长文件名', () => {
  const name = notesFileName({ ...article, title: 'x'.repeat(200) })
  assert.ok(name.length < 90)
})
