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

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  exportFiles,
  useEditMode,
  useEditorStore,
  useHiddenMaterials,
  useProfile,
  useProps,
  useSelection,
  useTab,
  useVersions,
  type PartKey,
  type Profile,
  type PropKind,
  type Sticker,
  type StudioTab,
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

/** 整套剪贴这一栏（和你审核过的那批一一对应，12 张） */
const KIT_MATERIALS: { url: string; label: string }[] = [
  { url: '/assets/obj2/cp-cassette.webp', label: '磁带' },
  { url: '/assets/obj2/cp-stars.webp', label: '星星' },
  { url: '/assets/obj2/cp-phone.webp', label: '电话' },
  { url: '/assets/obj2/cp-flower.webp', label: '花束' },
  { url: '/assets/obj2/cp-sign.webp', label: '路标' },
  { url: '/assets/obj2/cp-envelope.webp', label: '信封' },
  { url: '/assets/obj2/cp-film.webp', label: '胶片' },
  { url: '/assets/obj2/cp-parcel.webp', label: '包裹' },
  { url: '/assets/obj2/cp-darling.webp', label: 'DARLING' },
  { url: '/assets/obj2/cp-oldsoul.webp', label: '文字卡' },
  { url: '/assets/obj2/cp-love.webp', label: 'love' },
  { url: '/assets/obj2/cp-stamps.webp', label: '邮票' },
]

/** 素材库里的「新贴纸」——之前做的一批，名字不带「（原）」 */
const NEW_MATERIALS: { url: string; label: string }[] = [
  { url: '/assets/obj2/nz-polaroids.webp', label: '拍立得三卡' },
  { url: '/assets/obj2/nz-slogan.webp', label: '标语' },
  { url: '/assets/obj2/nz-heart.webp', label: '爱心' },
  { url: '/assets/obj2/nz-cat.webp', label: '小猫' },
  { url: '/assets/obj2/nz-flower.webp', label: '小花' },
  { url: '/assets/obj2/nz-poster.webp', label: '海报' },
]

/** 四件 3D 实体的中文名，用于「实体微调」列表 */
const PROP_LABEL: Record<PropKind, string> = {
  polaroidTop: '上方拍立得 · 海边',
  polaroidLeft: '左下拍立得 · 咖啡',
  polaroidRight: '右下拍立得 · 花束',
  poster: '左侧海报',
}
const PROP_KEYS: PropKind[] = ['polaroidTop', 'polaroidLeft', 'polaroidRight', 'poster']

/** 素材库里的「原贴纸」——清单后面标「（原）」 */
const OLD_MATERIALS: { url: string; label: string }[] = STICKER_SOURCES.map((s) => ({
  url: `/assets/obj2/${s}.webp`,
  label: `${s}（原）`,
}))

/**
 * 素材库网格。
 *
 * 四栏（整套剪贴 / 新贴纸 / 原贴纸 / 我的素材）原来各写一遍一模一样的
 * button，加了删除角标后必须一起改，所以收成一个组件：多一栏只需多传一组数据。
 *
 * 删除角标 × 放在**按钮外面**的包裹层里 —— button 里不能嵌 button，
 * 否则点删除会连带触发「选中这张素材去贴」。
 */
