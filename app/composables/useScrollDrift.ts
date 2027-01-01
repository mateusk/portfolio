import type { Ref } from 'vue'

/**
 * Lets elements float: each one is at its layout position when it crosses the
 * middle of the screen, and drifts away from it by `speed` px for every px
 * scrolled. They stay still when reduced motion is requested.
 */
export function useScrollDrift(
  container: Ref<HTMLElement | undefined>,
  items: Ref<HTMLElement[]>,
  speed: (index: number) => number,
) {
  let frame = 0

  function update() {
    frame = 0
    if (!container.value) return
    const viewport = window.innerHeight
    const top = container.value.getBoundingClientRect().top
    items.value.forEach((el, index) => {
      const distance = top + el.offsetTop + el.offsetHeight / 2 - viewport / 2
      const clamped = Math.max(-viewport, Math.min(viewport, distance))
      el.style.translate = `0 ${clamped * speed(index)}px`
    })
  }

  function requestUpdate() {
    frame ||= requestAnimationFrame(update)
  }

  onMounted(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    update()
    window.addEventListener('scroll', requestUpdate, { passive: true })
    window.addEventListener('resize', requestUpdate, { passive: true })
  })

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    window.removeEventListener('scroll', requestUpdate)
    window.removeEventListener('resize', requestUpdate)
  })
}
