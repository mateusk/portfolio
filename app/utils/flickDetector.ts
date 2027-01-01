/**
 * Tells a new flick apart from the momentum a Magic Mouse or trackpad keeps
 * sending after the finger lifts. Momentum only fades, so wheel steps that
 * grow again, or change direction, come from a new flick.
 */
// ponytail: thresholds are estimates, not tuned on recorded mouse data. Lower
// GROWTH if new flicks are missed, raise it if momentum gets through.
const GROWTH = 1.5
const MIN_RISE_PX = 4

export function createFlickDetector() {
  let weakest = Infinity
  let sign = 0
  let rises = 0

  return {
    /** Takes a step as the current strength, without judging it. */
    follow(delta: number) {
      weakest = Math.abs(delta)
      sign = Math.sign(delta)
      rises = 0
    },
    isNewFlick(delta: number) {
      if (!delta) return false
      if (sign && Math.sign(delta) !== sign) return true
      const size = Math.abs(delta)
      // Two in a row: a browser under load merges two momentum steps into one
      // big one, which would look like a single rise.
      rises = size > weakest * GROWTH + MIN_RISE_PX ? rises + 1 : 0
      sign = Math.sign(delta)
      weakest = Math.min(weakest, size)
      return rises >= 2
    },
  }
}
