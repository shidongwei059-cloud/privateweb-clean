// Build a self-contained Node server alongside the editable project, so the
// recipient can play co-op without downloading packages on the host computer.
import { build } from 'esbuild'
import { zipSync } from 'fflate'
import { readFile, readdir, mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const out = resolve(process.argv[2] || join(root, 'release'))
const files = {}
const add = (name, content, executable = false) => {
  const bytes = typeof content === 'string' ? Buffer.from(content, 'utf8') : content
  const level = /\.(webp|mp3|gz|png|jpg|pdf)$/.test(name) ? 0 : 7
  files['FloorZero/' + name] = [bytes, { level, os: 3, attrs: (executable ? 0o100755 : 0o100644) << 16 }]
}
async function include(name) {
  const entries = await readdir(join(root, name), { withFileTypes: true })
  for (const file of entries.sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const route = name + '/' + file.name
    if (file.name.startsWith('.')) continue
    if (file.isDirectory()) await include(route)
    else if (
      file.isFile() &&
      /\.(js|mjs|css|txt|js\.gz|css\.gz|svg|png|webp|mp3|vert|frag|glsl|html|cpp|md|webmanifest)$/.test(route)
    ) {
      add(route, await readFile(join(root, route)))
    }
  }
}

const server = await build({
  absWorkingDir: root,
  entryPoints: ['server.js'],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'node',
  target: 'node22',
  minify: true,
  legalComments: 'inline',
  banner: {
    js: "// Floor Zero · See THIRD_PARTY_NOTICES.txt\nimport { createRequire as makeRequire } from 'node:module'; const require=makeRequire(import.meta.url);",
  },
})
for (const name of ['src', 'tools', 'public', 'tests', 'dist']) await include(name)
for (const file of [
  'docs/FieldGuide.pdf',
  'docs/corridor.jpg',
  'docs/foyer.jpg',
  'docs/phone.jpg',
  'index.html',
  'server.js',
  'socket-server.js',
  'vite.config.js',
  'package.json',
  'package-lock.json',
  '.gitignore',
  '.prettierrc.json',
  'THIRD_PARTY_NOTICES.txt',
  'README.md',
]) {
  add(file, await readFile(join(root, file)))
}
const offline = await readFile(join(root, 'offline/index.html'))
const sampler = await readFile(join(root, 'dist/try/index.html'))
add('offline/index.html', offline)
add('play.mjs', server.outputFiles[0].contents)
add(
  'Run-Game.cmd',
  [
    '@echo off',
    'setlocal',
    'cd /d "%~dp0"',
    'where node >nul 2>nul',
    'if errorlevel 1 (',
    '  echo Install Node.js 22.12 or newer before running the game server.',
    '  pause',
    '  exit /b 1',
    ')',
    'node play.mjs',
    'if errorlevel 1 pause',
    '',
  ].join('\r\n'),
)
add(
  'Run-Game.command',
  [
    '#!/bin/sh',
    'cd "$(dirname "$0")" || exit 1',
    'if ! command -v node >/dev/null 2>&1; then',
    '  echo "Install Node.js 22.12 or newer before running the game server."',
    '  exit 1',
    'fi',
    'exec node play.mjs',
    '',
  ].join('\n'),
  true,
)

const archive = zipSync(files)
await mkdir(out, { recursive: true })
await Promise.all([
  writeFile(join(out, 'FloorZero.html'), offline),
  writeFile(join(out, 'Trial.html'), sampler),
  writeFile(join(out, 'FloorZero.zip'), archive),
])
console.log('单人离线版', join(out, 'FloorZero.html'), offline.length, 'bytes')
console.log('试胆版', join(out, 'Trial.html'), sampler.length, 'bytes')
console.log('联机与源码包', join(out, 'FloorZero.zip'), archive.length, 'bytes')
