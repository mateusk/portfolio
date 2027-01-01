import { expect, it } from 'vitest'
import { creditsLayout, linePosition, lineSegments } from '~/utils/projectLine'

it('keeps the line between 20% and 80%, always at the same place for a project', () => {
  const positions = Array.from({ length: 200 }, (_, i) => linePosition(`project-${i}`))
  expect(Math.min(...positions)).toBeGreaterThanOrEqual(20)
  expect(Math.max(...positions)).toBeLessThanOrEqual(80)
  expect(new Set(positions).size).toBeGreaterThan(20)
  expect(linePosition('medium')).toBe(linePosition('medium'))
})

it('breaks the line at every gap, also when they overlap or are out of order', () => {
  expect(lineSegments({ top: 0, bottom: 100 }, [
    { top: 60, bottom: 70 },
    { top: 20, bottom: 40 },
    { top: 30, bottom: 45 },
  ])).toEqual([{ top: 0, bottom: 20 }, { top: 45, bottom: 60 }, { top: 70, bottom: 100 }])
})

it('ignores gaps outside the line', () => {
  const line = { top: 10, bottom: 50 }
  expect(lineSegments(line, [{ top: 0, bottom: 5 }, { top: 60, bottom: 70 }])).toEqual([line])
  expect(lineSegments(line, [{ top: 0, bottom: 90 }])).toEqual([])
})

it('places credits the same way every time, with lines in both directions', () => {
  const places = creditsLayout(3, 'medium')
  expect(places).toEqual(creditsLayout(3, 'medium'))
  expect(new Set(places.map(place => place.vertical)).size).toBe(2)
  expect(places.every(({ position }) => position >= 0 && position <= 1)).toBe(true)
})
