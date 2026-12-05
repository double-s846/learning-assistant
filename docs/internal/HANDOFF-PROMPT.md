# 交接提示词（复制给另一个窗口）

> 把下面「=== 提示词开始 ===」到「=== 提示词结束 ===」之间的全部内容，原样发给负责功能与页面的窗口。
> 它需要的材料都在 `docs/design/cool-paper/`：`DESIGN-SPEC.md`、`refs/light.jpg`、`refs/dark.jpg`、`refs/cover.jpg`，以及已经写好的 `src/styles/theme-cool-paper.css`。

=== 提示词开始 ===

项目：D:\Assignment\A 2026 Ⅰ\Course\JAVA\Learning Assistant（Vite + React + TS，纯前端）。
任务：把现有界面换成本仓库 `docs/design/cool-paper/` 里定的「冷色雕版」视觉，并新增一个封面/首页视图。

先读这三样，再动手：
1. `docs/design/cool-paper/DESIGN-SPEC.md` —— 色板、字号阶梯、组件规格、封面版式、禁止清单、落地步骤。
2. `docs/design/cool-paper/refs/light.jpg`、`dark.jpg`、`cover.jpg` —— 1440×900 的效果基准，浅色/夜读/封面各一张。
3. `src/styles/theme-cool-paper.css` —— 我已经写好的变量覆盖层，含三套主题色、方角、去阴影、胶囊归零。

硬约束（不要自作主张改）：
- 不用 UI 框架、不新增字体依赖（沿用 global.css 里已有的 serif/sans 栈），第三方许可证清单不许变长。
- 不新增 `box-shadow`；`border-radius` 最大 4px，胶囊一律方角。
- 全站只有一个强调色（`--accent` 青）。暖橙、金色、荧光黄一律不用。
- 不能破坏现有功能：导入、点词、生词本、复习（六盒 + 热力图）、朗读、打卡、设置、PDF 解析都要照常工作。只改样式与新增视图，不改数据层。

执行顺序：
1. 在 `src/App.tsx` 里 `import '@/styles/app.css'` 之后加 `import '@/styles/theme-cool-paper.css'`，先跑起来确认三套主题都换色成功（浅色应为冷白青纸，不是米黄）。
2. 按 spec 第 8 节逐条改样式：侧栏当前项色块外扩 24px 压过虚线、进度线 1px、模式开关改成纯文字 + 下划线 + 小方点、标题 64px 只占两行、作者行 9px 字距 0.14em、正文 18px/1.95 + 首行缩进、难度刻度带改成 12 根 1px 刻线、查词卡方角无影且四角加十字规矩线。
3. 右侧页边加雕版水印（inline SVG 或 public 下的 svg，opacity 浅 0.05 / 夜 0.07，只占右 40%，不进正文列）。
4. 按 spec 第 9 节加六处「破格」：标题第二行越界 44px、一条虚线弧穿版、描边大号 `III`、被查词的手绘圈注、查词卡倾斜 1.5°、右页边手写短句。功能元素（按钮、输入框、抽屉、复习卡）必须端正方角，**不要**套用手绘或倾斜。
5. 新增封面视图：`Cover.tsx` + App 层加 `view: 'cover' | 'reader'` 状态（可用 hash `#/cover`）。版式严格按 spec 第 6 节，数据取真实文章与打卡状态，不许写死。
6. 跑 `npm run dev`，在 1440×900 下截三张图（浅色阅读页 / 夜读 / 封面），对照 refs 自查；再跑 `npm run build` 与 `npm run lint` 确认干净。

验收：
- 1440×900 侧栏 280、正文列 620，右侧留出 ≥200px 页边；
- 全页无圆角卡片、无阴影，强调色一屏 ≤6 处且只在学习痕迹/当前态；
- 难度刻度带是纯刻线、无填充；
- 浅色与夜读只换色、版式一致；
- 封面大标题 “The Margin” 实心 + “Reader” 描边，两行咬合；
- 现有功能逐项点一遍不报错。

改完把三张截图和改动文件清单给我，我会拿 refs 逐张对照。

=== 提示词结束 ===

---

## 附：我（设计侧）已经准备好的东西

| 文件 | 作用 |
|---|---|
| `docs/design/cool-paper/DESIGN-SPEC.md` | 可直接执行的视觉规范 |
| `docs/design/cool-paper/refs/{light,dark,cover}.jpg` | 效果基准 |
| `src/styles/theme-cool-paper.css` | 三套主题变量 + 方角/去阴影/胶囊归零，一行 import 即生效 |

**尚未做（需要功能窗口接）**：封面视图的 `view` 状态与路由、封面所需的真实数据绑定、右侧雕版 SVG 资源。这些涉及 App 结构和数据，我没有直接改你的源码，避免和另一个窗口的改动打架。
