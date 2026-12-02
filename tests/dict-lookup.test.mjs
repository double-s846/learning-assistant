import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'

const localStorageValues = new Map()
globalThis.localStorage = {
  getItem: (key) => localStorageValues.get(key) ?? null,
  setItem: (key, value) => localStorageValues.set(key, String(value)),
  removeItem: (key) => localStorageValues.delete(key),
}

let vite
let dict
let contextSentence
before(async () => {
  vite = await createServer({
    configFile: 'vite.config.ts',
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })
  dict = await vite.ssrLoadModule('/src/lib/dict.ts')
  contextSentence = 'The city trees create a leafy canopy.'
})
after(async () => vite?.close())

test('a stale offline gloss does not suppress a later successful contextual lookup', async () => {
  dict.clearDictCache()
  const originalFetch = globalThis.fetch
  let requests = 0
  globalThis.fetch = async () => {
    requests += 1
    if (requests === 1) return new Response('{}', { status: 503 })
    return new Response(JSON.stringify({
      choices: [{ message: { content: JSON.stringify({
        meaningZh: '树冠',
        explanationZh: '此处指城市树木枝叶形成的顶部覆盖层。',
      }) } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } })
  }

  try {
    const fallback = await dict.lookup('canopy', { context: contextSentence })
    assert.equal(fallback.source, 'local')

    const contextual = await dict.lookup('canopy', { context: contextSentence })
    assert.equal(contextual.source, 'qwen-context')
    assert.equal(contextual.glossContextZh, '此处指城市树木枝叶形成的顶部覆盖层。')
    assert.equal(requests, 2)
  } finally {
    globalThis.fetch = originalFetch
    dict.clearDictCache()
  }
})
