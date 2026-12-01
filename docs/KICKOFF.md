【外刊学习助手 · 开工通告 v2】

一、项目与时间
· 赛题：码力同行 开源实践挑战 —— 赛道一（基础创新项目）赛题1「外刊学习助手」
· 仓库：https://github.com/double-s846/learning-assistant（公开）
· 截止：2026/12/06 提交
· 目标：基础功能全部做齐 + 2～3 个进阶功能，且评委一条命令就能跑起来

二、现在做到哪了（main 已经能跑，44 个测试全过）
    npm install
    npm run dev
打开 http://localhost:5173 能看到 3 篇示例文章、点词查义、段落打勾、三套主题。

已完成，不用再做：
1) 工程地基：Vite + React 19 + TypeScript，零配置启动
2) 阅读器：字号 14–26px、行距、纸白/护眼/深色三主题；装饰层插槽（模块互不冲突）
3) 双模式：流畅模式（只读正文）/ 学习模式（生词下划线 + 点句看解析）
4) 点词查义：四级降级——离线词表 → 免费在线词典 → 机器翻译 → 手填。没 key 也能用
5) 生词卡：自动带原句、出处、释义来源
6) 阅读进度：段落打勾 → 文章百分比 → 侧栏进度条
7) 文章导入：粘贴正文（授权字段必填）＋ PDF 论文图文导入
8) 设置：主题/字号/行距/语速/每日目标 + 数据导出导入备份
9) 复习日历：三档评分 + 日历热力图 + 每日目标（模块 C，已完成）
10) 长句解析：离线规则层，从句切分 + 主干抽取 + 成分中文讲解（已完成）
11) 44 个单元测试；文档 10 份（README、TEAM、PRODUCT、ARCHITECTURE、AI_USAGE、
    THIRD_PARTY_LICENSES、CONTRIBUTION、ONBOARDING、MERGE-NOTES、KICKOFF）

现在还差的只有两块：模块 B（生词本强化）、模块 D 的增强部分。
朗读跟读（模块 E）代码已完成，待合并。

三、三个已经定死的技术决策（请别推翻）
1) 不做后端、不做数据库，数据存浏览器本地。
   理由：评委 clone 下来一条命令能跑，这是权重最高的 30 分。
2) 查词不走付费 API 主路径。
   理由：有道/百度都要 key，评委没有 key 会直接报错，30 分当场没。
3) 一人一个目录，只改 src/features/<你的模块>/。
   公共层（types.ts、lib/、Reader.tsx、App.tsx）要改先群里说——
   阅读器已改成"插槽"结构，B / D / E 三个模块都不需要碰它。

四、评分权重，决定我们怎么分配力气
可运行闭环 30 / 工程文档 25 / AI 使用透明化 20 / 创新性 15 / 展示 10
前两项合计 55 分，靠"能跑 + 文档写实"。所以先保命，再加分。

五、分给三个人的模块

【模块 B · 查词与生词本】Selena14111 → dev/Selena14111-b
· 目录：src/features/vocab/
· 做什么：生词本搜索 / 按文章和盒子筛选 / 标签 / 批量删除 / 导出 CSV
· 不做：整句翻译、重试查词按钮（宫霁祯已完成，别重做）
· 第一步：读 src/features/vocab/README.md → 跑起来点几个词 → 加搜索框

【模块 C · 复习队列与日历】jz-Gong10 → dev/jz-Gong10-c
· 状态：已完成并合入 main（复习卡片、三档评分、日历热力图、记忆曲线、每日目标）
· 当前待办：同步最新 main、修边角。暂时不要再加 PDF 功能
· 第一步：git fetch origin && git switch dev/jz-Gong10-c && git merge origin/main

【模块 D · 长句解析增强】zouyujing20070207 → dev/zouyujing20070207-d
· 目录：src/features/parse/ + src/lib/clause.ts
· 现状：规则层已完成（离线、8 个单测、面板可上色），你是"从能跑到好用"
· 做什么（按价值排序，至少完成前 3 项）：
  ① 正文内联标注 ClauseMarks —— 用 decorations.renderSentenceOverlay 把成分画进正文
  ② 接触从句识别（省略 that，如 the minutes they obtain）
  ③ 并列从句（which is A and which is B）
  ④ 解析结果缓存
  ⑤ 可选 LLM 增强（配了 VITE_LLM_* 才走，失败必须静默回落规则层）
· 红线：解析不出来就显示「未能切分」，不许编造结构；不改 Reader.tsx / App.tsx；不引入 NLP 库
· 第一步：读 src/features/parse/README.md 与 docs/ARCHITECTURE.md 第 6 节
  第一个提交：feat(parse): 正文内联标注 ClauseMarks

【模块 E · 朗读跟读】double-s846 → dev/double-s846
· 状态：代码已完成（原生 SpeechSynthesis + 高亮跟随 + 自动滚动 + 语速），待合并

六、怎么开工
1) 接受 GitHub 协作邀请（三人已接受）
2) 拉自己的分支（从最新 main，别从旧提交拉）：
    git fetch origin
    git switch -c dev/<你的GitHub名>-<模块字母> origin/main
    例：git switch -c dev/zouyujing20070207-d origin/main
3) 第一个提交写：feat(<模块>): 初始骨架
4) 提交前四条全绿再 push：
    npm run lint && npm run typecheck && npm test && npm run build
5) 做完开 PR 合进 main，合并方式统一用 Merge commit（不要 Squash，
   否则提交被压平、分工统计失真）

七、红线（到点就降级，不讨价还价）
· 11/23：自己模块必须能跑通，跑不通就当场降级成简化版
· 11/26：所有模块合进 main，整体走通一遍
· 11/29：功能冻结，之后只修 bug，不加新功能
· 12/06 提交，不要拖到最后一天

八、两条纪律（直接关系到最后算分）
1) 小步提交，一个功能一个 commit，格式 feat(模块): 说明。
   最后一次性大提交 = 无法证明分工 = 白干
2) 用了 AI 就当场记一行到 docs/AI_USAGE.md，写清"AI 生成了什么、你改了什么、为什么改"。
   这一项占 20 分，最后一周补不出来

九、一条协作约定
README / docs 里的测试数量、模块状态由负责人统一维护，大家只改自己模块那一节，
避免为一行数字反复冲突（已经发生过三次）。

有问题群里 @double-s846。
