import * as home from '../rooms/home.js'
import * as office from '../rooms/office.js'
import * as ward from '../rooms/ward.js'
import * as wedding from '../rooms/wedding.js'
import * as archive from '../rooms/archive.js'
import * as laundry from '../rooms/laundry.js'
import * as zero from '../rooms/zero.js'
import * as refuge from '../rooms/refuge.js'
import * as foyer from '../rooms/foyer.js'
import * as cinema from '../rooms/cinema.js'
import * as booth from '../rooms/booth.js'
import * as wings from '../rooms/wings.js'

export const rooms = {
  home,
  office,
  ward,
  wedding,
  archive,
  laundry,
  zero,
  refuge,
  foyer,
  cinema,
  booth,
  wings,
}
export const titles = {
  hall: '四楼外廊',
  home: '林家旧居',
  office: '值班室',
  ward: '旧病房',
  wedding: '喜堂',
  archive: '档案室',
  laundry: '洗衣房',
  zero: '第零层',
  refuge: '临时病房 · 1997',
  foyer: '售票前厅',
  cinema: '观众厅',
  booth: '放映间',
  wings: '舞台后台',
}
export const chapters = ['雨夜归来', '旧居来电', '夜班记录', '白衣红妆', '零层回声', '最后的广播']
export const floorRooms = ['home', 'office', 'ward', 'wedding', 'archive', 'laundry']
export const entrance = (door) => -3.1 + (door - 404) * 4
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
export const bearing = (a, b) => Math.atan2(a.x - b.x, a.z - b.z)
export const asPoint = ([x, y, z]) => ({ x, y, z })
export const doorNumber = (s, r) => Number(Object.keys(s.doors).find((k) => s.doors[k] === r))
export const locationName = (s, r) =>
  floorRooms.includes(r) ? doorNumber(s, r) + ' · ' + titles[r] : titles[r]
const hall = {
  bounds: [-1.135, -18.46, 1.107, 5.35],
  spawn: [0.015, 0, -0.107, -0.197],
  blocks: [
    [-0.94, -1.5, 0.46, 1.86],
    [-0.91, -3.13, 0.33, 0.28],
    ...Array.from({ length: 7 }, (_, j) => [1.17 - j * 0.11, -3.59 + j * 0.09, 0.124, 0.122]),
    ...[
      [-0.99, -5.55],
      [-0.98, -7.1],
      [-0.95, 3.95],
      [-0.93, -14.1],
      [0.96, 2.1],
    ].map(([x, z]) => [x, z, 0.38, 0.36]),
    ...[
      [-1.005, -11.35],
      [-0.971, -3.83],
      [-0.96, 4.82],
      [-0.93, -15.2],
    ].map(([x, z]) => [x, z, 0.46, 0.62]),
  ],
  spots: {
    ...Object.fromEntries(
      [401, 402, 403, 404, 405, 406].map((n) => [
        String(n),
        [1.105, 1.28, entrance(n) + (n === 404 ? 0.16 : 0), -Math.PI / 2],
      ]),
    ),
    lift: [0.13, 1.33, -18.61, 0],
    entry: [0.12, 1.34, 5.53, Math.PI],
    board: [1.096, 1.5, -9.66, -Math.PI / 2],
    loot1: [-0.974, 0.548, -3.83, 0],
    loot2: [-0.93, 0.548, -15.2, 0],
  },
}
export const layouts = { hall, ...Object.fromEntries(Object.entries(rooms).map(([k, v]) => [k, v.layout])) }
export const radius = 0.206
for (const [name, room] of Object.entries(layouts)) {
  room.solids = room.blocks.map(([x, z, w, d, h], i) => ({
    a: x - w * 0.5,
    b: z - d * 0.5,
    c: x + w * 0.5,
    d: z + d * 0.5,
    high: h
      ? h > 1.4
      : (name === 'home' && i < 2) ||
        (name === 'archive' && i < 6) ||
        (name === 'zero' && Math.max(w, d) > 1.2),
  }))
}
// Tests a segment against room dividers. Low furniture can be looked over.
function hits(o, x, z, dx, dz, margin) {
  const l = o.a - margin,
    r = o.c + margin,
    b = o.b - margin,
    t = o.d + margin
  if ((x < l && x + dx < l) || (x > r && x + dx > r) || (z < b && z + dz < b) || (z > t && z + dz > t))
    return false
  const k = dx ? 1 / dx : 1e12,
    j = dz ? 1 / dz : 1e12
  let m = (l - x) * k,
    n = (r - x) * k,
    p = (b - z) * j,
    q = (t - z) * j
  return Math.max(0, Math.min(m, n), Math.min(p, q)) <= Math.min(1, Math.max(m, n), Math.max(p, q))
}
export function clear(room, from, to, margin = 0, all = false) {
  const { x, z } = from,
    dx = to.x - x,
    dz = to.z - z
  for (const s of layouts[room].solids) {
    if (!all && !s.high) continue
    if (!all && to.x >= s.a - 0.03 && to.x <= s.c + 0.03 && to.z >= s.b - 0.03 && to.z <= s.d + 0.03) continue
    if (hits(s, x, z, dx, dz, margin)) return false
  }
  return true
}
export function free(room, x, z, r = radius) {
  const {
    bounds: [a, b, c, d],
    solids,
  } = layouts[room]
  if (x < a + r || z < b + r || x > c - r || z > d - r) return false
  for (const o of solids) {
    if (x < o.a - r || x > o.c + r || z < o.b - r || z > o.d + r) continue
    if ((x - clamp(x, o.a, o.c)) ** 2 + (z - clamp(z, o.b, o.d)) ** 2 < r * r - 0.000001) return false
  }
  return true
}
// Swept substeps and circular contact resolution preserve sliding along cabinet edges.
export function slide(p, dx, dz, r = radius) {
  const {
    bounds: [a, b, c, d],
    solids,
  } = layouts[p.room]
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.075))
  for (let i = 0; i < n; i++) {
    let x = p.x + dx / n,
      z = p.z + dz / n
    for (let repeat = 0; repeat < 3; repeat++) {
      x = clamp(x, a + r, c - r)
      z = clamp(z, b + r, d - r)
      let blocked = false
      for (const o of solids) {
        if (x < o.a - r || x > o.c + r || z < o.b - r || z > o.d + r) continue
        const px = x - clamp(x, o.a, o.c),
          pz = z - clamp(z, o.b, o.d)
        const len = Math.hypot(px, pz)
        if (len < r && len > 1e-6) {
          x += (px * (r - len)) / len
          z += (pz * (r - len)) / len
          blocked = true
        }
      }
      if (!blocked) break
    }
    if (free(p.room, x, z, r - 0.0008)) {
      p.x = x
      p.z = z
    } else if (free(p.room, p.x + dx / n, p.z, r)) p.x += dx / n
    else if (free(p.room, p.x, p.z + dz / n, r)) p.z += dz / n
  }
}

