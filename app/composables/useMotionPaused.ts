/** Whether the visitor stopped the silent videos and the moving background. */
export function useMotionPaused() {
  return useState('motion-paused', () => false)
}
