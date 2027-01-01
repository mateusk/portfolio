import { describe, expect, it } from 'vitest'
import { floatingLayout } from '~/utils/floatingLayout'

describe('floatingLayout', () => {
  it('gives the same layout for the same seed and another one for a different seed', () => {
    expect(floatingLayout(6, 'inspark')).toEqual(floatingLayout(6, 'inspark'))
    expect(floatingLayout(6, 'inspark')).not.toEqual(floatingLayout(6, 'medium'))
  })

  it('keeps every image inside the gallery and mixes sizes and speeds', () => {
    for (const seed of ['inspark', 'medium', 'gude', 'monomyth']) {
      const layout = floatingLayout(6, seed)
      for (const item of layout) expect(item.inset + item.width).toBeLessThanOrEqual(100)
      const widths = layout.map(item => item.width)
      expect(Math.max(...widths) - Math.min(...widths)).toBeGreaterThan(15)
      expect(new Set(layout.map(item => item.speed)).size).toBe(6)
    }
  })
})
