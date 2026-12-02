# 冷色雕版 · 视觉规范（The Margin Reader）

> 用途：把现有「暖纸 + 圆角卡片」的界面，换成「冷白青纸 + 单色雕版 + 发丝线」。
> 参考图（同目录 `refs/`）：`light.jpg`（浅色阅读页）、`dark.jpg`（夜读）、`cover.jpg`（封面/首页）。
> 基准画布：1440×900，内容左右留白 48px。

---

## 1. 一句话定位

像一本**印在冷色纸上的航海志**：地图雕版是底纹，唯一的一支青是笔迹，其余全是纸、墨、发丝线。
不做 SaaS：没有卡片、没有圆角、没有阴影、没有彩色胶囊标签。

---

## 2. 颜色 Token

| 语义 | 浅色（纸） | 夜读（墨） | 说明 |
|---|---|---|---|
| `--bg` | `#E9F1F1` | `#0E1A20` | 页面纸底，冷白偏青 |
| `--bg-elevated` | `#F3F9F7` | `#13242B` | 浮层/抽屉底，只比纸亮 2% |
| `--bg-sunken` | `#DDE9E7` | `#0B1419` | 输入框、凹陷区 |
| `--border` | `#C9DAD8` | `#26383D` | 发丝线 1px |
| `--border-strong` | `#A9C3C2` | `#354B50` | 分隔线、悬停 |
| `--ink` | `#16323C` | `#DDE8E6` | 正文墨色 |
| `--ink-soft` | `#47666E` | `#8FA5A5` | 次级文字、非当前文章 |
| `--ink-faint` | `#7B9196` | `#657B7E` | 微标签 8–10px |
| `--accent` | `#2B6D86` | `#69B0C2` | **唯一强调色**，只给学习痕迹与当前态 |
| `--accent-soft` | `#D3E3E2` | `#1B3A42` | 淡底、当前行 |
| `--mark` | `#CFE3E1` | `#2A4A4E` | 长句淡底 |
| `--danger` | `#8B3A33` | `#C97F72` | 仅删除/错误 |
| `--shadow` | `none` | `none` | 全站禁用投影 |

**用色纪律**：一屏内 `--accent` 出现不超过 6 处（进度线、当前行竖标、模式开关下划线、标注下划线、难度带最高那根、打卡格）。其余一律墨色与发丝线。

---

## 3. 版式

```
页边距 48   │ 侧栏 280 │  120 沟  │ 正文列 620 │ 右侧页边（水印+查词卡）
顶栏 56px，底线 1px；侧栏与正文之间用 1px 虚线（dash 5 / gap 3）分隔，不是实线。
```

- 正文列刻意**偏心**：左沟 120，右页边更宽，用来放雕版水印和查词卡。
- 垂直节奏：标题块 → 作者行（距刻度带 40px）→ 刻度带（距正文 36px）→ 正文；段落之间只靠 1.4em 首行缩进，**不加空行**（书排法）。
- 右侧页边的雕版海岸线 + 罗盘：inline SVG，`opacity: .05`（浅）/ `.07`（夜），只占右侧 40% 宽，不得进入正文列。

---

## 4. 字体

沿用现有栈，不新增依赖：

```css
--font-serif: 'Iowan Old Style', 'Palatino Linotype', 'Book Antiqua', Georgia, 'Songti SC', serif;
--font-sans: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', system-ui, sans-serif;
```

| 层级 | 规格 |
|---|---|
| 文章大标题 | serif 600 / 64px / line-height 1.0 / letter-spacing -0.01em，**只许两行** |
| 正文 | serif 400 / 18px / line-height 1.95 / 墨色 / 左对齐不两端对齐 |
| 作者行、kicker | sans 9–10px / `letter-spacing: .14em` / 大写或小型大写 / `--ink-soft` |
| 侧栏文章标题 | serif 15px / line-height 1.25 |
| 微标签（时长、百分比、月份） | sans 8–9px / `letter-spacing: .12em` / `--ink-faint` |
| 查词卡单词 | serif 23px；音标 sans 9px |

规则：**中间字号不要**。正文 18 与标题 64 之间只用作者行 9px 过渡，视觉落差就是「高级感」的来源。

---

## 5. 组件规格

### 5.1 侧栏文章条目
- 无卡片、无背景；条目之间 1px 发丝线。
- 序号 `01`–`04` 用 9px、`--accent`、等宽数字感（`font-variant-numeric: tabular-nums`）。
- 标题 15px serif；非当前项用 `--ink-soft`。
- 元信息 `6 MIN · 72%` 8px 字距。
- 进度线：**1px** 高（现有 3px 要改），底色 `--border`，已完成段实色 `--accent`，**方角**。
- 当前项：左侧 2×16px 竖标 + 一块半透明鼠尾草底（`--accent-soft` 或 `#A9C3B6` 18%），并**向右多伸出 24px**压过虚线分隔线（这是「色块叠压」的印刷感，别收回去）。

