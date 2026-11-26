/* ============================================================================
 * 可视化工作台的状态
 *
 * ── 这是什么 ──────────────────────────────────────────────
 * 给站点主人自己用的「编辑模式」：网址后面加 ?edit=1 打开。
 * 打开后右侧出现一个面板，可以
 *   · 点场景里的柜体部件直接改颜色
 *   · 点贴纸选中、拖动、改参数、隐藏
 *   · 直接改文字（工牌字段、联系便签）
 * 改完点「导出」，把三个 JSON 覆盖回 src/content/。
 *
 * ── 为什么访客看不到 ────────────────────────────────────────
 * 编辑模式只在带 ?edit=1 时挂载（见 App.tsx），且所有改动优先写
 * localStorage 草稿，不会改动构建产物里的任何东西。
 * 也就是说：**没导出 = 线上什么都没变**，这是有意的。
 *
 * ── 数据流 ────────────────────────────────────────────────
 * content.json（构建时） → 本 store 的初始 draft → 面板与 3D 场景读它
 * 面板改 draft → LockerModel / DecalField / AboutCard 立刻重渲染
 * 导出 → 生成与 src/content/*.json 同结构的文本，用户覆盖原文件
 * ========================================================================== */

import { create } from 'zustand'
import profileJson from '../content/profile.json'
import stickerJson from '../content/stickers.json'
import themeJson from '../content/theme.json'
import { DEFAULT_THEME, THEMES, type Palette } from '../scene/themes'

export type Profile = {
  姓名: string
  英文名: string
  届别: string
  专业: string
  求职方向: string
  到岗状态: string
  邮箱: string
  微信号: string
  简历文件: string
  GitHub: string
}

export type Sticker = {
  id: string
  note?: string
  url: string
  left: number
  top: number
  width: number
  rot?: number
  on?: boolean
}

export type PartKey = keyof Palette

/** 面板里「当前选中的东西」 */
export type Selection =
  | null
  | { kind: 'part'; key: PartKey }
  | { kind: 'sticker'; id: string }

type Draft = {
  themeId: string
  palette: Palette
  stickers: Sticker[]
  profile: Profile
}

/** 只有带 ?edit=1 才算编辑模式；构建期（没有 window）永远是 false */
export const EDIT_MODE =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('edit')

const STORAGE_KEY = 'locker-studio-v1'

const PROFILE_KEYS: (keyof Profile)[] = [
  '姓名',
  '英文名',
  '届别',
  '专业',
  '求职方向',
  '到岗状态',
  '邮箱',
  '微信号',
  '简历文件',
  'GitHub',
]

/** 网址参数 ?theme= 优先，其次 theme.json，最后默认 */
function presetIdFromConfig(): string {
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('theme')
    if (q && THEMES[q]) return q
  }
  const cfg = (themeJson as { preset?: string }).preset
  return cfg && THEMES[cfg] ? cfg : DEFAULT_THEME
}

/**
 * 把 preset 与 override 合并成一套实际配色。
 *
 * override 只存「用户手调过的那些键」，这样 theme.json 里能一眼看出
 * 是整套换了预设，还是只改了两三个部件。
 */
function resolvePalette(themeId: string, override: Partial<Palette> | undefined): Palette {
  const base = THEMES[themeId]?.palette ?? THEMES[DEFAULT_THEME].palette
  return { ...base, ...(override ?? {}) }
}

function clone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T
}

/** 出厂状态：完全按仓库里的 JSON */
function factoryDraft(): Draft {
  const themeId = presetIdFromConfig()
  const override = (themeJson as { override?: Partial<Palette> }).override
  return {
    themeId,
    palette: resolvePalette(themeId, override),
    stickers: clone((stickerJson as { stickers: Sticker[] }).stickers),
    profile: clone(profileJson as unknown as Profile),
  }
}

/** 读 localStorage 草稿；读不出来就退回出厂状态 */
function initialDraft(): Draft {
  const base = factoryDraft()
  if (!EDIT_MODE) return base
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base
    const saved = JSON.parse(raw) as Partial<Draft>
    return {
      themeId: saved.themeId && THEMES[saved.themeId] ? saved.themeId : base.themeId,
      palette: saved.palette ? { ...base.palette, ...saved.palette } : base.palette,
      stickers: Array.isArray(saved.stickers) ? saved.stickers : base.stickers,
      profile: saved.profile ? { ...base.profile, ...saved.profile } : base.profile,
    }
  } catch {
    return base
  }
}

function persist(draft: Draft) {
  if (!EDIT_MODE) return
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft))
  } catch {
    // 隐私模式下写不进去，不影响本次编辑
  }
}

