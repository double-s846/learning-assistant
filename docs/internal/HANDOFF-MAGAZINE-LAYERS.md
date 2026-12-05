# 交接提示词 · 阅读页「纸面装饰层」（示意图6 / 示意图8）

> 用途：把这份提示词整段交给负责落地的那一侧（人或 AI），前提是**封面与所有交互功能都不动**，
> 只允许「加背景图片 + 加一层装饰 DOM」。本文档描述的就是已经落地的最小改动集。

---

## 一、先明确三条红线

1. **封面不动。** 不要改 `theme-cool-paper.css` 里的任何 `--bg / --ink / --accent` 变量，
   也不要给 `.cover` 加东西。米白纸只上在 `.read` 上（`[data-theme='light'] .read` 的 background）。
2. **功能不动。** 正文渲染、句子/单词插槽、`buildGauge` 的 12 根刻线、查词卡栈、TTS、导出笔记、
   `view` 路由切换，一行都不改。
3. **装饰只在 `.page-layers` 里。** 整层 `pointer-events:none` + `aria-hidden` + `z-index:0`，
   永远压在 `.read__inner`（z-index 1）下面。任何装饰都不许进 `.read__inner`。

## 二、允许的改动（就这四处）

| 文件 | 动作 |
| --- | --- |
| `src/features/reader/PageLayers.tsx` | 新增，纯展示组件，无 props、无状态、无事件 |
| `src/styles/magazine-layers.css` | 新增，只写装饰与版面微调（刻度带尺寸、栏目短横） |
| `src/App.tsx` | 加 1 行 `import '@/styles/magazine-layers.css'`（必须在 `visual-refine.css` 之后） |
| `src/features/reader/Reader.tsx` | 加 2 行：`<PageLayers />`（在 `.read__inner` 之前）+ `.read__plate` 的图源改成 `/plate-europe.jpg` |

`public/` 新增三张图：`plate-europe.jpg`（1000px 宽铜版欧洲图）、
`read-texture-a.jpg`、`read-texture-b.jpg`（夜读右三分之一的压暗底纹）。

## 三、浅色（示意图8）怎么叠

1. **纸**：四层 background 叠在 `.read` 上
   `radial 84% 10% 浅蓝雾` / `radial 96% 86% 淡蓝` / `radial 8% 4% 白高光` / `linear 166deg #F6F3E7 → #F2EFE3 → #EAEBE3`。

> 封面另加了一版「B 案渐变」（用户选定），同样在 `magazine-layers.css` 的 `[data-theme='light'] .cover`：
> 右上一道 10% 青晕 + `104deg` 从左暖白 `#EAF2EE` 到右侧浅青 `#DDE9E7`。
> 只换 background 两层叠，版式 / 雕版图 / 两块洗色 / 页脚都没动；暗色主题不加这份渐变。
2. **网格**：`.pl-grid`，78px 竖线（ink 30%）+ 78px 横线（ink 18%），整层 opacity .24，
   径向遮罩「上清下化」，不盖住正文。
3. **浅蓝薄雾**：`.pl-haze`，右 0 起 560px 宽，左缘 0→60% 渐显。
4. **几何色块**：`.pl-blocks` 三块（7% / 7% 铜 / 3%），第一块左缘带遮罩，读成「栏目底」而不是「贴片」。
5. **欧洲铜版图**：复用 `.read__plate`（不改 DOM），520×1060、`multiply`、`opacity .52`、
   `grayscale(1) contrast(.86) brightness(1.32)`、左缘 4%→62% 长遮罩。
6. **右栏三块** `.pl-side`（right 56、top 300、宽 272）：
   - `.pl-chart`：细线折线图（实线基线 + 虚线刻度 + 黄铜 ¶08 竖虚线），45% 纸底；
   - `.pl-term`：术语卡 `attenuate`，34% 白底 + 四角直角定位符（`::before/::after` 两条 11px 细线）；
   - `.pl-note`：¶03 注释框，42% 白底，最小一级。
7. **刻度带**：`height 96`、`scaleY(3.2)`、中线 `inset -34px` 穿透、上下都有齿，`--brass #8E6B33` 用于 ¶ 峰值。
8. **栏目短横**：`.read__kicker::before` 88×3 青色，opacity .78。

## 四、夜读（示意图6）怎么叠

- 浅色的 haze / blocks / side 全部 `display:none`；`.pl-grid` 降到 .1。
- 加 `.pl-dots`（26px 点阵，径向遮罩）、`.pl-scan`（4px 扫描线）、
  `.pl-rail`（右 22px 竖排 `READING MATERIAL` + 34px 青线）、`.pl-caption`（右下角 `deep · adj.` 释义行）。
- `.read::before / ::after` 两张照片：`screen` 混合、`blur(2.6px)`、`brightness(.3)`、`contrast(1.6)`，
  左侧 30% 完全透明（正文区一点灰都不吃），opacity .5 / .28。
- `.read__plate` 在夜读降到 .1 + `screen`，只留一线刻痕。
- `.read` 底色钉 `#0d1719`。

## 五、验收（照这个清单点一遍）

- [ ] 1600×1000，浅色 / 夜读各截图，和 `示意图8_浅色_1600.png`、`示意图6_夜读_1600.png` 对版：标题两行压满、刻度带在中线、右栏三块位置一致。
- [ ] 点词 → 查词卡弹出、可加入词本；句子高亮、朗读、导出笔记正常。
- [ ] 顶栏「夜读 / 纸色」切换即时生效，装饰层随主题显隐，不闪不重排。
- [ ] 封面与改动前逐像素一致（封面只用旧 `plate-map.jpg`，与欧洲图无关）。
- [ ] 窗口 <1280px 时右栏装饰整体隐藏（`@media` 已写），正文不受影响。

## 六、不要做的四件事

1. 不要把装饰卡片做成 `<img>` 贴图或带边框的「PLATE 墙」——上一版就是被否在「太生硬」。
2. 不要让装饰进入正文列或压住行尾（z-index + 遮罩已经解决，别破坏）。
3. 不要为了让浅色更「米」去改主题变量，那会把封面一起改黄。
4. 不要给 `.page-layers` 加任何 `pointer-events` 或事件监听，它是死图层。
