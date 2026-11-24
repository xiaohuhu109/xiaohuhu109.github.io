/* ============================================================================
 * 场景材质
 *
 * 统一 Metallic-Roughness：柜体是烤漆金属，低 metalness、中等 roughness，
 * 高光靠主光和半球光形成，不在贴图里画高光。
 *
 * ── 主色从哪来 ────────────────────────────────────────────
 * 颜色不在这个文件里了。柜体主色是一套可切换的预设，定义在 ./themes.ts，
 * 当前用哪一套由 src/content/theme.json 的 preset 字段决定。
 * 这一层只负责「挑一套出来」并暴露出 PALETTE，其余代码不用改。
 *
 * 临时对比别的配色：网址后面加 ?theme=cream（不改文件，刷新即还原）。
 * ========================================================================== */

import themeConfig from '../content/theme.json'
import { DEFAULT_THEME, THEMES, type Palette } from './themes'

/**
 * 决定用哪套主色。
 *
 * 优先级：网址参数 ?theme=xxx > theme.json 的 preset > 默认薄荷绿。
 * 网址参数只在浏览器里读，所以先判 window —— 构建期（Node）没有它。
 */
function pickThemeId(): string {
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('theme')
    if (q && THEMES[q]) return q
  }
  const configured = (themeConfig as { preset?: string }).preset
  if (configured && THEMES[configured]) return configured
  return DEFAULT_THEME
}

/** 当前生效的整套主题（配色 + 背景） */
export const THEME = THEMES[pickThemeId()]

/** 柜体各部分的颜色。用法不变：PALETTE.door / PALETTE.frame …… */
export const PALETTE: Palette = THEME.palette

/** 柜体烤漆的通用参数 */
export const PAINT = { roughness: 0.52, metalness: 0.08 } as const
/** 柜腔内壁：更哑，避免内部出现不该有的反光 */
export const MATTE = { roughness: 0.82, metalness: 0.02 } as const
/** 把手：金属感稍强 */
export const METAL = { roughness: 0.36, metalness: 0.42 } as const
