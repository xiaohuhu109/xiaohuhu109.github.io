import { useCallback, useEffect, useRef, useState } from 'react'
import { PROJECTS } from '../../data/content'
import { useStore } from '../../store'
import BackToFolders from './BackToFolders'
import './projectdeck.css'

/**
 * 五个项目的统一纯文字横滑展示。
 *
 * 点任意一个作品文件夹都会进这里，默认定位到该文件夹对应的项目，
 * 之后用左右箭头 / 键盘方向键 / 拖拽横滑在五个项目之间切换。
 * 全程纯文字，不放项目截图（用户已定的形式）。
 */
export default function ProjectDeck() {
  const workView = useStore((s) => s.workView)
  const initial = Math.max(0, PROJECTS.findIndex((p) => p.id === workView))
  const [idx, setIdx] = useState(initial)
  const drag = useRef<{ x: number; active: boolean; moved: number }>({ x: 0, active: false, moved: 0 })

  const go = useCallback((dir: number) => {
    setIdx((i) => (i + dir + PROJECTS.length) % PROJECTS.length)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { x: e.clientX, active: true, moved: 0 }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return
    drag.current.moved = e.clientX - drag.current.x
  }
  const onPointerUp = () => {
    if (!drag.current.active) return
    const dx = drag.current.moved
    if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
    drag.current.active = false
    drag.current.moved = 0
  }

  const p = PROJECTS[idx]

  return (
    <div className="wv pd" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp}>
      <BackToFolders />
      <div className="pd__stage">
        <div className="pd__head">
          <span className="pd__kicker">SELECTED WORK / {p.no} — {PROJECTS.length.toString().padStart(2, '0')}</span>
          <h1 className="pd__title">{p.title}</h1>
          <p className="pd__en">{p.en}</p>
          <p className="pd__cat">{p.category}</p>
        </div>

        <p className="pd__desc">{p.desc}</p>

        <div className="pd__highlights">
          {p.highlights.map((h) => (
            <div className="pd__row" key={h.k}>
              <span className="pd__row-k">{h.k}</span>
              <span className="pd__row-v">{h.v}</span>
            </div>
          ))}
        </div>

        <div className="pd__tags">
          {p.tags.map((t) => <span className="pd__tag" key={t}>{t}</span>)}
        </div>
      </div>

      <div className="pd__nav">
        <button type="button" className="pd__arrow" onClick={() => go(-1)} aria-label="上一个项目">←</button>
        <div className="pd__dots">
          {PROJECTS.map((proj, i) => (
            <button
              type="button"
              key={proj.id}
              className={'pd__dot' + (i === idx ? ' is-on' : '')}
              onClick={() => setIdx(i)}
              aria-label={`查看项目 ${i + 1}：${proj.title}`}
            />
          ))}
        </div>
        <span className="pd__count">{idx + 1} / {PROJECTS.length}</span>
        <button type="button" className="pd__arrow" onClick={() => go(1)} aria-label="下一个项目">→</button>
      </div>
      <p className="pd__hint">← → 方向键 / 拖拽横滑切换项目</p>
    </div>
  )
}
