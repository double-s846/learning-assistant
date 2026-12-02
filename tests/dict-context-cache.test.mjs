import test from 'node:test'
import assert from 'node:assert/strict'

const values = new Map()
globalThis.localStorage = {
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, String(value)),
  removeItem: (key) => values.delete(key),
}

const { DictContextCache } = await import('../src/lib/dict-context-cache.ts')

function contextualResult(word, explanation = `用法：${word}`) {
  return {
    word,
    lemma: word,
    glossZh: `${word} 的语境义`,
    glossContextZh: explanation,
    source: 'qwen-context',
  }
}

test('千问语境释义会保存在本机，并在重新加载缓存后复用', () => {
  const key = 'canopy|canopy|The city has a leafy canopy.'
  const result = contextualResult('canopy', '此处指城市树木形成的顶部覆盖层。')
  new DictContextCache().set(key, result)

  const reloaded = new DictContextCache()
  assert.deepEqual(reloaded.get(key), result)
})

test('持久化语境缓存有数量上限，清空后不会再次读到旧结果', () => {
  const cache = new DictContextCache(2)
  cache.clear()
  cache.set('one', contextualResult('one'))
  cache.set('two', contextualResult('two'))
  cache.set('three', contextualResult('three'))

  const reloaded = new DictContextCache(2)
  assert.equal(reloaded.get('one'), undefined)
  assert.equal(reloaded.get('two')?.glossContextZh, '用法：two')
  assert.equal(reloaded.get('three')?.glossContextZh, '用法：three')
  reloaded.clear()
  assert.equal(new DictContextCache(2).get('three'), undefined)
})