### 5.2 模式开关（流畅 / 学习）
纯文字，不做胶囊：

```css
.mode { display:flex; align-items:center; gap:14px; font-size:10px; letter-spacing:.14em; }
.mode__opt { color: var(--ink-soft); padding-bottom:4px; position:relative; }
.mode__opt[data-on='true'] { color: var(--ink); }
.mode__opt[data-on='true']::after {
  content:''; position:absolute; left:-2px; right:-2px; bottom:0;
  height:1px; background: var(--accent);      /* 线比字略长，像印刷的着重线 */
}
.mode__opt[data-on='true']::before {
  content:''; position:absolute; left:0; bottom:-6px;
  width:3px; height:3px; background: var(--accent);   /* 小方点，不是圆点 */
}
```
切换时只做 180ms 的字色与下划线淡入，不要滑动药丸、不要缩放。

### 5.3 段落难度刻度带（记忆点）

```css
.gauge { position:relative; height:26px; border-bottom:1px solid color-mix(in srgb, var(--accent) 35%, transparent); display:flex; align-items:flex-end; gap:0; }
.gauge__tick { width:1px; background: color-mix(in srgb, var(--accent) 45%, transparent); }  /* 高度 5–22px 由 CEFR 映射 */
.gauge__tick--hard { width:2px; background: var(--accent); }   /* 最难那段 */
.gauge__no { position:absolute; top:-14px; font-size:8px; letter-spacing:.1em; color:var(--ink-soft); }
```
- 12 段 = 12 根刻线，**纯线，不要填充、不要面积图、不要渐变**。
- 两端 `A2` / `C2`，左下 8px 标签 `段落难度 · 12 段`。
- 最难那根上方标两位序号 `08`。

### 5.4 正文标注
- 生词：`text-decoration: underline; text-decoration-style: dotted; text-decoration-thickness: 1px; text-underline-offset: 3px; color` 保持墨色（不要变色）。
- 长句：1px 实线 + 2px 偏移，**不要波浪线、不要荧光底**。
- 正在解析的句子：`background: color-mix(in srgb, var(--accent) 12%, transparent)` + 左侧 2px 竖条。
- 页边注：`¶ 03` 9px 斜体，放左沟，与段落首行对齐。

### 5.5 查词卡
- 232–260px；方角（`border-radius: 0`）；1px 边框；`--shadow: none`。
- 四角各一个 6px 青色十字（`+`），印刷套准标记，用 `::before/::after` 或四个小 span。
- 结构：单词 → 音标·词性 → 释义 → 发丝线 → `本句中的意思` → 语境义 → 发丝线 → `ECDICT` + `收入生词本 +`。
- 定位在**右页边**，与正文列右缘留 24px 空隙，不遮正文（窄屏才允许覆盖）。

### 5.6 打卡日历
- 7×5 方格，6px，间距 6px；已打卡 = 实心 `--accent`，未打卡 = 1px 描边、透明底。
- 上方 `连续 12 天` 10px `--accent`，下方 `DEC 2026` 8px 字距。

---

## 6. 新增页面：封面 / 首页

**这是一个新视图，需要 App 层加一个状态**（功能由另一个窗口接）：

```ts
// App.tsx
const [view, setView] = useState<'cover' | 'reader'>('cover')
```
- 首次进入显示封面；点「开始阅读」或任一文章条目 → `setView('reader')` 并选中该文章。
- 也可用 `location.hash === '#/cover'` 控制，方便刷新回到封面。

版式（1440×900）：

| 区域 | 规格 |
|---|---|
| 顶栏 46px | 左：罗盘星 + `THE MARGIN READER` 10px 字距；右：`文章库 / 生词本 / 复习 / 设置` 9px，发丝线分隔 |
| 左 55% | `ISSUE 03 — DECEMBER 2026` 8px（可用极少量梅子色 `#4A2136`）；大标题两行：**`The Margin` 实心 116px**，**`Reader` 同字号仅描边**；44px 发丝线；`同一篇文章，两种读法。` 14px + `流畅地读完，或者停下来读深。` 11px；`FLOW MODE ▪ STUDY MODE` 9px；`开始阅读 →` 10px 青色带下划线（**是文字，不是按钮**） |
| 右 45% | 一块 440×520 的单色雕版地图（inline SVG 或生成图），压 2 块硬边半透明色块（白 55%、鼠尾草 40%）、一条虚线弧（dash 6/4），四角十字规矩线，角标 `PLATE I` / `NORTH ATLANTIC · 1761` |
| 底部 84px | 发丝线；三条文章 teaser（`01` 序号 + 13px serif 标题 + `6 MIN · CEFR B2`），竖向发丝线分隔；最右 `连续 12 天` + 点阵 |