function MaterialGrid({
  items,
  pendingUrl,
  onPick,
  onDelete,
  delTitle,
}: {
  items: { url: string; label: string }[]
  pendingUrl?: string
  onPick: (m: { url: string; label: string }) => void
  onDelete?: (m: { url: string; label: string }) => void
  delTitle?: string
}) {
  if (items.length === 0) return null
  return (
    <div className="studio__libGrid">
      {items.map((m) => (
        <div key={m.url} className="studio__matWrap">
          <button
            type="button"
            className="studio__mat"
            data-on={pendingUrl === m.url ? '' : undefined}
            onClick={() => onPick(m)}
            title={`贴上「${m.label}」`}
          >
            <span className="studio__matImg">
              <img src={m.url} alt="" />
            </span>
            <span className="studio__matLabel">{m.label}</span>
          </button>
          {onDelete && (
            <button
              type="button"
              className="studio__matDel"
              title={delTitle ?? '从素材库删掉'}
              aria-label={`删除素材「${m.label}」`}
              onClick={() => onDelete(m)}
            >
              ×
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

function download(name: string, text: string) {
  const blob = new Blob([text], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
}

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
  const applyStickerKit = useEditorStore((s) => s.applyStickerKit)
  const patchProp = useEditorStore((s) => s.patchProp)
  const reset = useEditorStore((s) => s.reset)
  const hasDraft = useEditorStore((s) => s.hasDraft)
  const props = useProps()
  const resetTheme = useEditorStore((s) => s.resetTheme)
  const saveVersion = useEditorStore((s) => s.saveVersion)
  const loadVersion = useEditorStore((s) => s.loadVersion)
  const deleteVersion = useEditorStore((s) => s.deleteVersion)
  const versions = useVersions()
  const tab = useTab()
  const setTab = useEditorStore((s) => s.setTab)
  const hiddenMaterials = useHiddenMaterials()
  const hideMaterial = useEditorStore((s) => s.hideMaterial)
  const restoreMaterials = useEditorStore((s) => s.restoreMaterials)

  // 面板收起只是「暂时让开视线」，面板太宽会挡住右侧两联柜
  const [min, setMin] = useState(false)
  const [versionName, setVersionName] = useState('')
  /** 面板滚动容器：选中贴纸时滚回顶部，让滑杆立刻可见 */
  const bodyRef = useRef<HTMLDivElement>(null)
  const profile = useProfile()

  /*
   * 上传抠图。
   *
   * 接口只存在于 dev server（scripts/studio-upload-plugin.ts），
   * 生产构建里 import.meta.env.DEV 为 false，连请求都不会发。
   */
  const uploadable = import.meta.env.DEV
  const [uploads, setUploads] = useState<{ url: string; label: string }[]>([])
  const [uploading, setUploading] = useState<string | null>(null)
  /**
   * 上传模式：
   *   cut   —— 自动抠掉纯色背景（默认）
   *   whole —— 整张直接用，不抠也不裁
   */
  const [uploadMode, setUploadMode] = useState<'cut' | 'whole'>('cut')

  useEffect(() => {
    if (!uploadable) return
    let alive = true
    fetch('/__studio/uploads')
      .then((r) => (r.ok ? r.json() : { uploads: [] }))
      .then((d: { uploads?: { url: string; label: string }[] }) => {
        if (alive) setUploads(d.uploads ?? [])
      })
      .catch(() => {
        /* 接口不在就当没有上传过，不打扰用户 */
      })
    return () => {
      alive = false
    }
  }, [uploadable])

  const uploadOne = async (file: File) => {
    const whole = uploadMode === 'whole'
    setUploading(whole ? '正在导入…' : '正在抠图…')
    try {
      const data = await new Promise<string>((resolve, reject) => {
        const fr = new FileReader()
        fr.onload = () => resolve(String(fr.result))
        fr.onerror = () => reject(new Error('这个文件读不出来'))
        fr.readAsDataURL(file)
      })
      setUploading(whole ? '导入 + 重打图集（约 5–20 秒）…' : '抠图 + 重打图集（约 5–20 秒）…')
      const res = await fetch('/__studio/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: file.name, data, mode: uploadMode }),
      })
      const out = (await res.json()) as { ok?: boolean; label?: string; error?: string }
      if (!res.ok || !out.ok) throw new Error(out.error ?? '上传失败')
      setUploading(`已加入「${out.label ?? ''}」，正在刷新…`)
      // 图集变了，整页重载才能拿到新的 UV 表；草稿在 localStorage 里不会丢
      window.setTimeout(() => location.reload(), 900)
    } catch (e) {
      setUploading(null)
      alert(e instanceof Error ? e.message : '上传失败')
    }
  }

  /*
   * 内置素材的「删」＝ 只从素材库隐藏。
   *
   * stk* / cp-* / nz-* 是工程资产：整套预设、图集对账、README 清单都按它们
   * 写死的，真删文件会牵连一片。所以这一层只把 URL 记进隐藏名单，
   * 素材库渲染时过滤掉，随时一键恢复；门上已经贴的那张也照旧生效。
   */
  const hideOne = (m: { url: string; label: string }) => {
    const used = draft.stickers.some((s) => s.url === m.url)
    const tip = used
      ? `把「${m.label}」从素材库隐藏？\n\n门上已经贴的那张会保留，不受影响；随时可以一键恢复全部隐藏素材。`
      : `把「${m.label}」从素材库隐藏？\n\n只影响素材库显示，随时可以一键恢复。`
    if (!window.confirm(tip)) return
    hideMaterial(m.url)
    if (pending?.url === m.url) setPending(null)
  }

  /* 上传素材的「删」＝ 真删：图片文件、清单、图集三处一起清 */
  const deleteUpload = async (m: { url: string; label: string }) => {
    const used = draft.stickers.filter((s) => s.url === m.url)
    const where = used
      .slice(0, 3)
      .map((s) => s.note ?? s.id)
      .join('、')
    const tip = used.length
      ? `「${m.label}」现在贴在门上 ${used.length} 处（${where}${used.length > 3 ? ' 等' : ''}）。\n删掉素材后，这些贴纸会一起移除。\n\n仍要删除？`
      : `删除素材「${m.label}」？\n\n图片文件、素材清单、贴纸图集会一起清理，删完就不能在素材库里再选到它。`
    if (!window.confirm(tip)) return

    setUploading('正在删除 + 重打图集…')
    try {
      const res = await fetch('/__studio/delete-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: m.url }),
      })
      const out = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !out.ok) throw new Error(out.error ?? '删除失败')
      // 图集少了这一张，引用它的贴纸必须一起撤掉，否则会去请求一个 404
      used.forEach((s) => removeSticker(s.id))
      setUploads((prev) => prev.filter((x) => x.url !== m.url))
      if (pending?.url === m.url) setPending(null)
      setUploading('已删除，正在刷新…')
      window.setTimeout(() => location.reload(), 700)
    } catch (e) {
      setUploading(null)
      alert(e instanceof Error ? e.message : '删除失败')
    }
  }

  /** 素材库列表：先滤掉被隐藏的内置素材 */
  const visible = (list: { url: string; label: string }[]) =>
    list.filter((m) => !hiddenMaterials.includes(m.url))
  /** 点一张素材：再点一次取消待放置状态 */
  const pick = (m: { url: string; label: string }) =>
    setPending(pending?.url === m.url ? null : { url: m.url, note: m.label })

  const usingKit = draft.stickers.some((s) => s.id.startsWith('kit-'))

  // 在场景里点了什么，就把面板切到对应的页签。
  // 取消选中（null）时不动页签，免得点空白后跳来跳去。
  useEffect(() => {
    if (!selection) return
    setTab(selection.kind === 'part' ? 'color' : 'sticker')
    /*
     * 选中贴纸 / 实体时把面板滚回顶部。
     * 滑杆是「置顶」的，但面板可能正停在贴纸列表底部 —— 不滚回去的话
     * 点了半天看不到滑杆，等于置顶白做。
     */
    if (selection.kind === 'sticker' || selection.kind === 'prop') {
      bodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }, [selection, setTab])

  const selectedSticker = useMemo(
    () => (selection?.kind === 'sticker' ? draft.stickers.find((s) => s.id === selection.id) : null),
    [selection, draft.stickers],
  )

  // 顶部状态条：清楚显示「正在编辑什么」，并提供一键取消选中
  const selectionLabel = (() => {
    if (!selection) return null
    if (selection.kind === 'part') return `柜体部件 · ${PART_LABEL[selection.key]}`
    if (selection.kind === 'sticker') {
      const s = draft.stickers.find((x) => x.id === selection.id)
      return `贴纸 · ${s?.note ?? s?.id ?? selection.id}`
    }
    return `实体 · ${PROP_LABEL[selection.key]}`
  })()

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
          ] as [StudioTab, string][]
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

      {selectionLabel && (
        <div className="studio__editing">
          <span>
            正在编辑：<b>{selectionLabel}</b>
          </span>
          <button type="button" onClick={() => select(null)}>
            取消选中
          </button>
        </div>
      )}

      <div className="studio__body" ref={bodyRef}>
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

            <div className="studio__themeBar">
              <button type="button" className="studio__btn studio__btn--ghost" onClick={resetTheme}>
                恢复「{THEMES[draft.themeId]?.label ?? '当前主题'}」默认配色
              </button>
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
              从素材库点一张，再点柜门想贴的位置。贴上后直接用手拖位置，
              大小和角度用上面的滑杆调。
            </p>

            {/* 选中贴纸的微调置顶：不用滚到列表底下 */}
            {selectedSticker && (
              <div className="studio__detail studio__detail--top">
                <b className="studio__detailTitle">{selectedSticker.note ?? selectedSticker.id}</b>
                <p className="studio__hint studio__hint--tight">
                  位置直接用手拖这张贴纸；这里只调大小和角度。
                </p>

                {(
                  /* 位置不设滑杆：拖拽比滑杆快得多，留着只会占地方。
                     「大小」就是原来的宽度 —— 贴片高度按素材比例一起变，等比缩放。 */
                  [
                    ['width', '大小', 0.04, 0.7, 0.005],
                    ['rot', '旋转角度', -30, 30, 1],
                  ] as [keyof Sticker, string, number, number, number][]
                ).map(([key, label, min, max, step]) => (
                  <label key={key} className="studio__range">
                    <span>
                      {label}
                      <em>
                        {key === 'rot'
                          ? `${Math.round(Number(selectedSticker[key] ?? 0))}°`
                          : `${Math.round(Number(selectedSticker[key] ?? 0) * 100)}%`}
                      </em>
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
                    value={[...KIT_MATERIALS, ...NEW_MATERIALS, ...OLD_MATERIALS, ...uploads].find((m) => m.url === selectedSticker.url)?.url ?? ''}
                    onChange={(e) =>
                      patchSticker(selectedSticker.id, { url: e.target.value })
                    }
                  >
                    <option value="">（自定义素材）</option>
                    {uploads.length > 0 && (
                      <optgroup label="我的素材">
                        {uploads.map((m) => (
                          <option key={m.url} value={m.url}>
                            {m.label}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    <optgroup label="整套剪贴">
                      {KIT_MATERIALS.map((m) => (
                        <option key={m.url} value={m.url}>
                          {m.label}
                        </option>
                      ))}
                    </optgroup>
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

                {/* 所有贴纸都能删（含原版）。删掉原版也不怕：点上面「切回原版」就回来了 */}
                <button
                  type="button"
                  className="studio__del"
                  onClick={() => removeSticker(selectedSticker.id)}
                >
                  删除这张
                </button>
              </div>
            )}

            {/* 整套一键替换：把审核通过的这套剪贴整组换上门，再点切回原版 */}
            <div className="studio__kit">
              <button
                type="button"
                className="studio__btn"
                data-on={usingKit ? '' : undefined}
                onClick={applyStickerKit}
              >
                {usingKit ? '切回原版贴纸' : '一键换成整套剪贴'}
              </button>
              <span className="studio__kitNote">
                {usingKit ? '当前是整套剪贴，点上面切回文件里的原版' : '整组替换门内侧装饰，位置都排好了，换完仍可单张微调'}
              </span>
            </div>

            {/* 素材库：整套剪贴 + 新贴纸 + 原贴纸（标「原」） */}
            <div className="studio__lib">
              <div className="studio__libTitle">整套剪贴（审核通过·12 张）</div>
              <MaterialGrid
                items={visible(KIT_MATERIALS)}
                pendingUrl={pending?.url}
                onPick={pick}
                onDelete={hideOne}
                delTitle="从素材库隐藏这张（不动文件）"
              />
              <div className="studio__libTitle">新贴纸</div>
              <MaterialGrid
                items={visible(NEW_MATERIALS)}
                pendingUrl={pending?.url}
                onPick={pick}
                onDelete={hideOne}
                delTitle="从素材库隐藏这张（不动文件）"
              />
              <div className="studio__libTitle studio__libTitle--old">原贴纸（原）</div>
              <MaterialGrid
                items={visible(OLD_MATERIALS)}
                pendingUrl={pending?.url}
                onPick={pick}
                onDelete={hideOne}
                delTitle="从素材库隐藏这张（不动文件）"
              />
              {hiddenMaterials.length > 0 && (
                <button type="button" className="studio__restore" onClick={restoreMaterials}>
                  已隐藏 {hiddenMaterials.length} 张素材 · 点这里全部恢复
                </button>
              )}
              {/* 我的素材：上传即抠图入库 —— 图会写进 public/assets/obj2 并重打图集，
                  所以它跟着工程走、能反复用，不是只活在这一会儿的草稿 */}
              <div className="studio__upload">
                <div className="studio__libTitle">我的素材 · 上传即入素材库</div>
                {uploadable ? (
                  <>
                    <div className="studio__modes">
                      <button
                        type="button"
                        data-on={uploadMode === 'cut' ? '' : undefined}
                        onClick={() => setUploadMode('cut')}
                      >
                        自动去背景
                      </button>
                      <button
                        type="button"
                        data-on={uploadMode === 'whole' ? '' : undefined}
                        onClick={() => setUploadMode('whole')}
                      >
                        整张直接用
                      </button>
                    </div>
                    <p className="studio__hint studio__hint--tight">
                      {uploadMode === 'cut'
                        ? '纯色底的图会自动抠成透明贴纸；自己抠好的透明 PNG 直接沿用。两种情况都会描一圈白边。'
                        : '原图一字不动、只缩到合适尺寸。适合本身就是一整张贴纸 / 插画的图，或背景太杂抠不干净的图。'}
                    </p>
                    <label className="studio__drop" data-busy={uploading ? '' : undefined}>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        disabled={!!uploading}
                        onChange={(e) => {
                          const f = e.target.files?.[0]
                          // 清空 value：同一张图改完再传也能触发 change
                          e.target.value = ''
                          if (f) void uploadOne(f)
                        }}
                      />
                      <span>{uploading ?? '＋ 选一张图片导入'}</span>
                    </label>
                  </>
                ) : (
                  <p className="studio__note">上传功能只在本地开发服务器里可用。</p>
                )}
                <MaterialGrid
                  items={uploads}
                  pendingUrl={pending?.url}
                  onPick={pick}
                  onDelete={deleteUpload}
                  delTitle="删除这张素材（文件、清单、图集一起清）"
                />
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
                    {/* 原版贴纸同样可删：它只是门上的装饰层，删了不影响门板实体和四个可点模块 */}
                    <button
                      type="button"
                      className="studio__del studio__del--icon"
                      aria-label={`删除 ${s.note ?? s.id}`}
                      title="删除这张"
                      onClick={() => removeSticker(s.id)}
                    >
                      删
                    </button>
                  </li>
                )
              })}
            </ul>

            {/* 3D 实体微调：三张拍立得 + 海报，点场景里的它们或下面的名字都能选中 */}
            <div className="studio__props">
              <div className="studio__libTitle">实体微调 · 大小 / 角度</div>
              <p className="studio__hint studio__hint--tight">
                门上的三张拍立得和海报是有厚度的实体，位置请直接在场景里拖；这里调大小和角度。
              </p>
              <div className="studio__propList">
                {PROP_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    className="studio__propBtn"
                    data-on={selection?.kind === 'prop' && selection.key === key ? '' : undefined}
                    onClick={() => select({ kind: 'prop', key })}
                  >
                    {PROP_LABEL[key]}
                  </button>
                ))}
              </div>
              {selection?.kind === 'prop' && (
                <div className="studio__detail">
                  <b className="studio__detailTitle">{PROP_LABEL[selection.key]}</b>
                  {(
                    [
                      ['scale', '大小', 0.7, 1.4, 0.01],
                      ['rot', '角度', -20, 20, 0.5],
                    ] as ['scale' | 'rot', string, number, number, number][]
                  ).map(([key, label, lo, hi, step]) => (
                    <label key={key} className="studio__range">
                      <span>
                        {label}
                        <em>{key === 'scale' ? props[selection.key].scale.toFixed(2) : props[selection.key].rot.toFixed(1) + '°'}</em>
                      </span>
                      <input
                        type="range"
                        min={lo}
                        max={hi}
                        step={step}
                        value={props[selection.key][key]}
                        onChange={(e) =>
                          patchProp(selection.key, { [key]: Number(e.target.value) })
                        }
                      />
                    </label>
                  ))}
                </div>
              )}
            </div>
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
              导出后把四个文件覆盖到 <code>locker-folio/src/content/</code>，
              再跑一次构建就是线上内容。props.json 存的是拍立得 / 海报的大小角度。
            </p>

            {/* 版本快照：把配色 + 贴纸 + 实体 + 文案整套存起来，随时切换/恢复 */}
            <div className="studio__versions">
              <div className="studio__libTitle">我的版本（整套存档）</div>
              <p className="studio__hint studio__hint--tight">
                改到满意的样子就存一版，之后可以一键切回来。存在这台浏览器里，不会动线上文件。
              </p>
              <div className="studio__versionNew">
                <input
                  type="text"
                  placeholder="版本名，如「薄荷+原贴纸」"
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                />
                <button
                  type="button"
                  className="studio__btn"
                  onClick={() => {
                    saveVersion(versionName)
                    setVersionName('')
                  }}
                >
                  存为版本
                </button>
              </div>
              {versions.length === 0 ? (
                <p className="studio__note">还没有存档。上面输入名字点「存为版本」。</p>
              ) : (
                <ul className="studio__versionList">
                  {versions.map((v) => (
                    <li key={v.id} className="studio__versionRow">
                      <div className="studio__versionMeta">
                        <b>{v.name}</b>
                        <small>
                          {THEMES[v.draft.themeId]?.label ?? v.draft.themeId} ·{' '}
                          {new Date(v.at).toLocaleString('zh-CN', {
                            month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
                          })}
                        </small>
                      </div>
                      <button type="button" className="studio__btn" onClick={() => loadVersion(v.id)}>
                        恢复
                      </button>
                      <button
                        type="button"
                        className="studio__del studio__del--icon"
                        aria-label={`删除 ${v.name}`}
                        title="删除这个版本"
                        onClick={() => {
                          if (confirm(`删除版本「${v.name}」？`)) deleteVersion(v.id)
                        }}
                      >
                        删
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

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
