import { chromium } from 'playwright'

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'
const browser = await chromium.launch({ headless: true, executablePath: EDGE })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('http://127.0.0.1:5180/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(9000)

// 诊断：把粒子强制成纯红完全不透明，看它们到底在不在画面上、在哪一层
const diag = await page.evaluate(() => {
  const ps = Array.from(document.querySelectorAll('.amb__p'))
  ps.forEach((p) => {
    p.style.setProperty('animation', 'none')
    p.style.setProperty('opacity', '1')
    p.style.setProperty('background', '#ff0033')
    p.style.setProperty('filter', 'none')
  })
  const first = ps[0]
  const r = first.getBoundingClientRect()
  const cs = getComputedStyle(first)
  // 看它上面盖了什么
  const stack = document.elementsFromPoint(r.left + r.width / 2, r.top + r.height / 2).map((e) => e.className || e.tagName)
  return {
    count: ps.length,
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    zIndex: cs.zIndex,
    parentZ: getComputedStyle(first.parentElement).zIndex,
    stack,
  }
})
console.log(JSON.stringify(diag, null, 2))
await page.screenshot({ path: '_diag-particles.png' })
await browser.close()
