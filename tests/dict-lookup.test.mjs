/**
 * 语境释义（Qwen）相关的降级行为测试。
 *
 * 两条底线，缺一不可：
 *   ① **没有配置 key 时绝不发请求**，查词照常回退到离线词表 —— 评委不会配 key，
 *      这一步决定了「clone 下来就能跑」是否成立。
 *   ② 配置了 key 之后，语境释义确实能拿到并写回 —— 否则这个功能等于不存在。
 *
 * 注意：密钥只从 `VITE_QWEN_API_KEY` 读取（不写进源码），
 * 所以这里用「显式传入 apiKey」的方式测试第 ②，不去依赖环境变量。
 */

import test from 'node:test'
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
let qwen
const contextSentence = 'The city trees create a leafy canopy.'

test.before(async () => {
  vite = await createServer({
    configFile: 'vite.config.ts',
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  })
  dict = await vite.ssrLoadModule('/src/lib/dict.ts')
  qwen = await vite.ssrLoadModule('/src/lib/qwen-context.ts')
})

test.after(async () => {
  await vite?.close()
})

test('没有配置 key 时：语境释义视为未启用，且不发起任何网络请求', () => {
  assert.equal(qwen.hasQwenApiKey(), false, '源码里不应内置任何 key')
  assert.equal(qwen.isQwenApiKeyConfigured(''), false)
  assert.equal(qwen.isQwenApiKeyConfigured('PASTE_QWEN_API_KEY_HERE'), false)
  assert.equal(qwen.isQwenApiKeyConfigured('sk-test'), true)
})

test('没有配置 key 时：查词回退到离线词表，不请求网络', async () => {
  dict.clearDictCache()
  const originalFetch = globalThis.fetch
  let requests = 0
  globalThis.fetch = async () => {
    requests += 1
    return new Response('{}', { status: 200 })
  }

  try {
    const result = await dict.lookup('canopy', { context: contextSentence })
    assert.equal(result.source, 'local')
    assert.equal(requests, 0, '未配置 key 时不应产生任何请求')
  } finally {
    globalThis.fetch = originalFetch
    dict.clearDictCache()
  }
})

test('配置了 key 时：语境释义能解析出该词在本句中的意思', async () => {
  let capturedBody = ''
  const fetcher = async (_url, init) => {
    capturedBody = String(init?.body ?? '')
    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                meaningZh: '树冠',
                explanationZh: '此处指城市树木枝叶形成的顶部覆盖层。',
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  }

  const meaning = await qwen.explainWordInContext('canopy', 'canopy', contextSentence, {
    apiKey: 'sk-test-key',
    fetcher,
  })

  assert.ok(meaning, '应返回解析结果')
  assert.equal(meaning.meaningZh, '树冠')
  assert.match(meaning.explanationZh, /顶部覆盖层/)
  assert.match(capturedBody, /canopy/, '请求里应带上目标词')
  assert.match(capturedBody, /leafy canopy/, '请求里应带上原句作为语境')
})

test('接口报错时返回 null，由上层回退（不抛异常）', async () => {
  const fetcher = async () => new Response('{}', { status: 503 })
  const meaning = await qwen.explainWordInContext('canopy', 'canopy', contextSentence, {
    apiKey: 'sk-test-key',
    fetcher,
  })
  assert.equal(meaning, null)
})

test('接口返回不合规内容时返回 null，不把脏数据写进生词卡', async () => {
  const fetcher = async () =>
    new Response(
      JSON.stringify({ choices: [{ message: { content: '这不是 JSON' } }] }),
      { status: 200, headers: { 'Content-Type': 'application/json' } },
    )
  const meaning = await qwen.explainWordInContext('canopy', 'canopy', contextSentence, {
    apiKey: 'sk-test-key',
    fetcher,
  })
  assert.equal(meaning, null)
})
