# 模块 E · 朗读与跟读（已实现）

> **状态：已完成**，由 double-s846 实现。50 个单测中的 6 个来自本模块（`tests/tts-order.test.mjs`）。

## 现在有什么

| 文件 | 作用 |
|---|---|
| `useTTS.ts` | 朗读状态机：`play / pause / resume / stop / skip`、当前句 id、语速与音色 |
| `order.ts` | **纯函数**：上一句 / 下一句 / 是否末句（唯一可直接单测的部分） |
| `TtsBar.tsx` | 顶栏控制条：▶ 朗读 / ⏸ 暂停 / ⏮ ⏭ / ⏹ / 语速滑块 / 进度 N/M |

接线在 `src/App.tsx`（唯一装配点）：
- `decorations.sentenceClassName` 返回 `sent--speaking` → 当前句高亮
- `useEffect` 用 `[data-sentence-id="…"]` 把当前句滚到视口中间
- 切换文章时先 `tts.stop()`，避免继续念上一篇

**没有改 `Reader.tsx`** —— 全部走插槽，这正是重构的收益。

## 技术选型：浏览器原生 `SpeechSynthesis`

```
new SpeechSynthesisUtterance(sentence.text)
utterance.lang = 'en-US'
utterance.rate = settings.ttsRate          // 用户可调
utterance.voice = getVoices().find(name)   // 取不到就回落默认
utterance.onend → 递归念下一句
```

**为什么不用云 TTS**：要 key、要计费、要联网 —— 意味着"可运行闭环"会依赖外部服务，
而这一项占评分 30%。原生 API 免费、离线、零配置，对"跟读"场景音质足够。

## 踩过的坑（都在代码里处理了）

| 坑 | 处理 |
|---|---|
| `getVoices()` 首次返回空数组 | 监听 `voiceschanged` 事件重新取（`useEffect` 里注册与清理） |
| Chrome 要求用户手势后才能播 | 只在按钮回调里调 `speak()`，**不在 `useEffect` 里自动播** |
| 切换文章/卸载组件时声音不停 | `useEffect` cleanup 与 `selectArticle()` 里都调 `cancel()` |
| 换句时两句叠在一起 | 每次 `speak()` 前先 `cancel()` |
| 长句读太久想跳过 | 「下一句」按钮内部先 `cancel()` 再念新句 |
| 音色名跨设备不通用 | 取不到就静默回落默认音色，不报错 |
| React 19 不许 render 期间写 ref | 语速/音色通过 `useEffect` 同步进 ref |
| 递归调用自己导致 lint 报"声明前使用" | 用**函数声明**（会提升）而不是 `const` + `useCallback` |

## 验收

- [x] 点「朗读」从第一句开始，逐句推进，读完自动停
- [x] 当前句高亮（`sent--speaking`）并自动滚到视口中间
- [x] 暂停 / 继续 / 上一句 / 下一句 / 停止都可用
- [x] 语速滑块实时生效并持久化到 `Settings.ttsRate`
- [x] 切换文章立刻停声
- [x] 浏览器不支持时显示「朗读不可用」而不是报错
- [x] `tsc` / `lint` / `build` 全绿，50 个测试全过

## 还可以做（赛后）

- 朗读累计时长统计（需要给 `ReadingProgress` 加字段）
- 跟读模式：读完一句自动暂停 N 秒
- 音色选择下拉（`useTTS` 已返回 `voices`，只差 UI）
