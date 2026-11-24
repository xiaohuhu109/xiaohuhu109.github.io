import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, Quaternion, Vector3 } from 'three'
import { introTime } from '../experience/experienceClock'
import { isSettled } from '../experience/experienceMachine'
import { useStore } from '../store'
import { distanceScaleFor, introPose, type CameraPose } from './cameraPath'
import { cameraDirected, directedPose, noteCurrentPose } from './cameraDirector'
import { orbitLocked } from './orbitLock'
import { stepZoom, zoomSettled } from './userZoom'
import { CAMERA_FOV } from './sceneConfig'
import { useReducedMotion } from '../hooks/useReducedMotion'

const _pos = new Vector3()
const _tgt = new Vector3()
const _off = new Vector3()
const _q = new Quaternion()
const AXIS_Y = new Vector3(0, 1, 0)
const AXIS_X = new Vector3(1, 0, 0)

const DEG = Math.PI / 180

/**
 * 按住拖拽能转到的最大角度（度）。
 *
 * 左右、上下都给满 20°（用户明确要的幅度）。这台相机竖向 FOV 只有 28.3°
 * （见 sceneConfig 的标定），是照着参考画面反解的，视野很窄，所以摆角之外
 * 还叠了一个「后撤」补偿（见 ORBIT_DOLLY）：转得越多，镜头沿视线后退一点，
 * 柜体始终完整留在画幅里。只转不退的话，摆满 20° 时柜体的上下边角会被切掉。
 */
const ORBIT_YAW_DEG = 20
const ORBIT_PITCH_DEG = 20

/** 拖动多少像素走满整个摆角。左右 320px、上下 240px 大致是半屏内的一掌距离 */
const ORBIT_TRAVEL_X = 320
const ORBIT_TRAVEL_Y = 240

/** 阻尼系数：数值越小，镜头跟手越慢、越"重"。和参考站的镜头手感对齐 */
const ORBIT_DAMP = 0.0016

/**
 * 摆到极限时相机沿视线后撤的比例。
 *
 * 0.12 = 转到最边上时视距 ×1.12。
 *
 * 这是「转向感」和「不露白底」之间的最小折中：
 * 纯旋转（0）虽然最像抓住柜子转，但左右摆满 20° 时柜墙的端头会转进画幅、
 * 边缘露出一条白底；给到 0.2 / 0.3 又变成明显的镜头后退（实测用户能一眼看出来）。
 * 0.12 刚好把端头压在画幅外，缩放感只有 12%，注意不到。
 */
const ORBIT_DOLLY = 0.12

/** 超过这个屏幕位移才算「拖拽」，否则这个手势是点击（交给 R3F 的热点） */
const DRAG_START_PX = 4

/** 累计摆角（-1..1）+ 平滑后的实际值。放 ref：每帧都在变，进 state 会重渲染整棵场景树 */
const target = { x: 0, y: 0 }

type Gesture = {
  id: number
  type: string
  /** 按下时的客户端坐标 */
  x: number
  y: number
  /** 按下时的归一化摆角，拖动是在它之上累加 */
  fromX: number
  fromY: number
  moved: boolean
}

function clamp1(v: number): number {
  return v < -1 ? -1 : v > 1 ? 1 : v
}

/**
 * 相机机位控制器。
 *
 * 每帧从主时间线读一个时刻，插值出机位写进相机。
 * 相机自己不持有任何动画状态、不写 React state ——
 * 时钟每帧都在变，写进 store 会把整棵场景树重渲染。
 *
 * 用户交互只有一种：**在画面里按住拖动**，绕注视点小角度环绕（左右上下各 20°）。
 * 监听挂在整块舞台上而不是只有 canvas —— 用户要的是「整体拖拽」：
 * 画面里任何地方按住往外拖，整柜一起转，不用先找空白。
 * 柜内可拖的物件（工牌、贴纸）优先级更高，它们一开始真正拖拽就上锁（orbitLock）。
 *
 * 之所以是「绕注视点」而不是直接把镜头摇走：始终 lookAt 同一个点，
 * 画面里柜子就不会被甩出去，得到的是透视上的立体位移。
 */
