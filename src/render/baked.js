import { BufferAttribute, Vector3 } from 'three'

// This same layout is run offline by tools/bake.mjs. Never depend on GPU
// limits, random ordering, or floating-point sort keys when assigning charts.
const size = 2048
const pad = 2
const densities = {
  home: 68,
  office: 68,
  laundry: 64,
  archive: 52,
  zero: 38,
  ward: 64,
  wedding: 54,
  refuge: 62,
  cinema: 38,
  foyer: 50,
  booth: 60,
  wings: 56,
}

function faces(g, charts, bounds) {
  const { position, normal, info } = g.attributes
  const index = g.index.array
  // At 2048² the maximum coordinate error stays below 1/60 of a texel.
  const uv = new BufferAttribute(new Uint16Array(position.count * 2), 2, true)
  g.setAttribute('bakeUV', uv)
  const read = (i) => new Vector3().fromBufferAttribute(position, i)
  // BoxGeometry and PlaneGeometry use separate grids per face. A 3 x 3
  // grid is a bevelled panel; its central rectangle receives the lightmap,
  // while the outside bevels extend the same boundary texels.
  for (let i = 0; i < index.length; i += 3) {
    const base = index[i]
    if (index[i + 2] !== base + 1 || index[i + 1] !== index[i + 3] || index[i + 5] !== base + 1) continue
    const n = index[i + 1] - base
    if (n !== 2 && n !== 4) continue
    const count = (n - 1) * (n - 1) * 6
    if (index[i + 4] !== base + n + 1 || index[i + count - 2] !== base + n * n - 1) continue
    // Reject strips, cylinder caps and any shared vertices on a neighbouring grid.
    if (i + count < index.length && index[i + count] < base + n * n) continue
    if (i > 0 && index[i - 1] >= base) continue
    const kind = info.getX(base)
    // Keep lamps, windows, decals and powered CRTs at full intensity.
    if (kind === 8 || kind === 10 || kind === 11 || kind === 17) continue
    const j = base + (n === 4 ? 5 : 0)
    const origin = read(j)
    const u = read(j + 1).sub(origin),
      v = read(j + n).sub(origin)
    const a = Math.round(u.length() * 1000),
      b = Math.round(v.length() * 1000)
    if (Math.min(a, b) < 24 || a * b < 12000) continue
    const normalAxis = new Vector3().fromBufferAttribute(normal, j)
    // Omit the buried underside of the slab and the outer roof.
    if ((origin.y <= 0.01 && normalAxis.y < -0.99) || (origin.y > 2.98 && normalAxis.y > 0.99)) continue
    if (
      bounds &&
      ((normalAxis.x > 0.99 && origin.x > bounds.max.x - 0.15) ||
        (normalAxis.x < -0.99 && origin.x < bounds.min.x + 0.15) ||
        (normalAxis.z > 0.99 && origin.z > bounds.max.z - 0.15) ||
        (normalAxis.z < -0.99 && origin.z < bounds.min.z + 0.15))
    )
      continue
    // Reserve most of the resolution for the floor, furniture and interaction
    // surfaces. Paper spines, overhead beams and undersides need fewer texels.
    const scale = kind === 13 ? 0.38 : normalAxis.y < -0.95 ? 0.47 : origin.y > 3.79 ? 0.65 : 1
    const swap = b > a
    charts.push({
      offset: i,
      uv,
      base,
      n,
      origin,
      u: swap ? v : u,
      v: swap ? u : v,
      normal: normalAxis,
      swap,
      long: Math.round(scale * Math.max(a, b)),
      short: Math.round(scale * Math.min(a, b)),
    })
    i += count - 3
  }
}

function pack(charts, density) {
  const shelves = []
  let bottom = pad
  for (const c of charts) {
    const w = (c.w = Math.ceil((c.long * density) / 1000))
    const h = (c.h = Math.ceil((c.short * density) / 1000))
    if (w + 4 * pad > size) return false
    let row = shelves.find((r) => r.free >= w + 2 * pad)
    if (!row) {
      row = { y: bottom + pad, free: size - 2 * pad }
      shelves.push(row)
      bottom += h + 2 * pad
    }
    c.x = size - row.free
    c.y = row.y
    row.free -= w + 2 * pad
  }
  return bottom <= size - 18
}

export function prepareBake(id, geometry) {
  const charts = []
  geometry.floor?.computeBoundingBox()
  for (const name of ['surface', 'cloth', 'floor'])
    if (geometry[name]) faces(geometry[name], charts, geometry.floor?.boundingBox)
  charts.sort((a, b) => b.short - a.short || b.long - a.long)
  let density = densities[id] ?? 60
  while (!pack(charts, density)) {
    density -= 2
    if (density < 2) throw new Error('Room lightmap is full: ' + id)
  }
  for (const { uv, n, base, x, y, w, h, swap } of charts) {
    for (let j = 0; j < n * n; j++) {
      const a = j % n < n / 2 ? 0 : 1
      const b = j < (n * n) / 2 ? 0 : 1
      uv.setXY(base + j, (x + (swap ? b : a) * w) / size, 1 - (y + (swap ? a : b) * h) / size)
    }
  }
  return { size, pad, density, charts }
}
