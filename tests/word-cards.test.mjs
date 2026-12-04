/**
 * 右侧查词卡栈的规则测试。
 * 这三条规则决定用户看到什么：最新的在最上面、同一个词不重复、超过 3 张淘汰最旧。
 */

import test from 'node:test'
import assert from 'node:assert/strict'
import { CARD_LIMIT, dropCard, isFull, pushCard } from '../src/lib/word-cards.ts'

const card = (word) => ({ key: `s1:${word}`, word })

test('第一张卡：栈里只有它', () => {
  assert.deepEqual(pushCard([], card('canopy')), [card('canopy')])
})

test('新词插到最前面（最新在上）', () => {
  const list = pushCard(pushCard([], card('canopy')), card('attenuate'))
  assert.deepEqual(list.map((c) => c.word), ['attenuate', 'canopy'])
})

test('重复查同一个词：不新增，只提到最前面', () => {
  let list = pushCard(pushCard([], card('canopy')), card('attenuate'))
  list = pushCard(list, card('canopy'))
  assert.equal(list.length, 2, '不应出现两张 canopy')
  assert.deepEqual(list.map((c) => c.word), ['canopy', 'attenuate'])
})

test('第 4 个词进来：最旧的那张被淘汰，总数仍是 3', () => {
  let list = []
  for (const w of ['a', 'b', 'c']) list = pushCard(list, card(w))
  assert.equal(list.length, CARD_LIMIT)
  list = pushCard(list, card('d'))
  assert.equal(list.length, CARD_LIMIT)
  assert.deepEqual(list.map((c) => c.word), ['d', 'c', 'b'], 'a 应被挤掉')
})

test('关掉其中一张不影响其他', () => {
  let list = []
  for (const w of ['a', 'b', 'c']) list = pushCard(list, card(w))
  list = dropCard(list, 's1:b')
  assert.deepEqual(list.map((c) => c.word), ['c', 'a'])
})

test('isFull 在上限时才为真', () => {
  let list = []
  assert.equal(isFull(list), false)
  for (const w of ['a', 'b', 'c']) list = pushCard(list, card(w))
  assert.equal(isFull(list), true)
})
