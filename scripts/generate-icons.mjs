import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')
const svg = join(dir, 'icon.svg')

const targets = [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]

for (const [file, size] of targets) {
  await sharp(svg, { density: 384 }).resize(size, size).png().toFile(join(dir, file))
  console.log('wrote', file)
}
