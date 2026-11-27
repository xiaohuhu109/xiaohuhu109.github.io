import { useCallback, useEffect, useRef, useState } from 'react'
import { FOLDERS, PROJECTS } from '../../data/content'
import { useStore } from '../../store'
import BackToFolders from './BackToFolders'
import CloseButton from '../overlays/CloseButton'
import ProjectDetail from './ProjectDetail'
import './projectdeck.css'

/**
 * 五个项目的产品详情视图。
 *
 * 点任意一个作品文件夹都会进这里，默认定位到该文件夹对应的项目，
 * 之后用顶部箭头 / 底部圆点 / 方向键在五个项目之间切换。
 *
 * 和上一版的区别：以前是纯文字横滑，现在每个项目是一页可以往下读的详情
 * —— 定位、职责、数据、产品截图、功能模块、技术架构、亮点、收获，
 * 对应招聘方真正会看的东西。整页纵向滚动，横向拖拽留给截图轨道。
 */
export default function ProjectDeck() {
  const workView = useStore((s) => s.workView)
  const setWorkView = useStore((s) => s.setWorkView)
  const initial = Math.max(0, PROJECTS.findIndex((p) => p.id === workView))
  const [idx, setIdx] = useState(initial)
  const scroller = useRef<HTMLDivElement>(null)

  const go = useCallback((dir: number) => {
    setIdx((i) => (i + dir + PROJECTS.length) % PROJECTS.length)
  }, [])

  const jump = useCallback((i: number) => setIdx(i), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1)
      else if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  const p = PROJECTS[idx]
  const next = PROJECTS[(idx + 1) % PROJECTS.length]

  /* 换项目回到顶部，并把当前项目同步回 store，
     这样退回文件夹再进来时还停在刚才看的那一个 */
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0, behavior: 'auto' })
    if (p.id !== useStore.getState().workView) setWorkView(p.id)
  }, [p.id, setWorkView])

  return (
    <div className="wv pdshell">
      {/* 左侧：迷你文件夹墙，点哪个切哪个；宽屏常驻，窄屏收起 */}
      <aside className="pdside" aria-label="作品文件夹">
        <div className="pdside__hd">
          <span className="pdside__en">SELECTED WORK</span>
          <span className="pdside__no">{String(PROJECTS.length).padStart(2, '0')}</span>
        </div>
        <div className="pdside__list">
          {FOLDERS.map((f) => {
            const i = PROJECTS.findIndex((p) => p.id === f.id)
            if (i < 0) return null
            return (
              <button
                type="button"
                key={f.id}
                className={'pdfold' + (i === idx ? ' is-on' : '')}
                onClick={() => jump(i)}
                aria-current={i === idx ? 'true' : undefined}
                style={
                  {
                    '--bg': f.bg,
                    '--fg': f.fg,
                    '--cnfg': f.cnFg,
                    '--rot': `${f.rot * 0.48}deg`,
                    '--gap': `${i * 8}px`,
                  } as React.CSSProperties
                }
              >
                <span className="pdfold__en">
                  {f.en.map((l) => (
                    <span key={l}>{l}</span>
                  ))}
                </span>
                <span className="pdfold__cn">{f.cn}</span>
                <span className="pdfold__no">{PROJECTS[i].no}</span>
              </button>
            )
          })}
        </div>
        <p className="pdside__hint">点文件夹切换作品</p>
      </aside>

      <div className="pd" ref={scroller}>
        <div className="pd__bar">
        <BackToFolders />
        <div className="pd__barright">
          <span className="pd__barcount">
            <b>{p.no}</b> / {String(PROJECTS.length).padStart(2, '0')}
          </span>
          <div className="pd__barseg">
            <button type="button" onClick={() => go(-1)} aria-label="上一个项目">
              ←
            </button>
            <button type="button" onClick={() => go(1)} aria-label="下一个项目">
              →
            </button>
          </div>
          <CloseButton />
        </div>
      </div>

      <ProjectDetail project={p} key={p.id} />

      <footer className="pd__foot">
        <button type="button" className="pd__next" onClick={() => go(1)}>
          <span className="pd__nextk">NEXT PROJECT / {next.no}</span>
          <span className="pd__nextt">{next.title}</span>
          <span className="pd__nexten">{next.en}</span>
          <span className="pd__nextarrow" aria-hidden>
            →
          </span>
        </button>

        <div className="pd__dots" role="tablist" aria-label="切换项目">
          {PROJECTS.map((proj, i) => (
            <button
              type="button"
              key={proj.id}
              role="tab"
              aria-selected={i === idx}
              className={'pd__dot' + (i === idx ? ' is-on' : '')}
              onClick={() => jump(i)}
              aria-label={`${proj.no} ${proj.title}`}
            >
              {proj.no}
            </button>
          ))}
        </div>

        <p className="pd__hint">← → 方向键切换项目 · Esc 返回作品文件夹 · 截图可点开放大</p>
      </footer>
      </div>
    </div>
  )
}
