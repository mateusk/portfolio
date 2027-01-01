import { expect, it } from 'vitest'
import { createFlickDetector } from '~/utils/flickDetector'

function firstFlick(deltas: number[]) {
  const detector = createFlickDetector()
  detector.follow(deltas[0]!)
  return deltas.slice(1).findIndex(delta => detector.isNewFlick(delta))
}

const momentum = Array.from({ length: 60 }, (_, i) => Math.max(1, Math.round(120 * 0.93 ** i)))

it('ignores fading momentum', () => {
  expect(firstFlick(momentum)).toBe(-1)
})

it('ignores one merged step and an even mouse wheel', () => {
  expect(firstFlick([...momentum.slice(0, 20), 70, ...momentum.slice(22)])).toBe(-1)
  expect(firstFlick(Array(30).fill(120))).toBe(-1)
})

it('notices a new flick while momentum is still running', () => {
  expect(firstFlick([...momentum.slice(0, 30), 8, 20, 45, 80])).toBeGreaterThan(28)
})

it('notices a change of direction', () => {
  expect(firstFlick([40, 35, -3])).toBe(1)
})
