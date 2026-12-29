// Rebuild offline after changing room geometry. Requires Embree 4, OpenMP
// and libwebp development packages. No native code ships in the game.
//
// c++ -O3 -std=c++17 -fopenmp tools/bake.cpp -lembree4 -lwebp -o /tmp/bake
// node tools/bake.mjs /tmp/bake [home office ...]
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { mkdirSync, writeFileSync } from 'node:fs'
import { builder } from '../src/render/kit.js'
import { prepareBake } from '../src/render/baked.js'

const ids = [
  'home',
  'office',
  'ward',
  'wedding',
  'zero',
  'archive',
  'laundry',
  'refuge',
  'cinema',
  'foyer',
  'booth',
  'wings',
]
const [program, ...args] = process.argv.slice(2)
if (!program) throw new Error('Supply the path to the compiled bake executable')
const target = fileURLToPath(new URL('../src/maps/ao/', import.meta.url))
mkdirSync(target, { recursive: true })

for (const id of args.length ? args : ids) {
  if (!ids.includes(id)) throw new Error('Unknown room ' + id)
  const { furnish } = await import('../src/rooms/' + id + '.js')
  const kit = builder()
  furnish(kit)
  const { geometry } = kit.finish()
  const { size, pad, density, charts } = prepareBake(id, geometry)
  // Stream triangles and chart frames, not raw Three.js objects. Keep
  // curved meshes as occluders even when they receive no chart themselves.
  const triangles = []
  for (const mesh of Object.values(geometry)) {
    const { position, info } = mesh.attributes
    const idx = mesh.index.array
    for (let i = 0; i < idx.length; i += 3) {
      if (info.getX(idx[i]) === 11) continue // transparent text decals
      for (let j = i; j < i + 3; j++) {
        const k = idx[j]
        triangles.push(position.getX(k), position.getY(k), position.getZ(k))
      }
    }
  }
  const values = charts.flatMap(({ x, y, w, h, origin, u, v, normal }) => [
    x,
    y,
    w,
    h,
    ...origin.toArray(),
    ...u.toArray(),
    ...v.toArray(),
    ...normal.toArray(),
  ])
  const header = new Uint32Array([size, pad, triangles.length / 9, charts.length])
  const input = Buffer.concat([
    Buffer.from(header.buffer),
    Buffer.from(new Float32Array(triangles).buffer),
    Buffer.from(new Float32Array(values).buffer),
  ])
  console.log(`${id} — ${density} texels/m, ${charts.length} charts, ${triangles.length / 9} triangles`)
  console.time(id)
  const result = spawnSync(program, [], {
    input,
    maxBuffer: 16 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'inherit'],
  })
  if (result.error) throw result.error
  if (result.status !== 0 || result.stdout.toString('ascii', 8, 12) !== 'WEBP')
    throw new Error('Failed to bake ' + id)
  writeFileSync(target + id + '.webp', result.stdout)
  console.timeEnd(id)
}
