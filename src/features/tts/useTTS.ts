/**
 * ============================================================================
 *  逐句朗读（模块 E）—— 朗读状态机
 * ============================================================================
 *
 *  使用浏览器原生 `SpeechSynthesis`：零依赖、零费用、离线可用（音色来自系统）。
 *  不用云 TTS 的理由：要 key、要联网、要计费，会让「可运行闭环」依赖外部服务。
 *
 *  这个文件只做「逻辑」，不碰 DOM 与样式：
 *    · 维护播放状态与当前句 id
 *    · 逐句推进（onend → 下一句）
 *    · 语速 / 音色
 *    · 卸载或切文章时立刻取消发音（否则声音会继续念）
 *
 *  ⚠️ 组员注意：高亮与滚动由 App.tsx 通过 `decorations.sentenceClassName` 与
 *     `data-sentence-id` 完成，**不要改 Reader.tsx**。
 * ============================================================================
 */

import { useEffect, useRef, useState } from 'react'
import type { Article, Sentence } from '@/types'
import { getSentences } from '@/lib/article'
import { neighborSentenceId } from './order'

export type TtsStatus = 'idle' | 'speaking' | 'paused'

/** 便于调用方从 hook 模块直接拿到纯函数，不用记两个路径 */
export { neighborSentenceId } from './order'

/**
 * 选音色。这是本模块最容易出错的一步，规则按优先级写死：
 *
 *  ① 用户在设置里指定的音色
 *  ② **本地**英语音色（localService=true 且 lang 以 en 开头）—— 最理想
 *  ③ **本地**任意音色（哪怕中文音色读英文，也比没声音强）
 *  ④ 远程英语音色（例如 Chrome 的 "Google US English"）—— 需要访问在线服务，
 *     国内网络常常静默失败：不出声、不报错、连 onend 都不触发
 *  ⑤ 第一个可用音色
 *
 * 为什么必须有 ②③：Chrome 会把在线音色混进 getVoices() 返回的列表里，
 * 按"第一个 en 开头的"去选，很可能选中一个当前网络根本用不了的音色。
 */
function pickVoice(
  voices: SpeechSynthesisVoice[],
  wantedName?: string,
): { voice?: SpeechSynthesisVoice; note?: string } {
  if (voices.length === 0) {
    return { note: '系统没有可用的语音。请到「设置 → 时间和语言 → 语言」安装英语语音包后重试。' }
  }

  if (wantedName) {
    const wanted = voices.find((v) => v.name === wantedName)
    if (wanted) return { voice: wanted }
  }

  const isEnglish = (v: SpeechSynthesisVoice) => /^en/i.test(v.lang ?? '')
  const isLocal = (v: SpeechSynthesisVoice) => v.localService === true

  const localEnglish = voices.find((v) => isLocal(v) && isEnglish(v))
  if (localEnglish) return { voice: localEnglish }

  const localAny = voices.find(isLocal)
  if (localAny) {
    return {
      voice: localAny,
      note: `系统里没有本地英语音色，正在用「${localAny.name}」朗读，英文发音可能不准；建议安装英语语音包。`,
    }
  }

  const remoteEnglish = voices.find(isEnglish)
  if (remoteEnglish) {
    return {
      voice: remoteEnglish,
      note: `只找到在线音色「${remoteEnglish.name}」，需要能访问其在线服务，网络不通时会没有声音。`,
    }
  }

  return { voice: voices[0] }
}

interface UseTTSOptions {
  /** 语速 0.5–2，来自 Settings.ttsRate */
  rate: number
  /** 音色名称，来自 Settings.ttsVoice（跨设备不通用，取不到就回落到默认） */
  voiceName?: string
}

