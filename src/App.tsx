/**
 * 应用外壳：负责「有哪篇文章、当前模式、数据从哪来」这三件事。
 *
 * 有意保持 App.tsx 很薄：业务能力都在 features/ 下，
 * 这样多个同学并行开发时不会都来改同一个文件（合并冲突的主要来源）。
 */

import { useEffect, useMemo, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent } from 'react'
import type { WordHit } from '@/types'
import type { WordSelection } from '@/features/vocab/WordPopover'
import { WordPopover } from '@/features/vocab/WordPopover'
import { VocabDrawer } from '@/features/vocab/VocabDrawer'
import { Reader } from '@/features/reader/Reader'
import type { ReaderDecorations } from '@/features/reader/Reader'
import type { MarginParse, MarginWord } from '@/features/reader/PageLayers'
import { getSentenceParse } from '@/features/parse/cache'
import { DICT_SOURCE_LABEL } from '@/lib/dict'
import { Sidebar } from '@/features/library/Sidebar'
import { ImportDialog } from '@/features/library/ImportDialog'
import { SettingsMenu } from '@/features/settings/SettingsMenu'
import { ClauseMarks } from '@/features/parse/ClauseMarks'
import { ParsePanel } from '@/features/parse/ParsePanel'
import { ReviewPanel } from '@/features/review/ReviewPanel'
import { CheckinCalendar } from '@/features/checkin/CheckinCalendar'
import { Cover } from '@/features/cover/Cover'
import { TtsBar } from '@/features/tts/TtsBar'
import { useTTS } from '@/features/tts/useTTS'
import { SAMPLE_ARTICLES } from '@/data/sample-articles'
import { articleFromSeed, buildArticle, getSentences } from '@/lib/article'
import type { ArticleInput } from '@/lib/article'
import { useArticles, useProgressList, useSettings, useVocab } from '@/lib/hooks'
import { articlesStore, checkinStore, isSeeded, markSeeded, progressStore, pdfFileStore } from '@/lib/storage'
import { toKey } from '@/lib/checkin'
import { buildNotesMarkdown, downloadMarkdown, notesFileName } from '@/lib/export-notes'
import { CARD_LIMIT, dropCard, pushCard } from '@/lib/word-cards'
import { analyzeDifficulty } from '@/lib/difficulty'
import { buildReviewQueue } from '@/lib/srs'

import '@/styles/app.css'
/* 冷色雕版主题：先换色（变量覆盖），再换形状与排印。顺序不能反。 */
import '@/styles/theme-cool-paper.css'
import '@/styles/cool-paper-ui.css'
/* 视觉校正层：字体对比度 / 纸的颗粒 / 标题尺度 / 页边雕版 / 顶栏降噪 */
import '@/styles/visual-refine.css'
/* 纸面装饰层：网格 / 欧洲铜版图 / 右栏三块 / 夜读照片（示意图6、示意图8） */
import '@/styles/magazine-layers.css'

