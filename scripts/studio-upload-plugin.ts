/* ============================================================================
 * 工作台「上传图片 → 自动抠底 → 变贴纸」的开发期服务
 *
 * ── 为什么必须是服务端，不能纯前端 ──────────────────────────
 * 贴纸在场景里走的是**构建期打好的图集**（doorDecals.webp + decal-atlas.json），
 * 运行时 DecalField 只认图集里有 UV 的 URL。也就是说「一张新图要能贴到门上」，
 * 前提是它先成为工程里的真实文件、并被 pack-decals.mjs 收进图集。
 * 浏览器做不到这件事（不能写工程目录、更不能重打图集），所以这层放在
 * dev server 的中间件里：写完文件立刻调一次 pack-decals，图集就绪，刷新即可用。
 *
 * ── 只在本地开发服务器存在 ──────────────────────────────────
 * `apply: 'serve'` + 只挂中间件，生产构建产物里既没有这个接口、
 * 也没有任何调用它的入口（前端另有 import.meta.env.DEV 兜底）。
 * 上传的图是**你自己的本地素材**，不会被访客看到，也不影响线上。
 *
 * ── 抠底算法（与之前手工处理那批素材同一套）───────────────
 *   1. 已经有透明通道的图（你自己抠好的 PNG）→ 直接沿用它的 alpha，不再抠
 *   2. 否则取四角颜色当背景色（挑「离另外三个角最近」的那个，避免主体压在
 *      某个角上时取错），从四条边界向内 flood fill，颜色距离 ≤ 容差的连通区
 *      判为背景
 *   3. alpha 走一遍 3×3 均值当羽化，去掉硬边锯齿
 *   4. 按非透明像素外接框裁边，四周留 CROP_MARGIN 的透明余量（给贴纸白边
 *      留生长空间，可以越出原图边界），宽度超过 MAX_W 的等比缩小
 *
 * 模式（请求里的 mode）：
 *   cut   —— 上面这套自动抠底，默认
 *   whole —— 整张直接用，不抠不裁。图本身就是一张完整贴纸 / 插画，
 *            或者背景太杂抠不干净时选这个
 *
 * 已知边界：自动抠底只适用于**纯色/近纯色背景**的图（生成图、白底商品图、截图）。
 * 复杂照片请用 whole 模式，或先在外部抠好、存透明 PNG 再上传。
 * ========================================================================== */

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import type { IncomingMessage } from 'node:http'
import { join } from 'node:path'
import sharp from 'sharp'
import type { Plugin } from 'vite'

/** 上传素材存到图集时的最大宽度（设备像素）；门宽约 1164 设备像素，0.3 门宽 ≈ 350 */
const MAX_W = 420
/** 抠背景的颜色容差（RGB 欧氏距离）。生成图的背景很匀，26 够用又不吃到主体 */
const TOLERANCE = 26
/**
 * 裁边时四周额外留的透明余量（原图像素）。
 *
 * 这不是随手加的边距：图集打包阶段要在这圈留白里长贴纸白边
 * （pack-decals.mjs 的 addWhiteEdge）。留 2px 时白边根本没地方长，
 * 上传的图贴到柜门上就像一张糊片；按 1024 宽缩到 420 算，28px → 约 11px 白边。
 */
const CROP_MARGIN = 28
/** 素材目录（相对工程根） */
const OBJ_DIR = 'public/assets/obj2'
/** 上传清单：pack-decals.mjs 会读它，把上传素材一起并进图集 */
const MANIFEST = 'scripts/assets/uploads.json'
/** 单张图的大小上限 */
const MAX_BYTES = 40 * 1024 * 1024

/**
 * 上传模式：
 *   `cut`   —— 自动抠掉纯色背景（默认，适合生成图 / 白底商品图 / 截图）
 *   `whole` —— 整张直接用，不抠也不裁（适合本身就是一张完整贴纸 / 插画的图，
 *              以及背景太杂、抠不干净的照片）
 */
