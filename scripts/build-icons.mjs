// Renders src/app/icon.svg into the PNG / ICO sizes browsers and phones ask for.
// Run: node scripts/build-icons.mjs  (re-run after editing the SVG)
import { readFileSync, writeFileSync } from 'node:fs'
import sharp from 'sharp'

const svg = readFileSync('src/app/icon.svg')
// iOS rounds the corners itself and shows transparency as black: fill the tile edge to edge.
const square = Buffer.from(
  svg.toString().replace('<rect width="512" height="512" rx="112"', '<rect width="512" height="512" rx="0"'),
)

const png = (src, size) => sharp(src, { density: 384 }).resize(size, size).png().toBuffer()

writeFileSync('src/app/apple-icon.png', await png(square, 180))
writeFileSync('public/icon-192.png', await png(svg, 192))
writeFileSync('public/icon-512.png', await png(svg, 512))
writeFileSync('public/icon-maskable-512.png', await png(square, 512))

// favicon.ico holding PNG images (supported by every current browser).
const sizes = [16, 32, 48]
const images = await Promise.all(sizes.map((s) => png(svg, s)))
const header = Buffer.alloc(6)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(sizes.length, 4)
let offset = 6 + 16 * sizes.length
const entries = sizes.map((s, i) => {
  const e = Buffer.alloc(16)
  e.writeUInt8(s, 0)
  e.writeUInt8(s, 1)
  e.writeUInt16LE(1, 4)
  e.writeUInt16LE(32, 6)
  e.writeUInt32LE(images[i].length, 8)
  e.writeUInt32LE(offset, 12)
  offset += images[i].length
  return e
})
writeFileSync('src/app/favicon.ico', Buffer.concat([header, ...entries, ...images]))
console.log('icons written')
