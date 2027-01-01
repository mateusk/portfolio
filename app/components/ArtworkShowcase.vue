<script setup lang="ts">
import type { ArtworksCollectionItem } from '@nuxt/content'

defineProps<{
  artwork: ArtworksCollectionItem
}>()
</script>

<template>
  <section class="artwork-showcase">
    <div class="artwork-showcase__intro">
      <h1>{{ artwork.title }}</h1>
      <ContentRenderer class="artwork-showcase__description prose" :value="artwork" />
      <dl v-if="artwork.medium || artwork.year" class="artwork-showcase__meta">
        <template v-if="artwork.medium">
          <dt class="label">Medium</dt>
          <dd>{{ artwork.medium }}</dd>
        </template>
        <template v-if="artwork.year">
          <dt class="label">Year</dt>
          <dd>{{ artwork.year }}</dd>
        </template>
      </dl>
    </div>

    <VideoPlayer
      v-if="artwork.video"
      :src="artwork.video"
      :title="`Video of ${artwork.title}`"
    />

    <FloatingGallery
      v-if="artwork.images.length"
      :images="artwork.images"
      :seed="artwork.slug"
    />
  </section>
</template>

<style scoped>
.artwork-showcase__intro {
  max-width: calc(var(--content-max-width) + 2 * var(--page-gutter));
  margin: 0 auto;
  padding: var(--page-gutter);
  padding-top: calc(var(--page-gutter) * 4);
}

.artwork-showcase__intro > * {
  max-width: 36rem;
}

.artwork-showcase__intro h1 {
  font-family: var(--font-serif);
  font-weight: 400;
  font-size: var(--text-display);
  margin: 0 0 var(--space-md);
}

.artwork-showcase__description {
  color: var(--color-fg-muted);
}

.artwork-showcase__meta {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: var(--space-xs) var(--space-lg);
  margin-top: var(--space-md);
}

.artwork-showcase__meta dd {
  margin: 0;
  font-family: var(--font-serif);
}
</style>
