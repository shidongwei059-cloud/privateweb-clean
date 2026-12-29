// Rasterize the hand-drawn SVG seal for mobile home screens.
import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const icon = await readFile(new URL('../src/ui/seal.svg', import.meta.url), 'utf8')
const out = new URL('../public/assets/', import.meta.url)
await mkdir(out, { recursive: true })
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.setContent(
    '<style>body{margin:0;background:#101211;display:grid;place-items:center;min-height:100vh}svg{width:88vw;height:88vh}</style>' +
      icon,
  )
  for (const size of [192, 512]) {
    await page.setViewportSize({ width: size, height: size })
    await page.screenshot({ path: fileURLToPath(new URL('seal' + size + '.png', out)) })
  }
} finally {
  await browser.close()
}
