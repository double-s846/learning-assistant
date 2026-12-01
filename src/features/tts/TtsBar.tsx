/**
 * 朗读控制条（模块 E）。
 *
 * 放在顶栏里：播放 / 暂停 / 上一句 / 下一句 / 停止 / 语速。
 * 只负责"按钮 → 回调"，状态全部由 `useTTS` 持有，样式沿用 `.seg` / `.btn` 体系。
 */

import type { TtsStatus } from './useTTS'

interface Props {
  status: TtsStatus
  supported: boolean
  rate: number
  /** 当前朗读句的序号（1 起），用于显示进度 */
  position?: { index: number; total: number }
  /** 朗读不可用的原因（系统没语音包 / 被浏览器拦截），直接显示而不是让用户猜 */
  error?: string | null
  onPlay: () => void
  onPause: () => void
  onResume: () => void
  onStop: () => void
  onSkip: (delta: number) => void
  onRateChange: (rate: number) => void
  /** 自检回调（返回诊断报告由上层展示） */
  onDiagnose: () => void
}

export function TtsBar({
  status,
  supported,
  rate,
  position,
  error,
  onPlay,
  onPause,
  onResume,
  onStop,
  onSkip,
  onRateChange,
  onDiagnose,
}: Props) {
  if (!supported) {
    return (
      <span className="hint" title="当前浏览器不支持语音合成">
        朗读不可用
      </span>
    )
  }

  const speaking = status === 'speaking'
  const paused = status === 'paused'
  const active = speaking || paused

  return (
    <div className="tts" role="group" aria-label="朗读控制">
      {error && (
        <span className="tts__error" title={error} role="status">
          ⚠
        </span>
      )}
      <button
        className="btn btn--ghost"
        onClick={() => onSkip(-1)}
        disabled={!active}
        title="上一句"
        aria-label="上一句"
      >
        ⏮
      </button>

      {active ? (
        <button
          className="btn btn--ghost"
          onClick={paused ? onResume : onPause}
          title={paused ? '继续朗读' : '暂停朗读'}
          aria-label={paused ? '继续朗读' : '暂停朗读'}
        >
          {paused ? '▶ 继续' : '⏸ 暂停'}
        </button>
      ) : (
        <button className="btn" onClick={onPlay} title="从第一句开始朗读整篇" aria-label="开始朗读">
          ▶ 朗读
        </button>
      )}

      <button
        className="btn btn--ghost"
        onClick={() => onSkip(1)}
        disabled={!active}
        title="下一句"
        aria-label="下一句"
      >
        ⏭
      </button>

      {active && (
        <button className="btn btn--ghost" onClick={onStop} title="停止朗读" aria-label="停止朗读">
          ⏹
        </button>
      )}

      {/* 朗读进度：评委一眼能看出"在读第几句" */}
      {active && position && position.total > 0 && (
        <span className="tag" title="朗读进度">
          {position.index}/{position.total}
        </span>
      )}

      <label className="tts__rate" title="语速">
        <span className="hint">{rate.toFixed(1)}×</span>
        <input
          type="range"
          min={0.5}
          max={2}
          step={0.1}
          value={rate}
          onChange={(e) => onRateChange(Number(e.target.value))}
          aria-label="朗读语速"
        />
      </label>

      {/* 自检按钮：不出声时点这里，结果直接显示在页面上，不用开控制台 */}
      <button
        className="btn btn--ghost"
        onClick={onDiagnose}
        title="朗读自检：检查系统音色并试读一句"
        aria-label="朗读自检"
      >
        ?
      </button>
    </div>
  )
}
