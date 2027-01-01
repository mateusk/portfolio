<script setup lang="ts">
const props = defineProps<{
  device: 'desktop' | 'laptop' | 'tablet' | 'phone'
  image: string
  alt?: string
  /** Plays over the image, which stays visible until the video loads. */
  video?: { src: string, aspectRatio?: number, zoom?: number }
}>()

const imageFailed = ref(false)

// About as wide as each screen is drawn.
const sizes = computed(() => ({
  desktop: 'sm:90vw md:90vw lg:900px',
  laptop: 'sm:60vw md:60vw lg:60vw xl:60vw 2xl:60vw',
  tablet: 'sm:90vw md:90vw lg:850px',
  phone: 'sm:280px',
})[props.device])

// Pictures with a transparent screen, laid over the image. 'desktop' is a
// plain browser window drawn in CSS.
const frame = computed(() => props.device === 'desktop' ? undefined : `/images/frames/${props.device}.webp`)
</script>

<template>
  <div class="device-mockup" :class="`device-mockup--${device}`">
    <div v-if="device === 'desktop'" class="device-mockup__bar">
      <span />
      <span />
      <span />
    </div>
    <div class="device-mockup__screen">
      <NuxtImg
        v-if="!imageFailed"
        :src="image"
        :alt="alt ?? ''"
        :sizes="sizes"
        loading="lazy"
        @error="imageFailed = true"
      />
      <VideoPlayer v-if="video" v-bind="video" :title="alt ?? ''" :controls="false" loop />
    </div>
    <img v-if="frame" class="device-mockup__frame" :src="frame" alt="" loading="lazy">
  </div>
</template>

<style scoped>
.device-mockup {
  position: relative;
  flex-shrink: 0;
}

.device-mockup__frame {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.device-mockup__screen {
  position: relative;
  overflow: hidden;
  background: #000;
}

.device-mockup__screen :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

/* The screen boxes below reach a little under the frame's opaque bezel, so no
   gap shows at the edges. Percentages are measured from the frame pictures. */
.device-mockup--laptop .device-mockup__screen,
.device-mockup--tablet .device-mockup__screen,
.device-mockup--phone .device-mockup__screen {
  position: absolute;
}

/* A photo of a laptop on a table: fills the slide from edge to edge. The
   height limit keeps the laptop itself on screen in wide windows. */
.device-mockup--laptop {
  width: min(100%, 168svh);
  aspect-ratio: 2400 / 1645;
}

.device-mockup--laptop .device-mockup__screen {
  left: 21.4%;
  top: 20.8%;
  width: 56.2%;
  height: 50.8%;
}

.device-mockup--laptop .device-mockup__screen :deep(img) {
  object-position: top;
}

.device-mockup--laptop::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(transparent 40%, var(--color-vignette));
}

.device-mockup--tablet {
  width: min(58rem, 100%, 80svh * 1600 / 1117);
  aspect-ratio: 1600 / 1117;
}

.device-mockup--tablet .device-mockup__screen {
  left: 5.3%;
  top: 7.9%;
  width: 89.4%;
  height: 84.2%;
}

.device-mockup--phone {
  width: min(20rem, 82svh * 916 / 1824);
  aspect-ratio: 916 / 1824;
}

.device-mockup--phone .device-mockup__screen {
  left: 7%;
  top: 3.6%;
  width: 86%;
  height: 92.9%;
  border-radius: 12% / 5.6%;
}

.device-mockup--desktop {
  width: min(56rem, 90%);
  background: var(--color-bg-elevated);
  border-radius: 0.5rem;
  overflow: hidden;
  box-shadow: 0 2rem 4rem rgba(0, 0, 0, 0.45);
}

.device-mockup--desktop .device-mockup__screen {
  /* Keeps the window's shape when there is no image. */
  aspect-ratio: 16 / 10;
}

.device-mockup__bar {
  display: flex;
  gap: 0.4rem;
  padding: 0.6rem 0.8rem;
}

.device-mockup__bar span {
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 50%;
  background: var(--color-border);
}
</style>
