/**
 * 通读阶段的「卡住清单」
 *
 * 为什么需要：读外刊时人不会停下来记东西。流畅模式的价值不是「把标注藏起来」，
 * 而是「让读完这件事成立，并在读完时告诉你哪里卡过」。
 *
 * 判定（两条并用，宁缺勿滥）：
 *   A. 停留超过 DWELL_MS 的句子 —— 兜住「没查、但读不下去」的情况
 *   B. 查过词的句子 —— 记下最真实的行为
 *
 * 只记句子 id，不存文本；文本渲染时从文章里取，避免和正文不同步。
 */

/** 停留多久算「卡住」（毫秒）。1.6 秒约等于读两遍同一句。 */
export const DWELL_MS = 1600

export interface StuckEntry {
  sentenceId: string
  /** 记录来源：停留 / 查词。查词的权重更高（用户确实卡了） */
  reason: 'dwell' | 'lookup'
  /** 毫秒时间戳，用于排序与去重时保留最新 */
  at: number
}

/** 记一条（同一句最多一条，查词会覆盖停留） */
export function noteStuck(list: StuckEntry[], entry: StuckEntry): StuckEntry[] {
  const existing = list.find((item) => item.sentenceId === entry.sentenceId)
  if (!existing) return [...list, entry]
  // 查词的证据比停留更硬，保留查词
  if (existing.reason === 'lookup') return list
  if (entry.reason === 'lookup') {
    return list.map((item) => (item.sentenceId === entry.sentenceId ? entry : item))
  }
  return list.map((item) => (item.sentenceId === entry.sentenceId ? entry : item))
}

/** 清单按文章顺序展示时用不到排序，这里只提供计数 */
export function stuckCount(list: StuckEntry[]): number {
  return list.length
}

/**
 * 判断一句话「跳过它是否影响理解」。
 *
 * 规则很保守：只有在**同时**满足下面几条时才建议跳过，否则一律不劝：
 *   · 词数 ≥ 28（明显长于本段平均）
 *   · 至少 2 个从句引导词（结构绕）
 *   · 不是段落的第一句（首句通常是主题句，跳了会断线）
 *
 * 返回 true 表示「可以跳过」。宁可少提示，也不要误导。
 */
export function canSkipSentence(
  text: string,
  options: { isFirstInParagraph?: boolean; subordinateCount?: number; words?: number } = {},
): boolean {
  if (options.isFirstInParagraph) return false
  const words = options.words ?? countWords(text)
  if (words < 28) return false
  const subordinates = options.subordinateCount ?? countSubordinators(text)
  return subordinates >= 2
}

const SUBORDINATORS =
  /\b(which|that|who|whom|whose|where|when|while|although|though|because|since|unless|whereas|if|as)\b/gi

function countSubordinators(text: string): number {
  return (text.match(SUBORDINATORS) ?? []).length
}

function countWords(text: string): number {
  return (text.match(/[A-Za-z][A-Za-z'-]*/g) ?? []).length
}

/** 给界面的一句话说明：为什么建议跳过 */
export function skipReason(text: string, words = countWords(text)): string {
  return `${words} 词的插入与修饰，跳过它不影响前后文的推进`
}
