<script setup lang="ts">
import type { ProjectsCollectionItem } from '@nuxt/content'

const props = defineProps<{
  project: ProjectsCollectionItem
  nextTitle?: string
  nextPath?: string
}>()

const framedImages = computed(() => props.project.gallery.filter(item => item.device))
const floatingImages = computed(() => props.project.gallery.filter(item => !item.device))

const tickCount = computed(() => 2 + props.project.gallery.length)
</script>

<template>
  <div class="project-case-study">
    <SpineTimeline :label="project.title" :ticks="tickCount" />

    <ProjectHeroSlide
      :hero-image="project.heroImage"
      :heading="project.tagline ?? project.title"
      :subtitle="project.subtitle"
      :year="project.year"
      :tags="project.tags"
      :live-url="project.liveUrl"
    >
      <ContentRenderer :value="project" />
    </ProjectHeroSlide>

    <section
      v-for="(item, index) in framedImages"
      :key="index"
      class="project-case-study__gallery-slide"
    >
      <DeviceMockup :device="item.device!" :image="item.image" :alt="item.alt" />
    </section>

    <FloatingGallery
      v-if="floatingImages.length"
      :images="floatingImages"
      :seed="project.slug"
    />

    <ProjectCreditsSlide
      :credits="project.credits"
      :next-title="nextTitle"
      :next-path="nextPath"
    />
  </div>
</template>

<style scoped>
.project-case-study {
  position: relative;
}

.project-case-study__gallery-slide {
  min-height: var(--viewport-section);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--page-gutter);
}
</style>
