// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'

const css = readFileSync(fileURLToPath(new URL('./index.css', import.meta.url)), 'utf8')

function color(name: string) {
  const hex = css.match(new RegExp(`--color-${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1]
  if (!hex) throw new Error(`No color called ${name}`)
  return hex
}

/** Contrast between two colors, as WCAG works it out. */
function contrast(a: string, b: string) {
  const [light, dark] = [a, b]
    .map((hex) => {
      const [r, g, b] = [1, 3, 5]
        .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    })
    .sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

const inks = ['midnight', 'slate', 'sea-ink', 'marigold-ink', 'coral-ink', 'cerulean-ink', 'raspberry-ink']

test.each(inks)('%s is readable as small text on white and on the page', (ink) => {
  expect(contrast(color(ink), color('white'))).toBeGreaterThanOrEqual(4.5)
  expect(contrast(color(ink), color('page'))).toBeGreaterThanOrEqual(4.5)
})

test('button text is readable', () => {
  expect(contrast(color('midnight'), color('sea'))).toBeGreaterThanOrEqual(4.5)
  expect(contrast(color('midnight'), color('sea-hover'))).toBeGreaterThanOrEqual(4.5)
  expect(contrast(color('white'), color('raspberry-ink'))).toBeGreaterThanOrEqual(4.5)
})

test('the late badge is readable', () => {
  expect(contrast(color('raspberry-ink'), color('raspberry-tint'))).toBeGreaterThanOrEqual(4.5)
})