type EditorStore = {
  editMode: boolean
  draft: Draft
  selection: Selection
  /** 打开时草稿区是否有东西（用来提示「有未导出的改动」） */
  hasDraft: boolean
  /**
   * 上一次「选中贴纸」的时刻（performance.now）。
   *
   * 为什么需要它：点一张贴纸时，pointerup 会先触发贴纸的 tap，
   * 紧跟着同一次点击的 click 又打到它背后的门板 —— 两个事件是独立的，
   * R3F 的 stopPropagation 拦不住 click。没有这道时间闸，选中的贴纸
   * 会被门板立刻覆盖掉，表现为「贴纸点不动」。
   */
  stickerTapAt: number
  /**
   * 素材库里点了一张、正等着贴到柜门上的那张素材。
   * 这是「操作中的临时态」，不进 draft、不导出、不写 localStorage ——
   * 刷新页面就消失，符合「没放下的草稿不算数」。
   */
  pendingSticker: { url: string; note: string } | null

  select: (s: Selection) => void
  setPendingSticker: (p: { url: string; note: string } | null) => void
  setColor: (key: PartKey, hex: string) => void
  usePreset: (id: string) => void
  patchSticker: (id: string, patch: Partial<Sticker>) => void
  moveSticker: (id: string, left: number, top: number) => void
  /** 从素材库贴一张新的到门上；返回新 id，调用方顺便选中它 */
  addSticker: (url: string, note: string) => string
  removeSticker: (id: string) => void
  patchProfile: (patch: Partial<Profile>) => void
  reset: () => void
}

/**
 * 素材库里「贴上来时默认多大」。门板宽 0.924 / 高 2.698，是很窄高的一条，
 * width 是占门宽的比例；高度由贴图宽高比自动算（见 DecalField 的 layout）。
 * 数字按素材在门上看着舒服来定，贴上后都能用滑杆再调。
 */
export const NEW_STICKER_DEFAULT_WIDTH: Record<string, number> = {
  'nz-polaroids.webp': 0.34,
  'nz-slogan.webp': 0.28,
  'nz-heart.webp': 0.16,
  'nz-cat.webp': 0.16,
  'nz-flower.webp': 0.16,
  'nz-poster.webp': 0.22,
}

export const useEditorStore = create<EditorStore>((set) => ({
  editMode: EDIT_MODE,
  draft: initialDraft(),
  selection: null,
  hasDraft: EDIT_MODE && typeof localStorage !== 'undefined' && !!localStorage.getItem(STORAGE_KEY),
  stickerTapAt: 0,
  pendingSticker: null,

  setPendingSticker: (p) => set({ pendingSticker: p }),

  select: (s) =>
    set((st) => ({
      selection: s,
      // 选中贴纸时记下时刻，让随后那一下门板 click 知道「这一击已经有人接了」
      stickerTapAt: s?.kind === 'sticker' ? performance.now() : st.stickerTapAt,
    })),

  setColor: (key, hex) =>
    set((st) => {
      const draft = { ...st.draft, palette: { ...st.draft.palette, [key]: hex } }
      persist(draft)
      return { draft, hasDraft: true, selection: { kind: 'part', key } }
    }),

  usePreset: (id) =>
    set((st) => {
      if (!THEMES[id]) return st
      const draft = {
        ...st.draft,
        themeId: id,
        // 换预设时丢掉手调过的那几个键，否则「换了没反应」
        palette: { ...THEMES[id].palette },
      }
      persist(draft)
      return { draft, hasDraft: true }
    }),

  patchSticker: (id, patch) =>
    set((st) => {
      const draft = {
        ...st.draft,
        stickers: st.draft.stickers.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }
      persist(draft)
      return { draft, hasDraft: true }
    }),

  moveSticker: (id, left, top) =>
    set((st) => {
      const draft = {
        ...st.draft,
        stickers: st.draft.stickers.map((s) =>
          s.id === id ? { ...s, left: round3(left), top: round3(top) } : s,
        ),
      }
      persist(draft)
      /*
       * 拖完也要重新打一次时间戳。
       *
       * 拖拽可能持续一两秒，按下时打的那个戳早就过期了；
       * 而 pointerup 之后紧跟的那下 click 依然会打到门板上 ——
       * 不在这里刷新，松手的一瞬间选中的贴纸就被门板顶掉了。
       */
      return { draft, hasDraft: true, selection: { kind: 'sticker', id }, stickerTapAt: performance.now() }
    }),

  addSticker: (url, note) => {
    // id 要稳定且不和已有的撞：用时间戳 + 计数，够编辑期用
    const id = `free-${Date.now().toString(36)}-${Math.floor(Math.random() * 1e4).toString(36)}`
    const fileName = url.split('/').pop() ?? ''
    const width = NEW_STICKER_DEFAULT_WIDTH[fileName] ?? 0.2
    set((st) => {
      const entry: Sticker = {
        id,
        note,
        url,
        // 先落在门板中段偏上，用户点柜门放置时会立刻被覆盖成点击位置
        left: 0.38,
        top: 0.42,
        width,
        rot: 0,
        on: true,
      }
      const draft = { ...st.draft, stickers: [...st.draft.stickers, entry] }
      persist(draft)
      return {
        draft,
        hasDraft: true,
        selection: { kind: 'sticker', id },
        stickerTapAt: performance.now(),
      }
    })
    return id
  },

  removeSticker: (id) =>
    set((st) => {
      const draft = {
        ...st.draft,
        stickers: st.draft.stickers.filter((s) => s.id !== id),
      }
      persist(draft)
      return {
        draft,
        hasDraft: true,
        // 删掉的正是选中项就清空选择，别让面板还指着一张不存在的贴纸
        selection: st.selection?.kind === 'sticker' && st.selection.id === id ? null : st.selection,
      }
    }),

  patchProfile: (patch) =>
    set((st) => {
      const draft = { ...st.draft, profile: { ...st.draft.profile, ...patch } }
      persist(draft)
      return { draft, hasDraft: true }
    }),

  reset: () =>
    set(() => {
      try {
        localStorage.removeItem(STORAGE_KEY)
      } catch {
        // 忽略
      }
      return { draft: factoryDraft(), selection: null, hasDraft: false, pendingSticker: null }
    }),
}))