export default function CameraRig({ pose }: { pose?: CameraPose }) {
  const gl = useThree((s) => s.gl)
  const invalidate = useThree((s) => s.invalidate)
  const width = useThree((s) => s.size.width)
  const height = useThree((s) => s.size.height)
  const scale = distanceScaleFor(width / Math.max(1, height))
  const reduced = useReducedMotion()

  /* 平滑后的实际摆角（-1..1）。初始为 0 = 正对柜体 */
  const smooth = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (reduced) return
    const canvas = gl.domElement
    /*
     * 拖拽面 = 整个舞台，而不是只有 canvas。
     *
     * 用户要的是「整体拖拽」：画面里任何地方按住往外拖，整柜一起转，
     * 不用先精准找到一块没物件的空白。所以监听挂在 .stage 上，
     * 再把三类元素排除掉（见 onDown 里的 closest）：
     *   .nav    顶栏导航
     *   .zoomc  右下角缩放键
     *   .ovh    打开的浮层（浮层里的卡片、按钮有自己的交互）
     */
    const stage =
      (canvas.closest('.stage') as HTMLElement | null) ?? canvas.parentElement ?? canvas

    let g: Gesture | null = null
    /** 当前按下的触点数：双指是缩放，不属于环绕 */
    const touches = new Set<number>()

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') touches.add(e.pointerId)
      if (g) return
      // 只响应主键：右键 / 中键留给浏览器的原生菜单与手势
      if (e.pointerType === 'mouse' && e.button !== 0) return
      // 顶栏、缩放键、浮层、工作台面板：这些地方的手势归控件自己
      if (e.target instanceof Element && e.target.closest('.nav, .zoomc, .ovh, .studio')) return
      /*
       * 只在稳定态接管。
       *
       * 开场运镜、热点聚焦、返回这些状态下镜头是脚本驱动的绝对机位，
       * 用户的摆角叠上去会把标定过的取景搅乱。此时直接不收手势，
       * 用户看到的是「拖不动」，而不是「拖了但画面乱跳」。
       */
      if (!isSettled(useStore.getState().scene.state)) return
      // 物件正在被拖（工牌、贴纸……）：这个手势归物件，相机让开
      if (orbitLocked()) return
      g = {
        id: e.pointerId,
        type: e.pointerType,
        x: e.clientX,
        y: e.clientY,
        fromX: target.x,
        fromY: target.y,
        moved: false,
      }
    }

    const onMove = (e: PointerEvent) => {
      if (!g || e.pointerId !== g.id) return
      // 第二根手指落下 = 双指缩放，立刻让位（ZoomInput 在处理 pinch）
      if (g.type === 'touch' && touches.size > 1) {
        g = null
        return
      }

      const dx = e.clientX - g.x
      const dy = e.clientY - g.y
      if (!g.moved) {
        if (Math.hypot(dx, dy) < DRAG_START_PX) return
        /*
         * 真正开始拖的这一刻再确认一次物件锁。
         *
         * 监听器注册顺序决定不了 R3F 的射线分发和这里的 DOM 监听谁先跑，
         * 按下那一帧可能还看不到锁；到移动阈值这里再看，就不会误抢物件的拖拽。
         */
        if (orbitLocked()) {
          g = null
          return
        }
        g.moved = true
        stage.style.cursor = 'grabbing'
      }

      /* 「抓住柜子转」而不是「移动鼠标看方向」：向右拖，柜子跟着往右转 */
      target.x = clamp1(g.fromX - dx / ORBIT_TRAVEL_X)
      target.y = clamp1(g.fromY - dy / ORBIT_TRAVEL_Y)
      // 稳定态是 demand 按需渲染，用户一动就得主动要一帧
      invalidate()
    }

    const onEnd = (e: PointerEvent) => {
      touches.delete(e.pointerId)
      if (!g || e.pointerId !== g.id) return
      g = null
      // 空串而不是具体值：回落到 body 的 cursor，
      // 物件 hover 时 SurfaceDraggable 设的 grab 才能重新生效
      stage.style.cursor = ''
    }

    /* 双击归位：转偏了不用刷新页面 */
    const onDblClick = () => {
      if (orbitLocked()) return
      target.x = 0
      target.y = 0
      invalidate()
    }

    stage.addEventListener('pointerdown', onDown)
    stage.addEventListener('dblclick', onDblClick)
    // 移动与抬起挂在 window 上：拖出画布边界也不丢手势
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onEnd)
    window.addEventListener('pointercancel', onEnd)
    return () => {
      stage.removeEventListener('pointerdown', onDown)
      stage.removeEventListener('dblclick', onDblClick)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)
      window.removeEventListener('pointercancel', onEnd)
      stage.style.cursor = ''
    }
  }, [gl, reduced, invalidate])

  useFrame(({ camera: cam }, dt) => {
    // FOV 是标定出来的常量，只在被别处改动过时纠回来。
    // 写在这里而不是 useEffect 里：相机是 useThree 返回的对象，
    // 在 effect 里改它属于「修改 hook 返回值」，lint 会拦。
    if (cam instanceof PerspectiveCamera && cam.fov !== CAMERA_FOV) {
      cam.fov = CAMERA_FOV
      cam.updateProjectionMatrix()
    }

    /*
     * 脚本接管镜头时把摆角归零。
     *
     * 局部聚焦是按「目标占画面多少比例」反算的绝对机位，再叠一层 20° 偏移
     * 就把焦点转跑了。归零后 smooth 会自己阻尼追过去，看起来是镜头一边
     * 推近一边回正，不是硬跳。
     */
    if (cameraDirected()) {
      target.x = 0
      target.y = 0
    }

    // ── 摆角阻尼：把 target 逼近成这一帧实际使用的值 ──
    let yaw = 0
    let pitch = 0
    if (!reduced) {
      const step = Math.min(Math.max(dt, 0), 0.05)
      const k = 1 - Math.pow(ORBIT_DAMP, step)
      const gx = target.x - smooth.current.x
      const gy = target.y - smooth.current.y
      smooth.current.x += gx * k
      smooth.current.y += gy * k
      // 阻尼还没收敛：demand 模式下得自己续帧，否则会停在半路上
      if (Math.abs(gx) > 5e-4 || Math.abs(gy) > 5e-4) invalidate()
      yaw = smooth.current.x
      pitch = smooth.current.y
    }

    // 镜头只有三个来源，优先级从高到低：显式传入 > 镜头调度器 > 开场时间线。
    // 调度器接管的是开场之后的局部聚焦与返回。
    const p = pose ?? directedPose(performance.now()) ?? introPose(introTime())
    noteCurrentPose(p)
    _tgt.set(p.target[0], p.target[1], p.target[2])
    _pos.set(p.pos[0], p.pos[1], p.pos[2])

    // 以注视点为中心按比例后撤：窄屏补偿 × 用户缩放 × 环绕补偿。
    // 三者都是「乘在半径上的标量」，与机位来源正交 —— 不管这一帧的 pose 来自
    // 开场时间线还是镜头调度器，都不会互相抹掉（见 userZoom.ts 的说明）
    const reach = Math.min(1, Math.hypot(yaw, pitch))
    const dolly = 1 + ORBIT_DOLLY * reach
    _pos.sub(_tgt).multiplyScalar(scale * stepZoom(dt) * dolly).add(_tgt)

    /*
     * 环绕：绕注视点转一个很小的角度。
     *
     * 关键是**始终 lookAt 注视点** —— 相机只是绕着柜体挪了一点位置，
     * 所以得到的是透视上的立体位移，而不是把镜头整个摇走。
     * 每帧都从 pose 重算，不累积，与开场运镜、局部聚焦、用户缩放都不冲突。
     */
    if (Math.abs(yaw) > 1e-4 || Math.abs(pitch) > 1e-4) {
      _off.copy(_pos).sub(_tgt)
      _q.setFromAxisAngle(AXIS_Y, yaw * ORBIT_YAW_DEG * DEG)
      _off.applyQuaternion(_q)
      _q.setFromAxisAngle(AXIS_X, pitch * ORBIT_PITCH_DEG * DEG)
      _off.applyQuaternion(_q)
      _pos.copy(_tgt).add(_off)
    }

    cam.position.copy(_pos)
    cam.lookAt(_tgt)
    // 局部聚焦、返回、用户缩放都可能发生在 caps.animating 为 false 的
    // 稳定态里，不能只指望 frameloop 开着，这里自己续帧
    if (cameraDirected() || !zoomSettled()) invalidate()
  })

  return null
}
