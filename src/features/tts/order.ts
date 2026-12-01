/**
 * 朗读顺序的纯逻辑（模块 E）。
 *
 * 单独抽成文件的原因：语音合成本身在 Node 里跑不了，但"下一句是谁"这段最容易错
 * （末句 +1、首句 −1、id 不存在、空文章），必须能单测。
 * 这里不 import 任何 React 或别名模块，`node --test` 可以直接跑。
 */

import type { Sentence } from '@/types'

/**
 * 取相邻句子 id。
 * @param delta +1 下一句，−1 上一句
 * @returns 目标句子 id；已经在首句/末句时返**当前** id（表示不动）；列表为空返回 null
 */
export function neighborSentenceId(
  sentences: Sentence[],
  currentId: string | null,
  delta: number,
): string | null {
  if (sentences.length === 0) return null

  // 还没开始读：向前就从头开始，向后就停在原地
  if (!currentId) {
    return delta > 0 ? (sentences[0]?.id ?? null) : null
  }

  const index = sentences.findIndex((s) => s.id === currentId)
  // id 对不上（换了文章）时从头开始，而不是抛错
  if (index < 0) return sentences[0]?.id ?? null

  const next = index + delta
  if (next < 0 || next >= sentences.length) return currentId
  return sentences[next]?.id ?? currentId
}

/** 该句是否是本篇的最后一句（用于 UI 显示"最后一句"状态） */
export function isLastSentence(sentences: Sentence[], currentId: string | null): boolean {
  if (sentences.length === 0 || !currentId) return false
  return sentences[sentences.length - 1]?.id === currentId
}