export interface UseTTSResult {
  status: TtsStatus
  /** 当前正在朗读的句子 id；未朗读时为 null */
  activeSentenceId: string | null
  /** 从指定句子开始朗读整篇；不传则从第一句开始 */
  play: (article: Article, fromSentenceId?: string) => void
  pause: () => void
  resume: () => void
  stop: () => void
  /** 跳过 delta 句（+1 下一句 / −1 上一句）；正在朗读时会接着念 */
  skip: (delta: number) => void
  /** 浏览器是否支持 */
  supported: boolean
  /** 可用音色（系统提供，可能为空数组，需要等 voiceschanged） */
  voices: SpeechSynthesisVoice[]
  /** 朗读不可用的原因（系统没语音包 / 被浏览器拦截 / 其他失败）；正常时为 null */
  error: string | null
  /**
   * 一键自检：返回一段人能读懂的诊断报告（语音数量、选中的音色、试读是否成功）。
   * 存在的意义：现场排查时不用打开 DevTools 控制台——用户点一下就能把结果发给开发者。
   */
  diagnose: () => Promise<string>
}

export function useTTS({ rate, voiceName }: UseTTSOptions): UseTTSResult {
  const [status, setStatus] = useState<TtsStatus>('idle')
  const [activeSentenceId, setActiveSentenceId] = useState<string | null>(null)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [error, setError] = useState<string | null>(null)

  /** 当前文章的句子序列（朗读顺序 = 阅读顺序） */
  const sentencesRef = useRef<Sentence[]>([])
  /** 正在念的那一句，用于 pause/resume 之后接着推进，以及判断是否已被 stop 打断 */
  const speakingRef = useRef<string | null>(null)
  /** 引擎无响应时的兜底计时器（onend/onerror 都不来时靠它收尾） */
  const watchdogRef = useRef<number | undefined>(undefined)
  const rateRef = useRef(rate)
  const voiceRef = useRef(voiceName)

  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'

  /* 把最新的设置写进 ref：不在 render 期间赋值（React 19 会报 "Cannot access refs during render"）*/
  useEffect(() => {
    rateRef.current = rate
    voiceRef.current = voiceName
  }, [rate, voiceName])

  /* 音色列表是异步的：首次可能为空数组，需要监听 voiceschanged 再取 */
  useEffect(() => {
    if (!supported) return
    const load = () => setVoices(window.speechSynthesis.getVoices())
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
  }, [supported])

  /* 卸载时立刻停声，否则会继续念 */
  useEffect(() => {
    return () => {
      if (supported) window.speechSynthesis.cancel()
    }
  }, [supported])

  /**
   * 念一句，并在 onend 里递归念下一句。
   * 用函数声明（而非 const + useCallback）是因为它需要自引用：
   * 函数声明会提升，不存在"声明前使用"的问题，也避免 useCallback 依赖自身的循环。
   */
  function speakSentence(sentence: Sentence) {
    if (!supported) return

    const synth = window.speechSynthesis

    // Chrome 的已知竞态：cancel() 之后**同一个 tick** 里 speak()，新语音会被丢弃，
    // 表现就是"点了完全没反应、控制台也不报错"。所以先 cancel，
    // 再放到下一个宏任务里 speak（60ms 足够让 cancel 生效）。
    synth.cancel()

    // pause() 之后如果不 resume，后续 speak() 在某些版本里也会被挂起
    if (synth.paused) synth.resume()

    const utterance = new SpeechSynthesisUtterance(sentence.text)
    utterance.rate = rateRef.current
    utterance.volume = 1

    const voices = synth.getVoices()
    const picked = pickVoice(voices, voiceRef.current)
    if (picked.voice) {
      utterance.voice = picked.voice
      // 用音色自己的语言，别硬写 en-US：中文音色读英文时，硬写 en-US 会被引擎拒绝
      utterance.lang = picked.voice.lang || 'en-US'
    } else {
      utterance.lang = 'en-US'
    }
    setError(picked.note ?? null)

    speakingRef.current = sentence.id
    setActiveSentenceId(sentence.id)
    setStatus('speaking')

    utterance.onend = () => {
      // 已被 stop() 打断就不再推进
      if (speakingRef.current !== sentence.id) return
      window.clearTimeout(watchdogRef.current)

      const nextId = neighborSentenceId(sentencesRef.current, sentence.id, 1)
      const next = nextId ? sentencesRef.current.find((s) => s.id === nextId) : undefined

      // neighborSentenceId 在末句会返回当前 id，此时视为读完全文
      if (next && next.id !== sentence.id) {
        speakSentence(next)
        return
      }

      speakingRef.current = null
      setActiveSentenceId(null)
      setStatus('idle')
    }

    utterance.onerror = (event) => {
      // 'interrupted' / 'canceled' 是 stop()/换句的正常结果，不当成错误
      const reason = (event as SpeechSynthesisErrorEvent).error
      window.clearTimeout(watchdogRef.current)
      if (reason && reason !== 'interrupted' && reason !== 'canceled') {
        setError(
          reason === 'not-allowed'
            ? '浏览器拦截了朗读，请在页面上点一下再试，或检查站点权限。'
            : `朗读失败：${reason}`,
        )
      }
      /**
       * 关键守卫：只有当"这句仍然是当前句"时才清理状态。
       * 换句（skip）的时序是 —— 先把 speakingRef 指向新句，再 cancel()，
       * 于是旧句的 canceled 回调会在此刻触发；不加这个判断就会把新句的状态清掉，
       * 表现为「按 → 之后当前句高亮消失、状态变回未朗读」。
       */
      if (speakingRef.current !== sentence.id) return
      speakingRef.current = null
      setActiveSentenceId(null)
      setStatus('idle')
    }

    /**
     * 看门狗：语音引擎"卡死"时 onend / onerror 都不会触发（典型场景：选中了需要联网的
     * 在线音色，但网络不通）。不兜底的话界面会永远停在"第 1 句正在朗读"。
     * 预算按词数估时长的 2 倍 + 4 秒，超时就当失败处理，并给出可操作的原因。
     */
    const estimatedMs = Math.max(
      4000,
      Math.round((sentence.text.split(/\s+/).length * 380) / Math.max(0.5, rateRef.current)) + 4000,
    )
    window.clearTimeout(watchdogRef.current)
    watchdogRef.current = window.setTimeout(() => {
      if (speakingRef.current !== sentence.id) return
      // 引擎说它还在读，就再给一次机会（长句确实可能很慢）
      if (synth.speaking || synth.pending) return

      speakingRef.current = null
      setActiveSentenceId(null)
      setStatus('idle')
      setError(
        '语音引擎没有响应（常见原因：选中的是在线音色但网络不通，或系统缺少本地英语语音）。已自动停止。',
      )
    }, estimatedMs)

    // 关键：cancel() 之后延后一个宏任务再 speak，避开 Chrome 的竞态。
    // 60ms 在部分引擎上偏短（前一次的 cancel 会把新的 speak 一起吞掉，表现为"按了没反应"），
    // 提到 120ms；这里已经用 speakingRef 做过期校验，稍长的延迟不会引入错乱。
    window.setTimeout(() => {
      if (speakingRef.current !== sentence.id) return
      synth.speak(utterance)
    }, 120)
  }

  function play(article: Article, fromSentenceId?: string) {
    if (!supported) return
    const all = getSentences(article).filter((s) => s.text.trim().length > 0)
    sentencesRef.current = all
    const target = all.find((s) => s.id === fromSentenceId) ?? all[0]
    if (target) speakSentence(target)
  }

  function pause() {
    if (!supported) return
    window.speechSynthesis.pause()
    setStatus('paused')
  }

  function resume() {
    if (!supported) return
    window.speechSynthesis.resume()
    setStatus('speaking')
  }

  function stop() {
    if (!supported) return
    speakingRef.current = null
    window.speechSynthesis.cancel()
    setActiveSentenceId(null)
    setStatus('idle')
  }

  function skip(delta: number) {
    if (!supported) return
    const list = sentencesRef.current
    if (list.length === 0) return

    // 还没开始读：→ 从第一句开始；← 没有"上一句"可退，停在原地
    if (!speakingRef.current) {
      const first = list[0]
      if (first && delta > 0) speakSentence(first)
      return
    }

    const nextId = neighborSentenceId(list, speakingRef.current, delta)
    const next = nextId ? list.find((s) => s.id === nextId) : undefined
    if (!next || next.id === speakingRef.current) return

    // 先注销当前句，让它的 onend / onerror 回调失效，再念新句 —— 否则旧句的
    // canceled 回调会在新句开始后被触发，把状态清成"未朗读"。
    speakingRef.current = null
    speakSentence(next)
  }

  /**
   * 自检：把"能不能出声"这件事拆成可以分别判断的几步。
   * 不做任何静默假设，每一步的结果都写进报告里。
   */
  async function diagnose(): Promise<string> {
    const lines: string[] = []
    lines.push(`浏览器支持语音合成：${supported ? '是' : '否'}`)
    if (!supported) return lines.join('\n')

    const synth = window.speechSynthesis

    let all = synth.getVoices()
    if (all.length === 0) {
      // 首次可能还没加载完，等一会儿再取一次
      await new Promise((r) => setTimeout(r, 500))
      all = synth.getVoices()
    }
    lines.push(`系统可用音色数量：${all.length}`)
    if (all.length > 0) {
      const describe = (v: SpeechSynthesisVoice) =>
        `${v.name}(${v.lang}，${v.localService ? '本地' : '在线'})`
      lines.push(`前 3 个音色：${all.slice(0, 3).map(describe).join('、')}`)
      const english = all.filter((v) => /^en/i.test(v.lang ?? ''))
      lines.push(
        `英语音色：${english.length > 0 ? english.map(describe).join('、') : '没有'}`,
      )
      lines.push(`本地音色数量：${all.filter((v) => v.localService).length}`)
    } else {
      lines.push('→ 系统没有装任何语音，需要在 Windows 设置里安装英语语音包')
      return lines.join('\n')
    }

    // 用和正式朗读完全相同的选音色逻辑，这样报告才有参考价值
    const picked = pickVoice(all, voiceRef.current)
    lines.push(
      `实际会用的音色：${
        picked.voice ? `${picked.voice.name}(${picked.voice.lang}，${picked.voice.localService ? '本地' : '在线'})` : '无'
      }`,
    )
    if (picked.note) lines.push(`提示：${picked.note}`)

    lines.push(`当前状态：${synth.speaking ? '正在朗读' : synth.pending ? '排队中' : '空闲'}`)

    // 真读一句短的，看 onend / onerror 谁先来
    const result = await new Promise<string>((resolve) => {
      const utter = new SpeechSynthesisUtterance('test one two three')
      utter.lang = picked.voice?.lang || 'en-US'
      if (picked.voice) utter.voice = picked.voice
      utter.volume = 1
      const timer = setTimeout(
        () => resolve('超时：3 秒内既没有读完也没有报错（音色不可用 / 被拦截 / 没有输出设备）'),
        3000,
      )
      utter.onend = () => {
        clearTimeout(timer)
        resolve('试读成功：如果没听到声音，检查系统音量和输出设备')
      }
      utter.onerror = (event) => {
        clearTimeout(timer)
        resolve(`试读报错：${(event as SpeechSynthesisErrorEvent).error}`)
      }
      synth.cancel()
      window.setTimeout(() => synth.speak(utter), 60)
    })

    lines.push(`试读结果：${result}`)
    return lines.join('\n')
  }

  return {
    status,
    activeSentenceId,
    play,
    pause,
    resume,
    stop,
    skip,
    supported,
    voices,
    error,
    diagnose,
  }
}
