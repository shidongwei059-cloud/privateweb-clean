import * as T from 'three'
import { features, hand, smooth } from './linen-relief.js'

const { sin, cos, min, max, sqrt } = Math
// Coordinates of the garment on the rail, in rooms/laundry.js.
export const hangerYaw = 0.133
export const firstContact = 0.24
const cx = -0.797,
  cz = -1.372,
  c = cos(hangerYaw),
  s = sin(hangerYaw)
const columns = 52
const stride = columns + 1

// Concentrate samples on the eyes, lips and fingertips. Every coarse edge
// stays on the original triangle, including at the placket and the sleeves.
function samples(counts, small) {
  const result = []
  for (const [i, count] of counts.entries()) {
    const n = small ? Math.round(count * 0.65) : count
    for (let k = 0; k < n; k++) result.push(i + k / n)
  }
  result.push(counts.length)
  return result
}

function restPoint(attribute, base, col, row, dest, i) {
  const a = Math.floor(col),
    b = Math.floor(row)
  const u = col - a,
    v = row - b
  const cell = base + a + stride * b
  // The triangles in a PlaneGeometry meet along the descending diagonal.
  const lower = u + v > 1
  const home = lower ? cell + stride + 1 : cell
  const dx = lower ? 1 - v : u
  const dy = lower ? 1 - u : v
  for (let k = 0; k < 3; k++) {
    const q = attribute.array
    const h = q[3 * home + k]
    dest[i + k] = h + (q[(cell + 1) * 3 + k] - h) * dx + (q[(cell + stride) * 3 + k] - h) * dy
  }
}

// Finite differences on the deformed surface. Blend back to the original
// garment's normals at the stitched edges and when it settles flat.
function normals(width, height, points, result, rest, edge, load) {
  const m = 3 * width
  for (let j = 1; j < height - 1; j++) {
    for (let i = 1; i < width - 1; i++) {
      const k = width * j + i,
        n = 3 * k
      const ax = points[n + 3] - points[n - 3],
        ay = points[n + 4] - points[n - 2],
        az = points[n + 5] - points[n - 1]
      const bx = points[n - m] - points[n + m],
        by = points[n - m + 1] - points[n + m + 1],
        bz = points[n - m + 2] - points[n + m + 2]
      const x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx
      const influence = load * edge[k]
      const amount = influence / sqrt(x * x + y * y + z * z + 1e-18)
      result[n] = rest[n] * (1 - influence) + x * amount
      result[n + 1] = rest[n + 1] * (1 - influence) + y * amount
      result[n + 2] = rest[n + 2] * (1 - influence) + z * amount
    }
  }
}

