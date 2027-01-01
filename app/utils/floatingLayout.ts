export interface FloatingItem {
  side: 'left' | 'right'
  /** Distance from that side, in % of the gallery width. */
  inset: number
  /** Width, in % of the gallery width. */
  width: number
  /** How far it moves up beside the previous image, as a fraction of its own height. */
  lift: number
  /** Extra movement per pixel of scroll. Larger images look closer, so they move faster. */
  speed: number
  zIndex: number
}

// Small seeded generator (mulberry32). The server and the browser must agree
// on the "random" layout, otherwise hydration would not match.
export function seededRandom(seed: string) {
  let state = 0
  for (const char of seed) state = Math.imul(state, 31) + char.charCodeAt(0) | 0
  return () => {
    state = state + 0x6D2B79F5 | 0
    let t = Math.imul(state ^ state >>> 15, 1 | state)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

/** Random-looking positions and scales; the same seed always gives the same layout. */
export function floatingLayout(count: number, seed: string): FloatingItem[] {
  const random = seededRandom(seed)
  const startLeft = random() < 0.5

  // Spread the depths evenly over the images, in shuffled order, so that every
  // gallery mixes small and large images.
  const ranks = Array.from({ length: count }, (_, rank) => ({ rank, key: random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ rank }) => rank)

  return ranks.map((rank, index) => {
    const depth = (rank + random()) / count
    return {
      side: (index % 2 === 0) === startLeft ? 'left' : 'right',
      inset: 3 + random() * 11,
      width: 30 + depth * 34,
      lift: index === 0 ? 0 : random() * 0.45,
      speed: -0.2 + depth * 0.5,
      zIndex: rank + 1,
    }
  })
}
