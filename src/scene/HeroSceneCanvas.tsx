import { Canvas } from '@react-three/fiber'
import { Suspense, useMemo } from 'react'
import { NoToneMapping } from 'three'
import { useEditorStore, useEditMode, useSelect, useSelection, useStickers } from '../editor/editorStore'
import { useSceneCapabilities } from '../store'
import BokehBackdrop from './BokehBackdrop'
import CameraRig from './CameraRig'
import { AmbienceGrade } from './Ambience'
import { APPROACH_KEYS } from './cameraPath'
import LightsAndShadows from './LightsAndShadows'
import LockerModel from './LockerModel'
import PerformanceGovernor from './PerformanceGovernor'
import DecalField from './DecalField'
import StickerPlacer from './StickerPlacer'
import {
  DOOR1_DECALS,
  DOOR4_DECALS,
  ID_CARD_HOOK_AT,
  toDecalSpecs,
} from './decalSpecs'
import { CameraReturn, DoorHotspots, WorldHotspots } from './Hotspots'
import { DOOR_H, DOOR_W } from './lockerSpec'
import { IdCardHookModel } from './PhysicalProps'
import {
  CavityProps,
  DoorFourMountedProps,
  DoorOneMountedProps,
  DoorTwoMountedProps,
  FrontProps,
} from './Props'
import { CAMERA_FAR, CAMERA_FOV, CAMERA_NEAR } from './sceneConfig'
import { THEMES } from './themes'
import ZoomControls, { ZoomInput } from './ZoomControls'
import './hero.css'

/**
 * 工牌、打字机和 ABOUT / CONTACT 两个热点共用同一个门内侧坐标系。
 *
 * 这里不再为工牌单独接线：它已经是一件实体（Props 的 ID_CARD），
 * PhysicalItem 会替它登记随拖拽移动的热点锚点、并把点击与 hover 转给
 * 同一条动作总线 —— 正是原先这个组件手工维护 ABOUT_LOCAL 在做的事。
 */
function DoorTwoInnerContent({ interactive }: { interactive: boolean }) {
  const stickers = useStickers()
  const editMode = useEditMode()
  const selection = useSelection()
  const select = useSelect()
  const moveSticker = useEditorStore((s) => s.moveSticker)

  // 贴纸清单是可编辑状态：工作台里改了 left/top/width/on，这里就地重算
  const specs = useMemo(() => toDecalSpecs(stickers), [stickers])
  const selectedId = selection?.kind === 'sticker' ? selection.id : null

  return (
    <group name="Door_02_InteractiveContent">
      {/* 工牌挂在这枚门贴挂钩上（参考如此）。钩子是门上的五金件，
          工牌被拖走后它留在原地，位置见 decalSpecs 的 ID_CARD_HOOK_AT */}
      <group name="Door_02_IdCardHook" position={[...ID_CARD_HOOK_AT]}>
        <IdCardHookModel />
      </group>
      <Suspense fallback={null}>
        <DecalField
          name="Decals_Door02_Inner"
          specs={specs}
          width={DOOR_W}
          height={DOOR_H}
          // 工作台里贴纸要能点选、能拖，所以编辑模式一律开放交互
          interactive={interactive || editMode}
          selectedId={selectedId}
          onInteractStart={editMode ? (id) => select({ kind: 'sticker', id }) : undefined}
          onTap={editMode ? (id) => select({ kind: 'sticker', id }) : undefined}
          onMoveEnd={editMode ? (id, left, top) => moveSticker(id, left, top) : undefined}
        />
      </Suspense>
      {/* 待放置素材时，点门板任意位置落一张（编辑模式才挂载，访客无此层） */}
      {editMode && <StickerPlacer />}
      <DoorTwoMountedProps />
      <DoorHotspots />
    </group>
  )
}

/**
 * 首屏 3D 场景。
 *
 * 结构：Canvas + 相机 + 灯光 + 性能总管 + 柜体 + 柜内外物件 + 门上贴花 + 热点。
 */
