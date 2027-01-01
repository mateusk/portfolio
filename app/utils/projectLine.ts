/** Where a project's line runs, in % of the window width. */
export function linePosition(seed: string) {
  return Math.round(20 + seededRandom(`${seed} line`)() * 60)
}

export interface Span {
  top: number
  bottom: number
}

/** The parts of a line that are left once the gaps are taken out. */
export function lineSegments({ top, bottom }: Span, gaps: Span[]): Span[] {
  const segments: Span[] = []
  let from = top
  for (const gap of [...gaps].sort((a, b) => a.top - b.top)) {
    if (gap.top > from) segments.push({ top: from, bottom: Math.min(gap.top, bottom) })
    from = Math.max(from, gap.bottom)
    if (from >= bottom) break
  }
  if (from < bottom) segments.push({ top: from, bottom })
  return segments
}

export interface CreditPlace {
  /** Whether its line runs down, instead of across. */
  vertical: boolean
  /** From 0 (left) to 1 (right), within the room there is. */
  position: number
  /** Line length, in rem. */
  length: number
  /** Space above, in rem. */
  drop: number
}

/** Random-looking places for the credits; the same seed always gives the same ones. */
export function creditsLayout(count: number, seed: string): CreditPlace[] {
  const random = seededRandom(`${seed} credits`)
  const startVertical = random() < 0.5
  return Array.from({ length: count }, (_, index) => {
    const vertical = (index % 2 === 0) === startVertical
    return {
      vertical,
      position: random(),
      length: vertical ? 3 + random() * 3 : 4 + random() * 12,
      drop: random() * 4,
    }
  })
}
