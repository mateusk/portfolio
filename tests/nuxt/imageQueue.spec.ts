import { describe, expect, it, vi } from 'vitest'
import { createImageQueue } from '~/utils/imageQueue'

describe('createImageQueue', () => {
  it('shows every image once before repeating the same order', async () => {
    const next = createImageQueue(['a', 'b', 'c'], async url => url)
    const first = [await next(), await next(), await next()]
    const second = [await next(), await next(), await next()]

    expect([...first].sort()).toEqual(['a', 'b', 'c'])
    expect(second).toEqual(first)
  })

  it('drops images that fail to load and never retries them', async () => {
    const load = vi.fn(async (url: string) => {
      if (url === 'missing') throw new Error('404')
      return url
    })
    const next = createImageQueue(['a', 'missing', 'b'], load)
    const shown = [await next(), await next(), await next(), await next()]

    expect(new Set(shown)).toEqual(new Set(['a', 'b']))
    expect(load.mock.calls.filter(([url]) => url === 'missing')).toHaveLength(1)
  })

  it('returns null when there is nothing new to show', async () => {
    const single = createImageQueue(['a', 'a'], async url => url)
    expect(await single()).toBe('a')
    expect(await single()).toBeNull()

    const broken = createImageQueue(['a'], () => Promise.reject(new Error('404')))
    expect(await broken()).toBeNull()
  })
})