export default function App() {
  const articles = useArticles()
  const vocab = useVocab()
  const progressList = useProgressList()
  const [settings, updateSettings] = useSettings()

  const [currentId, setCurrentId] = useState<string | undefined>(undefined)
  const [importOpen, setImportOpen] = useState(false)
  const [vocabOpen, setVocabOpen] = useState(false)
  const [reviewOpen, setReviewOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [cards, setCards] = useState<(WordSelection & { key: string })[]>([])
  /**
   * 页边信息层的数据源（只读、只记录，不参与任何业务判断）：
   *   lastWord  —— 最近一张查词卡查到的真实结果（卡关掉后仍保留）
   *   lastParse —— 最近一次点开的句子解析（getSentenceParse 的离线结果）
   * 两处都只是把已有结果抄一份给装饰层，功能本身仍以原组件为准。
   */
  const [lastWord, setLastWord] = useState<MarginWord | null>(null)
  const [lastParse, setLastParse] = useState<MarginParse | null>(null)
  /** 最新一张卡的 key：只有最新那张的回包才更新页边，避免旧卡覆盖新卡 */
  const latestCardKey = useRef('')
  const [parseTarget, setParseTarget] = useState<{ sentenceId: string; text: string } | null>(null)
  /** 首页（封面）与阅读页：封面是默认首屏，符合设计稿；`#/reader` 可直接进阅读页 */
  const [view, setView] = useState<'cover' | 'reader'>(() =>
    window.location.hash.startsWith('#/reader') ? 'reader' : 'cover',
  )
  const [checkinDays, setCheckinDays] = useState<string[]>(() => checkinStore.all())
  /** 朗读自检报告（点顶栏 ? 生成），显示在顶栏下方，方便直接截图反馈 */
  const [ttsDiag, setTtsDiag] = useState<string | null>(null)

  /* 首次启动灌入示例文章：保证评委打开就有内容可读 */
  useEffect(() => {
    if (isSeeded()) return
    if (articlesStore.all().length > 0) {
      markSeeded()
      return
    }
    SAMPLE_ARTICLES.forEach((seed) => articlesStore.add(articleFromSeed(seed)))
    markSeeded()
  }, [])

  /* 主题挂到 <html> 上，CSS 变量统一生效 */
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme)
  }, [settings.theme])

  const article = articles.find((a) => a.id === currentId) ?? articles[0]
  const progress = progressList.find((p) => p.articleId === article?.id)
  const dueCount = buildReviewQueue(vocab).length

  /* ---------------- 模块 E：逐句朗读 ---------------- */
  const tts = useTTS({ rate: settings.ttsRate, voiceName: settings.ttsVoice })

  /** 朗读进度（第几句 / 共几句），给顶栏显示 */
  const ttsPosition = useMemo(() => {
    if (!article || !tts.activeSentenceId) return undefined
    const list = getSentences(article).filter((s) => s.text.trim().length > 0)
    const index = list.findIndex((s) => s.id === tts.activeSentenceId)
    return index >= 0 ? { index: index + 1, total: list.length } : undefined
  }, [article, tts.activeSentenceId])

  /** 换文章时先停声，否则会继续念上一段 */
  function selectArticle(id: string) {
    tts.stop()
    setCurrentId(id)
  }

  /**
   * 朗读跟随：把当前句滚到视口中间。
   * 用 `data-sentence-id`（Reader 已输出该属性），所以不需要改 Reader.tsx。
   */
  useEffect(() => {
    if (!tts.activeSentenceId) return
    const node = document.querySelector(`[data-sentence-id="${tts.activeSentenceId}"]`)
    node?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [tts.activeSentenceId])

  /**
   * 阅读打卡：只要当前有文章在阅读区，就把今天记为已读。
   * 一天只写一次（checkinStore.mark 是幂等的），重复触发不会产生多余数据。
   */
  useEffect(() => {
    // 只有真的进了阅读页才记打卡：停在封面不算「读了文章」
    if (!article || view !== 'reader') return
    // 写入后由下面的订阅回调更新封面数据，避免在 effect 里同步 setState
    checkinStore.mark(toKey(new Date()))
  }, [article, view])

  /* 打卡数据变化时同步到封面（别的地方也可能写入，比如导入后自动打卡） */
  useEffect(() => checkinStore.subscribe(() => setCheckinDays(checkinStore.all())), [])

  /**
   * 键盘快捷键（读长文时手不用离开键盘）：
   *   → / ←  下一句 / 上一句朗读（未朗读时 → 从头开始）
   *   Space  播放 / 暂停 / 继续
   *   Esc    关掉查词气泡与长句解析
   * 在输入框里打字时不拦截，避免抢走空格与方向键。
   */
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (event.metaKey || event.ctrlKey || event.altKey) return

      if (event.key === 'Escape') {
        setCards([])
        setParseTarget(null)
        return
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault()
        if (tts.status === 'idle' && article) tts.play(article)
        else tts.skip(1)
        return
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        tts.skip(-1)
        return
      }

      if (event.key === ' ') {
        // 只在阅读页接管空格，否则会和按钮的默认激活冲突
        if (view !== 'reader' || !article) return
        event.preventDefault()
        if (tts.status === 'speaking') tts.pause()
        else if (tts.status === 'paused') tts.resume()
        else tts.play(article)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [tts, article, view])

  /** 导出 Markdown 笔记：纯前端拼文本，不上传任何内容 */
  function handleExportNotes() {
    if (!article) return
    const md = buildNotesMarkdown(article, vocab, analyzeDifficulty(article))
    downloadMarkdown(md, notesFileName(article))
  }

  function toggleParagraph(paragraphId: string) {
    if (!article) return
    const current = progressStore.get(article.id)
    const already = current.readParagraphIds.includes(paragraphId)
    const readParagraphIds = already
      ? current.readParagraphIds.filter((id) => id !== paragraphId)
      : [...current.readParagraphIds, paragraphId]

    const total = article.paragraphs.filter((paragraph) => !paragraph.pdfFigure).length
    const percent = Math.round((readParagraphIds.length / Math.max(1, total)) * 100)

    progressStore.upsert({
      ...current,
      readParagraphIds,
      percent,
      finished: readParagraphIds.length >= total,
      lastParagraphId: paragraphId,
      updatedAt: new Date().toISOString(),
    })
  }

  async function handleImport(input: ArticleInput) {
    const next = buildArticle(input)
    if (input.pdf && input.pdfFile) await pdfFileStore.save(input.pdf.fileId, input.pdfFile)
    if (!articlesStore.save([next, ...articlesStore.all()])) {
      if (input.pdf) await pdfFileStore.remove(input.pdf.fileId)
      throw new Error('文章保存失败，可能是本机浏览器存储空间不足。请先导出备份，或缩短正文后重试。')
    }
    setCurrentId(next.id)
  }

  function handleWordClick(
    hit: WordHit,
    event: ReactMouseEvent<HTMLSpanElement>,
  ) {
    const rect = event.currentTarget.getBoundingClientRect()
    const next: WordSelection = {
      ...hit,
      x: rect.left + rect.width / 2,
      y: rect.top,
    }
    // 查词卡是「临时查阅台」：最多 3 张，重复的词提到最前，第 4 个挤掉最旧的
    setCards((list) => pushCard(list, { ...next, key: `${next.sentenceId}:${next.word}` }))
    // 页边立刻换成这个词（释义等真实回包再补），不预设任何内容
    latestCardKey.current = `${next.sentenceId}:${next.word}`
    setLastWord({
      word: next.word,
      glossZh: '查询中…',
      sourceZh: '',
      loading: true,
    })
  }

  /**
   * 装饰层装配。这里是**唯一**把各模块能力接进阅读器的地方：
   *   已接：生词下划线（模块 B）、解析焦点句（模块 D）、朗读当前句（模块 E）
   * 各模块只提供"纯函数"，不需要碰 Reader.tsx。
   */
  const decorations = useMemo<ReaderDecorations>(() => {
    const savedLemmas = new Set(vocab.map((v) => v.lemma))
    const focusedSentenceId = parseTarget?.sentenceId
    const speakingSentenceId = tts.activeSentenceId

    return {
      renderSentenceOverlay: (sentence) => settings.mode === 'study' ? <ClauseMarks sentence={sentence} /> : null,
      wordClassName: (word) =>
        settings.mode === 'study' && savedLemmas.has(word.toLowerCase())
          ? 'w--saved'
          : undefined,
      sentenceClassName: (sentence) => {
        // 朗读优先：正在念的那句要有明显高亮
        if (sentence.id === speakingSentenceId) return 'sent--speaking'
        // 正在看解析的那一句给出焦点底色，避免面板关掉后不知道刚才是哪一句
        if (sentence.id === focusedSentenceId) return 'sent--focus'
        return undefined
      },
    }
  }, [vocab, settings.mode, parseTarget, tts.activeSentenceId])

  return (
    <>
    {view === 'cover' && (
      <Cover
        articles={articles}
        checkinDays={checkinDays}
        onStart={(id) => {
          if (id) selectArticle(id)
          setView('reader')
        }}
        onOpenVocab={() => setVocabOpen(true)}
        onOpenReview={() => setReviewOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
      />
    )}

    <div
      className="app"
      data-cards={cards.length > 0 ? 'open' : 'idle'}
      hidden={view === 'cover'}
    >
      <Sidebar
        articles={articles}
        progressList={progressList}
        currentId={article?.id}
        vocabCount={vocab.length}
        dueCount={dueCount}
        onSelect={selectArticle}
        onImport={() => setImportOpen(true)}
        onOpenVocab={() => setVocabOpen(true)}
        footer={<CheckinCalendar />}
      />

      <main className="main">
        <header className="top">
          <div className="top__meta">
            {article ? (
              <>
                <strong>{article.source}</strong>
                <span>·</span>
                <span>{progress?.percent ?? 0}% 已读</span>
              </>
            ) : (
              <span>还没有文章</span>
            )}
          </div>

          <div className="top__spacer" />

          <div className="seg" role="group" aria-label="阅读模式">
            <button
              aria-pressed={settings.mode === 'flow'}
              onClick={() => updateSettings({ mode: 'flow' })}
              title="只留正文，便于连续阅读"
            >
              流畅
            </button>
            <button
              aria-pressed={settings.mode === 'study'}
              onClick={() => updateSettings({ mode: 'study' })}
              title="展开生词标注与长句解析"
            >
              学习
            </button>
          </div>

          <button className="btn" onClick={() => setVocabOpen(true)}>
            生词本 {vocab.length}
          </button>

          <TtsBar
            status={tts.status}
            supported={tts.supported}
            rate={settings.ttsRate}
            position={ttsPosition}
            error={tts.error}
            onPlay={() => article && tts.play(article)}
            onPause={tts.pause}
            onResume={tts.resume}
            onStop={tts.stop}
            onSkip={tts.skip}
            onRateChange={(next) => updateSettings({ ttsRate: next })}
            onDiagnose={async () => setTtsDiag(await tts.diagnose())}
          />

          {/* 导入文章的入口在侧栏（"+ 导入文章"），顶栏只留高频项，避免一排等权按钮 */}
          <button
            className="btn"
            aria-pressed={reviewOpen}
            onClick={() => setReviewOpen(true)}
          >
            复习{dueCount > 0 ? ` ${dueCount}` : ''}
          </button>

          {/* 一键切主题：白天纸色 ⇄ 晚上夜读。演示时一个动作就能看到整页变化 */}
          <button
            className="btn"
            onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            title={settings.theme === 'dark' ? '切到浅色（纸）' : '切到夜读（墨）'}
            aria-label="切换深浅主题"
          >
            {settings.theme === 'dark' ? '◑ 纸色' : '◐ 夜读'}
          </button>

          <button
            className="btn"
            onClick={handleExportNotes}
            title="把这篇的生词与正文导出成 Markdown，数据带得走"
          >
            导出笔记
          </button>

          <button
            className="btn btn--ghost"
            aria-label="设置"
            aria-pressed={settingsOpen}
            onClick={() => setSettingsOpen((v) => !v)}
          >
            设置
          </button>
        </header>

        {ttsDiag && (
          <div className="diag" role="status">
            <div className="diag__head">
              <strong>朗读自检结果</strong>
              <button className="btn btn--ghost" onClick={() => setTtsDiag(null)}>
                关闭
              </button>
            </div>
            <pre className="diag__body">{ttsDiag}</pre>
            <p className="hint" style={{ margin: '6px 0 0' }}>
              把这段文字截图发我即可定位问题。
            </p>
          </div>
        )}

        {article ? (
          <Reader
            article={article}
            settings={settings}
            decorations={decorations}
            margin={{ word: lastWord, parse: lastParse }}
            readParagraphIds={progress?.readParagraphIds ?? []}
            sentenceClickable={settings.mode === 'study'}
            onWordClick={handleWordClick}
            onToggleParagraph={toggleParagraph}
            onSentenceClick={(sentence) => {
              setParseTarget({ sentenceId: sentence.id, text: sentence.text })
              // 页边 BREAKDOWN 用同一份离线解析（纯函数 + 缓存，不额外请求）
              const parse = getSentenceParse(sentence.text, sentence.id)
              const paragraph =
                article.paragraphs.findIndex((p) => p.id === sentence.paragraphId) + 1
              setLastParse({
                paragraph: paragraph > 0 ? paragraph : 1,
                sentence: sentence.text,
                backbone: parse.backbone,
                clauseCount: parse.segments.filter((seg) => seg.kind === 'clause').length,
                sourceZh: '离线规则',
              })
            }}
          />
        ) : (
          <div className="empty">
            <div>
              <h2>还没有文章</h2>
              <p>示例文章正在加载。也可以点左侧「导入文章」粘贴一篇外刊正文。</p>
              <button className="btn btn--primary" onClick={() => setImportOpen(true)}>
                导入文章
              </button>
            </div>
          </div>
        )}
      </main>
    </div>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onSubmit={handleImport} />

      <VocabDrawer
        open={vocabOpen}
        entries={vocab}
        onClose={() => setVocabOpen(false)}
        onOpenArticle={(id) => {
          selectArticle(id)
          setVocabOpen(false)
        }}
      />

      {reviewOpen && (
        <ReviewPanel
          entries={vocab}
          settings={settings}
          onClose={() => setReviewOpen(false)}
        />
      )}

      <SettingsMenu
        open={settingsOpen}
        settings={settings}
        onChange={updateSettings}
        onClose={() => setSettingsOpen(false)}
      />

      <ParsePanel
        open={parseTarget !== null}
        sentenceId={parseTarget?.sentenceId ?? ''}
        sentence={parseTarget?.text ?? ''}
        onClose={() => setParseTarget(null)}
      />

      {/* 右侧查词卡栈：临时查阅台，最多 3 张；关掉即消失，进生词本才永久保存 */}
      {cards.length > 0 && article && (
        <aside className="cards" aria-label="查词卡">
          <p className="cards__hint">
            临时查阅 · 最多 {CARD_LIMIT} 张 · 关掉即消失，加入生词本才会进入复习
          </p>
          {cards.map((card) => (
            <WordPopover
              key={card.key}
              selection={card}
              docked
              onClose={() => setCards((list) => dropCard(list, card.key))}
              onResult={(result, selection) => {
                // 只有最新那张卡的回包才写页边，旧卡不影响当前展示
                if (selection.sentenceId + ':' + selection.word !== latestCardKey.current) return
                setLastWord({
                  word: result.word,
                  phonetic: result.phonetic,
                  pos: result.pos,
                  glossZh: result.glossZh,
                  glossContextZh: result.glossContextZh,
                  sourceZh: DICT_SOURCE_LABEL[result.source],
                  loading: false,
                })
              }}
            />
          ))}
        </aside>
      )}
    </>
  )
}
