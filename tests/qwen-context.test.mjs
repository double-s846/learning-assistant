import test from 'node:test'
import assert from 'node:assert/strict'
import {
  API_KEY,
  DEFAULT_QWEN_MODEL,
  explainWordInContext,
  isQwenApiKeyConfigured,
  QWEN_BASE_URL,
} from '../src/lib/qwen-context.ts'

test('作业演示 Key 槽有明确占位符，未填时不会启用远程请求', () => {
  assert.equal(typeof API_KEY, 'string')
  assert.equal(isQwenApiKeyConfigured('PASTE_QWEN_API_KEY_HERE'), false)
  assert.equal(isQwenApiKeyConfigured('test-key'), true)
})

function okResponse(content) {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

test('千问语境释义：调用兼容接口并发送目标词和原句', async () => {
  let requestUrl = ''
  let requestOptions
  const result = await explainWordInContext('run', 'run', 'The river runs through the city.', {
    apiKey: 'test-secret',
    fetcher: async (url, options) => {
      requestUrl = String(url)
      requestOptions = options
      return okResponse('{"meaningZh":"流经","explanationZh":"这里描述河流穿过城市，run 表示水流经过，不是跑步。"}')
    },
  })

  assert.equal(requestUrl, `${QWEN_BASE_URL}/chat/completions`)
  assert.equal(requestOptions.headers.Authorization, 'Bearer test-secret')
  const body = JSON.parse(requestOptions.body)
  assert.equal(body.model, DEFAULT_QWEN_MODEL)
  assert.equal(JSON.parse(body.messages[1].content).sentence, 'The river runs through the city.')
  assert.equal(JSON.parse(body.messages[1].content).targetWord, 'run')
  assert.deepEqual(result, {
    meaningZh: '流经',
    explanationZh: '这里描述河流穿过城市，run 表示水流经过，不是跑步。',
  })
})

test('千问语境释义：没有 Key 或句子时不发请求', async () => {
  let calls = 0
  const fetcher = async () => { calls += 1; return okResponse('{}') }
  assert.equal(await explainWordInContext('run', 'run', 'The river runs.', { apiKey: '', fetcher }), null)
  assert.equal(await explainWordInContext('run', 'run', ' ', { apiKey: 'test-secret', fetcher }), null)
  assert.equal(calls, 0)
})

test('千问语境释义：HTTP 错误、无效 JSON 与不完整释义安全降级', async () => {
  const word = 'run'
  const sentence = 'The river runs through the city.'
  assert.equal(await explainWordInContext(word, word, sentence, {
    apiKey: 'test-secret', fetcher: async () => new Response('{}', { status: 401 }),
  }), null)
  assert.equal(await explainWordInContext(word, word, sentence, {
    apiKey: 'test-secret', fetcher: async () => okResponse('not json'),
  }), null)
  assert.equal(await explainWordInContext(word, word, sentence, {
    apiKey: 'test-secret', fetcher: async () => okResponse('{"meaningZh":"流经"}'),
  }), null)
})

test('千问语境释义：接受模型包裹的 JSON Markdown', async () => {
  const result = await explainWordInContext('run', 'run', 'The river runs through the city.', {
    apiKey: 'test-secret',
    fetcher: async () => okResponse('```json\n{"meaningZh":"流经","explanationZh":"此处指河流穿过城市。"}\n```'),
  })
  assert.equal(result?.meaningZh, '流经')
})