function panel(scene, source, start, offset, face, small) {
  const horizontal = [6, 10, 11, 11, 11, 11, 11, 11, 10, 6]
  const vertical = face ? [4, 6, 11, 18, 23, 24, 24, 22, 11, 5] : [10, 20, 22, 20, 20, 12, 8, 6]
  const xs = samples(horizontal, small)
  const ys = samples(vertical, small)
  const width = xs.length,
    height = ys.length,
    count = width * height
  const col = face ? columns - horizontal.length : 0,
    row = face ? 2 : 8
  const coarse = source.geometry
  const base = start + col + stride * row
  const g = new T.BufferGeometry()
  const indices = new Uint16Array((width - 1) * (height - 1) * 6)
  g.setIndex(new T.BufferAttribute(indices, 1))
  function channel(name, size, Type = Float32Array) {
    const a = new T.BufferAttribute(new Type(count * size), size, Type !== Float32Array)
    g.setAttribute(name, a)
    return a
  }
  const position = channel('position', 3),
    normal = channel('normal', 3),
    uv = channel('uv', 2)
  const tags = channel('info', 2),
    tint = channel('tint', 3, Uint8Array)
  channel('bakeUV', 2, Uint16Array)
  for (const a of [tags, tint, position, normal]) a.setUsage(T.DynamicDrawUsage)
  const points = position.array
  const rest = new Float32Array(3 * count),
    restN = new Float32Array(3 * count)
  const sample = () => new Float32Array(count)
  const field = {
    x: sample(),
    y: sample(),
    dome: sample(),
    contact: sample(),
    creases: sample(),
    relief: sample(),
    shadow: sample(),
    opening: sample(),
    jaw: sample(),
    edge: sample(),
    soak: sample(),
    active: sample(),
    trace: sample(),
  }
  const index = coarse.index,
    rows = []
  const mesh = new T.Mesh(g, source.material)
  mesh.frustumCulled = false
  let filled = 0
  function prepare(fraction) {
    const limit = min(height, Math.ceil(height * fraction))
    for (; filled < limit; filled++) {
      const j = filled
      for (let i = 0; i < width; i++) {
        const k = j * width + i
        const u = xs[i] / horizontal.length,
          v = ys[j] / vertical.length
        restPoint(coarse.attributes.position, base, xs[i], ys[j], rest, k * 3)
        restPoint(coarse.attributes.normal, base, xs[i], ys[j], restN, k * 3)
        const x = (u - 0.5) * 278
        const y = 2211 - ((row + ys[j]) * 1214) / 18 - (face ? 1736 : 1429)
        const shape = face ? features(x, y) : hand(x, y)
        const edge = smooth(min(u, 1 - u), 0.055, 0.212) * smooth(min(v, 1 - v), 0, 0.226)
        // Store one pose-independent profile per sample. No allocations
        // or evaluation of the anatomical surfaces during the struggle.
        field.x[k] = x
        field.y[k] = y
        field.dome[k] = shape.dome
        field.contact[k] = shape.contact
        field.creases[k] = shape.creases
        field.relief[k] = shape.relief
        field.shadow[k] = shape.shadow
        field.opening[k] = shape.opening
        field.jaw[k] = shape.jaw
        field.edge[k] = edge
        field.soak[k] = 0.1 + 0.65 * smooth(shape.dome + shape.creases, 4, 78) + 0.25 * shape.contact
        field.active[k] = face ? smooth(shape.dome, 31, 111) : smooth(y, 32, 136)
        field.trace[k] = shape.trace
        const across = cx + 0.001 * ((face ? x - 142 : x + 137) * c + 90 * s)
        uv.setXY(k, rest[k * 3] + (across - rest[k * 3]) * 0.65 * edge, rest[k * 3 + 1])
        tags.setX(k, 14)
        if (j && i) {
          const p = 6 * ((j - 1) * (width - 1) + i - 1)
          indices[p] = k - width - 1
          indices[p + 1] = k - 1
          indices[p + 2] = k - width
          indices[p + 3] = k - 1
          indices[p + 4] = k
          indices[p + 5] = k - width
        }
      }
    }
  }

  function attach() {
    normal.array.set(restN)
    scene.add(mesh)
    // Retire only the coarse triangles lying under this panel. No second
    // surface, depth offset or change to the collar, badge and other props.
    const length = 6 * horizontal.length
    for (let j = 0; j < vertical.length; j++) {
      const begin = offset + 6 * ((row + j) * columns + col)
      rows.push([begin, index.array.slice(begin, begin + length)])
      index.array.fill(start, begin, begin + length)
      index.addUpdateRange(begin, length)
    }
    index.needsUpdate = true
  }

  function pose(t, motion, flashes, turn) {
    const contactTime = face ? firstContact : 0.496
    // Spread the denser grid over the approach. Never install an unfinished panel.
    if (filled < height) prepare((t / contactTime) ** 1.2)
    if (t < contactTime) return
    if (!mesh.parent) attach()
    mesh.material = source.material
    const release = smooth(t, 2.55, 3.08)
    const surge = smooth(t, 0.845, 1.108)
    const load = !motion
      ? smooth(t, contactTime, 1.54) * (1 - smooth(t, 2.25, 3.44))
      : face
        ? (0.39 * smooth(t, contactTime, 0.79) + 0.61 * surge) * (1 - smooth(t, 2.54, 3.16))
        : smooth(t, contactTime, 0.724) * (1 - smooth(t, 2.67, 3.24))
    const press = !motion
      ? load
      : face
        ? (0.16 * smooth(t, 0.4, 0.94) + 0.84 * smooth(t, 0.937, 1.106)) * (1 - smooth(t, 2.588, 2.968))
        : smooth(t, 0.531, 0.718) * (1 - smooth(t, 2.736, 3.096))
    const gape = !motion
      ? 0.73
      : smooth(t, 0.987, 1.374) -
        0.52 * smooth(t, 1.61, 1.919) +
        0.48 * smooth(t, 1.932, 2.122) -
        0.72 * smooth(t, 2.55, 2.968)
    const tilt = !motion ? 0.105 : 0.071 + 0.06 * smooth(t, 0.66, 1.36) + 0.034 * sin(6.4 * t)
    const tremor = motion ? 0.93 * sin(37 * t) * sin(9.8 * t) : 0
    const slip = motion ? smooth(t, 2.318, 2.84) : 0
    const clutch = motion
      ? 1 - smooth(t, 0.55, 0.81) + smooth(t, 1.148, 1.63) - 0.87 * smooth(t, 1.73, 2.1) + 0.72 * slip
      : 0
    const lift = !motion ? 0 : face ? -27 * (1 - surge) + 9 * gape - 68 * release : 11 - 76 * slip
    const reach = motion ? 18 * surge * (1 - smooth(t, 1.14, 1.42)) + 9 * smooth(t, 1.85, 2.23) : 0
    const settle = motion ? smooth(t, 2.614, 2.95) * (1 - smooth(t, 2.97, 3.55)) : 0
    const damp = smooth(t, face ? 0.29 : 0.53, face ? 1.05 : 0.83) * (1 - smooth(t, 2.95, 3.55))
    const arrival = motion ? 1 - smooth(t, 0.674, 0.795) : 0
    const tear = 176 * (motion ? smooth(t, 1.18, 2.67) : 0)
    const yaw = turn * (motion ? 0.46 + 0.54 * surge : 1)
    const yawSin = sin(yaw),
      yawCos = cos(yaw) - 1
    for (let i = 0, k = 0; i < count; i++, k += 3) {
      const x = field.x[i],
        y = field.y[i],
        contact = field.contact[i],
        edge = field.edge[i]
      const pull = load * edge,
        active = field.active[i]
      const z = 94 + field.dome[i] + field.creases[i] + tremor * contact
      let px, py, dz
      if (face) {
        const detail = field.relief[i] - field.opening[i] * (14 + 23 * gape)
        // Form the face in the cloth at the initial viewing angle.
        // Once contact is made, it cannot follow the witness.
        px = x - 142 - tilt * y * contact + active * (yawCos * x + yawSin * (z + detail - 211))
        py = y + 1736 + (lift + tilt * x) * contact + 49 * (1 - gape) * field.jaw[i]
        dz = press * (detail + active * (reach + yawCos * (z + detail - 211) - yawSin * x))
      } else {
        // The heel slips first. The fingertips curl and hold briefly.
        px = x + 137 - 6 * slip - x * 0.19 * active * clutch
        py = y + 1429 + lift + active * (87 * slip * (1 - slip) - 16 * clutch)
        dz = press * (field.relief[i] + active * (tremor - 4 * clutch - 27 * arrival))
      }
      if (settle) dz += settle * 8 * sin(0.028 * y + 18 * t)
      dz *= edge
      points[k] = rest[k] + (cx + 0.001 * (px * c + z * s) - rest[k]) * pull + 0.001 * dz * s
      points[k + 1] = rest[k + 1] + (0.001 * py - rest[k + 1]) * pull
      points[k + 2] = rest[k + 2] + (cz + 0.001 * (z * c - px * s) - rest[k + 2]) * pull + 0.001 * dz * c
      // Even after losing purchase the tips leave a brief dark imprint.
      const stain = field.trace[i] * (face ? 0.58 * smooth(y + tear, 0, 16) : 0.65 * slip)
      const wet = damp * edge * field.soak[i]
      const occluded =
        edge * max(damp * stain, press * field.shadow[i], press * field.opening[i] * (0.54 + 0.46 * gape))
      const shade = (1 - 0.45 * wet + 0.13 * contact * wet) * (1 - 0.94 * occluded)
      tint.array[k] = 230 * shade * (1 - 0.125 * wet)
      tint.array[k + 1] = 223 * shade
      tint.array[k + 2] = 204 * shade * (1 + 0.085 * wet)
      tags.array[2 * i + 1] = 2 + wet * (flashes ? 1 : 0.28) * (1 - occluded)
    }
    normals(width, height, points, normal.array, restN, field.edge, min(1, 1.44 * load + 0.44 * settle))
    position.needsUpdate = normal.needsUpdate = tint.needsUpdate = tags.needsUpdate = true
  }
  return {
    pose,
    dispose() {
      for (const [begin, indices] of rows) {
        index.array.set(indices, begin)
        index.addUpdateRange(begin, indices.length)
      }
      if (rows.length) index.needsUpdate = true
      mesh.removeFromParent()
      g.dispose()
    },
  }
}

export function tailor(scene, room, small) {
  const source = scene.children.find((m) => m.geometry === room.geometry.cloth)
  const { start } = room.joints.coat.ranges[0]
  const offset = source.geometry.index.array.indexOf(start)
  const left = panel(scene, source, start, offset, true, small)
  const right = panel(scene, source, start, offset, false, small)
  return {
    pose(t, motion, flashes, turn) {
      left.pose(t, motion, flashes, turn)
      right.pose(t, motion, flashes, turn)
    },
    dispose() {
      left.dispose()
      right.dispose()
    },
  }
}
