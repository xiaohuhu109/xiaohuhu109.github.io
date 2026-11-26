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
import propsJson from '../content/props.json'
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

/**
 * 门上那几件 3D 实体（三张拍立得 + 海报）的可调参数。
 * 它们不是贴花图集里的平面贴纸，而是有厚度、可单独拖动的实体，
 * 位置由场景里的拖拽决定；这里只存工作台里能微调的「大小 / 角度」。
 */
export type PropKind = 'polaroidTop' | 'polaroidLeft' | 'polaroidRight' | 'poster'
export type PropTweak = { scale: number; rot: number }

/** 出厂角度与大小来自 props.json（场景层也读它），保证两处一致 */
const PROP_DEFAULTS: Record<PropKind, PropTweak> = {
  polaroidTop: { ...(propsJson as Record<PropKind, PropTweak>).polaroidTop },
  polaroidLeft: { ...(propsJson as Record<PropKind, PropTweak>).polaroidLeft },
  polaroidRight: { ...(propsJson as Record<PropKind, PropTweak>).polaroidRight },
  poster: { ...(propsJson as Record<PropKind, PropTweak>).poster },
}

/** 面板里「当前选中的东西」 */
export type Selection =
  | null
  | { kind: 'part'; key: PartKey }
  | { kind: 'sticker'; id: string }
  | { kind: 'prop'; key: PropKind }

/** 工作台页签。提到 store 里，场景层才知道当前该不该响应柜体部件点选。 */
export type StudioTab = 'color' | 'sticker' | 'text' | 'export'

/** 一份整套快照（配色 + 贴纸 + 实体 + 文案），用户手动存的版本 */
export type Version = {
  id: string
  name: string
  at: number
  draft: Draft
}

type Draft = {
  themeId: string
  palette: Palette
  stickers: Sticker[]
  props: Record<PropKind, PropTweak>
  profile: Profile
}

/** 只有带 ?edit=1 才算编辑模式；构建期（没有 window）永远是 false */
export const EDIT_MODE =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('edit')

const STORAGE_KEY = 'locker-studio-v1'
const VERSIONS_KEY = 'locker-studio-versions-v1'
/**
 * 素材库里被「从库里删掉」的内置素材。
 *
 * 内置素材（stk*、cp-*、nz-*）是工程资产、不能真删文件，删了整套预设、
 * 图集、对账脚本都会牵连；所以这一层只做**从素材库隐藏**：存一份 URL 黑名单，
 * 素材库渲染时过滤掉，随时可以一键恢复。上传的素材才走真删（服务端接口）。
 */
const HIDDEN_KEY = 'locker-studio-hidden-v1'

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
    props: clone(PROP_DEFAULTS),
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
      props: saved.props ? { ...base.props, ...saved.props } : base.props,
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

