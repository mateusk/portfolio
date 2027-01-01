import { isNavigationFailure, NavigationFailureType } from 'vue-router'

export interface ChainEntry {
  path: string
  title: string
}

export async function useChainSequence() {
  return useAsyncData('chain-sequence', async () => {
    const [projects, artworks] = await Promise.all([
      queryCollection('projects').select('slug', 'title', 'order').order('order', 'ASC').all(),
      queryCollection('artworks').select('slug', 'title', 'order').order('order', 'ASC').all(),
    ])

    // The home page comes back at the end, so that the pages go round.
    const about = { path: '/', title: 'About' }
    return [
      about,
      ...projects.map(project => ({ path: `/projects/${project.slug}`, title: project.title })),
      ...artworks.map(artwork => ({ path: `/artworks/${artwork.slug}`, title: artwork.title })),
      about,
    ] satisfies ChainEntry[]
  })
}

export function useScrollDirection() {
  return useState<'up' | 'down' | null>('scroll-chain-direction', () => null)
}

function useIsChainNavigating() {
  return useState('scroll-chain-navigating', () => false)
}

export async function useScrollChainNavigation() {
  const route = useRoute()
  const direction = useScrollDirection()
  const isNavigating = useIsChainNavigating()
  const { data: sequence } = await useChainSequence()

  function neighbour(dir: 'up' | 'down') {
    const seq = sequence.value ?? []
    const currentIndex = seq.findIndex(entry => entry.path === route.path)
    if (currentIndex === -1) return undefined
    return seq[dir === 'down' ? currentIndex + 1 : currentIndex - 1]
  }

  function canNavigate(dir: 'up' | 'down') {
    return !isNavigating.value && !!neighbour(dir)
  }

  async function navigate(dir: 'up' | 'down') {
    const target = neighbour(dir)
    if (isNavigating.value || !target) return

    isNavigating.value = true
    direction.value = dir
    let failed = true
    try {
      const failure = await navigateTo(target.path)
      // Duplicated: the same page is already on its way, just slow to load.
      failed = !!failure && !isNavigationFailure(failure, NavigationFailureType.duplicated)
    }
    finally {
      // The page transition clears the direction, but without one nothing would.
      if (failed) direction.value = null
      setTimeout(() => {
        isNavigating.value = false
      }, 700)
    }
  }

  return { navigate, canNavigate, direction }
}