type UploadMode = 'cut' | 'whole'

type UploadEntry = {
  url: string
  label: string
  maxW: number
  at: string
  w: number
  h: number
  cut: boolean
  /** 记录这次走的是哪条路，方便日后排查「为什么这张没有白边」 */
  mode?: UploadMode
}

type Prepared = {
  buffer: Buffer
  width: number
  height: number
  /** 这次是否真的做了抠底（用户已抠好的透明图 → false） */
  cut: boolean
}

function readManifest(root: string): UploadEntry[] {
  const p = join(root, MANIFEST)
  if (!existsSync(p)) return []
  try {
    const parsed: unknown = JSON.parse(readFileSync(p, 'utf8'))
    return Array.isArray(parsed) ? (parsed as UploadEntry[]) : []
  } catch {
    return []
  }
}

/* ── 抠底 ─────────────────────────────────────────────────── */

function dist(a: readonly number[], b: readonly number[]): number {
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

/** 取某个角上一小块的平均色 */
function cornerColor(
  data: Buffer,
  w: number,
  h: number,
  x0: number,
  y0: number,
  s: number,
): [number, number, number] {
  let r = 0
  let g = 0
  let b = 0
  let n = 0
  for (let y = y0; y < Math.min(y0 + s, h); y += 1) {
    for (let x = x0; x < Math.min(x0 + s, w); x += 1) {
      const o = (y * w + x) * 4
      r += data[o]
      g += data[o + 1]
      b += data[o + 2]
      n += 1
    }
  }
  return n ? [r / n, g / n, b / n] : [255, 255, 255]
}

/**
 * 背景色取样：四个角各取一块，挑「离另外三个角最近」的那个。
 * 主体压在某个角上时，那个角会和其它三个差很远，于是被自动排除。
 */
function pickBackground(data: Buffer, w: number, h: number): [number, number, number] {
  const s = Math.max(1, Math.min(8, Math.floor(Math.min(w, h) * 0.02)))
  const corners = [
    cornerColor(data, w, h, 0, 0, s),
    cornerColor(data, w, h, w - s, 0, s),
    cornerColor(data, w, h, 0, h - s, s),
    cornerColor(data, w, h, w - s, h - s, s),
  ]
  let best = 0
  let bestScore = Number.POSITIVE_INFINITY
  for (let i = 0; i < 4; i += 1) {
    let score = 0
    for (let j = 0; j < 4; j += 1) if (i !== j) score += dist(corners[i], corners[j])
    if (score < bestScore) {
      bestScore = score
      best = i
    }
  }
  return corners[best]
}

/** 从四条边界向内 flood fill，只吃掉与边界连通的背景，主体内部的同色区保留 */
function floodBackground(
  data: Buffer,
  w: number,
  h: number,
  bg: readonly number[],
  tol: number,
): Uint8Array {
  const n = w * h
  const alpha = new Uint8Array(n).fill(255)
  const seen = new Uint8Array(n)
  const stack = new Int32Array(n)
  let sp = 0
  const [br, bgc, bb] = bg
  const tol2 = tol * tol

  const fits = (i: number): boolean => {
    const o = i * 4
    const dr = data[o] - br
    const dg = data[o + 1] - bgc
    const db = data[o + 2] - bb
    return dr * dr + dg * dg + db * db <= tol2
  }
  const seed = (i: number) => {
    if (seen[i] === 1 || !fits(i)) return
    seen[i] = 1
    stack[sp] = i
    sp += 1
  }

  for (let x = 0; x < w; x += 1) {
    seed(x)
    seed((h - 1) * w + x)
  }
  for (let y = 0; y < h; y += 1) {
    seed(y * w)
    seed(y * w + w - 1)
  }

  while (sp > 0) {
    sp -= 1
    const i = stack[sp]
    alpha[i] = 0
    const x = i % w
    const y = (i - x) / w
    if (x > 0) seed(i - 1)
    if (x < w - 1) seed(i + 1)
    if (y > 0) seed(i - w)
    if (y < h - 1) seed(i + w)
  }
  return alpha
}

/** 3×3 均值羽化：纯内部仍是 255/0，只有边界一像素变软 */
function feather(alpha: Uint8Array, w: number, h: number): Uint8Array {
  const out = new Uint8Array(alpha.length)
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      let sum = 0
      let cnt = 0
      for (let dy = -1; dy <= 1; dy += 1) {
        const yy = y + dy
        if (yy < 0 || yy >= h) continue
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx
          if (xx < 0 || xx >= w) continue
          sum += alpha[yy * w + xx]
          cnt += 1
        }
      }
      out[y * w + x] = Math.round(sum / cnt)
    }
  }
  return out
}

