import { BufferAttribute } from 'three'

// Insert light samples into large static panels *after* packing the light
// charts. Keep dynamic ranges and UV borders at their original offsets.
export function lightGrid(geometry, joints, charts) {
  const g = geometry.surface
  if (!g) return
  const attrs = g.attributes
  const movable = Object.values(joints).flatMap((j) => j.ranges.filter((r) => r.group === 'surface'))
  // The light charts use millimetres. Keep fine props and bevels as
  // authored and skip rods and rails that are too thin to show gradients.
  const pitch = 580
  const panels = []
  let extra = 0,
    count = g.index.count
  for (const { base, uv, offset, long, short, swap, n } of charts) {
    if (uv !== attrs.bakeUV || long < 940 || short < 165 || n !== 2) continue
    if (movable.some((r) => base + 4 > r.start && base < r.start + r.count)) continue
    const kind = attrs.info.getX(base)
    if (kind > 7 && kind !== 23) continue
    // Four vertices can also describe a folded or skewed decorative panel.
    // Only a parallelogram can be reconstructed from its first three corners.
    const pos = attrs.position.array
    if (
      ![0, 1, 2].every(
        (i) =>
          Math.abs(pos[3 * base + i] + pos[3 * base + i + 9] - pos[3 * base + i + 3] - pos[3 * base + i + 6]) <
          0.00001,
      )
    )
      continue
    const width = Math.ceil((swap ? short : long) / pitch)
    const height = Math.ceil((swap ? long : short) / pitch)
    panels.push({ base, offset, width, height })
    extra += (width + 1) * (height + 1) - 4
    count += 6 * (width * height - 1)
  }
  if (!extra) return
  panels.sort((a, b) => a.offset - b.offset)
  const start = attrs.position.count
  const vertices = start + extra
  const faces = vertices <= 65535 ? new Uint16Array(count) : new Uint32Array(count)
  let next = start,
    read = 0,
    write = 0
  const channels = []
  for (const [key, a] of Object.entries(attrs)) {
    const size = a.itemSize
    const array = new a.array.constructor(vertices * size)
    array.set(a.array)
    g.setAttribute(key, new BufferAttribute(array, size, a.normalized))
    channels.push({ array, size, round: a.normalized })
  }
  function interpolate(base, x, y) {
    const j = next++
    for (const { array, size, round } of channels) {
      for (let k = 0; k < size; k++) {
        const i = base * size + k
        const a = array[i],
          b = array[i + size],
          c = array[i + size * 2]
        const value = a + (b - a) * x + (c - a) * y
        array[j * size + k] = round ? Math.round(value) : value
      }
    }
    return j
  }
  for (const { base, offset, width, height } of panels) {
    faces.set(g.index.array.subarray(read, offset), write)
    write += offset - read
    read = offset + 6
    const row = new Array(width + 1)
    for (let y = 0; y <= height; y++) {
      let above
      for (let x = 0; x <= width; x++) {
        const point =
          (x === 0 || x === width) && (y === 0 || y === height)
            ? base + (x === width ? 1 : 0) + (y === height ? 2 : 0)
            : interpolate(base, x / width, y / height)
        if (y && x) {
          faces[write++] = above
          faces[write++] = row[x - 1]
          faces[write++] = row[x]
          faces[write++] = row[x - 1]
          faces[write++] = point
          faces[write++] = row[x]
        }
        above = row[x]
        row[x] = point
      }
    }
  }
  faces.set(g.index.array.subarray(read), write)
  g.setIndex(new BufferAttribute(faces, 1))
}
