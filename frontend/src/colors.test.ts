// @vitest-environment node
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, test } from 'vitest'

const css = readFileSync(fileURLToPath(new URL('./index.css', import.meta.url)), 'utf8')

/** The colors set in the block that starts with this, by name. */
function colorsIn(start: string) {
  const block = css.split(start)[1]?.split('\n}')[0] ?? ''
  return Object.fromEntries(
    [...block.matchAll(/--color-([a-z-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  )
}

const light = colorsIn('@theme {')
const dark = colorsIn("[data-mode='dark'] {")

/** The same in both modes, with the same text on them. Every other color is named for a job, and changes. */
const FIXED = ['white', 'midnight', 'slate', 'sea', 'sea-hover', 'marigold', 'coral', 'cerulean', 'raspberry', 'delete']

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

const INKS = ['ink', 'muted', 'sea-ink', 'marigold-ink', 'coral-ink', 'cerulean-ink', 'raspberry-ink']

const fixed = Object.fromEntries(FIXED.map((name) => [name, light[name]]))
const MODES = { light, dark: { ...fixed, ...dark } }

/** Text, and what it's on. */
const PAIRS = [
  ...INKS.flatMap((ink) => [
    [ink, 'page'],
    [ink, 'panel'],
  ]),
  ['ink', 'lifted'],
  ['muted', 'lifted'],
  ['ink', 'soft'],
  ['midnight', 'sea'],
  ['midnight', 'sea-hover'],
  ['white', 'delete'],
  ['on-selected', 'selected'],
  ['raspberry-ink', 'raspberry-tint'],
  ['ink', 'raspberry-tint'],
  ['on-won', 'won'],
]

describe.each(['light', 'dark'] as const)('in %s mode', (mode) => {
  test.each(PAIRS)('%s is readable on %s', (text, surface) => {
    expect(contrast(MODES[mode][text], MODES[mode][surface])).toBeGreaterThanOrEqual(4.5)
  })
})

test('every color named for a job has a dark value, and no other does', () => {
  const jobs = Object.keys(light).filter((name) => !FIXED.includes(name))
  expect(Object.keys(dark).sort()).toEqual(jobs.sort())
})
