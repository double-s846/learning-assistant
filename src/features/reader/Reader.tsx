/** AI-assisted: 初稿由 DeepSeek（2026-11-17）生成，人工修改点见 docs/AI_USAGE.md 第 3 节。 */
/**
 * 阅读区 —— 全项目的视觉与交互核心。
 * ============================================================================
 *
 *  渲染策略：段落 → 句子 → 单词，三层都是 inline span，
 *  因此「点词」「句子高亮」「生词下划线」「长句成分标注」都在同一份 DOM 上叠加，
 *  不需要坐标换算，不会出现高亮错位。
 *
 *  【重要】装饰层插槽（decorations）
 *  ---------------------------------------------------------------------------
 *  这个文件是三个模块的交汇点：生词下划线（模块 B）、长句高亮（模块 D）、
 *  朗读当前句（模块 E）。如果每个人都直接改这里，JSX 嵌套冲突基本无法手工合并。
 *
 *  所以 Reader **只负责渲染正文**，所有"在这一句/这个词上加点什么"的需求，
 *  一律通过 `decorations` 传进来：
 *
 *      <Reader
 *        article={article}
 *        settings={settings}
 *        decorations={{
 *          wordClassName: (word) => vocabLemmas.has(word) ? 'w--saved' : undefined,
 *          sentenceClassName: (s) => s.id === activeId ? 'sent--active' : undefined,
 *          renderSentenceOverlay: (s) => <ClauseMarks sentence={s} />,   // 模块 D
 *          renderParagraphExtra: (p) => <SpanTime paragraph={p} />,      // 模块 E
 *        }}
 *      />
 *
 *  ⚠️ 组员请注意：**不要修改本文件**。需要新的插槽请在群里说，
 *     由负责公共层的成员统一加（避免三个分支同时改同一段 JSX）。
 *     现有插槽不够用的典型场景：「词级浮层」「句级右键菜单」「按段落折叠」→ 提出来加。
 * ============================================================================
 */

import type { MouseEvent as ReactMouseEvent, ReactNode } from 'react'
import { useMemo } from 'react'
import type {
  Article,
  Paragraph,
  ReadingMode,
  Sentence,
  Settings,
  WordHit,
} from '@/types'
import { getSentencesByParagraph } from '@/lib/article'
/**
 * 右侧页边的信息层开关。内容全部来自真实数据（难度曲线 / 最近查词 / 最近一次句子解析），
 * 没有数据时那一块就不渲染。保留常量是为了出问题能一行关掉。
 */
const SHOW_PAGE_LAYERS = true
import { analyzeDifficulty, buildGauge } from '@/lib/difficulty'
import { canSkipSentence } from '@/lib/stuck'
import { tokenizeWords } from '@/lib/tokenize'
import { PdfDocumentProvider, PdfFigure, PdfPageFigures } from './PdfPageFigure'
import { PageLayers } from './PageLayers'
import type { MarginParse, MarginWord } from './PageLayers'

/**
 * 装饰层插槽集合。全部可选，不传就是"干净阅读"。
 *
 * 设计原则：**只给 class 名和额外的 ReactNode，不给 DOM 操作能力**。
 * 这样任何模块都无法破坏正文结构，也就不会互相踩。
 */
export interface ReaderDecorations {
  /** 句子级 class（TTS 当前朗读句、长句解析焦点句） */
  sentenceClassName?: (sentence: Sentence) => string | undefined
  /** 单词级 class（已存生词下划线、词频标记等）。word 为原始词形，未小写化 */
  wordClassName?: (word: string, sentence: Sentence) => string | undefined
  /** 句子内部的额外渲染（长句成分下划线、朗读进度点）。渲染在句子文本之前 */
  renderSentenceOverlay?: (sentence: Sentence) => ReactNode
  /** 段落尾部追加内容（阅读时长、笔记入口等） */
  renderParagraphExtra?: (paragraph: Paragraph) => ReactNode
}

