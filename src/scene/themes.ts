/* ============================================================================
 * 柜体主色预设
 *
 * ── 为什么要分 preset 而不是一个 PALETTE 常量 ──────────────────
 * 用户要先看效果再定色，所以配色必须是「可切换的数据」而不是写死的常量。
 * 每个 preset 同时带三样东西：
 *   palette —— 柜体各部分（门面 / 柜壳 / 柜腔 / 把手 / 隔板）
 *   room    —— 画面背景的柔光底，必须跟着主色一起换，
 *              否则米白柜体配薄荷背景会糊成一片脏绿。
 *   bokeh   —— 背景散景光斑的粉彩配色，盖在 room 之上、柜体之后，
 *              缓慢漂移给画面空气感；同样跟主色联动。
 *
 * 选中哪个由 src/content/theme.json 的 preset 决定；
 * 临时对比用网址参数 ?theme=xxx，不改文件。
 *
 * ── 加一套新配色 ──────────────────────────────────────────────
 * 复制一整块 (palette + room + bokeh)，改 id 和颜色即可，
 * 然后在 src/content/README.md 的可选值里补一行。
 * ========================================================================== */

export type Palette = {
  /** 门面：主色最亮的一档 */
  door: string
  /** 门内侧：比外侧再亮一点 */
  doorInner: string
  /** 柜壳与立柱 */
  frame: string
  /** 顶盖 */
  cap: string
  /** 底座 */
  plinth: string
  /** 柜腔内壁 */
  cavity: string
  /** 柜腔后壁 */
  cavityBack: string
  /** 隔板 */
  shelf: string
  /** 把手底板 */
  handlePlate: string
  /** 把手嵌条 */
  handleGrip: string
  /** 通风槽底衬 */
  ventBack: string
}

export type Theme = {
  id: string
  /** 给用户看的中文名 */
  label: string
  palette: Palette
  /** .hero 的 background 简写：三处偏心光斑 + 中间白顶 + 竖向落差 */
  room: string
  /** 背景散景光斑的粉彩色，6 色循环；跟主色一起换 */
  bokeh: readonly string[]
}

const room = (
  a: [string, string],
  b: [string, string],
  c: [string, string],
  base: [string, string, string],
) =>
  [
    `radial-gradient(118% 92% at 18% 2%, ${a[0]} 0%, ${a[1]} 58%)`,
    `radial-gradient(96% 78% at 88% 16%, ${b[0]} 0%, ${b[1]} 62%)`,
    `radial-gradient(104% 86% at 4% 98%, ${c[0]} 0%, ${c[1]} 60%)`,
    `radial-gradient(74% 58% at 52% 52%, #ffffff 0%, rgba(255,255,255,0) 66%)`,
    `linear-gradient(178deg, ${base[0]} 0%, ${base[1]} 54%, ${base[2]} 100%)`,
  ].join(',\n    ')

