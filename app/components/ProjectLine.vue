<script setup lang="ts">
// Runs down the page it is placed in, from the element marked data-line-start
// to the one marked data-line-end, and breaks at those marked data-line-gap.
const CLEARANCE = 20

const line = ref<HTMLElement>()
const segments = ref<Span[]>([])
let observer: ResizeObserver | undefined
let frame = 0

function update() {
  const page = line.value?.parentElement
  const start = page?.querySelector('[data-line-start]')
  const end = page?.querySelector('[data-line-end]')
  if (!line.value || !page || !start || !end) return

  const { top: pageTop } = page.getBoundingClientRect()
  const { left: x } = line.value.getBoundingClientRect()
  const gaps = [...page.querySelectorAll('[data-line-gap]')]
    .map(el => el.getBoundingClientRect())
    .filter(({ left, right }) => left - CLEARANCE < x && x < right + CLEARANCE)
    .map(({ top, bottom }) => ({ top: top - pageTop - CLEARANCE, bottom: bottom - pageTop + CLEARANCE }))

  segments.value = lineSegments({
    top: start.getBoundingClientRect().bottom - pageTop + CLEARANCE,
    bottom: end.getBoundingClientRect().top - pageTop - CLEARANCE,
  }, gaps)
}

// Always asks again, to run after the quotes have drifted in the same frame.
function requestUpdate() {
  cancelAnimationFrame(frame)
  frame = requestAnimationFrame(update)
}

onMounted(() => {
  const page = line.value!.parentElement!
  // Also reports the first size. The text can change size without the page doing so.
  observer = new ResizeObserver(requestUpdate)
  for (const el of [page, ...page.querySelectorAll('[data-line-start], [data-line-end], [data-line-gap]')]) observer.observe(el)
  // Quotes drift while scrolling.
  window.addEventListener('scroll', requestUpdate, { passive: true })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  observer?.disconnect()
  window.removeEventListener('scroll', requestUpdate)
})
</script>

<template>
  <div ref="line" class="project-line" aria-hidden="true">
    <span
      v-for="(segment, index) in segments"
      :key="index"
      class="project-line__segment"
      :style="{ top: `${segment.top}px`, height: `${segment.bottom - segment.top}px` }"
    />
  </div>
</template>

<style scoped>
/* Behind the images, but above the page's background. */
.project-line {
  position: absolute;
  top: 0;
  left: var(--line-x);
  z-index: -1;
  pointer-events: none;
}

.project-line__segment {
  position: absolute;
  width: 1px;
  background: var(--color-fg);
}
</style>