描边字实现：

```css
.cover__outline {
  color: transparent;
  -webkit-text-stroke: 1px var(--ink);
  text-stroke: 1px var(--ink);
}
```
> 若担心兼容，可退化为 `color: var(--ink-soft)` 的低对比实心字，但描边是这张封面的记忆点，优先保留。

封面需要的真实数据：前 3 篇文章（标题 / 时长 / CEFR）、连续打卡天数与本月格子、上次阅读的文章 id。**不要写死假数据**。

---

## 7. 禁止清单

- `border-radius` > 4px（除头像/勾选圆圈）；胶囊 `999px` 一律改方角。
- `box-shadow`（含 `--shadow`）。
- 彩色胶囊标签、emoji 图标、渐变、玻璃拟态。
- 正文两端对齐、波浪下划线、荧光黄高亮。
- 侧栏用整块背景色与正文分开（只用虚线）。
- 页面主色超过一支（青）。暖橙/金色一律不用。

---

## 8. 落地步骤

1. 追加 `src/styles/theme-cool-paper.css`，在 `App.tsx` 里 `import '@/styles/app.css'` **之后**导入（或在 `global.css` 末尾粘贴变量块）。
2. `global.css`：`--radius-s/m/l` 改 1/2/3px，`--shadow: none`，`--sidebar-w: 280px`，`--content-max: 640px`（theme 文件已含，若重复以 theme 为准）。
3. `app.css` 定点修：`.art-item__bar` 高度 3px→1px、圆角 0；`.seg` / `.seg button` / `.tts` / `.review-stat__progress` 圆角归零；`.tag` 改方角描边、去底色。
4. `Sidebar.tsx`：当前项色块加 `margin-right: -24px`（压过虚线）；虚线分隔用 `border-right: 1px dashed`。
5. `Reader.tsx`：标题字号/行高、作者行字距、段落首行缩进、标注样式。
6. `WordPopover.tsx`：方角、去阴影、四角十字、右页边定位。
7. 右侧雕版水印：`main` 内加一个绝对定位 `svg`，`pointer-events:none`，`opacity:.05/.07`。
8. 封面：新增 `Cover.tsx` + `view` 状态；路由与入口由功能窗口接。

---

## 9. 灵动性规则（夜读版，`refs/dark.jpg`）

对齐网格的东西一定像模板。整套版式只允许**六处**故意破格，其余必须精确：

| # | 破格动作 | 做法 | 注意 |
|---|---|---|---|
| 1 | 标题越界 | 第二行 `Attention` 向右多出 44px，压进页边，不换行、不缩进 | 只在 1440 以上生效；窄屏取消，避免横向滚动 |
| 2 | 虚线弧 | 一条 1px dashed（dash 8 / gap 6）曲线，从标题左上穿过第二行，出到右页边 | `pointer-events:none`，青色 22%，只一条，多了就乱 |
| 3 | 描边大号数字 | 200px serif 描边 `III`，青色 8%，右上角被页边裁掉 | 放在 `z-index` 最底层；不要压到正文 |
| 4 | 手绘圈注 | 被查的词外侧一个不规则 1px 椭圆（SVG path，控制点故意偏移） | 这是「读者笔迹」不是 UI，**只能出现在正文词上**，不能用于按钮/控件 |
| 5 | 倾斜的便签 | 查词卡 `transform: rotate(1.5deg)`，左缘距正文列 24px | 旋转会让包围盒变化，务必留够空隙，**绝不能压住任何字符** |
| 6 | 手写页边注 | 右页边 10px 斜体 serif 短句（如 `谓语在这 →`），倾斜 2° | 只作提示，不要每条句子都加；一屏最多 2 条 |

配套的「非均匀」：
- 难度刻度带的 12 根线**间距不等**（按段落长度分配），不是等距栅格；
- 侧栏当前项高、其余项矮，不要四行同高；
- 顶栏右侧控件间距不等（`设置` 前留更大空隙）。

禁止把「手绘/倾斜」扩大到功能元素：输入框、按钮、抽屉、复习卡必须端正方角，否则会从「有人读过」滑向「手账贴纸」。

---

## 10. 验收

- [ ] 1440×900 下侧栏 280、正文列 620，右侧有 ≥200px 页边
- [ ] 全页没有圆角卡片与阴影
- [ ] 一屏内强调色 ≤ 6 处，且都在「学习痕迹/当前态」上
- [ ] 难度刻度带是 12 根刻线，无填充
- [ ] 切浅色/夜读只换色，版式不动（两张参考图逐像素对照）
- [ ] 正文 18px/1.95，长文连读 20 分钟不累
