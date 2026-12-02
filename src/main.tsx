import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
/**
 * ⚠️ 顺序很重要：global.css 必须排在 App 之前。
 * App 内部会依次引入 app.css → theme-cool-paper.css → cool-paper-ui.css，
 * 一旦把 global.css 写在 App 之后，它会最后加载并把主题色全部盖回旧配色。
 */
import '@/styles/global.css'
import App from './App'

/**
 * 深链接：`?theme=dark|light|sepia` 直接切主题。
 * 用途：分享某个主题下的页面、以及自动化截图对比（不需要手动点设置）。
 */
const themeParam = new URLSearchParams(window.location.search).get('theme')
if (themeParam === 'light' || themeParam === 'sepia' || themeParam === 'dark') {
  try {
    const raw = localStorage.getItem('la:v1:settings')
    const current = raw ? (JSON.parse(raw) as Record<string, unknown>) : {}
    localStorage.setItem('la:v1:settings', JSON.stringify({ ...current, theme: themeParam }))
  } catch {
    /* 隐私模式或配额不足时忽略，按默认主题渲染 */
  }
}

const container = document.getElementById('root')
if (!container) throw new Error('#root 未找到，请检查 index.html')

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
