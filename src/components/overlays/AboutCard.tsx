import { ABOUT } from '../../data/content'
import { useProfile } from '../../editor/editorStore'
import CloseButton from './CloseButton'
import './overlay.css'
import './about.css'

/** ABOUT —— 从挂绳上垂下的个人信息工牌 */
export default function AboutCard() {
  /*
   * 姓名 / 届别 / 专业 / 求职方向 / 到岗状态 / 邮箱 / 微信 都读 editorStore，
   * 而不是直接读 content.ts 的常量 —— 这样在 ?edit=1 的工作台里
   * 改一个字，工牌当场就变，不用重启也不用重新构建。
   * store 的初值仍然来自 src/content/profile.json。
   */
  const p = useProfile()
  const fields = [
    { k: 'NAME / 姓名', v: p.姓名 },
    { k: 'CLASS / 届别', v: p.届别 },
    { k: 'MAJOR / 专业', v: p.专业 },
    { k: 'TARGET / 求职方向', v: p.求职方向 },
    { k: 'STATUS / 到岗状态', v: p.到岗状态 },
    { k: 'CERT / 证书', v: 'CET-6 · 网络安全员' },
  ]
  return (
    <div className="ov">
      <div className="idc">
        <div className="idc__lanyard" aria-hidden>
          <span className="idc__strap" />
          <svg className="idc__clip" viewBox="0 0 60 116" fill="none" aria-hidden>
            <path
              d="M18 4h24a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V10a6 6 0 0 1 6-6Z"
              stroke="#25262A"
              strokeWidth="4"
            />
            <path
              d="M30 30v34m0 0a19 19 0 1 0 0 38 19 19 0 0 0 0-38Z"
              stroke="#25262A"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <circle cx="30" cy="45" r="4.4" fill="#25262A" />
          </svg>
        </div>

        <article className="idc__card">
          <CloseButton />
          <div className="idc__frame">
            <div className="idc__head">
              <span className="idc__no">
                IDENTIFICATION CARD
                <br />
                {ABOUT.cardNo}
              </span>
            </div>

            <div className="idc__body">
              <div className="idc__photo">
                <img className="idc__avatar" src="/avatar.png" alt="DHL 证件照" />
              </div>

              <div className="idc__main">
                <header className="idc__titleRow">
                  <h2 className="idc__title">
                    {ABOUT.title.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </h2>
                </header>
                <span className="idc__titleCn">{ABOUT.titleCn}</span>
                <p className="idc__sub">{ABOUT.sub}</p>
                <span className="idc__rule" />

                <dl className="idc__fields">
                  {fields.map((f) => (
                    <div key={f.k} className="idc__field">
                      <dt>{f.k}</dt>
                      <dd>{f.v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            {/* 淡蓝色钢印 */}
            <div className="idc__stamp" aria-hidden>
              <svg viewBox="0 0 220 220">
                <defs>
                  <path id="stampArc" d="M110,110 m-84,0 a84,84 0 1,1 168,0 a84,84 0 1,1 -168,0" />
                </defs>
                <circle cx="110" cy="110" r="96" fill="none" stroke="currentColor" strokeWidth="1.4" />
                <circle
                  cx="110"
                  cy="110"
                  r="84"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1"
                  strokeDasharray="3 5"
                />
                <text className="idc__stampRing">
                  <textPath href="#stampArc" startOffset="50%" textAnchor="middle">
                    {ABOUT.stampRing}
                  </textPath>
                </text>
              </svg>
              <span className="idc__stampWord">{ABOUT.stampTop}</span>
              <span className="idc__stampMid">{ABOUT.stampMid}</span>
            </div>
          </div>

          <div className="idc__lower">
            <svg className="idc__barcode" viewBox="0 0 240 44" aria-hidden>
              {BARS.map((w, i) => (
                <rect key={i} x={BAR_X[i]} y="0" width={w} height="44" fill="#1a1c20" />
              ))}
            </svg>
            <div className="idc__contact">
              <span className="idc__ck">EMAIL</span>
              <span className="idc__cv">{p.邮箱}</span>
            </div>
            <div className="idc__contact idc__contact--mid">
              <span className="idc__ck">WECHAT</span>
              <span className="idc__cv">{p.微信号}</span>
            </div>
            <div className="idc__tag" aria-hidden>
              <span className="idc__tagTop">{p.姓名}</span>
              <span className="idc__tagBody">2027</span>
            </div>
          </div>

          <footer className="idc__foot">
            <span>{ABOUT.footL}</span>
            <span>{ABOUT.footR}</span>
          </footer>
        </article>
      </div>
    </div>
  )
}

/* 条形码：固定序列，避免每次渲染跳动 */
const BARS = [
  3, 1, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 2, 1, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3, 2, 1, 4, 2,
  1, 3, 1, 2, 4, 1, 2,
]
const BAR_X = BARS.reduce<number[]>((acc, _w, i) => {
  acc.push(i === 0 ? 0 : acc[i - 1] + BARS[i - 1] + 2)
  return acc
}, [])
