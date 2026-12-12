import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import './bokeh.css'

/**
 * 背景散景点缀层。
 *
 * 首屏底层已经是一张按参考图 1:1 生成的柔焦散景图片（静态），这里只叠
 * 少量大光斑做极缓慢的漂移，让画面"有动效"而不是一张死图。刻意压低
 * 透明度：底图本身已有很多光斑，这层再重就会糊成一片。
 *
 * 放在 Canvas 之前：canvas 背景透明，柜体挡住身后光斑，柜体之外透出散景。
 * 颜色跟着主题走，所以换主色时底层图片虽固定，光斑仍会联动。
 *
 * 跟最早那版"小黄点浮尘"的区别（用户明确指出黄点效果差）：
 * - 光斑直径 130–340px，是虚化的大散景，不是 3–20px 的实心点；
 * - 粉彩低饱和，radial-gradient 中心到边缘全软化，再叠一层 blur；
 * - 只有缓慢漂移 + 轻微呼吸，没有上浮、没有闪烁。
 *
 * 全部走 CSS transform / opacity 动画（合成器），不占 WebGL 帧预算 ——
 * 主场景是 demand 按需渲染，3D 里任何持续动画都会强制常开帧循环。
 */

type Orb = {
  id: number
  x: number
  y: number
  size: number
  dur: number
  delay: number
  dx: number
  dy: number
  o: number
  blur: number
  color: string
  white: boolean
  blend: 'multiply' | 'normal'
}

/** 固定种子伪随机：重渲染时光斑位置/节奏不能跳，否则每次开浮层都重新洗牌 */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function buildOrbs(colors: readonly string[]): Orb[] {
  const rnd = seeded(20261129)
  const count = 10
  return Array.from({ length: count }, (_, i) => {
    const color = colors[i % colors.length]
    const white = color.toLowerCase() === '#ffffff'
    return {
      id: i,
      x: rnd() * 104 - 2,
      y: rnd() * 120 - 10,
      // 大光斑为主，掺几颗中等的，避免清一色一样大
      size: 130 + rnd() * 210,
      dur: 22 + rnd() * 20,
      // 负延迟 = 一挂载就散落在动画中途，不会一起从起点出发
      delay: -rnd() * 30,
      dx: (rnd() - 0.5) * 70,
      dy: (rnd() - 0.5) * 54,
      // 底图已有大量光斑，这层只做点缀，压到很淡
      o: white ? 0.3 + rnd() * 0.16 : 0.2 + rnd() * 0.18,
      blur: 10 + rnd() * 14,
      color,
      white,
      // 浅色粉彩用正片叠底"贴"在底子上、不发白；纯白高光用正常混合提亮
      blend: white ? 'normal' : 'multiply',
    }
  })
}

export default function BokehBackdrop({ colors }: { colors: readonly string[] }) {
  const orbs = useMemo(() => buildOrbs(colors), [colors])

  return (
    <div className="bk" aria-hidden>
      {orbs.map((o) => (
        <span
          key={o.id}
          className="bk__o"
          style={
            {
              '--x': `${o.x}%`,
              '--y': `${o.y}%`,
              '--sz': `${o.size}px`,
              '--dur': `${o.dur}s`,
              '--delay': `${o.delay}s`,
              '--dx': `${o.dx}px`,
              '--dy': `${o.dy}px`,
              '--o': o.o,
              '--blur': `${o.blur}px`,
              '--c': o.color,
              '--blend': o.blend,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}
