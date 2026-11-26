/* ============================================================================
 * 工作台「点柜门放置贴纸」的拾取层
 *
 * 只在素材库里点了一张、pendingSticker 非空时才存在。它是一张覆盖门内侧
 * 的透明平面，负责把点击点换算成贴纸的 left/top 百分比，然后调用
 * addSticker —— 之后这张贴纸就归 DecalField 管，能拖、能选、能改参数。
 *
 * 坐标系与 DecalField 的 layout 完全同一套（门内侧那个绕 Y 转 180° 的
 * group），两边的换算公式必须对称，否则「点哪」和「贴到哪」会镜像或错位。
 * ========================================================================== */

import { type ThreeEvent } from '@react-three/fiber'
import { useMemo } from 'react'
import atlasData from '../../scripts/assets/decal-atlas.json'
import { useEditorStore } from '../editor/editorStore'
import { DOOR_H, DOOR_W } from './lockerSpec'

/** 与 DecalField 的 ALPHA_TEST 无关；这张面完全透明，只参与 raycast */
export default function StickerPlacer() {
  const pending = useEditorStore((s) => s.pendingSticker)
  const addSticker = useEditorStore((s) => s.addSticker)
  const setPending = useEditorStore((s) => s.setPendingSticker)

  const aspect = useMemo(() => {
    if (!pending) return 1
    const key = pending.url
    const e = (atlasData.entries as Record<string, { aspect: number }>)[key]
    return e?.aspect ?? 1
  }, [pending])

  if (!pending) return null

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    // e.point 是世界坐标；这张面就在门内侧 content group 里，其局部坐标可由
    // e.uv 直接得到（PlaneGeometry 的 uv：左下 0,0 / 右上 1,1）。
    // 贴花 left 从左到右、top 从上到下；uv.y 从下到上，故 top 用 1-v。
    const u = e.uv?.x ?? 0.5
    const v = e.uv?.y ?? 0.5

    const fileName = pending.url.split('/').pop() ?? ''
    // 与 editorStore.NEW_STICKER_DEFAULT_WIDTH 保持一致
    const widthByFile: Record<string, number> = {
      'nz-polaroids.webp': 0.34,
      'nz-slogan.webp': 0.28,
      'nz-heart.webp': 0.16,
      'nz-cat.webp': 0.16,
      'nz-flower.webp': 0.16,
      'nz-poster.webp': 0.22,
    }
    const width = widthByFile[fileName] ?? 0.2
    // 贴片世界高度 h = (width * DOOR_W) / aspect，换算成占门高的比例
    const heightFrac = (width * DOOR_W) / aspect / DOOR_H

    // 让点击点落在贴片中心：left 是左上角比例，往回退半个宽度；
    // top 同理，从 1-v 往回退半个高度。
    const left = clamp(u - width / 2, 0, 1 - width)
    const top = clamp(1 - v - heightFrac / 2, 0, 1 - heightFrac)

    const id = addSticker(pending.url, pending.note)
    // addSticker 先给了默认位置，这里立刻覆盖成点击位置
    useEditorStore.getState().patchSticker(id, { left, top })
    setPending(null)
    e.stopPropagation()
  }

  return (
    <mesh
      name="StickerPlacer_PickPlane"
      position={[0, 0, 0.02]}
      onClick={onClick}
      renderOrder={-1}
    >
      <planeGeometry args={[DOOR_W - 0.024, DOOR_H - 0.024]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

function clamp(v: number, lo: number, hi: number) {
  return v < lo ? lo : v > hi ? hi : v
}
