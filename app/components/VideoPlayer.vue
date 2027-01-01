<script setup lang="ts">
const props = withDefaults(defineProps<{
  /** YouTube or Vimeo link, or the path of a video file, e.g. /videos/demo.mp4 */
  src: string
  title: string
  /**
   * Without controls the video plays by itself, silently, and fills its
   * parent, cropped like object-fit: cover.
   */
  controls?: boolean
  loop?: boolean
  aspectRatio?: number
  /** Enlarges the video to crop away its margins. Only without controls. */
  zoom?: number
}>(), {
  controls: true,
  loop: false,
  aspectRatio: 16 / 9,
  zoom: 1,
})

// The still image behind a silent video shows while motion is paused.
const motionPaused = useMotionPaused()
const visible = computed(() => props.controls || !motionPaused.value)

// Undefined for video files.
const embedUrl = computed(() => {
  const { controls, loop } = props
  // The base only makes paths parse.
  const url = new URL(props.src, 'http://localhost')

  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname)) {
    const id = url.searchParams.get('v') ?? url.pathname.split('/').pop()!
    const params = new URLSearchParams({
      ...(!controls && { autoplay: '1', mute: '1', controls: '0', playsinline: '1' }),
      // YouTube only loops playlists, so the video becomes a playlist of one.
      ...(loop && { loop: '1', playlist: id }),
    })
    return `https://www.youtube-nocookie.com/embed/${id}${params.toString() && `?${params}`}`
  }

  if (/(^|\.)vimeo\.com$/.test(url.hostname)) {
    const id = url.pathname.match(/\d+/)?.[0]
    const params = new URLSearchParams({
      dnt: '1',
      loop: loop ? '1' : '0',
      // Vimeo's silent mode: autoplay, muted, no controls. Always loops.
      ...(!controls && { background: '1' }),
    })
    return `https://player.vimeo.com/video/${id}?${params}`
  }

  return undefined
})
</script>

<template>
  <div
    v-if="visible"
    class="video-player"
    :class="{ 'video-player--cover': !controls }"
    :style="{ '--aspect-ratio': aspectRatio, '--zoom': zoom }"
  >
    <!-- YouTube refuses to play embeds that send no referrer (error 153). -->
    <iframe
      v-if="embedUrl"
      :src="embedUrl"
      :title="title"
      :tabindex="controls ? undefined : -1"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
    />
    <video
      v-else
      :src="src"
      :aria-label="title || undefined"
      :controls="controls"
      :loop="loop"
      :autoplay="!controls"
      :muted="!controls"
      playsinline
      preload="metadata"
    />
  </div>
</template>

<style scoped>
.video-player {
  max-width: calc(var(--content-max-width) + 2 * var(--page-gutter));
  margin: 0 auto;
  padding: var(--page-gutter);
}

.video-player > * {
  display: block;
  width: 100%;
  aspect-ratio: var(--aspect-ratio);
  border: 0;
  background: var(--color-bg-elevated);
}

.video-player--cover {
  position: absolute;
  inset: 0;
  max-width: none;
  padding: 0;
  overflow: hidden;
  container-type: size;
}

.video-player--cover > * {
  position: absolute;
  top: 50%;
  left: 50%;
  width: calc(max(100cqw, 100cqh * var(--aspect-ratio)) * var(--zoom));
  translate: -50% -50%;
  background: none;
  /* Otherwise the iframe keeps the wheel events that change the page. */
  pointer-events: none;
}

/* Leaves the still image behind it. */
@media (prefers-reduced-motion: reduce) {
  .video-player--cover {
    display: none;
  }
}
</style>