// Build navigation from the exact same solids used for players and validation.
const grids = new Map()
export function navigation(room) {
  if (grids.has(room)) return grids.get(room)
  const {
    bounds: [a, b, c, d],
  } = layouts[room]
  const size = 0.19,
    cols = Math.ceil((c - a) / size),
    rows = Math.ceil((d - b) / size)
  const nodes = new Array(cols * rows).fill(null),
    pool = []
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < cols; col++) {
      const x = a + (col + 0.5) * size,
        z = b + (row + 0.5) * size,
        id = row * cols + col
      if (!free(room, x, z, radius + 0.018)) continue
      const node = { x, z, id, next: [] }
      nodes[id] = node
      pool.push(node)
      for (const other of [id - 1, id - cols, id - cols - 1, id - cols + 1]) {
        const n = nodes[other]
        if (n && dist(n, node) < size * 1.5 && clear(room, n, node, radius * 0.82, true)) {
          node.next.push(n)
          n.next.push(node)
        }
      }
    }
  function near({ x, z }) {
    let m = Infinity,
      best = pool[0]
    for (const n of pool) {
      const v = (x - n.x) ** 2 + (z - n.z) ** 2
      if (v < m) {
        m = v
        best = n
      }
    }
    return best
  }
  function path(from, to) {
    const start = near(from),
      end = near(to)
    if (start === end) return [end]
    const prev = new Int32Array(nodes.length).fill(-1)
    prev[start.id] = start.id
    const q = [start]
    for (let i = 0; i < q.length; i++) {
      for (const n of q[i].next) {
        if (prev[n.id] !== -1) continue
        prev[n.id] = q[i].id
        if (n === end) {
          const route = []
          for (let t = end; t !== start; t = nodes[prev[t.id]]) route.push(t)
          return route.reverse()
        }
        q.push(n)
      }
    }
    return []
  }
  const grid = { pool, near, path }
  grids.set(room, grid)
  return grid
}
export function waypoint(room, from, to) {
  if (clear(room, from, to, 0.19, true)) return to
  const path = navigation(room).path(from, to)
  if (!path.length) return null
  for (let j = Math.min(10, path.length - 1); j >= 0; j--) {
    if (clear(room, from, path[j], 0.18, true)) return path[j]
  }
  return path[0]
}
