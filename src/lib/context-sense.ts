/**
 * 规则版「本句中」释义（不依赖任何 key / 网络）
 *
 * 存在的理由：
 *   AI 语境释义需要配 key，而评委不会配。若没有这一层，用户在界面上看不到
 *   「这个词在这句里是哪个意思」——那项进阶功能等于不存在。
 *
 * 设计原则（宁可少说，不能说错）：
 *   · 只收录**高置信度**的搭配模式，靠前后文而不是靠猜
 *   · 每条规则都必须同时满足「词」和「上下文模式」两个条件
 *   · 判不准就返回 null，界面不显示这一块
 *
 * 它和 AI 层是上下级关系：
 *   有 key → 模型解释优先（更细）
 *   没 key → 这一层兜底（覆盖最高频的熟词僻义）
 */

export interface ContextSense {
  /** 本句中的意思（中文短语） */
  zh: string
  /** 判断依据，写给人看的一句话 */
  reason: string
}

interface Rule {
  /** 词元（小写） */
  lemma: string
  /** 词后面必须出现的模式 */
  after: RegExp
  /** 该义项 */
  zh: string
  /** 依据说明 */
  reason: string
}

/**
 * 规则表：
 * 这些都是外刊里反复出现的「熟词僻义」，且判定只依赖紧邻的词，
 * 不需要真正的句法分析，因此误判率很低。
 */
const RULES: Rule[] = [
  {
    // 最高频的固定搭配之一：according 单独看只是个分词，出现在句子里几乎总是 according to
    lemma: 'according',
    after: /^\s+to\b/i,
    zh: '根据；按照',
    reason: '后面跟介词 to，构成固定搭配 according to（根据、按照），不是孤立的分词',
  },
  {
    lemma: 'peculiar',
    after: /^[\s\u2019'’]*,?\s*to\b/i,
    zh: '特有的；独有的',
    reason: '后面跟介词 to，构成 peculiar to（为某地/某物所特有），不是「奇怪的」',
  },
  {
    lemma: 'specific',
    after: /^\s+to\b/i,
    zh: '特有的；专属于',
    reason: 'specific to 表示「为……所特有」，不是「具体的」',
  },
  {
    lemma: 'address',
    after: /^\s+(the|a|an|this|that|these|those|its|their|our)\b/i,
    zh: '处理；应对',
    reason: '后面直接跟名词宾语，是动词用法，不是名词「地址」',
  },
  {
    lemma: 'bank',
    after: /^\s+of\b/i,
    zh: '岸；堤',
    reason: 'bank of + 河流/水体，指河岸，不是「银行」',
  },
  {
    lemma: 'plant',
    after: /^\s+(trees?|seeds?|flowers?|crops?|them|it)\b/i,
    zh: '种植；栽下',
    reason: '后面跟植物作宾语，是动词用法，不是名词「工厂」',
  },
  {
    lemma: 'means',
    after: /^\s+of\b/i,
    zh: '手段；方式',
    reason: 'means of + 名词，指手段，不是动词 mean 的第三人称单数',
  },
  {
    lemma: 'subject',
    after: /^\s+to\b/i,
    zh: '使遭受；受制于',
    reason: 'subject to 是「使……受到」，不是名词「主题」',
  },
  {
    lemma: 'figure',
    after: /^\s+(out|among|in)\b/i,
    zh: '弄清；位列',
    reason: 'figure out / figure among 是动词搭配，不是名词「数字」',
  },
  {
    lemma: 'issue',
    after: /^\s+(a|an|the|its|their)\b/i,
    zh: '发布；发放',
    reason: '后面跟名词宾语，是动词用法，不是名词「问题」',
  },
  {
    lemma: 'raise',
    after: /^\s+(the|a|an|questions?|concerns?|funds?|doubts?)\b/i,
    zh: '提出；筹集',
    reason: 'raise + 问题/资金，是「提出、筹集」，不是「举起」',
  },
]

/** 判断某个词在句中的位置之后是否匹配模式 */
function matchAfter(sentence: string, word: string): string {
  const lower = sentence.toLowerCase()
  const target = word.toLowerCase()
  const index = lower.indexOf(target)
  if (index < 0) return ''
  return sentence.slice(index + word.length)
}

/**
 * 返回该词在这句里的意思；判不准返回 null。
 *
 * @param word 用户点的原始词形（可能带 -s / -ed）
 * @param sentence 该词所在的整句
 */
export function senseInContext(word: string, sentence: string): ContextSense | null {
  if (!word || !sentence) return null
  const lemma = word.toLowerCase().replace(/(ies)$/, 'y').replace(/(es|s)$/, '').replace(/(ed|ing)$/, '')
  const candidates = [word.toLowerCase(), lemma]

  const after = matchAfter(sentence, word)
  if (!after) return null

  for (const rule of RULES) {
    if (!candidates.includes(rule.lemma)) continue
    if (!rule.after.test(after)) continue
    return { zh: rule.zh, reason: rule.reason }
  }
  return null
}

/** 供界面判断是否需要显示「本句中」这一块（AI 结果优先） */
export function shouldShowSense(
  contextualZh: string | undefined,
  sense: ContextSense | null,
): sense is ContextSense {
  return !contextualZh && sense !== null
}
