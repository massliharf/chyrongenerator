import { readFileSync } from 'node:fs'
import { parse } from 'opentype.js'
import { describe, expect, it } from 'vitest'
import { outline, pathData, type Fonts } from '../src/studio/fonts'

const load = (file: string) => {
  const buf = readFileSync(file)
  return parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
}
const bangers = load('node_modules/@fontsource/bangers/files/bangers-latin-400-normal.woff')
const inter = load('node_modules/@fontsource/inter/files/inter-latin-800-normal.woff')
const fonts: Fonts = { main: bangers, subtitle: inter, extended: inter }

describe('glyph path data', () => {
  it('never contains NaN, for every letter at the sizes the studio draws', () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#$%&()*+,/<>?'
    for (const size of [20, 63, 100, 166.4, 250]) {
      for (const ch of chars) {
        const { d } = outline(ch, size, fonts)
        expect(d, `${ch} at ${size}`).not.toMatch(/NaN|undefined|Infinity/)
      }
    }
  })

  it('keeps Bangers J and U whole (the After hours template broke them)', () => {
    for (const ch of ['J', 'U', 'P']) {
      const { d } = outline(ch, 166.4, fonts)
      const numbers = d.match(/-?\d+(\.\d+)?/g) ?? []
      const glyph = bangers.charToGlyph(ch).getPath(0, 0, 166.4)
      const expected = glyph.commands.reduce(
        (n, c) => n + (c.type === 'Q' ? 4 : c.type === 'C' ? 6 : c.type === 'Z' ? 0 : 2),
        0,
      )
      expect(numbers.length).toBe(expected)
    }
  })

  it('writes a number for every coordinate, even a missing one', () => {
    const path = bangers.charToGlyph('I').getPath(0, 0, 50)
    expect(pathData(path)).not.toMatch(/NaN/)
  })
})