/**
 * 「整张直接用」：原图一字不动，只缩放到入集尺寸。
 *
 * 用在两种图：本身就是一张完整贴纸 / 插画的（不该被拆开、也不该被抠掉背景），
 * 以及背景太杂、自动抠不干净的照片。有透明通道就保留，没有就是整块不透明。
 */
async function prepareWhole(input: Buffer): Promise<Prepared> {
  const meta = await sharp(input).rotate().metadata()
  const w = meta.width ?? 0
  const h = meta.height ?? 0
  if (w < 8 || h < 8) throw new Error('图片太小了（至少 8×8）')
  const scale = Math.min(1, MAX_W / w)
  const outW = Math.max(1, Math.round(w * scale))
  const outH = Math.max(1, Math.round(h * scale))
  let pipe = sharp(input).rotate().ensureAlpha()
  if (scale < 1) pipe = pipe.resize(outW, outH, { kernel: 'lanczos3', fit: 'fill' })
  const buffer = await pipe.webp({ quality: 92, alphaQuality: 100, effort: 5 }).toBuffer()
  return { buffer, width: outW, height: outH, cut: false }
}

async function prepareSticker(input: Buffer, mode: UploadMode): Promise<Prepared> {
  if (mode === 'whole') return prepareWhole(input)
  const { data, info } = await sharp(input)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const w = info.width
  const h = info.height
  const n = w * h
  if (w < 8 || h < 8) throw new Error('图片太小了（至少 8×8）')

  let soft = 0
  for (let i = 0; i < n; i += 1) if (data[i * 4 + 3] < 240) soft += 1
  /* 已经有 2% 以上的透明像素 → 用户自己抠好了，别再动它的 alpha */
  const alreadyCut = soft > n * 0.02

  let alpha: Uint8Array = new Uint8Array(n).fill(255)
  if (alreadyCut) {
    for (let i = 0; i < n; i += 1) alpha[i] = data[i * 4 + 3]
  } else {
    const bg = pickBackground(data, w, h)
    alpha = floodBackground(data, w, h, bg, TOLERANCE)
    let cleared = 0
    for (let i = 0; i < n; i += 1) if (alpha[i] === 0) cleared += 1
    if (cleared < n * 0.01) {
      throw new Error('这张图没有可以抠掉的纯色背景（可能本身就是透明底或背景太杂），请直接上传透明 PNG')
    }
    if (cleared > n * 0.985) throw new Error('几乎整张图都被当成背景了，背景太杂，自动抠不出来')
    alpha = feather(alpha, w, h)
  }

  /* 非透明像素的外接框 —— 顺手当作裁边 */
  let minX = w
  let minY = h
  let maxX = -1
  let maxY = -1
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (alpha[y * w + x] > 18) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) throw new Error('抠完之后什么都没剩下')

  /*
   * 裁边窗口**允许越出原图边界**，越界处填透明。
   * 这样即使主体紧贴原图边缘（自己抠好、裁得很紧的 PNG），也能凭空长出一圈
   * 透明留白，给图集阶段的白边用 —— 否则那种图上传上来就是没白边的糊片。
   */
  const M = CROP_MARGIN
  const x0 = minX - M
  const y0 = minY - M
  const cw = maxX - minX + 1 + M * 2
  const ch = maxY - minY + 1 + M * 2

  const rgba = Buffer.alloc(cw * ch * 4) // 全 0 = 全透明，越界部分就靠这个
  for (let y = 0; y < ch; y += 1) {
    const sy = y0 + y
    if (sy < 0 || sy >= h) continue
    for (let x = 0; x < cw; x += 1) {
      const sx = x0 + x
      if (sx < 0 || sx >= w) continue
      const s = (sy * w + sx) * 4
      const d = (y * cw + x) * 4
      rgba[d] = data[s]
      rgba[d + 1] = data[s + 1]
      rgba[d + 2] = data[s + 2]
      rgba[d + 3] = alpha[sy * w + sx]
    }
  }

  const scale = Math.min(1, MAX_W / cw)
  const outW = Math.max(1, Math.round(cw * scale))
  const outH = Math.max(1, Math.round(ch * scale))
  let pipe = sharp(rgba, { raw: { width: cw, height: ch, channels: 4 } })
  if (scale < 1) pipe = pipe.resize(outW, outH, { kernel: 'lanczos3', fit: 'fill' })
  const buffer = await pipe.webp({ quality: 92, alphaQuality: 100, effort: 5 }).toBuffer()

  return { buffer, width: outW, height: outH, cut: !alreadyCut }
}

