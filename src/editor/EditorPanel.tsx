/* ============================================================================
 * 可视化工作台（?edit=1）
 *
 * 定位：**给自己用的编辑后台，不是网站的一部分**。
 * 只有网址带 ?edit=1 才挂载，访客永远看不到这块面板，构建产物里也不出现
 * 任何「编辑模式」的入口。
 *
 * 三个页签对应三类可改的东西：
 *   配色 —— 点场景里的柜体部件，或用色板逐个调
 *   贴纸 —— 点场景里的贴纸，或在列表里选；也可以直接在场景里拖
 *   文案 —— 工牌与联系便签上的字
 * 改完点导出，把三个 JSON 覆盖回 src/content/。没导出 = 线上什么都没变。
 * ========================================================================== */

import { useEffect, useMemo, useState } from 'react'
import {
  exportFiles,
  useEditMode,
  useEditorStore,
  useProfile,
  useSelection,
  type PartKey,
  type Profile,
  type Sticker,
} from './editorStore'
import { THEMES } from '../scene/themes'
import './editor.css'

const PART_LABEL: Record<PartKey, string> = {
  door: '门面',
  doorInner: '门内侧',
  frame: '柜壳 / 立柱',
  cap: '顶盖',
  plinth: '底座',
  cavity: '柜腔（内壁）',
  cavityBack: '柜腔后壁',
  shelf: '隔板',
  handlePlate: '把手底板',
  handleGrip: '把手嵌条',
  ventBack: '通风槽底衬',
}

const PART_ORDER: PartKey[] = [
  'door',
  'doorInner',
  'frame',
  'cap',
  'plinth',
  'cavity',
  'cavityBack',
  'shelf',
  'handlePlate',
  'handleGrip',
  'ventBack',
]

const PROFILE_FIELDS: { key: keyof Profile; label: string; hint?: string }[] = [
  { key: '姓名', label: '姓名' },
  { key: '英文名', label: '英文名（底部标签）' },
  { key: '届别', label: '届别' },
  { key: '专业', label: '专业' },
  { key: '求职方向', label: '求职方向' },
  { key: '到岗状态', label: '到岗状态', hint: '例如：可即刻到岗' },
  { key: '邮箱', label: '邮箱' },
  { key: '微信号', label: '微信号' },
  { key: '简历文件', label: '简历文件', hint: '放进 public/ 后写 /简历.pdf' },
  { key: 'GitHub', label: 'GitHub 链接' },
]

/** 可选的贴纸素材，来自 public/assets/obj2 */
const STICKER_SOURCES = [
  'stk1',
  'stk2',
  'stk3',
  'stk4',
  'stk5',
  'stk6',
  'stk7',
  'stk8',
  'stk9',
  'stk10',
  'stk11',
]

/** 素材库里的「新贴纸」——这次做的一批，名字不带「（原）」 */
const NEW_MATERIALS: { url: string; label: string }[] = [
  { url: '/assets/obj2/nz-polaroids.webp', label: '拍立得三卡' },
  { url: '/assets/obj2/nz-slogan.webp', label: '标语' },
  { url: '/assets/obj2/nz-heart.webp', label: '爱心' },
  { url: '/assets/obj2/nz-cat.webp', label: '小猫' },
  { url: '/assets/obj2/nz-flower.webp', label: '小花' },
  { url: '/assets/obj2/nz-poster.webp', label: '海报' },
]

/** 素材库里的「原贴纸」——清单后面标「（原）」 */
const OLD_MATERIALS: { url: string; label: string }[] = STICKER_SOURCES.map((s) => ({
  url: `/assets/obj2/${s}.webp`,
  label: `${s}（原）`,
}))

const isFreeSticker = (id: string) => id.startsWith('free-')

function download(name: string, text: string) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

type Tab = 'color' | 'sticker' | 'text' | 'export'

