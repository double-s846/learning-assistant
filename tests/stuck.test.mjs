/**
 * 「卡住清单」的规则测试。
 * 这两条规则直接决定流畅模式里会出现什么提示，判错会误导读者，所以要钉死。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { DWELL_MS, canSkipSentence, noteStuck, stuckCount } from '../src/lib/stuck.ts'

const entry = (id, reason = 'dwell', at = 0) => ({ sentenceId: id, reason, at })

test('同一句只记一条', () => {
  let list = noteStuck([], entry('s1'))
  list = noteStuck(list, entry('s1', 'dwell', 100))
  assert.equal(stuckCount(list), 1)
})

test('查词的证据会覆盖单纯的停留', () => {
  let list = noteStuck([], entry('s1', 'dwell', 100))
  list = noteStuck(list, entry('s1', 'lookup', 200))
  assert.equal(list[0].reason, 'lookup')
})

test('已经记为查词后，新的停留记录不会把它降级', () => {
  let list = noteStuck([], entry('s1', 'lookup', 100))
  list = noteStuck(list, entry('s1', 'dwell', 300))
  assert.equal(list[0].reason, 'lookup')
})

test('不同句子各记一条', () => {
  const list = noteStuck(noteStuck([], entry('s1')), entry('s2'))
  assert.equal(stuckCount(list), 2)
})

test('停留阈值是正数且不至于太敏感', () => {
  assert.ok(DWELL_MS >= 1000, '短于 1 秒会把正常阅读判成卡住')
})

test('短句不建议跳过', () => {
  const short = 'The report warns that attention is scarce.'
  assert.equal(canSkipSentence(short), false)
})

test('段落首句即使是长难句也不建议跳过（怕断主题句）', () => {
  const long =
    'Researchers who study attention in digital environments have repeatedly argued that the scarcity ' +
    'of focus, which modern platforms exploit, is a consequence of design choices that were never publicly justified.'
  assert.equal(canSkipSentence(long, { isFirstInParagraph: true }), false)
  assert.equal(canSkipSentence(long), true, '同样的句子放在段中就可以建议跳过')
})

test('长但没有从句的句子不劝跳过', () => {
  const flat =
    'Cities plant trees for shade water air cooling traffic calming mental health and property value ' +
    'and the benefits compound slowly over many decades of steady municipal investment in canopy.'
  assert.equal(canSkipSentence(flat), false, '结构平直就不该劝人跳过')
})

test('明确的插入性长句给出可跳过', () => {
  const insert =
    'The framework, which was first proposed by economists in the nineteen seventies and later refined by ' +
    'researchers who studied early digital platforms, has been used to justify almost every subsequent regulation.'
  assert.equal(canSkipSentence(insert), true)
})
