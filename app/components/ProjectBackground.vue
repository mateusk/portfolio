<script setup lang="ts">
// The hero image (or video) stays fixed behind the whole project page. Over
// the first screen of scrolling it zooms out, loses its colour and sharpness,
// and fades into the grainy shader version of the same image.
const props = defineProps<{
  image?: string
  video?: string
}>()

const ZOOM_OUT_SCREENS = 1
// On portrait phones the image is as tall as the screen, so much wider than it.
const HERO_SIZES = 'sm:250vw md:100vw lg:100vw xl:100vw 2xl:100vw'

const img = useImage()
// Blurred anyway, so a modest size is plenty.
const shaderImages = computed(() => props.image ? [img(props.image, { width: 1280, quality: 75 })] : [])

const direction = useScrollDirection()
const imageFailed = ref(false)
const progress = ref(0)
let frame = 0

function update() {
  frame = 0
  // During a page transition the window scroll isn't this page's own.
  if (direction.value) return
  progress.value = Math.min(window.scrollY / (window.innerHeight * ZOOM_OUT_SCREENS), 1)
}

function requestUpdate() {
  frame ||= requestAnimationFrame(update)
}

onMounted(() => {
  // Scrolling up into a page lands on its end.
  if (direction.value) progress.value = direction.value === 'up' ? 1 : 0
  else update()
  window.addEventListener('scroll', requestUpdate, { passive: true })
  window.addEventListener('resize', requestUpdate, { passive: true })
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('scroll', requestUpdate)
  window.removeEventListener('resize', requestUpdate)
})
</script>

<template>
  <div class="project-background" :style="{ '--progress': progress }" aria-hidden="true">
    <ShaderBackground :images="shaderImages" :covered="progress === 0" />
    <div v-show="progress < 1" class="project-background__hero">
      <div class="project-background__media">
        <NuxtImg
          v-if="image && !imageFailed"
          :src="image"
          alt=""
          :sizes="HERO_SIZES"
          quality="75"
          :preload="{ fetchPriority: 'high' }"
          @error="imageFailed = true"
        />
        <VideoPlayer v-if="video" :src="video" title="" :controls="false" loop />
      </div>
      <div class="project-background__vignette" />
    </div>
  </div>
</template>

<style scoped>
.project-background {
  position: fixed;
  inset: 0;
  z-index: -1;
  /* Set while the page slides away, see onLeave in app/layouts/default.vue. */
  translate: 0 var(--leave-scroll, 0px);
  overflow: hidden;
  pointer-events: none;
}

.project-background__hero,
.project-background__media,
.project-background__vignette {
  position: absolute;
  inset: 0;
}

.project-background__hero {
  opacity: calc(1 - var(--progress));
}

.project-background__media {
  background: var(--color-bg-elevated);
  scale: calc(1.15 - 0.15 * var(--progress));
  filter: grayscale(var(--progress)) blur(calc(var(--progress) * 16px));
}

.project-background__media :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.project-background__vignette {
  /* ProjectHeroSlide darkens the area behind its text further. */
  background: rgba(0, 0, 0, 0.35);
}

@media (prefers-reduced-motion: reduce) {
  .project-background__media {
    scale: none;
  }
}
</style>
