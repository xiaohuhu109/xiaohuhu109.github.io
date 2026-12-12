import { useCallback, useEffect, useRef, useState } from 'react'
import type { Project } from '../../data/content'

/** 截图资源都在 public/assets/projects/，部署到子路径时也要拼对 */
const shotSrc = (name: string) => `${import.meta.env.BASE_URL}assets/projects/${name}.webp`

function SectionHead({ en, cn, note }: { en: string; cn: string; note?: string }) {
  return (
    <div className="pd__sechead">
      <div className="pd__sechead-l">
        <span className="pd__secen">{en}</span>
        <h2 className="pd__seccn">{cn}</h2>
      </div>
      {note && <span className="pd__secnote">{note}</span>}
    </div>
  )
}

/**
 * 一个项目的产品详情页。
 *
 * 信息顺序刻意按招聘方的阅读习惯排：
 * 是什么（标题 / 定位 / 职责）→ 做到什么程度（数据）→ 长什么样（产品截图）
 * → 怎么做的（功能模块 / 技术架构）→ 值得说的（亮点 / 收获）。
 *
 * 没有截图的项目不摆假图：EFS-Cloud 用产品结构卡片，AI 工具用实验清单，
 * 让「没有界面」本身也成为一种可信的表达。
 */
export default function ProjectDetail({ project: p }: { project: Project }) {
  const rail = useRef<HTMLDivElement>(null)
  const drag = useRef({ on: false, x: 0, left: 0, moved: 0, captured: false })
  const [canL, setCanL] = useState(false)
  const [canR, setCanR] = useState(false)
  const [zoom, setZoom] = useState<number | null>(null)

  const shots = p.shots ?? []

  const measure = useCallback(() => {
    const el = rail.current
    if (!el) return
    setCanL(el.scrollLeft > 8)
    setCanR(el.scrollLeft + el.clientWidth < el.scrollWidth - 8)
  }, [])

  useEffect(() => {
    const el = rail.current
    if (!el) return
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [measure, p.id])

  /* 灯箱打开时压住背景滚动 */
  useEffect(() => {
    const scroller = document.querySelector('.pd')
    if (!scroller) return
    scroller.classList.toggle('pd--lock', zoom !== null)
    return () => scroller.classList.remove('pd--lock')
  }, [zoom])

  /* 灯箱里的键盘：← → 换图，Esc 只关灯箱，不往上层冒泡（否则会退回文件夹） */
  useEffect(() => {
    if (zoom === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        setZoom(null)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        setZoom((i) => (i === null ? i : (i + 1) % shots.length))
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopPropagation()
        setZoom((i) => (i === null ? i : (i - 1 + shots.length) % shots.length))
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [zoom, shots.length])

  const nudge = (dir: number) => {
    const el = rail.current
    if (!el) return
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.72), behavior: 'smooth' })
  }

  /*
   * 鼠标按住拖动横滑（触屏交给浏览器原生 pan-x）。
   *
   * 关键：不能在 pointerdown 就 setPointerCapture。指针一旦被 rail 捕获，
   * pointerup 会重定向到 rail，浏览器就不会把 click 合成到截图按钮上，
   * 「点开放大」会彻底失效。改成移动超过阈值才捕获——纯点击时按钮照常
   * 收到 click，真正拖动时才锁定指针保证横滑不丢。
   */
  const onDown = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    const el = rail.current
    if (!el) return
    drag.current = { on: true, x: e.clientX, left: el.scrollLeft, moved: 0, captured: false }
  }
  const onMove = (e: React.PointerEvent) => {
    if (!drag.current.on) return
    const el = rail.current
    if (!el) return
    const dx = e.clientX - drag.current.x
    drag.current.moved = Math.max(drag.current.moved, Math.abs(dx))
    if (!drag.current.captured && drag.current.moved > 4) {
      el.setPointerCapture(e.pointerId)
      drag.current.captured = true
      el.classList.add('is-drag')
    }
    if (drag.current.captured) el.scrollLeft = drag.current.left - dx
  }
  const onUp = (e: React.PointerEvent) => {
    if (!drag.current.on) return
    const el = rail.current
    drag.current.on = false
    if (el) {
      el.classList.remove('is-drag')
      if (drag.current.captured && el.hasPointerCapture(e.pointerId)) {
        el.releasePointerCapture(e.pointerId)
      }
    }
    drag.current.captured = false
  }

  const openShot = (i: number) => {
    // 拖动过就不算点击，避免「想滑一下却弹出一张大图」
    if (drag.current.moved > 6) return
    setZoom(i)
  }

  return (
    <article className="pd__doc">
      {/* ── 头部 ───────────────────────────────────────── */}
      <header className="pd__hero">
        <div className="pd__heroline">
          <span className="pd__no">{p.no}</span>
          <span className="pd__status" data-state={p.status === '进行中' ? 'doing' : 'done'}>
            <i aria-hidden />
            {p.status}
          </span>
          <span className="pd__cat">{p.category}</span>
        </div>

        <h1 className="pd__title">{p.title}</h1>
        <p className="pd__en">{p.en}</p>

        <p className="pd__lede">{p.desc}</p>

        <div className="pd__rolemrow">
          <span className="pd__rolek">项目职责</span>
          <span className="pd__rolev">{p.role}</span>
        </div>

        <ul className="pd__tags">
          {p.tags.map((t) => (
            <li className="pd__tag" key={t}>{t}</li>
          ))}
        </ul>
      </header>

      {/* ── 数据 ───────────────────────────────────────── */}
      {p.metrics && p.metrics.length > 0 && (
        <ul className="pd__metrics">
          {p.metrics.map((m) => (
            <li className="pd__metric" key={m.k + m.v}>
              <span className="pd__metricv">{m.v}</span>
              <span className="pd__metrick">{m.k}</span>
            </li>
          ))}
        </ul>
      )}

      {/* ── 产品截图 ───────────────────────────────────── */}
      {shots.length > 0 && (
        <section className="pd__sec">
          <SectionHead
            en="PRODUCT SHOTS"
            cn={p.shotsTitle ?? '产品截图'}
            note={`按住拖动 · 共 ${shots.length} 张 · 点开放大`}
          />

          <div className="pd__railwrap">
            <button
              type="button"
              className="pd__railbtn pd__railbtn--l"
              onClick={() => nudge(-1)}
              disabled={!canL}
              aria-label="上一张截图"
            >
              ←
            </button>

            <div
              className="pd__rail"
              ref={rail}
              onScroll={measure}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={onUp}
              onPointerCancel={onUp}
            >
              {shots.map((s, i) => (
                <figure className={`pd__shot pd__shot--${s.kind ?? 'wide'}`} key={s.src}>
                  <button
                    type="button"
                    className="pd__shotbtn"
                    onClick={() => openShot(i)}
                    aria-label={`放大查看：${s.label}`}
                  >
                    <img
                      src={shotSrc(s.src)}
                      alt={`${p.title} — ${s.label}`}
                      loading={i === 0 ? 'eager' : 'lazy'}
                      decoding="async"
                      draggable={false}
                    />
                  </button>
                  <figcaption className="pd__cap">
                    <span className="pd__capno">{String(i + 1).padStart(2, '0')}</span>
                    {s.label}
                  </figcaption>
                </figure>
              ))}
            </div>

            <button
              type="button"
              className="pd__railbtn pd__railbtn--r"
              onClick={() => nudge(1)}
              disabled={!canR}
              aria-label="下一张截图"
            >
              →
            </button>
          </div>
        </section>
      )}

      {/* ── 没有截图的替代：产品结构 ────────────────────── */}
      {p.structure && (
        <section className="pd__sec">
          <SectionHead en="PRODUCT STRUCTURE" cn={p.structure.title} note="按真实交付范围整理" />
          <div className="pd__struct">
            {p.structure.items.map((s, i) => (
              <div className="pd__structcard" key={s.k}>
                <span className="pd__structno">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="pd__structk">{s.k}</h3>
                <p className="pd__structv">{s.v}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 没有截图的替代：实验清单 ────────────────────── */}
      {p.labs && (
        <section className="pd__sec">
          <SectionHead en="EXPERIMENTS" cn="实验清单" />
          <div className="pd__labs">
            {p.labs.map((l) => (
              <div className="pd__lab" key={l.k}>
                <span className="pd__labk">{l.k}</span>
                <p className="pd__labv">{l.v}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 功能模块 / 机制 ─────────────────────────────── */}
      {p.blocks && p.blocks.length > 0 && (
        <section className="pd__sec">
          <SectionHead en="WHAT IT DOES" cn="功能模块" />
          <div className="pd__blocks">
            {p.blocks.map((b) => (
              <div className="pd__block" key={b.title}>
                <h3 className="pd__blockt">{b.title}</h3>
                <ul className="pd__blocklist">
                  {b.items.map((it) => (
                    <li key={it}>{it}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── 技术架构 ───────────────────────────────────── */}
      {p.stack && p.stack.length > 0 && (
        <section className="pd__sec">
          <SectionHead en="UNDER THE HOOD" cn="技术架构" />
          <dl className="pd__stack">
            {p.stack.map((s) => (
              <div className="pd__stackrow" key={s.k}>
                <dt>{s.k}</dt>
                <dd>{s.v}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {/* ── 亮点 ───────────────────────────────────────── */}
      <section className="pd__sec">
        <SectionHead en="HIGHLIGHTS" cn="项目亮点" />
        <ol className="pd__lessons">
          {p.lessons.map((l, i) => (
            <li key={l}>
              <span className="pd__lessonno">{String(i + 1).padStart(2, '0')}</span>
              <p>{l}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── 收获 ───────────────────────────────────────── */}
      <section className="pd__sec">
        <SectionHead en="TAKEAWAY" cn="项目收获" />
        <blockquote className="pd__takeaway">{p.takeaway}</blockquote>
      </section>

      {/* ── 灯箱 ───────────────────────────────────────── */}
      {zoom !== null && shots[zoom] && (
        <div
          className="pd__zoom"
          role="dialog"
          aria-modal="true"
          aria-label={`${shots[zoom].label} 大图`}
          onClick={() => setZoom(null)}
        >
          <img
            src={shotSrc(shots[zoom].src)}
            alt={`${p.title} — ${shots[zoom].label}`}
            onClick={(e) => e.stopPropagation()}
          />
          <div className="pd__zoombar" onClick={(e) => e.stopPropagation()}>
            <button type="button" onClick={() => setZoom((i) => (i! - 1 + shots.length) % shots.length)} aria-label="上一张">
              ←
            </button>
            <span>{shots[zoom].label} · {zoom + 1} / {shots.length}</span>
            <button type="button" onClick={() => setZoom((i) => (i! + 1) % shots.length)} aria-label="下一张">
              →
            </button>
          </div>
          <button type="button" className="pd__zoomclose" onClick={() => setZoom(null)} aria-label="关闭大图">
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
              <path d="M3 3l10 10M13 3L3 13" />
            </svg>
          </button>
        </div>
      )}
    </article>
  )
}