export default function HeroSceneCanvas() {
  const caps = useSceneCapabilities()
  const query = new URLSearchParams(location.search)
  // 背景柔光与散景都跟着当前主色走：工作台里换预设，背景一起变
  const themeId = useEditorStore((s) => s.draft.themeId)
  const theme = THEMES[themeId] ?? THEMES.mint

  const debugGrid = import.meta.env.DEV && query.get('grid') === '1'

  return (
    <div
      className="hero"
      style={{
        /*
         * 底层是按参考图 1:1 生成的粉彩散景背景图；原 room 渐变留作图片
         * 加载失败时的兜底，并继续随主题切换（图片本身是固定的 mist 风格）。
         * Canvas 背景透明，柜体直接站在图片上。
         */
        backgroundImage: `url("${import.meta.env.BASE_URL}assets/bg/bokeh-backdrop.webp"), ${theme.room}`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      }}
    >
      {/* 动态光斑作为极轻的点缀层：底图已是柔焦散景，这里只补缓慢漂移 */}
      <BokehBackdrop colors={theme.bokeh} />
      <Canvas
        className="hero__canvas"
        /*
         * 静止时按需渲染，有动画时连续渲染。
         *
         * 这一项**必须是受控的**，不能只靠 PerformanceGovernor 里的
         * `setFrameloop`：Canvas 每次重渲染都会把 frameloop 属性重新灌一遍，
         * 把 governor 设过的值冲掉。而场景状态一变 caps 就变、Canvas 就重渲染，
         * 于是 focusing → overlayOpening → returning 这一串里 governor 的
         * effect 依赖没变、不会重跑，frameloop 被永久按回 demand，
         * 画面直接停住（实测开场 4.6s 只出了 90 帧，返回镜头一帧都不走）。
         */
        frameloop={caps.animating ? 'always' : 'demand'}
        shadows
        dpr={[1, 1.75]}
        /*
         * 编辑模式下点场景空白 = 取消当前选中。
         * 之前没有这条，selection 一旦选中门面就永远清不掉，
         * 门面一直高亮、面板一直停在配色页。
         */
        onPointerMissed={() => {
          if (useEditorStore.getState().editMode) {
            useEditorStore.getState().select(null)
          }
        }}
        gl={{
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
          // 参考是高调平光渲染，ACES 会把浅蓝烤漆压成灰。这里不做色调映射，
          // 由灯光强度直接控制曝光，颜色才对得上参考帧的采样值。
          toneMapping: NoToneMapping,
        }}
        camera={{
          fov: CAMERA_FOV,
          near: CAMERA_NEAR,
          far: CAMERA_FAR,
          // 首帧就落在 approach 起手机位：参考里方格还没散完柜体已经在画面里，
          // 不能等揭幕结束再淡入（这会露出一段白场）
          position: [...APPROACH_KEYS[0].pos],
        }}
      >
        <PerformanceGovernor animating={caps.animating} />
        <CameraRig />
        <ZoomInput />
        <LightsAndShadows dynamic={caps.animating} />
        {/* 贴片要等纹理解码完才能算尺寸，各自用 Suspense 兜住。
            柜体不依赖纹理，放在 Suspense 外面，纹理慢也不会整柜消失 */}
        <LockerModel
          cavityContent={
            <Suspense fallback={null}>
              <CavityProps />
            </Suspense>
          }
          doorInnerContent={
            <DoorTwoInnerContent interactive={caps.drag} />
          }
          doorFaceContent={{
            0: (
              <>
                <Suspense fallback={null}>
                  <DecalField
                    name="Decals_Door01_Face"
                    specs={DOOR1_DECALS}
                    width={DOOR_W}
                    height={DOOR_H}
                    interactive={caps.drag}
                  />
                </Suspense>
                <Suspense fallback={null}>
                  <DoorOneMountedProps />
                </Suspense>
              </>
            ),
            3: (
              <>
                <Suspense fallback={null}>
                  <DecalField
                    name="Decals_Door04_Face"
                    specs={DOOR4_DECALS}
                    width={DOOR_W}
                    height={DOOR_H}
                    interactive={caps.drag}
                  />
                </Suspense>
                <Suspense fallback={null}>
                  <DoorFourMountedProps />
                </Suspense>
              </>
            ),
          }}
        />
        <Suspense fallback={null}>
          <FrontProps />
        </Suspense>
        <WorldHotspots />
        <CameraReturn />
      </Canvas>
      <AmbienceGrade />
      <ZoomControls />
      {debugGrid && <div className="hero__calib" aria-hidden />}
    </div>
  )
}