function loadVersions(): Version[] {
  if (!EDIT_MODE || typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(VERSIONS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function persistVersions(versions: Version[]) {
  if (!EDIT_MODE) return
  try {
    localStorage.setItem(VERSIONS_KEY, JSON.stringify(versions))
  } catch {
    // 忽略
  }
}

function readHidden(): string[] {
  if (!EDIT_MODE || typeof localStorage === 'undefined') return []
  try {
    const raw = localStorage.getItem(HIDDEN_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []
  } catch {
    return []
  }
}

function persistHidden(list: string[]) {
  if (!EDIT_MODE) return
  try {
    localStorage.setItem(HIDDEN_KEY, JSON.stringify(list))
  } catch {
    // 忽略
  }
}

type EditorStore = {
  editMode: boolean
  draft: Draft
  selection: Selection
  /** 当前页签，场景层据此决定「点柜体」算不算选中 */
  tab: StudioTab
  /** 用户手动存的整套版本快照 */
  versions: Version[]
  /** 从素材库里隐藏掉的内置素材 URL */
  hiddenMaterials: string[]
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
  setTab: (t: StudioTab) => void
  setPendingSticker: (p: { url: string; note: string } | null) => void
  setColor: (key: PartKey, hex: string) => void
  usePreset: (id: string) => void
  /** 把当前主题的 11 个部件颜色恢复到该主题的出厂默认值 */
  resetTheme: () => void
  /** 存一份整套快照为版本；返回新版本 id */
  saveVersion: (name: string) => string
  /** 载入某个版本（当前草稿会被它覆盖） */
  loadVersion: (id: string) => void
  deleteVersion: (id: string) => void
  patchSticker: (id: string, patch: Partial<Sticker>) => void
  moveSticker: (id: string, left: number, top: number) => void
  /** 从素材库贴一张新的到门上；返回新 id，调用方顺便选中它 */
  addSticker: (url: string, note: string) => string
  removeSticker: (id: string) => void
  /** 一键把门内侧装饰换成整套剪贴；再点一次切回文件里的原版 */
  applyStickerKit: () => void
  /** 3D 实体（拍立得/海报）的大小角度微调 */
  patchProp: (key: PropKind, patch: Partial<PropTweak>) => void
  patchProfile: (patch: Partial<Profile>) => void
  /** 把一张内置素材从素材库里隐藏（不动文件、不影响门上已贴的） */
  hideMaterial: (url: string) => void
  /** 恢复全部被隐藏的内置素材 */
  restoreMaterials: () => void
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
  'cp-cassette.webp': 0.3,
  'cp-stars.webp': 0.22,
  'cp-phone.webp': 0.26,
  'cp-flower.webp': 0.24,
  'cp-sign.webp': 0.26,
  'cp-envelope.webp': 0.24,
  'cp-film.webp': 0.24,
  'cp-parcel.webp': 0.24,
  'cp-darling.webp': 0.24,
  'cp-oldsoul.webp': 0.22,
  'cp-love.webp': 0.22,
  'cp-stamps.webp': 0.22,
}

/**
 * 「整套一键替换」：现代潮流剪贴这套 12 张在门内侧的排布。
 *
 * 坐标沿用 stickers.json 的口径（left/top 为左上角占门面比例，width 占门宽）。
 * 刻意照原版的错落节奏排：顶部一横排标语/焦点、中段疏密相间、下半区再铺一层，
 * 大小与角度都有变化，避免均匀网格那种呆板。换上后每张仍可单独拖、改大小角度。
 */
export const STICKER_KIT: Sticker[] = [
  // ── 顶部横带：两条标语式的焦点，一左一右 ──
  { id: 'kit-cassette', note: '磁带', url: '/assets/obj2/cp-cassette.webp', left: 0.05, top: 0.06, width: 0.36, rot: -5, on: true },
  { id: 'kit-stars', note: '星星', url: '/assets/obj2/cp-stars.webp', left: 0.74, top: 0.07, width: 0.2, rot: 8, on: true },
  { id: 'kit-sign', note: '路标', url: '/assets/obj2/cp-sign.webp', left: 0.66, top: 0.2, width: 0.28, rot: -6, on: true },
  // ── 中上：电话偏左，love 小标点缀 ──
  { id: 'kit-phone', note: '电话', url: '/assets/obj2/cp-phone.webp', left: 0.08, top: 0.25, width: 0.3, rot: 4, on: true },
  { id: 'kit-love', note: 'love', url: '/assets/obj2/cp-love.webp', left: 0.7, top: 0.34, width: 0.2, rot: -9, on: true },
  // ── 中部焦点：花束做大，DARLING 侧贴 ──
  { id: 'kit-flower', note: '花束', url: '/assets/obj2/cp-flower.webp', left: 0.34, top: 0.34, width: 0.3, rot: 2, on: true },
  { id: 'kit-darling', note: 'DARLING', url: '/assets/obj2/cp-darling.webp', left: 0.05, top: 0.47, width: 0.27, rot: -3, on: true },
  { id: 'kit-film', note: '胶片', url: '/assets/obj2/cp-film.webp', left: 0.63, top: 0.48, width: 0.26, rot: 6, on: true },
  // ── 中下：信封偏中，文字卡错开 ──
  { id: 'kit-envelope', note: '信封', url: '/assets/obj2/cp-envelope.webp', left: 0.3, top: 0.55, width: 0.28, rot: -4, on: true },
  { id: 'kit-oldsoul', note: '文字卡', url: '/assets/obj2/cp-oldsoul.webp', left: 0.06, top: 0.68, width: 0.28, rot: 5, on: true },
  // ── 底部：包裹收尾，邮票小点缀 ──
  { id: 'kit-parcel', note: '包裹', url: '/assets/obj2/cp-parcel.webp', left: 0.55, top: 0.7, width: 0.3, rot: -3, on: true },
  { id: 'kit-stamps', note: '邮票', url: '/assets/obj2/cp-stamps.webp', left: 0.72, top: 0.83, width: 0.2, rot: 7, on: true },
]

export const useEditorStore = create<EditorStore>((set) => ({
  editMode: EDIT_MODE,
  draft: initialDraft(),
  selection: null,
  tab: 'color',
  versions: loadVersions(),
  hiddenMaterials: readHidden(),
  hasDraft: EDIT_MODE && typeof localStorage !== 'undefined' && !!localStorage.getItem(STORAGE_KEY),
  stickerTapAt: 0,
  pendingSticker: null,

  setTab: (t) => set({ tab: t }),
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

  resetTheme: () =>
    set((st) => {
      const base = THEMES[st.draft.themeId]?.palette ?? THEMES[DEFAULT_THEME].palette
      const draft = { ...st.draft, palette: { ...base } }
      persist(draft)
      return { draft, hasDraft: true }
    }),

  saveVersion: (name) => {
    const id = `v-${Date.now().toString(36)}`
    const st = useEditorStore.getState()
    const version: Version = {
      id,
      name: name.trim() || `版本 ${st.versions.length + 1}`,
      at: Date.now(),
      draft: clone(st.draft),
    }
    const versions = [version, ...st.versions]
    persistVersions(versions)
    set({ versions })
    return id
  },

  loadVersion: (id) =>
    set((st) => {
      const version = st.versions.find((v) => v.id === id)
      if (!version) return st
      const draft = clone(version.draft)
      persist(draft)
      return { draft, selection: null, hasDraft: true }
    }),

  deleteVersion: (id) =>
    set((st) => {
      const versions = st.versions.filter((v) => v.id !== id)
      persistVersions(versions)
      return { versions }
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

  applyStickerKit: () =>
    set((st) => {
      const usingKit = st.draft.stickers.some((s) => s.id.startsWith('kit-'))
      // 当前是整套 → 切回文件里的原版；否则 → 存下当前，换上整套
      const nextStickers = usingKit
        ? clone((stickerJson as { stickers: Sticker[] }).stickers)
        : clone(STICKER_KIT)
      const draft = { ...st.draft, stickers: nextStickers }
      persist(draft)
      return { draft, hasDraft: true, selection: null }
    }),

  patchProp: (key, patch) =>
    set((st) => {
      const draft = {
        ...st.draft,
        props: { ...st.draft.props, [key]: { ...st.draft.props[key], ...patch } },
      }
      persist(draft)
      return { draft, hasDraft: true, selection: { kind: 'prop', key } }
    }),

  patchProfile: (patch) =>
    set((st) => {
      const draft = { ...st.draft, profile: { ...st.draft.profile, ...patch } }
      persist(draft)
      return { draft, hasDraft: true }
    }),

  hideMaterial: (url) =>
    set((st) => {
      if (st.hiddenMaterials.includes(url)) return {}
      const next = [...st.hiddenMaterials, url]
      persistHidden(next)
      return { hiddenMaterials: next }
    }),

  restoreMaterials: () => {
    persistHidden([])
    return set({ hiddenMaterials: [] })
  },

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
export const useTab = () => useEditorStore((s) => s.tab)
export const useVersions = () => useEditorStore((s) => s.versions)
export const useHiddenMaterials = () => useEditorStore((s) => s.hiddenMaterials)
export const useStickers = () => useEditorStore((s) => s.draft.stickers)
export const useProps = () => useEditorStore((s) => s.draft.props)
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

  const propsOut = {
    _说明: '门上四件 3D 实体（三张拍立得 + 海报）的大小与角度。scale=1 为原始大小，rot 单位为度。位置直接在场景里拖动。',
    ...Object.fromEntries(
      (Object.keys(draft.props) as PropKind[]).map((k) => [
        k,
        { scale: +draft.props[k].scale.toFixed(3), rot: +draft.props[k].rot.toFixed(2) },
      ]),
    ),
  }

  return [
    { name: 'profile.json', text: JSON.stringify(profileOut, null, 2) + '\n' },
    { name: 'theme.json', text: JSON.stringify(themeOut, null, 2) + '\n' },
    { name: 'stickers.json', text: JSON.stringify(stickerOut, null, 2) + '\n' },
    { name: 'props.json', text: JSON.stringify(propsOut, null, 2) + '\n' },
  ]
}
