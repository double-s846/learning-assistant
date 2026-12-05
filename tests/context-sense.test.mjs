/**
 * 规则版「本句中」释义的测试。
 *
 * 这一层最容易出错的地方是「过度自信」——把不该判的也判了，给用户错误的意思。
 * 所以测试里除了「该判对的要判对」，还有一半是「判不准的必须返回 null」。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { senseInContext, shouldShowSense } from '../src/lib/context-sense.ts'

test('according to：给出固定搭配的义项，而不是「分词」', () => {
  const sense = senseInContext(
    'according',
    'The trees were not distributed according to the wealth of a neighbourhood.',
  )
  assert.ok(sense, 'according to 应命中规则')
  assert.match(sense.zh, /根据|按照/)
})

test('peculiar to：给出「特有的」而不是「奇怪的」', () => {
  const sense = senseInContext('peculiar', 'This attitude is peculiar to the region.')
  assert.ok(sense)
  assert.match(sense.zh, /特有/)
  assert.match(sense.reason, /to/)
})

test('address + 宾语：给出「处理」而不是「地址」', () => {
  const sense = senseInContext('address', 'The report does not address the underlying problem.')
  assert.ok(sense)
  assert.match(sense.zh, /处理/)
})

test('banks of the river：给出「河岸」而不是「银行」', () => {
  const sense = senseInContext('banks', 'Trees were planted along the banks of the river.')
  assert.ok(sense)
  assert.match(sense.zh, /岸/)
})

test('plant + 植物作宾语：给出「种植」而不是「工厂」', () => {
  const sense = senseInContext('plant', 'Cities plant trees to cool the streets.')
  assert.ok(sense)
  assert.match(sense.zh, /种/)
})

test('subject to：给出「使遭受」而不是「主题」', () => {
  const sense = senseInContext('subject', 'The plan is subject to approval.')
  assert.ok(sense)
  assert.match(sense.zh, /遭受|受制/)
})

test('上下文不匹配时不判（address 作名词）', () => {
  assert.equal(senseInContext('address', 'Please send it to the address below.'), null)
})

test('没有触发规则的词返回 null', () => {
  assert.equal(senseInContext('canopy', 'The urban canopy is unevenly distributed.'), null)
})

test('词不在句子里时返回 null，不瞎猜', () => {
  assert.equal(senseInContext('peculiar', 'This is a different sentence.'), null)
})

test('空输入不崩', () => {
  assert.equal(senseInContext('', ''), null)
  assert.equal(senseInContext('peculiar', ''), null)
})

test('AI 已有结果时不再显示规则结果（避免两层打架）', () => {
  const sense = { zh: 'x', reason: 'y' }
  assert.equal(shouldShowSense('模型给的解释', sense), false)
  assert.equal(shouldShowSense(undefined, sense), true)
  assert.equal(shouldShowSense(undefined, null), false)
})
