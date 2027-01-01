<script setup lang="ts">
interface FloatingImage {
  image: string
  alt?: string
  width?: number
  height?: number
}

const props = defineProps<{
  images: FloatingImage[]
  /** Change this text to get a different random layout. */
  seed: string
}>()

const layout = computed(() => floatingLayout(props.images.length, props.seed))
const failedImages = reactive(new Set<number>())

const gallery = ref<HTMLElement>()
const items = ref<HTMLElement[]>([])
let frame = 0

// Each image is at its layout position when it crosses the middle of the
// screen, and drifts away from it by `speed` px for every px scrolled.
function update() {
  frame = 0
  if (!gallery.value) return
  const viewport = window.innerHeight
  const top = gallery.value.getBoundingClientRect().top
  items.value.forEach((el, index) => {
    const distance = top + el.offsetTop + el.offsetHeight / 2 - viewport / 2
    const clamped = Math.max(-viewport, Math.min(viewport, distance))
    el.style.translate = `0 ${clamped * (layout.value[index]?.speed ?? 0)}px`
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

function itemStyle(item: FloatingImage, index: number) {
  const place = layout.value[index]!
  return {
    '--share': `${place.width}%`,
    '--lift': place.lift,
    '--ratio': item.width && item.height ? item.width / item.height : 1.5,
    // Never enlarge an image beyond its own size.
    '--natural-width': item.width ? `${item.width}px` : undefined,
    [place.side === 'left' ? 'marginRight' : 'marginLeft']: 'auto',
    [place.side === 'left' ? 'marginLeft' : 'marginRight']: `${place.inset}%`,
    'zIndex': place.zIndex,
  }
}
</script>

<template>
  <section ref="gallery" class="floating-gallery">
    <div
      v-for="(item, index) in images"
      :key="item.image"
      ref="items"
      class="floating-gallery__item"
      :style="itemStyle(item, index)"
    >
      <NuxtImg
        v-if="!failedImages.has(index)"
        :src="item.image"
        :alt="item.alt ?? ''"
        :width="item.width"
        :height="item.height"
        sizes="sm:90vw md:60vw lg:60vw xl:60vw 2xl:60vw"
        loading="lazy"
        @error="failedImages.add(index)"
      />
    </div>
  </section>
</template>

<style scoped>
.floating-gallery {
  position: relative;
  display: flex;
  flex-direction: column;
  /* Room for the images to drift without reaching the neighbouring sections;
     clipping keeps off-screen drift from changing the page height. */
  padding: 25vh 0;
  overflow: clip;
}

.floating-gallery__item {
  position: relative;
  flex-shrink: 0;
  /* The height limit keeps portrait images inside the screen. */
  --width: min(var(--share) * var(--boost, 1), 80vh * var(--ratio), var(--natural-width, 100%));
  width: var(--width);
  margin-top: calc(var(--width) / var(--ratio) * var(--lift) * var(--overlap, 1) * -1);
  aspect-ratio: var(--ratio);
  box-shadow: 0 1.5rem 4rem rgba(0, 0, 0, 0.45);
  will-change: translate;
}

.floating-gallery__item :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

@media (max-width: 900px) {
  .floating-gallery__item {
    --boost: 1.35;
    --overlap: 0.4;
  }
}
</style>
