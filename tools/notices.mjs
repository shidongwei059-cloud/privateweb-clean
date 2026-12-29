// Include exact license texts in both the project and the in-game credits.
import { readFile, writeFile } from 'node:fs/promises'
const root = new URL('../', import.meta.url)
const read = async (path) => (await readFile(new URL(path, root), 'utf8')).trim().replaceAll('\r\n', '\n')
const parts = ['第零层 · 雨夜筒子楼\nThird-party notices for the game and its server']
for (const [name, role] of [
  ['three', 'WebGL rendering, geometry, and animation'],
  ['uqr', 'Local QR code generation'],
  ['ws', 'WebSocket server'],
  ['vite', 'Web entry and module loading helpers'],
]) {
  const dir = 'node_modules/' + name + '/'
  const { version } = JSON.parse(await read(dir + 'package.json'))
  const text = await read(dir + (name === 'vite' ? 'LICENSE.md' : 'LICENSE'))
  parts.push(
    name + ' ' + version + ' · ' + role + '\n\n' + text.split('# Licenses of bundled dependencies')[0].trim(),
  )
}
parts.push(await read('src/voices/credits.txt'))
await writeFile(
  new URL('THIRD_PARTY_NOTICES.txt', root),
  parts.join('\n\n------------------------------------------------------------\n\n') + '\n',
)
