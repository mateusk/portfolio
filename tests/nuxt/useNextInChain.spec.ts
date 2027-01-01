import { describe, expect, it } from 'vitest'
import { mockNuxtImport } from '@nuxt/test-utils/runtime'
import { useNextInChain } from '~/composables/useNextInChain'

// Same fixed sequence shape as useChainSequence.spec.ts: About -> Project A ->
// Project B -> Artwork A -> About.
mockNuxtImport('queryCollection', () => {
  return (name: 'projects' | 'artworks') => ({
    select: () => ({
      order: () => ({
        all: async () =>
          name === 'projects'
            ? [
                { slug: 'a', title: 'Project A', order: 1 },
                { slug: 'b', title: 'Project B', order: 2 },
              ]
            : [{ slug: 'a', title: 'Artwork A', order: 1 }],
      }),
    }),
  })
})

describe('useNextInChain', () => {
  it('resolves the following entry for a mid-sequence path', async () => {
    const { next } = await useNextInChain('/projects/a')
    expect(next.value).toEqual({ path: '/projects/b', title: 'Project B' })
  })

  it('goes from the last artwork to the home page, and from there to the first project', async () => {
    const { next: afterLast } = await useNextInChain('/artworks/a')
    expect(afterLast.value).toEqual({ path: '/', title: 'About' })
    const { next: afterHome } = await useNextInChain('/')
    expect(afterHome.value).toEqual({ path: '/projects/a', title: 'Project A' })
  })

  it('resolves undefined for a path that is not in the sequence at all', async () => {
    const { next } = await useNextInChain('/projects/does-not-exist')
    expect(next.value).toBeUndefined()
  })
})
