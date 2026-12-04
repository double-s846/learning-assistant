/**
 * 右侧查词卡的栈逻辑
 *
 * 产品定位：这是「临时查阅台」，不是生词本。
 *   · 最多同时放 3 张，第 4 个词进来时最旧的那张消失（FIFO）
 *   · 重复查同一个词不新增，只把它提到最前面
 *   · 关掉就没了；只有点「加入生词本」才会进入复习队列
 *
 * 纯函数，方便单测；UI 只负责渲染和调用。
 */

/** 卡片只需要一个稳定标识：句子 id + 原词 */
export interface CardItem {
  key: string
}

/** 最多同时显示的卡片数 */
export const CARD_LIMIT = 3

/**
 * 把一张卡推到栈顶（最新的在最上面）。
 * - 已存在同 key：提到栈顶，不新增（避免同一个词出现两次）
 * - 超过上限：从栈底淘汰最旧的
 */
export function pushCard<T extends CardItem>(list: T[], item: T, limit = CARD_LIMIT): T[] {
  const rest = list.filter((card) => card.key !== item.key)
  return [item, ...rest].slice(0, limit)
}

/** 关掉指定的一张 */
export function dropCard<T extends CardItem>(list: T[], key: string): T[] {
  return list.filter((card) => card.key !== key)
}

/** 供 UI 判断是否"已开到上限"，用于给第 4 个词加一句提示 */
export function isFull(list: CardItem[], limit = CARD_LIMIT): boolean {
  return list.length >= limit
}
