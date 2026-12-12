import './ambience.css'

/**
 * 首屏氛围层 —— 只剩最上面这一层调色。
 *
 * 之前还有 far / near 两层浮尘粒子（含暖金色"黄点"光球），
 * 用户反馈画面里的黄点效果差，已整体移除。现在的氛围只靠
 * 下面这层柔光洗 / 暗角 / 颗粒承担：不产生粒子，纯 CSS 合成，
 * 主场景 demand 按需渲染时不会被拖着常开帧循环。
 *
 * 柜墙铺满画幅时背景渐变露不出来，所以氛围必须叠在画面上。
 */

/** 叠在最上面：流动的柔光 + 暗角 + 颗粒 */
export function AmbienceGrade() {
  return (
    <div className="amb__grade" aria-hidden>
      <span className="amb__wash" />
      <span className="amb__vignette" />
      <span className="amb__grain" />
    </div>
  )
}
