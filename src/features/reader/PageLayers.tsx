/** AI-assisted: 视觉装饰层初稿（2026-12-04），对应设计稿 示意图6（夜读）/ 示意图8（浅色）。 */
/**
 * 阅读页的「纸面装饰层」。
 * ============================================================================
 *  只画东西，不接任何交互：整层 pointer-events: none、aria-hidden，不参与正文 DOM，
 *  所以点词、句子高亮、刻度带、查词卡都不受影响（这也是为什么它独立成文件）。
 *
 *  浅色（默认）：网格 / 右上浅蓝薄雾 / 淡蓝几何色块 / 铜版欧洲图 / 右侧图表·术语卡·注释框
 *  夜读：以上全部隐藏，换成点阵、扫描线、罗盘、竖排页边小字与照片压暗的右三分之一。
 *
 *  两套内容都在 DOM 里，靠 [data-theme='dark'] 切换显隐 —— 切主题不重渲染，也不加逻辑。
 * ============================================================================
 */

/** 折线图坐标（示意图8 右栏 ATTENTION 图，固定点位，不依赖真实数据）
 *  polyline 要的是 "x,y" 列表，不是 path 的 M/L 语法 */
const CHART_LINE = '4,60 32,52 60,56 88,49 116,54 144,45 172,49 200,42 228,45 252,38'

export function PageLayers() {
  return (
    <div className="page-layers" aria-hidden="true">
      {/* 网格纸：78px 竖线 + 更淡横线，二次径向遮罩让上半段清晰、下半段化掉 */}
      <div className="pl-grid" />

      {/* 右上浅蓝薄雾：把「左暖右冷」做实，压在地图底下 */}
      <div className="pl-haze" />

      {/* 半透明浅蓝几何色块：给右侧留白一点结构 */}
      <div className="pl-blocks">
        <i />
        <i />
        <i />
      </div>

      {/* 罗盘 + 黄铜指针（夜读为主，浅色极淡） */}
      <div className="pl-compass">
        <span className="pl-compass__dial" />
        <span className="pl-compass__needle" />
        <span className="pl-compass__n">N</span>
      </div>

      {/* 夜读：点阵 / 扫描线 / 右侧竖排页边小字 */}
      <div className="pl-dots" />
      <div className="pl-scan" />
      <div className="pl-rail">
        <i />
        <span>READING MATERIAL</span>
      </div>

      {/* 夜读：压在照片右下角的释义行 */}
      <div className="pl-caption">
        <span className="pl-caption__bar" />
        <p>
          <b>deep</b> · adj. 深处的 / 幽深的
        </p>
        <p>夜读模式 · 纸面压暗，正文对比度优先</p>
      </div>

      {/* 浅色：右栏三块 —— 细线图表 / 术语卡 / 注释框 */}
      <div className="pl-side">
        <div className="pl-chart">
          <div className="pl-chart__meta">
            <span>ATTENTION · 12 ¶</span>
            <span>¶ 08</span>
          </div>
          <svg viewBox="0 0 256 96" preserveAspectRatio="none">
            <line x1="0" y1="0" x2="0" y2="96" className="pl-rule" />
            <line x1="0" y1="24" x2="256" y2="24" className="pl-rule--dash" />
            <line x1="0" y1="48" x2="256" y2="48" className="pl-rule--dash" />
            <line x1="0" y1="72" x2="256" y2="72" className="pl-rule--dash" />
            <line x1="0" y1="96" x2="256" y2="96" className="pl-rule" />
            <polyline points={CHART_LINE} className="pl-chart__line" />
            <line x1="200" y1="0" x2="200" y2="96" className="pl-chart__mark" />
          </svg>
          <p className="pl-chart__note">每段 100 词 · 长难句峰值 3 处</p>
        </div>

        <div className="pl-term">
          <p className="pl-term__kicker">LOOK UP · 写下同</p>
          <p className="pl-term__word">attenuate</p>
          <p className="pl-term__ipa">/ə'tɛnjueɪt/ · v.</p>
          <div className="pl-term__rule" />
          <p className="pl-term__def">减弱；使变细</p>
          <p className="pl-term__ctx">
            <i />
            本句中意为：信号被屋顶削弱
          </p>
          <p className="pl-term__foot">
            <span>ESSAY</span>
            <span>收入词本 +</span>
          </p>
        </div>

        <div className="pl-note">
          <p className="pl-note__top">
            <span>¶ 03 · 复合从句</span>
            <span>BREAKDOWN</span>
          </p>
          <p>建议先标记主语，再找谓语</p>
          <p className="pl-note__foot">ESSAY · VOL. XII</p>
        </div>
      </div>
    </div>
  )
}
