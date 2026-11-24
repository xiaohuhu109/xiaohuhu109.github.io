/* ============================================================================
 * 场景材质
 *
 * 统一 Metallic-Roughness：柜体是烤漆金属，低 metalness、中等 roughness，
 * 高光靠主光和半球光形成，不在贴图里画高光。
 * 颜色取自 参考画面 的采样，再按 ACES 色调映射
 * 与曝光 1.06 反推回 albedo。
 * ========================================================================== */

export const PALETTE = {
  /** 门面：浅薄荷绿（马卡龙低饱和） */
  door: '#dcefe4',
  /** 门内侧：比外侧再亮一点 */
  doorInner: '#e8f5ec',
  /** 柜壳与立柱：稍深的鼠尾草绿 */
  frame: '#a8cfb9',
  /** 顶盖：受光最足 */
  cap: '#c8e5d4',
  /** 底座 */
  plinth: '#b4d6c2',
  /** 柜腔内壁：饱和的薄荷绿，深处靠 AO 压暗 */
  cavity: '#5f9c7d',
  /** 柜腔后壁比侧壁亮一点，避免整腔糊成一块 */
  cavityBack: '#78b394',
  /** 隔板 */
  shelf: '#a6cfb6',
  /** 把手底板 */
  handlePlate: '#93b5a2',
  /** 把手嵌条 */
  handleGrip: '#6fa88a',
  /** 通风槽底衬：槽与槽之间那条暗色 */
  ventBack: '#7a9d88',
} as const

/** 柜体烤漆的通用参数 */
export const PAINT = { roughness: 0.52, metalness: 0.08 } as const
/** 柜腔内壁：更哑，避免内部出现不该有的反光 */
export const MATTE = { roughness: 0.82, metalness: 0.02 } as const
/** 把手：金属感稍强 */
export const METAL = { roughness: 0.36, metalness: 0.42 } as const