/* ── 请求处理 ─────────────────────────────────────────────── */

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    req.on('data', (c: Buffer) => {
      size += c.length
      if (size > MAX_BYTES) {
        reject(new Error('图片超过 40MB'))
        req.destroy()
        return
      }
      chunks.push(c)
    })
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')))
    req.on('error', reject)
  })
}

type Send = (code: number, body: unknown) => void

async function handleUpload(req: IncomingMessage, root: string, send: Send) {
  let raw: string
  try {
    raw = await readBody(req)
  } catch (e) {
    return send(413, { ok: false, error: e instanceof Error ? e.message : '读取上传内容失败' })
  }

  let payload: { name?: string; data?: string; mode?: string }
  try {
    payload = JSON.parse(raw) as { name?: string; data?: string; mode?: string }
  } catch {
    return send(400, { ok: false, error: '请求格式不对' })
  }
  const mode: UploadMode = payload.mode === 'whole' ? 'whole' : 'cut'

  const m = /^data:image\/[a-z0-9.+-]+;base64,(.*)$/s.exec(payload.data ?? '')
  if (!m) return send(400, { ok: false, error: '只支持 PNG / JPG / WebP 图片' })
  const input = Buffer.from(m[1], 'base64')
  if (input.length < 64) return send(400, { ok: false, error: '文件是空的' })

  let prepared: Prepared
  try {
    prepared = await prepareSticker(input, mode)
  } catch (e) {
    return send(422, { ok: false, error: e instanceof Error ? e.message : '抠图失败' })
  }

  const base = (payload.name ?? 'sticker').replace(/\.[^.]+$/, '').trim()
  const label = base.slice(0, 24) || '素材'
  const slug = base.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'img'
  const file = `up-${slug}-${Date.now().toString(36)}.webp`
  const url = `/assets/obj2/${file}`

  try {
    writeFileSync(join(root, OBJ_DIR, file), prepared.buffer)
  } catch (e) {
    return send(500, { ok: false, error: e instanceof Error ? e.message : '写入文件失败' })
  }

  const entry: UploadEntry = {
    url,
    label,
    maxW: MAX_W,
    at: new Date().toISOString(),
    w: prepared.width,
    h: prepared.height,
    cut: prepared.cut,
    mode,
  }
  const list = [...readManifest(root), entry]
  try {
    writeFileSync(join(root, MANIFEST), JSON.stringify(list, null, 2) + '\n')
  } catch (e) {
    return send(500, { ok: false, error: e instanceof Error ? e.message : '写入素材清单失败' })
  }

  /* 图集必须当场重打：不做这一步，新素材在场景里取不到 UV，贴上去是空的 */
  const pack = spawnSync(process.execPath, [join(root, 'scripts/assets/pack-decals.mjs')], {
    cwd: root,
    encoding: 'utf8',
  })
  if (pack.status !== 0) {
    const tail = `${pack.stdout ?? ''}${pack.stderr ?? ''}`.trim().split('\n').slice(-4).join(' / ')
    return send(500, {
      ok: false,
      error: `素材已保存，但重打图集失败：${tail || '未知错误'}`,
      url,
    })
  }

  return send(200, { ok: true, ...entry })
}

