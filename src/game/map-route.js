import { clear, free, layouts, navigation, radius } from './world.js'

// Keep the line on the same walkable floor as the player's feet. The fast
// rectangle test is conservative at rounded corners, especially mid-slide.
function walkable(room, from, to) {
  if (clear(room, from, to, radius, true)) return true
  if (!clear(room, from, to, 0, true)) return false
  // Both endpoints are free. When a segment misses a rectangle the
  // remaining closest pairs can only involve a corner of that rectangle.
  const dx = to.x - from.x,
    dz = to.z - from.z
  for (const { a, b, c, d } of layouts[room].solids) {
    for (const x of [a, c])
      for (const z of [b, d]) {
        const t = ((x - from.x) * dx + (z - from.z) * dz) / (dx * dx + dz * dz)
        if (t <= 0 || t >= 1) continue
        if ((from.x + t * dx - x) ** 2 + (from.z + t * dz - z) ** 2 < radius ** 2 - 1e-6) return false
      }
  }
  return true
}

// A player can slide into a recess narrower than a grid cell. Look for a
// short, unobstructed step back onto the navigation mesh before drawing.
function approach(p, grid, end) {
  const pathFrom = (point) => {
    const start = grid.near(point)
    if (!walkable(p.room, point, start)) return []
    const path = grid.path(start, end)
    return path.length ? [start, ...path] : []
  }
  const direct = pathFrom(p)
  if (direct.length) return direct
  for (const [dx, dz] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    for (let t = 0.08; t <= 2; t += 0.08) {
      const turn = { x: p.x + t * dx, z: p.z + t * dz }
      if (!free(p.room, turn.x, turn.z) || !walkable(p.room, p, turn)) break
      const path = pathFrom(turn)
      if (path.length) return [turn, ...path]
    }
  }
  return []
}

export function mapRoute(p, key) {
  const { room } = p
  const spot = layouts[room].spots[key]
  if (!spot || p.hidden || p.down) return []
  // The spot's yaw is the intended viewing direction. Approach from its
  // front, never from the other side of a wall or the back of a cabinet.
  const [x, , z, yaw] = spot
  const grid = navigation(room)
  const end = grid.near({ x: x + Math.sin(yaw) * 0.7, z: z + Math.cos(yaw) * 0.7 })
  if (walkable(room, p, end)) return [p, end]
  const nodes = approach(p, grid, end)
  if (!nodes.length) return []
  // Remove the grid's stair-steps only where the player's full width fits.
  const route = [p]
  for (let i = 0; i < nodes.length;) {
    let j = nodes.length - 1
    while (j >= i && !walkable(room, route.at(-1), nodes[j])) j--
    if (j < i) return []
    route.push(nodes[j])
    i = j + 1
  }
  return route
}
