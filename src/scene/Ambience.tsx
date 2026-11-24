import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import './ambience.css'

/**
 * 首屏的氛围层。
 *
 * 两个现实约束：
 * 1. 稳定态机位推得很近，柜墙几乎铺满画幅，纯背景渐变露不出来 ——
 *    所以氛围不能只做在背景里，必须有一层叠在画面上。
 * 2. 主场景是 `demand` 按需渲染，静止时一帧都不画。只要 3D 里有东西
 *    一直在动，帧循环就得永远开着，手机续航直接崩。所以这里全部用
 *    CSS transform / opacity 动画，走合成器，不占 WebGL 帧预算。
 *
 * 三层结构：
 * - far（canvas 之前）：远景尘埃，会被柜体挡住，给背景一点纵深；
 * - near（canvas 之后）：柜前的柔光斑 + 微尘，是"空气感"的主要来源；
 * - grade（最上）：缓慢流动的柔光洗 + 暗角 + 胶片颗粒。
 */

/** 固定种子的伪随机：重渲染时粒子位置不能跳，否则每次开浮层都在重新洗牌 */
function seeded(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

type Particle = {
  id: string
  x: number
  y: number
  size: number
  dur: number
  delay: number
  dx: number
  dy: number
  o: number
  blur: number
  tint: string
  /** glow = 柔光斑（正常混合，浅柜面上也看得见）；dust = 微尘（滤色，只在暗部提亮） */
  kind: 'glow' | 'dust'
}

/** 远景尘埃：略深的灰绿，正片叠底后在米白底上才立得住 */
const FAR_TINTS = ['#93b3a4', '#a9c6b6', '#c3cfb4', '#8fadb0']

function buildFar(count: number, seed: number): Particle[] {
  const rnd = seeded(seed)
  return Array.from({ length: count }, (_, i) => ({
    id: `f${i}`,
    x: rnd() * 100,
    y: rnd() * 100,
    size: 3 + rnd() * 5,
    dur: 20 + rnd() * 20,
    // 负延迟 = 一挂载就处在动画中途，避免所有粒子同时从起点出发
    delay: -rnd() * 26,
    dx: (rnd() - 0.5) * 100,
    dy: -(24 + rnd() * 62),
    o: 0.075 + rnd() * 0.11,
    blur: 1.6 + rnd() * 2.2,
    tint: FAR_TINTS[Math.floor(rnd() * FAR_TINTS.length)],
    kind: 'glow' as const,
  }))
}

function buildNear(seed: number): Particle[] {
  const rnd = seeded(seed)
  const out: Particle[] = []

  // 柔光斑：做成"散景光球"而不是雾团。
  // 实测结论：白色叠在浅薄荷柜面上，透明度给到 0.6 也只是"若有若无"——
  // 白和浅绿明度差不够。真正让它跳出来的是色相：暖金的光尘和冷绿柜面
  // 有色相对比，才成为看得见的光点。这也是复古橱窗里常见的那种暖调光尘。
  for (let i = 0; i < 14; i++) {
    out.push({
      id: `g${i}`,
      x: rnd() * 100,
      y: rnd() * 100,
      size: 9 + rnd() * 15,
      dur: 16 + rnd() * 16,
      delay: -rnd() * 24,
      dx: (rnd() - 0.5) * 62,
      dy: -(14 + rnd() * 38),
      o: 0.42 + rnd() * 0.26,
      blur: 1.4 + rnd() * 2.2,
      tint: rnd() > 0.45 ? '#fff1c9' : '#ffe3a8',
      kind: 'glow',
    })
  }

  // 微尘：小、清楚，用滤色混合，只在柜腔和阴影里跳出来
  for (let i = 0; i < 12; i++) {
    out.push({
      id: `d${i}`,
      x: rnd() * 100,
      y: rnd() * 100,
      size: 1.6 + rnd() * 1.9,
      dur: 7 + rnd() * 7,
      delay: -rnd() * 14,
      dx: (rnd() - 0.5) * 44,
      dy: -(10 + rnd() * 30),
      o: 0.42 + rnd() * 0.3,
      blur: rnd() * 0.5,
      tint: '#ffffff',
      kind: 'dust',
    })
  }

  return out
}

function Dots({ items }: { items: Particle[] }) {
  return (
    <>
      {items.map((p) => (
        <span
          key={p.id}
          className="amb__p"
          data-kind={p.kind}
          style={
            {
              '--x': `${p.x}%`,
              '--y': `${p.y}%`,
              '--sz': `${p.size}px`,
              '--dur': `${p.dur}s`,
              '--delay': `${p.delay}s`,
              '--dx': `${p.dx}px`,
              '--dy': `${p.dy}px`,
              '--o': p.o,
              '--blur': `${p.blur}px`,
              '--tint': p.tint,
            } as CSSProperties
          }
        />
      ))}
    </>
  )
}

export function AmbienceFar() {
  const items = useMemo(() => buildFar(22, 20261124), [])
  return (
    <div className="amb amb--far" aria-hidden>
      <Dots items={items} />
    </div>
  )
}

export function AmbienceNear() {
  const items = useMemo(() => buildNear(77023), [])
  return (
    <div className="amb amb--near" aria-hidden>
      <Dots items={items} />
    </div>
  )
}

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
