# 外刊学习助手 · Learning Assistant

> **码力同行 · 开源实践挑战** 参赛作品 —— 赛道一（基础创新项目）**赛题 1：外刊学习助手**
>
> 一句话：**在同一个阅读界面里，同时给出「阅读流畅性」和「学习深度」。**

一个纯前端的英文外刊精读工具。粘贴原文或导入 PDF → 点词成卡 → 点句看结构 → 朗读跟读 → 按日历复习。
**不需要后端、无需部署数据库、不需要任何 API Key**，`npm install && npm run dev` 即可运行。

---

## 目录

- [为什么做这个](#为什么做这个)
- [快速开始](#快速开始)
- [功能清单（对照赛题要求）](#功能清单对照赛题要求)
- [核心设计：流畅模式 / 学习模式](#核心设计流畅模式--学习模式)
- [目录结构](#目录结构)
- [数据、隐私与备份](#数据隐私与备份)
- [内容来源与授权](#内容来源与授权)
- [第三方依赖与许可证](#第三方依赖与许可证)
- [AI 使用声明](#ai-使用声明)
- [团队分工](#团队分工)
- [开发约定](#开发约定)
- [路线图](#路线图)

---

## 为什么做这个

读外刊的人有个共同的矛盾：**想读得顺，就得关掉所有辅助；想学得深，就得不断停下来查词。**
市面上的工具大多只解决一半——要么是纯阅读器（不沉淀词汇），要么是纯背单词 App（脱离语境）。

我们的做法不是再堆功能，而是让**同一份正文**同时支撑两种读法：

| 模式 | 适合什么时候 | 界面行为 |
|---|---|---|
| **流畅模式** | 通读、抓主旨、练速度 | 隐藏生词下划线、句子不可点、只留正文与朗读 |
| **学习模式** | 精读、抠长难句、积累词汇 | 生词下划线、点词查义、点句看结构、逐句朗读高亮 |

同一个词在两种模式下共享同一份数据：流畅模式里攒下的生词，切到学习模式立刻能看到它在原文哪里出现。

---

## 快速开始

**环境要求**：Node.js ≥ 20.19（推荐 22 / 24），npm ≥ 10。

```bash
# 1. 克隆
git clone https://github.com/double-s846/learning-assistant.git
cd learning-assistant

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
# 浏览器打开 http://localhost:5173
```

其他命令：

```bash
npm run build      # 生产构建（含 TypeScript 类型检查），产物在 dist/
npm run preview    # 本地预览构建产物
npm run typecheck  # 仅做类型检查
npm run lint       # ESLint 检查
npm test           # 单元测试（node:test，覆盖切句/切词/词形还原/间隔重复/长句解析）
```

**当前测试覆盖**：104 个用例（tokenize 12 / srs 9 / clause 8 / checkin 12 / difficulty 10 / export-notes 6 / parse-enhancements 14 / pdf-text 5 / pdf-figures 6 / pdf-pages 2 / translate 2 / tts-order 6 / qwen 5 / dict-context-cache 2 / dict-lookup 5），
全部针对"错了也很难在界面上看出来"的纯函数 ——
切句的缩写与小数边界、字符区间能否精确还原原文、词形还原候选链、SRS 盒子在 0/5 边界的进退、
日历 key 的本地时区处理、长句解析的从句切分与主干抽取、导出笔记的表格结构与文件名清洗，
以及 PDF 双栏顺序、断行修复、中文换行、作者上标与图片区域识别。

> **不需要配置任何环境变量。** `.env.example` 里列出的 key 全是可选增强项，
> 不填也能完整跑通全部核心流程（详见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) 的「三级降级」）。
>
> 首次启动会自动灌入 3 篇示例文章，所以打开页面即可直接体验，不用先自己找文章。
>
> **打开就是封面**（本期目录 + 雕版海图 + 连续打卡）。点「开始阅读」进阅读器；
> 也可以直接用深链接跳过封面：`?theme=dark` 进夜读、`#/reader` 直接进阅读页。

### 界面

| 封面 / 首页 | 阅读页（纸色） | 阅读页（夜读） |
|---|---|---|
| ![封面](docs/screenshots/cover.jpg) | ![纸色](docs/screenshots/reader-light.jpg) | ![夜读](docs/screenshots/reader-dark.jpg) |

视觉语言叫「冷色雕版」：冷白青纸 + 单一青色笔迹 + 发丝线，全程无圆角卡片、无投影、无彩色胶囊。
规范在 [docs/design/cool-paper/DESIGN-SPEC.md](docs/design/cool-paper/DESIGN-SPEC.md)。

---

## 功能清单（对照赛题要求）

图例：✅ 已完成 · 🚧 进行中 · 📋 规划中

### 基础功能

| # | 赛题要求 | 状态 | 实现位置 |
|---|---|---|---|
| 1 | **文章获取与阅读器**：支持字号、行距、主题（浅色/深色/护眼） | ✅ | `features/reader`、`features/settings` |
| 2 | **阅读流畅性与学习深度**双模式 | ✅ | `types.ts` 的 `ReadingMode`、顶栏切换 |
| 3 | **点击查词**：结合原句的千问语境释义，失败时回退离线词表与在线词典 | ✅ | `lib/qwen-context.ts`、`lib/dict.ts`、`features/vocab/WordPopover.tsx` |
| 4 | **生词本与生词卡**：原句+出处、搜索、按文章/盒子/标签筛选、打标签、批量删除、CSV 导出 | ✅ | `features/vocab`（模块 B） |
| 5 | **生词卡日历 + 复习到期提醒** | ✅ | `features/review` 复习评分、日历热力图与每日目标，复用 `lib/srs.ts` |
| 6 | **阅读进度与打勾标记**：段落级已读、文章百分比 | ✅ | `features/reader/Reader.tsx`、侧栏进度条 |
| 7 | **长句解析**：切分句子成分并给出中文讲解 | ✅ | `lib/clause.ts`（离线规则层）、`features/parse` |
| 8 | **TTS 朗读**：逐句朗读 + 当前句高亮 + 自动滚动 | ✅ | `features/tts`（原生 `SpeechSynthesis`，零依赖、离线可用） |

### 进阶功能

| # | 要求 | 状态 | 说明 |
|---|---|---|---|
| 9 | 数据持久化、刷新不丢失 | ✅ | `localStorage`，命名空间 + schema 版本号 |
| 10 | 数据可导出 / 导入（防丢失） | ✅ | 设置菜单 → 导出 / 导入备份 JSON |
| 11 | 深色模式、响应式布局 | ✅ | CSS 变量主题，≤860px 单栏 |
| 12 | 查词来源透明化 | ✅ | 生词卡与气泡标注释义来源：内置离线词表 / 免费在线词典 / 机器翻译 / 语境释义 |
| 13 | **AI 语境释义**（可选增强） | ✅ | 用所选词**所在句子**作语境解释词义；**默认关闭**，未配置 `VITE_QWEN_API_KEY` 时自动回退到离线词链，评委无需任何 key |
| 14 | 离线可用 | ✅ | 内置词表 + 公版示例文章，断网也可完整阅读与查词 |
| 15 | PDF 论文导入 | ✅ | 浏览器本地提取文本、标题与作者，整理常见双栏正文，预览修改后导入 |
| 16 | 阅读打卡日历 | ✅ | 侧栏迷你月历 + 连续天数；与「复习日历」区分（一个看阅读习惯，一个看复习量） |
| 17 | 封面 / 首页 | ✅ | 本期目录 + 雕版海图 + 连续打卡点阵，数据取真实文章与打卡记录 |
| 18 | **快捷键** | ✅ | `→`/`←` 上下一句朗读、`空格` 播放/暂停、`Esc` 关闭浮层；输入框内不拦截 |
| 19 | **一键切主题** | ✅ | 顶栏「夜读 / 纸色」一键切换，只换色不改版式 |
| 20 | **导出学习笔记（Markdown）** | ✅ | 文章 + 生词（含掌握度）+ 长难句判定 + 正文，纯前端生成，数据带得走 |
| 21 | 读完的收束反馈 | ✅ | 全部段落打勾后出现「本篇已读完」，并提示去复习或导出 |
| 22 | 深链接 | ✅ | `?theme=dark|light|sepia` 指定主题，`#/reader` 直接进阅读页（便于分享与录制） |

---

## 导入 PDF 论文

点击侧栏或顶栏的「导入文章」→「上传 PDF」→ 选择文件。逐页提取完成后，检查并修改标题、作者和正文，
填写真实的来源与授权说明（例如「个人学习使用」），再点「导入并开始阅读」。
导入后可继续点词查义、收藏生词、标记阅读进度，正文会随其他文章一起存入本机浏览器并支持备份。

- PDF 在浏览器本地处理，无需服务器、API key 或外部 CDN；默认保留原 PDF，存放在本机 IndexedDB，避免挤占文字数据的 localStorage 配额。
- 支持 30 MB、300 页以内、提取正文不超过 100 万字符的 PDF，提取中可取消。
- 默认勾选「提取并保留图片/图表」。正文、标题和图注继续使用阅读器文字排版；照片与可识别的矢量图表裁成独立图片插在附近，支持放大，纯文字页面不生成整页截图。
- 扫描件可保留其图像区域，图片中的字仍需 OCR 后才能点词；受密码保护的文件需要先解锁。复杂分栏、裁剪、特殊图形可能影响自动识别，请检查导入结果。
- `【PDF 第 N 页】` 和 `【PDF 图片 N】` 标记控制页码与图片的插入位置，修改正文时请保留；可以移动图片标记到想要的位置，删除标记可省略对应图片。取消勾选图文选项可仅导入文字。
- 设置中的备份导出/导入包含原 PDF 和图片区域信息。以前保留过原 PDF 的文章会自动改为在每页文字之后显示独立图片；重新导入可获得更准确的图片插入位置。仅保存过文字的文章需要重新导入 PDF。

## 按句理解单词

在阅读器中点词后，配置了千问 API Key 时会把**选中单词、词元和当前句子**发送到千问 MaaS 兼容接口，优先显示此处词义和一句用法解释；未配置 Key 或接口失败时，自动回退到离线词表、免费词典及中文翻译。释义来源会标注为“千问结合原句的语境解释”。

成功返回的语境释义会保存在当前浏览器本机缓存中（最多 200 条），同一单词和原句在刷新后再次查找时会复用缓存，不重复请求接口。

作业仓库中的 `src/lib/qwen-context.ts` 已配置共享演示 Key，同学克隆后即可调用。Key 会随前端代码公开；演示结束后请到服务商控制台将其失效。本机也可用 `.env.local` 中的 `VITE_QWEN_API_KEY` 覆盖源码槽位。正式部署应通过服务端代理保护密钥。

---

## 核心设计：流畅模式 / 学习模式

这不是一个「开关」，而是**同一套数据、两种渲染策略**：

```
                 ┌─────────────────────────┐
   同一份正文  →  │ ReadingMode = 'flow'    │  只渲染段落与句子，不渲染任何辅助层
   (Article)     │ ReadingMode = 'study'   │  叠加：生词下划线 / 点词查义 / 句级解析入口
                 └─────────────────────────┘
```

实现上只依赖 `src/types.ts` 里的 `ReadingMode` 与 `Reader.tsx` 中的条件渲染，
**新增任何辅助功能时都不需要改数据结构**——这是后续模块能并行开发的前提。

---

## 目录结构

```
learning-assistant/
├─ src/
│  ├─ types.ts                 ★ 全组共用数据契约（唯一业务类型来源）
│  ├─ App.tsx                  应用外壳（薄，只做编排）
│  ├─ main.tsx                 React 入口
│  ├─ components/              跨模块通用组件（当前为空，按需新增）
│  ├─ data/
│  │  ├─ sample-articles.ts    内置 3 篇示例文章（含授权说明）
│  │  └─ glossary/core.json    内置离线词表（查词第一级降级）
│  ├─ lib/                     ★ 无 UI 的纯逻辑层
│  │  ├─ storage.ts            唯一直接访问 localStorage 的文件
│  │  ├─ hooks.ts              storage 的 React 订阅封装
│  │  ├─ tokenize.ts           切段 / 切句 / 切词（全部带字符区间）
│  │  ├─ article.ts            文本 → Article/Sentence
│  │  ├─ dict.ts               查词三级降级
│  │  ├─ srs.ts                间隔重复与日历统计
│  │  └─ id.ts                 id 生成
│  ├─ features/                ★ 按功能模块切分，一人一个目录
│  │  ├─ reader/               阅读器（已实现）
│  │  ├─ library/              文章库、导入（已实现）
│  │  ├─ vocab/                查词气泡、生词本（模块 B）
│  │  ├─ review/               复习队列与日历（模块 C）
│  │  ├─ parse/                长句解析（模块 D）
│  │  ├─ tts/                  朗读跟读（模块 E）
│  │  └─ settings/             设置与备份（已实现）
│  └─ styles/                  全局样式与主题变量
├─ docs/                       产品、架构、分工、AI 使用记录
├─ tests/                      单元测试（node:test，无需测试框架）
├─ public/                     静态资源
├─ index.html
└─ package.json
```

**约定：每个人只改自己 `features/<模块>/` 下的文件**，公共层（`types.ts` / `lib/`）改动需先在群里同步。

---

## 数据、隐私与备份

- 全部数据存在**浏览器本地**（`localStorage`，命名空间 `la:v1:*`），不上传任何服务器。
- 没有账号体系，不采集任何个人信息，无埋点、无统计脚本。
- 换浏览器 / 清缓存会丢数据，因此提供**导出 / 导入 JSON 备份**（设置菜单 → 导出备份）。
- 数据结构带 `schemaVersion`，未来升级会写迁移函数，导入旧备份时会提示版本不兼容。

---

## 内容来源与授权

赛题要求「模型、数据集、代码来源可溯源」，因此仓库内所有内容都标注来源：

| 内容 | 来源 | 授权 |
|---|---|---|
| 示例文章《The Attention Economy…》 | 团队原创 | CC BY 4.0 |
| 示例文章《Why Cities Are Planting More Trees…》 | 团队原创 | CC BY 4.0 |
| 示例文章《The Fox and the Grapes》 | Aesop's Fables, trans. George Fyler Townsend (1867) | Public Domain |
| 内置离线词表 `glossary/core.json` | 团队整理编写 | CC BY 4.0 |
| 封面与页边的雕版海图 `public/plate-map.jpg` | 网络图片素材（小红书），见下方说明 | **仅用于本次比赛演示** |
| 设计参考图 `docs/design/cool-paper/refs/*.jpg` | 团队用 AI 设计工具生成的效果稿 | 团队所有 |
| 项目源代码 | 团队开发 | MIT（见 [LICENSE](LICENSE)） |

> **关于 `plate-map.jpg`**：这是一张 18 世纪航海图的网络转载版本，来源为小红书，**未能追溯到原始出版方**。
> 本项目仅在**非商业的课程比赛演示**中使用它作为装饰底纹，不做二次分发，也不作为产品素材。
> 如果这个项目要对外发布，应当替换为公有领域（Public Domain）的历史地图扫描件
> （例如 David Rumsey Map Collection 的 CC BY-NC 素材，或 Wikimedia Commons 的 PD-old 图）。
> 团队已经理解这处不严谨，并在代码里保留了纯 SVG 的等位实现（`src/features/cover/PlateMap.tsx`），
> 替换成本很低。

> 用户自行导入的文章，版权归原作者所有；本项目仅提供本地阅读与笔记工具，不存储、不分发用户导入的内容。
> 界面上每篇文章都会显示其授权字段，导入时该字段为必填项。

---

## 第三方依赖与许可证

完整清单（含每个依赖的许可证类型与用途）见 **[docs/THIRD_PARTY_LICENSES.md](docs/THIRD_PARTY_LICENSES.md)**。摘要：

| 依赖 | 版本 | 许可证 | 用途 |
|---|---|---|---|
| [react](https://react.dev) / react-dom | 19.3 | MIT | UI 框架 |
| [vite](https://vite.dev) | 8.3 | MIT | 构建工具 |
| [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react) | 6.3 | MIT | React 编译插件 |
| [typescript](https://www.typescriptlang.org) | 5.9 | Apache-2.0 | 类型系统 |
| [eslint](https://eslint.org) 及插件 | 10.x / 8.x | MIT | 代码规范检查 |

**外部服务**（非代码依赖，仅在联网时使用）：

| 服务 | 用途 | 费用 | 许可证/条款 |
|---|---|---|---|
| [dictionaryapi.dev](https://dictionaryapi.dev) | 查词降级链第二级（英文释义） | 免费、无需 key | 服务方公开免费 API |
| 浏览器 Web Speech API | TTS 朗读（模块 E） | 免费、本地合成 | 浏览器内置能力 |

---

## AI 使用声明

本项目**明确使用 AI 辅助开发**，并按赛题要求逐条记录在 **[docs/AI_USAGE.md](docs/AI_USAGE.md)**，其中包括：

- 使用了哪些 AI 工具、在哪些环节使用；
- 每个由 AI 生成或改写的文件（文件头有 `AI-assisted` 标记）；
- **人工做了哪些实质性修改**（重构、修 bug、改交互、补类型、删掉不可用的方案）；
- AI 未参与的部分（例：数据结构设计决策、离线词表内容、示例文章撰写、Git 提交与联调）。

> 一句话原则：**AI 用来加速，不用来替代判断。** 任何 AI 产出的代码都经过人工阅读、修改，并通过 `npm run typecheck`、`npm run lint`、`npm run build`。

---

## 团队分工

详细分工、协作约定、提交规范见 **[docs/TEAM.md](docs/TEAM.md)**；
每个提交归属哪个成员、哪个目录，以及评审如何用三条命令复核，见 **[docs/CONTRIBUTION.md](docs/CONTRIBUTION.md)**；
每人的交付清单与开工步骤见 **[docs/ONBOARDING.md](docs/ONBOARDING.md)**。

| 成员 | GitHub | 个人分支 | 负责模块 |
|---|---|---|---|
| double-s846 | [@double-s846](https://github.com/double-s846) | `dev/double-s846` | 公共层与架构、阅读器插槽、**长句解析规则层**、单元测试与文档、**模块 E 朗读跟读**、集成与演示 |
| Selena | [@Selena14111](https://github.com/Selena14111) | `dev/Selena14111-b` | **模块 B** 查词与生词本（搜索/筛选/标签/CSV/整句翻译） |
| 宫霁祯 | [@jz-Gong10](https://github.com/jz-Gong10) | `dev/jz-Gong10-c` | **模块 C** 复习队列与日历（三档评分/热力图/记忆曲线） |
| zouyujing | [@zouyujing20070207](https://github.com/zouyujing20070207) | `dev/zouyujing20070207-d` | **模块 D** 长句解析增强（正文内联标注/接触从句/缓存/可选 LLM） |

**协作方式**：一人一分支 → 开 PR → 以 **Merge commit** 合入 `main`（不用 Squash，否则提交粒度被压平、分工统计失真）。
PR 记录即分工证据，同时承载 AI 使用说明（见 [PR 模板](.github/PULL_REQUEST_TEMPLATE.md)）。
阅读器采用**装饰层插槽**，B / D / E 三个模块都不需要改 `Reader.tsx`（见 [插槽说明](src/features/reader/README.md)）。

---

## 开发约定

1. **类型先行**：任何新功能先看 `src/types.ts` 有没有对应契约，没有就先加契约再写实现。
2. **不碰 localStorage**：只用 `src/lib/storage.ts`（及其 hook）。
3. **不重复切文本**：句子 / 单词列表一律来自 `src/lib/tokenize.ts`。
4. **提交粒度**：一个功能点一个 commit，格式 `feat(模块): 说明` / `fix(模块): 说明` / `docs: 说明`。
5. **提交前自查**：`npm run lint && npm run typecheck && npm run build` 三条都过。
6. **AI 记录随手写**：用了 AI 就在当次往 `docs/AI_USAGE.md` 加一行。

---

## 路线图

- [x] 工程地基、数据契约、存储层
- [x] 阅读器、导入、双模式、进度打勾、设置与备份
- [x] 查词四级降级、生词卡基础版
- [x] 单元测试（`npm test`，104 个用例）
- [x] **长句解析**（模块 D）：离线规则层 + 正文内联标注 + 解析缓存 + 可选 LLM 增强（失败自动回落）
- [x] 复习队列 + 三档评分 + 日历热力图 + 记忆曲线（模块 C，jz-Gong10）
- [x] PDF 论文图文导入（模块 C 附带）
- [x] **TTS 逐句朗读与高亮跟读**（模块 E）：原生语音合成 + 自动滚动 + 语速控制 + 自检诊断
- [x] **生词本强化**（模块 B，Selena14111）：搜索 / 按文章·盒子·标签筛选 / 批量删除 / CSV 导出
- [x] 演示视频脚本（`docs/DEMO.md`）
- [ ] storage / dict 的测试（需先补 localStorage 与 fetch 的打桩）
- [ ] 演示视频成品与 README 视频链接

---

## 许可

源代码采用 [MIT License](LICENSE)。
示例文章与词表采用 CC BY 4.0（详见 [内容来源与授权](#内容来源与授权)）。
