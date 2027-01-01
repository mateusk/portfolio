<script setup lang="ts">
import type { ArtworksCollectionItem, ProjectsCollectionItem } from '@nuxt/content'

const props = defineProps<{
  project: ProjectsCollectionItem | ArtworksCollectionItem
  nextTitle?: string
  nextPath?: string
}>()

// One slide per framed image, except that consecutive phones share one.
const framedSlides = computed(() => {
  const slides: ProjectsCollectionItem['gallery'][] = []
  for (const item of props.project.gallery) {
    if (!item.device) continue
    const last = slides.at(-1)
    if (item.device === 'phone' && last?.[0]?.device === 'phone') last.push(item)
    else slides.push([item])
  }
  return slides
})
const floatingImages = computed(() => props.project.gallery.filter(item => !item.device))

// Quotes get a place of their own, after the video.
const body = computed(() => splitQuotes(props.project.body))
</script>

<template>
  <div class="project-case-study" :style="{ '--line-x': `${linePosition(project.slug)}vw` }">
    <ProjectBackground :image="project.heroImage" :video="project.heroVideo" />

    <ProjectHeroSlide
      :heading="project.tagline ?? project.title"
      :subtitle="project.subtitle"
      :year="project.year"
      :tags="project.tags"
      :live-url="project.liveUrl"
    >
      <ContentRenderer :value="body.text" />
    </ProjectHeroSlide>

    <VideoPlayer
      v-if="project.video"
      class="project-case-study__video"
      :src="project.video"
      :title="`Video of ${project.title}`"
    />

    <div v-if="project.loopVideo" class="project-case-study__loop">
      <NuxtImg
        :src="project.loopVideo.image"
        alt=""
        sizes="sm:100vw md:100vw lg:100vw xl:1220px"
        loading="lazy"
      />
      <VideoPlayer :src="project.loopVideo.src" :title="`Video of ${project.title}`" :controls="false" loop />
    </div>

    <FloatingQuote v-if="body.quotes">
      <ContentRenderer :value="body.quotes" />
    </FloatingQuote>

    <section
      v-for="(slide, index) in framedSlides"
      :key="index"
      class="project-case-study__gallery-slide"
      :class="`project-case-study__gallery-slide--${slide[0]!.device}`"
    >
      <DeviceMockup
        v-for="item in slide"
        :key="item.image"
        :device="item.device!"
        :image="item.image"
        :alt="item.alt"
        :video="item.video"
      />
    </section>

    <FloatingGallery
      v-if="floatingImages.length"
      :images="floatingImages"
      :seed="project.slug"
    />

    <VideoPlayer
      v-if="project.secondVideo"
      :src="project.secondVideo"
      :title="`Second video of ${project.title}`"
    />

    <ProjectCreditsSlide
      :seed="project.slug"
      :credits="project.credits"
      :next-title="nextTitle"
      :next-path="nextPath"
    />

    <!-- Last, so that it covers the hero's darkened background. -->
    <ProjectLine />
  </div>
</template>

<style scoped>
.project-case-study {
  position: relative;
  /* Keeps the background, at z-index -1, above the body's own. */
  isolation: isolate;
}

.project-case-study__video {
  padding-top: var(--space-xl);
}

.project-case-study__loop {
  position: relative;
  width: min(100% - 2 * var(--page-gutter), var(--content-max-width));
  margin: calc(var(--space-xl) + var(--page-gutter)) auto var(--page-gutter);
  aspect-ratio: 16 / 9;
}

.project-case-study__loop :deep(img) {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.project-case-study__gallery-slide {
  min-height: var(--viewport-section);
  display: flex;
  align-items: center;
  justify-content: safe center;
  gap: var(--space-xl);
  padding: var(--page-gutter);
}

.project-case-study__gallery-slide--laptop {
  height: var(--viewport-section);
  padding: 0;
  overflow: hidden;
}

/* Phones that don't fit side by side can be swiped. */
.project-case-study__gallery-slide--phone {
  overflow-x: auto;
}

@media (max-width: 900px) {
  .project-case-study__gallery-slide--laptop {
    height: auto;
    min-height: 0;
  }

  .project-case-study__gallery-slide {
    gap: var(--space-md);
  }
}
</style>