export const THEMES: Record<string, Theme> = {
  mint: {
    id: 'mint',
    label: '薄荷绿（当前）',
    palette: {
      door: '#dcefe4',
      doorInner: '#e8f5ec',
      frame: '#a8cfb9',
      cap: '#c8e5d4',
      plinth: '#b4d6c2',
      cavity: '#5f9c7d',
      cavityBack: '#78b394',
      shelf: '#a6cfb6',
      handlePlate: '#93b5a2',
      handleGrip: '#6fa88a',
      ventBack: '#7a9d88',
    },
    room: room(
      ['#e2f1e7', 'rgba(226, 241, 231, 0)'],
      ['#fbf2df', 'rgba(251, 242, 223, 0)'],
      ['#ddedef', 'rgba(221, 237, 239, 0)'],
      ['#f7faf7', '#f1f6f1', '#e8f0eb'],
    ),
    bokeh: ['#bfe3d3', '#f6d9c4', '#e9cbe4', '#c6dcf2', '#f2e6bf', '#ffffff'],
  },

  cream: {
    id: 'cream',
    label: '奶油米白',
    palette: {
      door: '#f4ecdd',
      doorInner: '#fbf5e9',
      frame: '#ddcfb2',
      cap: '#ece0c8',
      plinth: '#e4d6bc',
      cavity: '#a68f6d',
      cavityBack: '#c2ab88',
      shelf: '#dccdae',
      handlePlate: '#c9b795',
      handleGrip: '#a8916d',
      ventBack: '#b7a482',
    },
    room: room(
      ['#f6eddb', 'rgba(246, 237, 219, 0)'],
      ['#fdf4e4', 'rgba(253, 244, 228, 0)'],
      ['#efe4d2', 'rgba(239, 228, 210, 0)'],
      ['#fbf7ef', '#f7f1e6', '#f0e8da'],
    ),
    bokeh: ['#e6d3b0', '#f2cdc2', '#e8d8bc', '#d6dfc4', '#f5e0c0', '#ffffff'],
  },

  mist: {
    id: 'mist',
    label: '雾霾蓝',
    palette: {
      door: '#dbe7f1',
      doorInner: '#e9f2f9',
      frame: '#a9c2d7',
      cap: '#c7dcea',
      plinth: '#b5ccdd',
      cavity: '#5f8098',
      cavityBack: '#7c9cb3',
      shelf: '#a7c2d5',
      handlePlate: '#94afc4',
      handleGrip: '#6f90a7',
      ventBack: '#7d96a9',
    },
    room: room(
      ['#e3edf6', 'rgba(227, 237, 246, 0)'],
      ['#f7f3ea', 'rgba(247, 243, 234, 0)'],
      ['#dee9f2', 'rgba(222, 233, 242, 0)'],
      ['#f6f9fc', '#eff4f9', '#e7eef6'],
    ),
    bokeh: ['#c2daf0', '#d8cbe8', '#f0cfd8', '#cbe0e4', '#f0e4c4', '#ffffff'],
  },

  clay: {
    id: 'clay',
    label: '陶土粉',
    palette: {
      door: '#f2dcd5',
      doorInner: '#f9ebe6',
      frame: '#d6a99e',
      cap: '#e8c6bd',
      plinth: '#deb6ab',
      cavity: '#9b6156',
      cavityBack: '#b47b6f',
      shelf: '#d4a89b',
      handlePlate: '#c4968a',
      handleGrip: '#a3776d',
      ventBack: '#a98c81',
    },
    room: room(
      ['#f7e5de', 'rgba(247, 229, 222, 0)'],
      ['#fbf3e2', 'rgba(251, 243, 226, 0)'],
      ['#f3e3e1', 'rgba(243, 227, 225, 0)'],
      ['#fbf5f2', '#f7eeea', '#f0e6e2'],
    ),
    bokeh: ['#e8c0b4', '#f0d4c4', '#e4c8dc', '#d8d2e8', '#f2dfc0', '#ffffff'],
  },

  sage: {
    id: 'sage',
    label: '深鼠尾草绿',
    palette: {
      door: '#c2dac6',
      doorInner: '#d3e6d5',
      frame: '#86ab8c',
      cap: '#a9c9ae',
      plinth: '#9dbfa2',
      cavity: '#3f6a52',
      cavityBack: '#517f63',
      shelf: '#8fb596',
      handlePlate: '#7a9f80',
      handleGrip: '#58806a',
      ventBack: '#6b8d74',
    },
    room: room(
      ['#d9e6d9', 'rgba(217, 230, 217, 0)'],
      ['#f4f0e0', 'rgba(244, 240, 224, 0)'],
      ['#d8e4e2', 'rgba(216, 228, 226, 0)'],
      ['#f2f6f1', '#eaf0e8', '#e0e9df'],
    ),
    bokeh: ['#c2d8c4', '#e6d9b8', '#d8cce0', '#c4dcd8', '#e8dcc0', '#ffffff'],
  },
}

export const DEFAULT_THEME = 'mint'