/**
 * 删除一张上传素材：文件、清单、图集三处一起清。
 *
 * 为什么不能只删图片文件：素材清单还指着一个不存在的文件时，工作台素材库
 * 会出裂图，门上引用它的贴纸也会去请求一个 404。所以三处必须同步，
 * 最后再重打一次图集，让它的 UV 从 doorDecals.webp 里彻底消失。
 *
 * 只允许删 `/assets/obj2/up-*`：内置素材（stk*、cp-*、nz-*）是工程资产，
 * 工作台那边只做「从库里隐藏」，不动文件。
 */
async function handleDelete(req: IncomingMessage, root: string, send: Send) {
  let raw: string
  try {
    raw = await readBody(req)
  } catch (e) {
    return send(413, { ok: false, error: e instanceof Error ? e.message : '读取请求失败' })
  }

  let url: unknown
  try {
    url = (JSON.parse(raw) as { url?: unknown }).url
  } catch {
    return send(400, { ok: false, error: '请求格式不对' })
  }
  if (typeof url !== 'string' || !url.startsWith('/assets/obj2/up-')) {
    return send(400, { ok: false, error: '只能删除自己上传的素材' })
  }

  const list = readManifest(root)
  if (!list.some((x) => x.url === url)) {
    return send(404, { ok: false, error: '素材清单里没有这一张' })
  }

  const file = join(root, OBJ_DIR, url.split('/').pop() ?? '')
  try {
    if (existsSync(file)) unlinkSync(file)
  } catch (e) {
    return send(500, { ok: false, error: e instanceof Error ? e.message : '删除图片失败' })
  }

  try {
    writeFileSync(
      join(root, MANIFEST),
      JSON.stringify(list.filter((x) => x.url !== url), null, 2) + '\n',
    )
  } catch (e) {
    return send(500, { ok: false, error: e instanceof Error ? e.message : '更新素材清单失败' })
  }

  const pack = spawnSync(process.execPath, [join(root, 'scripts/assets/pack-decals.mjs')], {
    cwd: root,
    encoding: 'utf8',
  })
  if (pack.status !== 0) {
    const tail = `${pack.stdout ?? ''}${pack.stderr ?? ''}`.trim().split('\n').slice(-4).join(' / ')
    return send(500, { ok: false, error: `已删除，但重打图集失败：${tail || '未知错误'}` })
  }

  return send(200, { ok: true, url })
}

export default function studioUpload(): Plugin {
  return {
    name: 'studio-upload',
    /* 只作用于 dev server；vite preview / 生产构建里没有这个接口 */
    apply: 'serve',
    configureServer(server) {
      const root = server.config.root
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        if (!path.startsWith('/__studio/')) return next()

        const send: Send = (code, body) => {
          res.statusCode = code
          res.setHeader('Content-Type', 'application/json; charset=utf-8')
          res.setHeader('Cache-Control', 'no-store')
          res.end(JSON.stringify(body))
        }

        if (path === '/__studio/uploads' && req.method === 'GET') {
          send(200, { uploads: readManifest(root) })
          return
        }
        if (path === '/__studio/upload' && req.method === 'POST') {
          void handleUpload(req, root, send)
          return
        }
        if (path === '/__studio/delete-upload' && req.method === 'POST') {
          void handleDelete(req, root, send)
          return
        }
        send(404, { ok: false, error: '没有这个接口' })
      })
    },
  }
}