/** 右页边信息层的数据，由 App 汇总后传下来；每一项都可能为空 */
export interface ReaderMargin {
  word?: MarginWord | null
  parse?: MarginParse | null
}

interface Props {
  article: Article
  settings: Settings
  /** 装饰层插槽。不传则只渲染纯正文 */
  decorations?: ReaderDecorations
  /**
   * 页边信息层的数据（也是"插槽"的一种，只读）。不传则右栏只出难度曲线，
   * 查词 / 解析两块等有真实数据才出现。
   */
  margin?: ReaderMargin
  /** 已读段落 id 列表。不传则不显示段落勾选按钮 */
  readParagraphIds?: string[]
  /** 句子是否可点（学习模式下为 true，流畅模式下应传 false 以免误触） */
  sentenceClickable?: boolean
  onToggleParagraph?: (paragraphId: string) => void
  onWordClick?: (hit: WordHit, event: ReactMouseEvent<HTMLSpanElement>) => void
  onSentenceClick?: (sentence: Sentence) => void
}

/** 把多个可能为空的 class 合并，避免出现 "w undefined" 这种脏字符串 */
function cx(...parts: Array<string | undefined | false>): string {
  return parts.filter(Boolean).join(' ')
}

export function Reader({
  article,
  settings,
  decorations,
  margin,
  readParagraphIds,
  sentenceClickable = true,
  onToggleParagraph,
  onWordClick,
  onSentenceClick,
}: Props) {
  const byParagraph = getSentencesByParagraph(article)
  const mode: ReadingMode = settings.mode
  const canMarkRead = Array.isArray(readParagraphIds) && typeof onToggleParagraph === 'function'

  /**
   * PDF 文章按页分组渲染（PDF 导入由模块 C 引入，见 features/library/pdf.ts）。
   * 普通粘贴导入的文章只有一个 page=0 的组，行为与之前完全一致。
   */
  const paragraphsByPage = new Map<number, Paragraph[]>()
  for (const paragraph of article.paragraphs) {
    const page = paragraph.pdfPage ?? 0
    const list = paragraphsByPage.get(page) ?? []
    list.push(paragraph)
    paragraphsByPage.set(page, list)
  }
  const groups = article.pdf
    ? [
        { page: 0, paragraphs: paragraphsByPage.get(0) ?? [] },
        ...Array.from({ length: article.pdf.pageCount }, (_, index) => ({
          page: index + 1,
          paragraphs: paragraphsByPage.get(index + 1) ?? [],
        })),
      ]
    : [{ page: 0, paragraphs: article.paragraphs }]

  /* 文章难度标注：只算一次，切文章才重算 */
  const difficulty = useMemo(() => analyzeDifficulty(article), [article])

  /**
   * 段落难度刻度带：设计稿要求「纯刻线、不填充」。按字符把全文切成 12 份，
   * 每份算一个难度，映射成 5–22px 的刻线高度；最难那根加粗并标序号。
   */
  const gauge = useMemo(() => buildGauge(article, 12), [article])
  const hardestIndex = useMemo(() => {
    if (gauge.length === 0) return -1
    let idx = 0
    gauge.forEach((tick, i) => {
      if (tick.score > gauge[idx].score) idx = i
    })
    return idx
  }, [gauge])

  const hardSentenceTitles = difficulty.hardSentences
    .slice(0, 3)
    .map((s, i) => `${i + 1}. ${s.reasons.join('、')}：${s.text.slice(0, 48)}…`)
    .join('\n')

  /* 是否把全文所有段落都标记为已读 —— 用来给一个明确的「读完」收束 */
  const textParagraphs = article.paragraphs.filter((p) => !p.pdfFigure && (p.text ?? '').trim())
  const allRead =
    canMarkRead &&
    textParagraphs.length > 0 &&
    textParagraphs.every((p) => readParagraphIds?.includes(p.id))

  return (
    <PdfDocumentProvider key={article.id} fileId={article.pdf?.fileId}>
    <div className="read" data-mode={mode}>
      {/* 右侧页边的雕版水印：撑住留白，不进正文列（设计稿 3 / 4 节）
          用真雕版（public/plate-europe.jpg）而不是矢量线稿：矢量在 9% 下只剩几条线，
          读起来像「图没加载出来」。 */}
      <div className="read__plate" aria-hidden="true">
        <img src="/plate-europe.jpg" alt="" />
      </div>
      {/*
        页边信息层：三块内容分别来自
          折线      ← buildGauge 的 12 段真实难度
          LOOK UP   ← 最近一张查词卡真正查到的词（没有就不渲染）
          BREAKDOWN ← 最近一次点开的句子解析（离线规则结果，没有就不渲染）
        真实查词卡打开时，整列让位（.app[data-cards='open'] 那两条 CSS）。
      */}
      {SHOW_PAGE_LAYERS && <PageLayers gauge={gauge} word={margin?.word} parse={margin?.parse} />}
      <div className="read__inner">
        <p className="read__kicker">
          {article.source}
          {article.author ? ` · ${article.author}` : ''}
        </p>

        <h1 className="read__title">{article.title}</h1>

        {/* 作者行：设计稿要求 9px + 0.14em 字距，大写观感 */}
        <p className="read__byline">
          <span>{article.readingMinutes} min</span>
          <span className="read__dot">—</span>
          <span className="read__level" data-level={difficulty.level} title={difficulty.summary}>
            CEFR {difficulty.level}
          </span>
          <span className="read__dot">—</span>
          <span title={hardSentenceTitles}>{difficulty.hardSentences.length} 处长难句</span>
          <span className="read__dot">—</span>
          <span className="read__license" title="来源授权说明">
            {article.license}
          </span>
        </p>

        {/* 模式提示：让「学习模式能点什么」这件事看得见 */}
        {mode === 'study' && (
          <p className="read__hint">
            <i aria-hidden="true" />
            学习模式 · 点词查义，点句子看长句结构与成分
            <span className="read__hint-legend">
              <span className="w--saved">点状下划线</span> = 已收藏
            </span>
          </p>
        )}

        {/* 段落难度刻度带（记忆点）：12 根刻线，纯线不填充 */}
        {gauge.length > 1 && (
          <div
            className="gauge"
            role="img"
            aria-label={`段落难度刻度带，共 ${gauge.length} 段，最难在第 ${hardestIndex + 1} 段`}
          >
            {hardestIndex >= 0 && (
              <span
                className="gauge__max"
                style={{ left: `${((hardestIndex + 0.5) / gauge.length) * 100}%` }}
              >
                {String(hardestIndex + 1).padStart(2, '0')}
              </span>
            )}
            {gauge.map((tick, i) => (
              <span
                key={i}
                className="gauge__spot"
                style={{ flexGrow: Math.max(1, Math.round(tick.words / 6)) }}
                title={`¶ ${String(tick.paragraph).padStart(2, '0')} · ${tick.level} · ${tick.words} 词`}
              >
                <i
                  className={`gauge__tick${i === hardestIndex ? ' gauge__tick--hard' : ''}`}
                  style={{ height: `${5 + Math.round(tick.normalized * 17)}px` }}
                />
              </span>
            ))}
          </div>
        )}
        <div className="gauge__foot">
          <span className="gauge__scale">A2</span>
          <span>段落难度 · {gauge.length} 段</span>
          <span className="gauge__scale">C2</span>
        </div>

        {groups.map((group) => (
          <section key={group.page} className="read__page" aria-label={group.page ? `PDF 第 ${group.page} 页` : undefined}>
          {group.page > 0 && <h2 className="read__page-label">PDF 第 {group.page} 页</h2>}
          {group.paragraphs.map((paragraph, paraIndex) => {
          if (paragraph.pdfFigure) {
            const figure = article.pdf?.figures?.find((item) => item.index === paragraph.pdfFigure)
            return figure ? <PdfFigure key={paragraph.id} figure={figure} /> : null
          }
          const sentences = byParagraph.get(paragraph.id) ?? []
          const isRead = readParagraphIds?.includes(paragraph.id) ?? false

          return (
            <p
              key={paragraph.id}
              className={cx('para', isRead && 'para--read')}
              style={{
                fontSize: settings.fontSize,
                lineHeight: settings.lineHeight,
              }}
            >
              {canMarkRead && (
                <button
                  className="para__check"
                  aria-pressed={isRead}
                  aria-label={isRead ? '取消本段已读' : '标记本段已读'}
                  title={isRead ? '取消已读' : '标记本段已读'}
                  onClick={() => onToggleParagraph?.(paragraph.id)}
                >
                  {isRead ? '✓' : ''}
                </button>
              )}

              {/* 页边注：左沟的 ¶ 序号（设计稿「书排法」的一部分） */}
              <span className="para__note" aria-hidden="true">
                ¶ {String(paraIndex + 1).padStart(2, '0')}
              </span>

              {sentences.map((sentence) => {
                /* 流畅模式给「长插入句」一条极淡的侧线：
                   跳过它不影响理解，读者可以放心略过；学习模式下不显示（那里直接点开拆）。 */
                const skippable =
                  mode === 'flow' && canSkipSentence(sentence.text, { isFirstInParagraph: false })
                return (
                <span
                  key={sentence.id}
                  data-sentence-id={sentence.id}
                  className={cx(
                    'sent',
                    skippable && 'sent--skippable',
                    decorations?.sentenceClassName?.(sentence),
                  )}
                  onClick={() => {
                    if (!sentenceClickable) return
                    onSentenceClick?.(sentence)
                  }}
                  title={
                    mode === 'study' && sentenceClickable
                      ? '点击句子查看长句解析'
                      : skippable
                        ? '这句较长、结构较绕；跳过它不影响读懂上下文'
                        : undefined
                  }
                >
                  {decorations?.renderSentenceOverlay?.(sentence)}

                  {tokenizeWords(sentence.text).map((token, i) =>
                    token.isWord ? (
                      <span
                        key={`${sentence.id}-${i}`}
                        className={cx('w', decorations?.wordClassName?.(token.text, sentence))}
                        onClick={(event) => {
                          // 阻止冒泡，避免同时触发整句解析
                          if (!onWordClick) return
                          event.stopPropagation()
                          onWordClick(
                            {
                              word: token.text,
                              articleId: article.id,
                              articleTitle: article.title,
                              paragraphId: paragraph.id,
                              sentenceId: sentence.id,
                              sentence: sentence.text,
                            },
                            event,
                          )
                        }}
                      >
                        {token.text}
                      </span>
                    ) : (
                      <span key={`${sentence.id}-t-${i}`}>{token.text}</span>
                    ),
                  )}

                  {sentence.index < sentences.length - 1 ? ' ' : ''}
                </span>
                )
              })}

              {decorations?.renderParagraphExtra?.(paragraph)}
            </p>
          )
          })}
          {group.page > 0 && !article.pdf?.figures && <PdfPageFigures pageNumber={group.page} />}
          </section>
        ))}

        {/* 读完的收束：所有段落都打勾后才出现，给一个明确的完成态 */}
        {allRead && (
          <div className="read__done">
            <span className="read__done-mark" aria-hidden="true">
              ✓
            </span>
            <div>
              <strong>本篇已读完</strong>
              <p>
                {textParagraphs.length} 段全部标记完成 · 生词可以到「复习」里按间隔重复巩固，
                也可以「导出笔记」把这一篇带走
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
    </PdfDocumentProvider>
  )
}