export default function EditorPanel() {
  const editMode = useEditMode()
  const draft = useEditorStore((s) => s.draft)
  const selection = useSelection()
  const select = useEditorStore((s) => s.select)
  const setColor = useEditorStore((s) => s.setColor)
  const usePreset = useEditorStore((s) => s.usePreset)
  const patchSticker = useEditorStore((s) => s.patchSticker)
  const removeSticker = useEditorStore((s) => s.removeSticker)
  const pending = useEditorStore((s) => s.pendingSticker)
  const setPending = useEditorStore((s) => s.setPendingSticker)
  const patchProfile = useEditorStore((s) => s.patchProfile)
  const reset = useEditorStore((s) => s.reset)
  const hasDraft = useEditorStore((s) => s.hasDraft)

  const [tab, setTab] = useState<Tab>('color')
  // 面板收起只是「暂时让开视线」，面板太宽会挡住右侧两联柜
  const [min, setMin] = useState(false)
  const profile = useProfile()

  // 在场景里点了什么，就把面板切到对应的页签
  useEffect(() => {
    if (!selection) return
    setTab(selection.kind === 'part' ? 'color' : 'sticker')
  }, [selection])

  const selectedSticker = useMemo(
    () => (selection?.kind === 'sticker' ? draft.stickers.find((s) => s.id === selection.id) : null),
    [selection, draft.stickers],
  )

  if (!editMode) return null

  return (
    <aside className="studio" data-nodrag data-min={min ? '' : undefined} aria-label="编辑工作台">
      <header className="studio__head">
        <div>
          <b className="studio__title">工作台</b>
          <span className="studio__sub">
            {hasDraft ? '有未导出的改动' : '当前与文件一致'}
          </span>
        </div>
        <button
          type="button"
          className="studio__min"
          onClick={() => setMin((v) => !v)}
          title={min ? '展开工作台' : '收起工作台，先看清整个柜子'}
        >
          {min ? '展开' : '收起'}
        </button>
        <button
          type="button"
          className="studio__exit"
          onClick={() => {
            const u = new URL(location.href)
            u.searchParams.delete('edit')
            location.href = u.toString()
          }}
          title="退出编辑模式（草稿会保留在这台浏览器里）"
        >
          退出
        </button>
      </header>

      <nav className="studio__tabs" role="tablist">
        {(
          [
            ['color', '配色'],
            ['sticker', '贴纸'],
            ['text', '文案'],
            ['export', '导出'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            className="studio__tab"
            data-on={tab === id ? '' : undefined}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </nav>

      <div className="studio__body">
        {tab === 'color' && (
          <>
            <p className="studio__hint">点场景里的柜体部件，或直接用下面的色板。</p>

            <div className="studio__presets">
              {Object.values(THEMES).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className="studio__preset"
                  data-on={draft.themeId === t.id ? '' : undefined}
                  onClick={() => usePreset(t.id)}
                >
                  <span
                    className="studio__swatch studio__swatch--lg"
                    style={{ background: t.palette.door, borderColor: t.palette.frame }}
                  />
                  {t.label}
                </button>
              ))}
            </div>

            <ul className="studio__list">
              {PART_ORDER.map((key) => {
                const on = selection?.kind === 'part' && selection.key === key
                return (
                  <li key={key} className="studio__row" data-on={on ? '' : undefined}>
                    <button
                      type="button"
                      className="studio__rowMain"
                      onClick={() => select({ kind: 'part', key })}
                    >
                      <span
                        className="studio__swatch"
                        style={{ background: draft.palette[key] }}
                      />
                      <span className="studio__name">{PART_LABEL[key]}</span>
                      <code className="studio__hex">{draft.palette[key]}</code>
                    </button>
                    <input
                      type="color"
                      className="studio__color"
                      value={draft.palette[key]}
                      aria-label={`${PART_LABEL[key]} 的颜色`}
                      onChange={(e) => setColor(key, e.target.value)}
                    />
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {tab === 'sticker' && (
          <>
            <p className="studio__hint">
              从素材库点一张，再点柜门想贴的位置；贴上后可直接拖动、用下面的滑杆微调。
            </p>

            {/* 素材库：新贴纸 + 原贴纸（标「原」） */}
            <div className="studio__lib">
              <div className="studio__libTitle">新贴纸</div>
              <div className="studio__libGrid">
                {NEW_MATERIALS.map((m) => (
                  <button
                    key={m.url}
                    type="button"
                    className="studio__mat"
                    data-on={pending?.url === m.url ? '' : undefined}
                    onClick={() =>
                      setPending(pending?.url === m.url ? null : { url: m.url, note: m.label })
                    }
                    title={`贴上「${m.label}」`}
                  >
                    <span className="studio__matImg">
                      <img src={m.url} alt="" />
                    </span>
                    <span className="studio__matLabel">{m.label}</span>
                  </button>
                ))}
              </div>
              <div className="studio__libTitle studio__libTitle--old">原贴纸（原）</div>
              <div className="studio__libGrid">
                {OLD_MATERIALS.map((m) => (
                  <button
                    key={m.url}
                    type="button"
                    className="studio__mat"
                    data-on={pending?.url === m.url ? '' : undefined}
                    onClick={() =>
                      setPending(pending?.url === m.url ? null : { url: m.url, note: m.label })
                    }
                    title={`贴上「${m.label}」`}
                  >
                    <span className="studio__matImg">
                      <img src={m.url} alt="" />
                    </span>
                    <span className="studio__matLabel">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {pending && (
              <div className="studio__pending">
                <span>已选「{pending.note}」— 点柜门放置</span>
                <button type="button" onClick={() => setPending(null)}>
                  取消
                </button>
              </div>
            )}

            {selectedSticker && (
              <div className="studio__detail">
                <b className="studio__detailTitle">{selectedSticker.note ?? selectedSticker.id}</b>

                {(
                  [
                    ['left', '左右位置', 0, 1, 0.005],
                    ['top', '上下位置', 0, 1, 0.005],
                    ['width', '宽度', 0.05, 0.5, 0.005],
                    ['rot', '旋转角度', -15, 15, 1],
                  ] as [keyof Sticker, string, number, number, number][]
                ).map(([key, label, min, max, step]) => (
                  <label key={key} className="studio__range">
                    <span>
                      {label}
                      <em>{Number(selectedSticker[key] ?? 0).toFixed(key === 'rot' ? 0 : 3)}</em>
                    </span>
                    <input
                      type="range"
                      min={min}
                      max={max}
                      step={step}
                      value={Number(selectedSticker[key] ?? 0)}
                      onChange={(e) =>
                        patchSticker(selectedSticker.id, {
                          [key]: Number(e.target.value),
                        } as Partial<Sticker>)
                      }
                    />
                  </label>
                ))}

                <label className="studio__select">
                  <span>换成哪张贴纸</span>
                  <select
                    value={[...NEW_MATERIALS, ...OLD_MATERIALS].find((m) => m.url === selectedSticker.url)?.url ?? ''}
                    onChange={(e) =>
                      patchSticker(selectedSticker.id, { url: e.target.value })
                    }
                  >
                    <option value="">（自定义素材）</option>
                    <optgroup label="新贴纸">
                      {NEW_MATERIALS.map((m) => (
                        <option key={m.url} value={m.url}>
                          {m.label}
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="原贴纸">
                      {OLD_MATERIALS.map((m) => (
                        <option key={m.url} value={m.url}>
                          {m.label}
                        </option>
                      ))}
                    </optgroup>
                  </select>
                </label>

                {isFreeSticker(selectedSticker.id) && (
                  <button
                    type="button"
                    className="studio__del"
                    onClick={() => removeSticker(selectedSticker.id)}
                  >
                    删除这张
                  </button>
                )}
              </div>
            )}

            <ul className="studio__list">
              {draft.stickers.map((s) => {
                const on = selection?.kind === 'sticker' && selection.id === s.id
                const visible = s.on !== false
                return (
                  <li key={s.id} className="studio__row" data-on={on ? '' : undefined}>
                    <button
                      type="button"
                      className="studio__rowMain"
                      onClick={() => select({ kind: 'sticker', id: s.id })}
                    >
                      <span className="studio__dot" data-off={visible ? undefined : ''} />
                      <span className="studio__name">{s.note ?? s.id}</span>
                    </button>
                    <button
                      type="button"
                      className="studio__toggle"
                      data-on={visible ? '' : undefined}
                      aria-label={visible ? '隐藏这张' : '显示这张'}
                      onClick={() => patchSticker(s.id, { on: !visible })}
                    >
                      {visible ? '显示中' : '已隐藏'}
                    </button>
                    {isFreeSticker(s.id) && (
                      <button
                        type="button"
                        className="studio__del studio__del--icon"
                        aria-label={`删除 ${s.note ?? s.id}`}
                        title="删除这张"
                        onClick={() => removeSticker(s.id)}
                      >
                        删
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          </>
        )}

        {tab === 'text' && (
          <>
            <p className="studio__hint">
              改完立刻生效：工牌、联系便签、首屏到岗状态三处共用同一份数据。
            </p>
            <div className="studio__form">
              {PROFILE_FIELDS.map((f) => (
                <label key={f.key} className="studio__field">
                  <span>
                    {f.label}
                    {f.hint && <em>{f.hint}</em>}
                  </span>
                  <input
                    type="text"
                    value={profile[f.key] ?? ''}
                    onChange={(e) => patchProfile({ [f.key]: e.target.value } as Partial<Profile>)}
                  />
                </label>
              ))}
            </div>
          </>
        )}

        {tab === 'export' && (
          <>
            <p className="studio__hint">
              导出后把三个文件覆盖到 <code>locker-folio/src/content/</code>，
              再跑一次构建就是线上内容。
            </p>
            <div className="studio__exports">
              {exportFiles().map((f) => (
                <button
                  key={f.name}
                  type="button"
                  className="studio__btn"
                  onClick={() => download(f.name, f.text)}
                >
                  下载 {f.name}
                </button>
              ))}
            </div>
            <button
              type="button"
              className="studio__btn studio__btn--ghost"
              onClick={() => {
                if (confirm('丢弃这台浏览器里的所有草稿，回到文件里的状态？')) reset()
              }}
            >
              放弃草稿，恢复文件状态
            </button>
            <p className="studio__note">
              草稿只存在这台浏览器（localStorage）。换设备、清缓存就没了 ——
              所以改满意了要尽快导出。
            </p>
          </>
        )}
      </div>
    </aside>
  )
}
