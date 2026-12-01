/**
 * 朗读顺序逻辑（模块 E）的单元测试。
 *
 * 语音合成没法在 Node 里跑，但"下一句是谁"这段逻辑最容易写错，
 * 而且错了之后现象诡异（末句一直重读、换文章后从中间开始念）。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { neighborSentenceId, isLastSentence } from '../src/features/tts/order.ts'

const make = (ids) =>
  ids.map((id, index) => ({
    id,
    paragraphId: `p${index}`,
    start: 0,
    end: 10,
    text: `sentence ${id}`,
    index,
  }))

test('相邻句：+1 取下一句，−1 取上一句', () => {
  const list = make(['a', 'b', 'c'])
  assert.equal(neighborSentenceId(list, 'b', 1), 'c')
  assert.equal(neighborSentenceId(list, 'b', -1), 'a')
})

test('首句往前、末句往后都停在原地（不死循环也不报错）', () => {
  const list = make(['a', 'b', 'c'])
  assert.equal(neighborSentenceId(list, 'a', -1), 'a')
  assert.equal(neighborSentenceId(list, 'c', 1), 'c')
})

test('还没开始读：向前从第一句开始，向后不动', () => {
  const list = make(['a', 'b'])
  assert.equal(neighborSentenceId(list, null, 1), 'a')
  assert.equal(neighborSentenceId(list, null, -1), null)
})

test('空文章返回 null', () => {
  assert.equal(neighborSentenceId([], null, 1), null)
  assert.equal(neighborSentenceId([], 'a', 1), null)
})

test('id 对不上（换了文章）时从第一句开始，而不是抛错', () => {
  assert.equal(neighborSentenceId(make(['x', 'y']), 'a', 1), 'x')
})

test('isLastSentence 只对最后一句为真', () => {
  const list = make(['a', 'b'])
  assert.equal(isLastSentence(list, 'b'), true)
  assert.equal(isLastSentence(list, 'a'), false)
  assert.equal(isLastSentence(list, null), false)
  assert.equal(isLastSentence([], 'a'), false)
})
