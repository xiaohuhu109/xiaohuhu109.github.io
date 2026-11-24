/* ============================================================================
 * 场景材质参数
 *
 * 统一 Metallic-Roughness：柜体是烤漆金属，低 metalness、中等 roughness，
 * 高光靠主光和半球光形成，不在贴图里画高光。
 *
 * ── 颜色不在这里了 ────────────────────────────────────────
 * 柜体各部分的颜色是可编辑的运行期状态，住在 src/editor/editorStore.ts：
 * 它从 src/content/theme.json 的 preset + override 初始化，
 * 之后由可视化工作台（?edit=1）实时改写。
 * 场景层读颜色一律用 usePalette()，不要在这里加常量 ——
 * 两份真相一定会不同步。
 * ========================================================================== */

/** 柜体烤漆的通用参数 */
export const PAINT = { roughness: 0.52, metalness: 0.08 } as const
/** 柜腔内壁：更哑，避免内部出现不该有的反光 */
export const MATTE = { roughness: 0.82, metalness: 0.02 } as const
/** 把手：金属感稍强 */
export const METAL = { roughness: 0.36, metalness: 0.42 } as const
