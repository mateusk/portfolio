<script setup lang="ts">
defineProps<{
  heading: string
  subtitle?: string
  year?: string
  tags?: string[]
  liveUrl?: string
}>()
</script>

<template>
  <section class="project-hero-slide">
    <div class="project-hero-slide__content">
      <div>
        <h1 class="project-hero-slide__heading">{{ heading }}</h1>
        <p v-if="subtitle || year" class="label project-hero-slide__meta">
          {{ [subtitle, year].filter(Boolean).join(', ') }}
        </p>
      </div>

      <div class="project-hero-slide__details">
        <div class="project-hero-slide__description prose">
          <slot />
        </div>

        <div v-if="tags?.length" class="project-hero-slide__tags">
          <TagPill v-for="tag in tags" :key="tag">{{ tag }}</TagPill>
        </div>

        <Button v-if="liveUrl" :href="liveUrl">Visit the website</Button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.project-hero-slide {
  position: relative;
  min-height: var(--viewport-section);
  display: flex;
  align-items: flex-end;
  padding: var(--page-gutter);
  /* Keeps texts taller than the screen clear of the header. */
  padding-top: calc(var(--page-gutter) * 4);
  padding-bottom: var(--space-xl);
}

.project-hero-slide__content {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: var(--space-xl);
  width: 100%;
  max-width: var(--content-max-width);
  margin: 0 auto;
}

/* Darkens the image behind the text, and scrolls along with it. Together with
   the overlay in ProjectBackground, it keeps the muted text at 4.5:1 contrast
   even over pure white. */
.project-hero-slide__content::before {
  --fade: 10rem;
  content: '';
  position: absolute;
  inset: calc(-1 * var(--fade)) calc(50% - 50vw);
  z-index: -1;
  background: linear-gradient(
    transparent,
    rgba(0, 0, 0, 0.52) var(--fade),
    rgba(0, 0, 0, 0.52) calc(100% - var(--fade)),
    transparent
  );
  pointer-events: none;
}

.project-hero-slide__heading {
  font-family: var(--font-serif);
  font-weight: 400;
  font-size: var(--text-display);
  line-height: 1.3;
  margin: 0;
  max-width: 22rem;
  min-width: 0;
}

.project-hero-slide__meta {
  color: var(--color-fg-muted);
  margin: var(--space-xs) 0 0;
  font-weight: 300;
  letter-spacing: 0.02em;
}

.project-hero-slide__details {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  max-width: 26rem;
  min-width: 0;
  justify-self: end;
}

.project-hero-slide__description {
  color: var(--color-fg-muted);
}

.project-hero-slide__tags {
  display: flex;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

@media (max-width: 900px) {
  .project-hero-slide__content {
    grid-template-columns: 1fr;
  }

  .project-hero-slide__details {
    justify-self: start;
  }
}
</style>
