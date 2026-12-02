/**
 * 封面右侧的「雕版海图」（纯 SVG，无外部素材）
 *
 * 设计依据：docs/design/cool-paper/DESIGN-SPEC.md 第 6 节
 * 要素：双线框、经纬网、海岸线（带排线）、罗盘、四角十字、角标。
 * 全部用 currentColor + opacity 绘制，因此浅色/夜读自动跟随主题，不需要两套图。
 */

interface Props {
  /** 图版编号，如 "PLATE I" */
  plate?: string
  /** 右下角标注，如 "NORTH ATLANTIC · 1761" */
  caption?: string
}

export function PlateMap({ plate = 'PLATE I', caption = 'NORTH ATLANTIC · 1761' }: Props) {
  return (
    <svg
      className="plate"
      viewBox="0 0 440 520"
      role="img"
      aria-label="雕版风格海图装饰（北纬大西洋，1761）"
    >
      <defs>
        {/* 海岸线的排线：斜向细密线，模拟铜版雕刻的影线 */}
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="currentColor" strokeWidth="0.7" opacity="0.5" />
        </pattern>
        <pattern id="hatchLight" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
          <line x1="0" y1="0" x2="0" y2="9" stroke="currentColor" strokeWidth="0.5" opacity="0.35" />
        </pattern>
      </defs>

      {/* 双线图框 */}
      <rect x="8" y="8" width="424" height="504" fill="none" stroke="currentColor" strokeWidth="1.4" opacity="0.75" />
      <rect x="14" y="14" width="412" height="492" fill="none" stroke="currentColor" strokeWidth="0.6" opacity="0.45" />

      {/* 经纬网 */}
      <g stroke="currentColor" strokeWidth="0.4" opacity="0.3">
        {[80, 160, 240, 320, 400, 480].map((y) => (
          <line key={`h${y}`} x1="14" y1={y} x2="426" y2={y} strokeDasharray="2 4" />
        ))}
        {[70, 140, 210, 280, 350].map((x) => (
          <line key={`v${x}`} x1={x} y1="14" x2={x} y2="506" strokeDasharray="2 4" />
        ))}
      </g>

      {/* 大陆（左侧） */}
      <path
        d="M14 96 L74 88 L108 116 L132 108 L166 132 L158 176 L186 208 L172 250 L196 286 L168 318 L182 356 L146 388 L150 428 L112 452 L74 470 L14 462 Z"
        fill="url(#hatch)"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.8"
      />
      {/* 大陆（右侧） */}
      <path
        d="M426 74 L380 66 L352 92 L368 128 L340 156 L356 190 L326 214 L344 258 L316 288 L336 330 L300 356 L318 400 L286 428 L310 462 L360 474 L426 470 Z"
        fill="url(#hatch)"
        stroke="currentColor"
        strokeWidth="1"
        opacity="0.8"
      />

      {/* 岛群 */}
      <g fill="url(#hatchLight)" stroke="currentColor" strokeWidth="0.8" opacity="0.75">
        <path d="M206 262 l26 -12 l18 10 l-6 20 l-22 8 l-18 -12 z" />
        <path d="M258 300 l16 -8 l12 8 l-4 14 l-16 4 l-10 -10 z" />
        <path d="M188 330 l14 -6 l10 8 l-6 12 l-14 2 z" />
        <path d="M240 350 l10 -6 l10 6 l-4 10 l-12 2 z" />
      </g>

      {/* 主海岸线的墨线加重 */}
      <path
        d="M14 96 L74 88 L108 116 L132 108 L166 132 L158 176 L186 208 L172 250 L196 286 L168 318"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        opacity="0.85"
      />

      {/* 罗盘 */}
      <g transform="translate(222, 150)" stroke="currentColor" opacity="0.85">
        <circle r="30" fill="none" strokeWidth="0.9" />
        <circle r="22" fill="none" strokeWidth="0.5" opacity="0.6" />
        <path d="M0 -34 L6 0 L0 34 L-6 0 Z" fill="currentColor" strokeWidth="0.4" opacity="0.9" />
        <path d="M-34 0 L0 6 L34 0 L0 -6 Z" fill="none" strokeWidth="0.7" />
        <path d="M-24 -24 L0 0 L24 24 M24 -24 L0 0 L-24 24" fill="none" strokeWidth="0.4" opacity="0.55" />
        <circle r="3" fill="currentColor" strokeWidth="0" />
      </g>

      {/* 航线：虚线弧 */}
      <path
        d="M92 300 C 180 236, 268 214, 372 250"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="6 4"
        opacity="0.7"
      />

      {/* 角标 */}
      <text x="30" y="42" className="plate__label" fill="currentColor">
        {plate}
      </text>
      <text x="410" y="486" textAnchor="end" className="plate__label" fill="currentColor">
        {caption}
      </text>
      <text x="30" y="486" className="plate__label" fill="currentColor" opacity="0.7">
        LAT. 40° N
      </text>

      {/* 四角十字规矩线 */}
      <g stroke="currentColor" strokeWidth="1" opacity="0.7">
        <path d="M2 2 h12 M2 2 v12" />
        <path d="M438 2 h-12 M438 2 v12" />
        <path d="M2 518 h12 M2 518 v-12" />
        <path d="M438 518 h-12 M438 518 v-12" />
      </g>
    </svg>
  )
}
