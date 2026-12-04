/**
 * 导出学习笔记（Markdown）
 *
 * 为什么做这个：
 *   网页应用最容易让人不放心的地方是「我的学习成果被锁在这个站里」。
 *   导出一个纯文本 .md，用户可以塞进 Obsidian / Notion / 打印出来，
 *   数据是带得走的 —— 这也让「本地存储」这件事从限制变成了优点。
 *
 * 内容只取已经存在的数据：文章正文、生词条目、难度分析、长难句判定。
 * 不请求网络，不依赖解析缓存。
 */

import type { Article, VocabEntry } from '@/types'
import type { DifficultyReport } from '@/lib/difficulty'

const BOX_LABEL = ['新学', '1 天', '2 天', '4 天', '7 天', '15 天', '已掌握']

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

/** 导出文件名：标题里的非法字符要清掉，否则 Windows 上存不下来 */
export function notesFileName(article: Article): string {
  const safe = article.title
    .replace(/[\\/:*?"<>|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
  const d = new Date()
  const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`
  return `${safe || 'reading-notes'}-${stamp}.md`
}

export function buildNotesMarkdown(
  article: Article,
  vocab: VocabEntry[],
  difficulty: DifficultyReport,
): string {
  const d = new Date()
  const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

  const related = vocab.filter((entry) => entry.context?.articleId === article.id)
  const others = vocab.length - related.length

  const lines: string[] = []
  lines.push(`# ${article.title}`)
  lines.push('')
  lines.push(
    `> ${article.source}` +
      (article.author ? ` · ${article.author}` : '') +
      ` · 约 ${article.readingMinutes} 分钟 · CEFR ${difficulty.level}（${difficulty.labelZh}）`,
  )
  lines.push(`> 导出时间 ${date} · 由 The Margin Reader 生成 · ${article.license}`)
  lines.push('')

  lines.push(`## 生词（${related.length}）`)
  lines.push('')
  if (related.length === 0) {
    lines.push('_这篇文章里还没有收藏的生词。_')
  } else {
    lines.push('| 单词 | 音标 | 词性 | 释义 | 掌握度 |')
    lines.push('| --- | --- | --- | --- | --- |')
    for (const entry of related) {
      const cell = (text: string | undefined) => (text ?? '').replace(/\|/g, '\\|')
      lines.push(
        `| ${cell(entry.word)} | ${cell(entry.phonetic)} | ${cell(entry.pos)} | ${cell(
          entry.glossZh,
        )} | ${BOX_LABEL[entry.box] ?? entry.box} |`,
      )
    }
  }
  lines.push('')

  if (difficulty.hardSentences.length > 0) {
    lines.push(`## 长难句（${difficulty.hardSentences.length}）`)
    lines.push('')
    difficulty.hardSentences.forEach((item, index) => {
      lines.push(`${index + 1}. ${item.text}`)
      lines.push(`   - 判定依据：${item.reasons.join('；')}`)
      lines.push('')
    })
  }

  lines.push('## 正文')
  lines.push('')
  for (const paragraph of article.paragraphs) {
    const text = (paragraph.text ?? '').trim()
    if (!text) continue
    lines.push(text)
    lines.push('')
  }

  if (others > 0) {
    lines.push('---')
    lines.push('')
    lines.push(`_另有 ${others} 个生词来自其他文章，未包含在本篇笔记中。_`)
    lines.push('')
  }

  return lines.join('\n')
}

/** 触发浏览器下载（纯前端，不上传任何内容） */
export function downloadMarkdown(content: string, fileName: string): void {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // 立刻回收会让部分浏览器拿不到内容，稍等一拍
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
