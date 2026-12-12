import { useEffect, useRef, useState } from 'react'
import { useProfile } from '../../editor/editorStore'
import { prefersReducedMotion } from '../../hooks/useReducedMotion'
import CloseButton from './CloseButton'
import ContactTypewriter from './ContactTypewriter'
import './overlay.css'
import './contact.css'

/**
 * CONTACT —— 打字机写信（静态站，无后端）。
 *
 * 用户在真实表单里打字：每敲一下，信纸底部的键帽条给一次下压反馈；
 * 「装信封 · 寄出」用 mailto 打开访客自己的邮件客户端，主题正文自动填好，
 * 另给「复制内容」兜底。没有任何内容会被发送到本站服务器。
 */

type Draft = { name: string; email: string; topic: string; message: string }

const TOPICS = ['实习机会', '项目合作', '交流学习', '其他']
const KEY_COUNT = 12
const EMPTY: Draft = { name: '', email: '', topic: TOPICS[0], message: '' }

export default function ContactBoard() {
  const p = useProfile()
  const [d, setD] = useState<Draft>(EMPTY)
  const [hitKey, setHitKey] = useState<number | null>(null)
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState('')
  const keyTimer = useRef<number | undefined>(undefined)
  const sendTimer = useRef<number | undefined>(undefined)

  useEffect(
    () => () => {
      window.clearTimeout(keyTimer.current)
      window.clearTimeout(sendTimer.current)
    },
    [],
  )

  /** 每次输入给一枚键帽一次短促下压，模拟打字机敲击 */
  const tapKey = () => {
    if (prefersReducedMotion()) return
    setHitKey(Math.floor(Math.random() * KEY_COUNT))
    window.clearTimeout(keyTimer.current)
    keyTimer.current = window.setTimeout(() => setHitKey(null), 130)
  }

  const set = (key: keyof Draft, value: string) => {
    setD((s) => ({ ...s, [key]: value }))
    tapKey()
  }

  const letter = [
    `姓名：${d.name || '—'}`,
    `回信邮箱：${d.email || '—'}`,
    `主题：${d.topic}`,
    '',
    d.message.trim(),
  ].join('\n')

  const send = () => {
    if (!d.message.trim()) {
      setStatus('先写点什么，再装信封寄出')
      return
    }
    setSending(true)
    const subject = encodeURIComponent(`[${d.topic}] ${d.name || '访客'} 的留言`)
    window.location.href = `mailto:${p.邮箱}?subject=${subject}&body=${encodeURIComponent(letter)}`
    setStatus('已打开邮件应用，请在那里点发送')
    window.clearTimeout(sendTimer.current)
    sendTimer.current = window.setTimeout(() => setSending(false), 1100)
  }

  const copy = async () => {
    const text = `${letter}\n\n致：${p.邮箱}`
    try {
      await navigator.clipboard.writeText(text)
      setStatus('已复制，可粘贴到微信或邮箱发给我')
    } catch {
      // 非安全上下文里 clipboard API 不可用，退回选中文本
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        setStatus('已复制，可粘贴到微信或邮箱发给我')
      } catch {
        setStatus('复制失败，请手动选中信纸上的文字')
      }
      document.body.removeChild(ta)
    }
  }

  return (
    <div className="ov">
      <div className="cb">
        <CloseButton />
        <div className="cb__inner">
          {/* 左：联系方式 */}
          <section className="cb__intro" aria-label="联系方式">
            <p className="cb__kicker">CONTACT / 联系方式</p>
            <h1 className="cb__title">期待与你交流</h1>
            <p className="cb__sub">
              如果对我的作品感兴趣，或者有合适的实习机会，欢迎联系我
            </p>

            <div className="cb__cards">
              <a className="cb__card" href={`mailto:${p.邮箱}`}>
                <b>邮箱</b>
                <span>{p.邮箱 || '待填写'}</span>
                <small>点击直接写信</small>
              </a>
              <div className="cb__card">
                <b>微信</b>
                <span>{p.微信号 || '待填写'}</span>
                <small>求职沟通请注明来意</small>
              </div>
              <div className="cb__card cb__card--about">
                <b>关于我</b>
                <small>
                  做事细致认真，具备良好沟通与团队协作意识，渴望在实习中积累实战经验、提升专业能力。
                </small>
              </div>
            </div>
          </section>

          {/* 右：打字机信纸 */}
          <section className="cb__stage" aria-label="写一封信">
            <div className="cb__machine" aria-hidden>
              <ContactTypewriter />
            </div>

            <form
              className="cb__paper"
              data-sending={sending || undefined}
              onSubmit={(e) => {
                e.preventDefault()
                send()
              }}
            >
              <span className="cb__paperTop">
                <span>LETTER No. 006</span>
                <span>LOCKER OFFICE</span>
              </span>

              <div className="cb__row">
                <label htmlFor="cb-name">姓名</label>
                <input id="cb-name" value={d.name} maxLength={40} placeholder="你怎么称呼"
                  onChange={(e) => set('name', e.target.value)} />
              </div>
              <div className="cb__row">
                <label htmlFor="cb-email">回信邮箱</label>
                <input id="cb-email" type="email" value={d.email} maxLength={80} placeholder="your@email.com"
                  onChange={(e) => set('email', e.target.value)} />
              </div>
              <div className="cb__row">
                <label htmlFor="cb-topic">主题</label>
                <select id="cb-topic" value={d.topic} onChange={(e) => set('topic', e.target.value)}>
                  {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="cb__row cb__row--msg">
                <label htmlFor="cb-msg">消息</label>
                <textarea id="cb-msg" value={d.message} maxLength={600} placeholder="写点什么……"
                  onChange={(e) => set('message', e.target.value)} />
              </div>

              <div className="cb__keys" aria-hidden>
                {Array.from({ length: KEY_COUNT }, (_, i) => (
                  <i key={i} className={hitKey === i ? 'hit' : undefined} />
                ))}
                <span className="cb__space" />
              </div>

              <div className="cb__actions">
                <button type="submit" className="cb__btn">装信封 · 寄出</button>
                <button type="button" className="cb__btn cb__btn--ghost" onClick={copy}>复制内容</button>
              </div>
              <p className="cb__demo">本地写信 · 寄出会打开你的邮件应用，本站不会保存或发送内容</p>
              <p className="cb__sr" aria-live="polite">{status}</p>
            </form>
          </section>
        </div>
      </div>
    </div>
  )
}