function round3(n: number) {
  return Math.round(n * 1000) / 1000
}

/* ── 给 3D 层与浮层用的便捷选择器 ───────────────────────── */

export const usePalette = () => useEditorStore((s) => s.draft.palette)
export const useEditMode = () => useEditorStore((s) => s.editMode)
export const useSelection = () => useEditorStore((s) => s.selection)
export const useSelect = () => useEditorStore((s) => s.select)
export const useStickers = () => useEditorStore((s) => s.draft.stickers)
export const useProfile = () => useEditorStore((s) => s.draft.profile)

/**
 * 选中部件时给材质加一点自发光，让「我点到了哪一块」一眼可见。
 * 不用描边：柜体是合批几何，逐块描边要拆批，代价不值。
 */
export function glowProps(sel: Selection, key: PartKey) {
  const on = sel !== null && sel.kind === 'part' && sel.key === key
  return {
    emissive: on ? '#2f7cf6' : '#000000',
    emissiveIntensity: on ? 0.25 : 0,
  }
}

/* ── 导出 ──────────────────────────────────────────────────
 * 输出的三个文本与 src/content/*.json 结构一致，
 * 用户直接覆盖原文件即可（_说明 之类的注释键原样带回去）。
 * ------------------------------------------------------- */

function diffPalette(palette: Palette, themeId: string): Partial<Palette> {
  const base = THEMES[themeId]?.palette ?? THEMES[DEFAULT_THEME].palette
  const out: Partial<Palette> = {}
  for (const k of Object.keys(palette) as PartKey[]) {
    if (palette[k] !== base[k]) out[k] = palette[k]
  }
  return out
}

/** 只保留 JSON 里的说明键，导出时不丢注释 */
function metaOf(obj: unknown): Record<string, string> {
  const out: Record<string, string> = {}
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      if (k.startsWith('_') && typeof v === 'string') out[k] = v
    }
  }
  return out
}

export function exportFiles(): { name: string; text: string }[] {
  const st = useEditorStore.getState()
  const { draft } = st

  const profileOut: Record<string, unknown> = { ...metaOf(profileJson) }
  for (const k of PROFILE_KEYS) profileOut[k] = draft.profile[k]

  const themeOut = {
    ...metaOf(themeJson),
    preset: draft.themeId,
    override: diffPalette(draft.palette, draft.themeId),
  }

  const stickerOut = {
    ...metaOf(stickerJson),
    stickers: draft.stickers.map((s) => ({
      id: s.id,
      ...(s.note ? { note: s.note } : {}),
      url: s.url,
      left: s.left,
      top: s.top,
      width: s.width,
      ...(s.rot ? { rot: s.rot } : {}),
      on: s.on !== false,
    })),
  }

  return [
    { name: 'profile.json', text: JSON.stringify(profileOut, null, 2) + '\n' },
    { name: 'theme.json', text: JSON.stringify(themeOut, null, 2) + '\n' },
    { name: 'stickers.json', text: JSON.stringify(stickerOut, null, 2) + '\n' },
  ]
}
