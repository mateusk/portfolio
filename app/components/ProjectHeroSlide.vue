<script setup lang="ts">
defineProps<{
  heading: string
  subtitle?: string
  year?: string
  tags?: string[]
  liveUrl?: string
}>()

const section = useTemplateRef('section')
const details = useTemplateRef('details')

function showMore() {
  // On small screens the text is below the title, instead of beside it.
  const stacked = window.matchMedia('(max-width: 900px)').matches
  const target = (stacked ? details.value : section.value?.nextElementSibling) as HTMLElement | null | undefined
  if (!target) return
  // Keyboards and screen readers continue from there too.
  target.tabIndex = -1
  target.focus({ preventScroll: true })
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' })
}
</script>

<template>
  <section ref="section" class="project-hero-slide">
    <div class="project-hero-slide__title">
      <h1 class="project-hero-slide__heading">{{ heading }}</h1>
      <p v-if="subtitle || year" class="label project-hero-slide__meta">
        {{ [subtitle, year].filter(Boolean).join(', ') }}
      </p>
    </div>

    <button type="button" class="label on-line project-hero-slide__more" @click="showMore">
      <span data-line-start>See more</span>
    </button>

    <div ref="details" class="project-hero-slide__details">
      <div class="project-hero-slide__description prose" data-line-gap>
        <slot />
      </div>

      <div v-if="tags?.length" class="project-hero-slide__tags" data-line-gap>
        <TagPill v-for="tag in tags" :key="tag">{{ tag }}</TagPill>
      </div>

      <Button v-if="liveUrl" :href="liveUrl" data-line-gap>Visit the website</Button>
    </div>
  </section>
</template>

<style scoped>
.project-hero-slide {
  /* Keeps texts taller than the screen clear of the header and "See more". */
  --clearance: calc(var(--page-gutter) * 4);
  --margin: max(var(--page-gutter), 50vw - var(--content-max-width) / 2);
  position: relative;
  min-height: var(--viewport-section);
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  column-gap: var(--space-xl);
  padding: 0 var(--margin);
}

/* Darkens the image behind the text, and scrolls along with it. Together with
   the overlay in ProjectBackground, it keeps the muted text at 4.5:1 contrast
   even over pure white. */
.project-hero-slide::before {
  --fade: 10rem;
  content: '';
  position: absolute;
  inset: 0 0 calc(-1 * var(--fade));
  z-index: -1;
  background: linear-gradient(
    transparent,
    rgba(0, 0, 0, 0.52) var(--clearance),
    rgba(0, 0, 0, 0.52) calc(100% - var(--fade)),
    transparent
  );
  pointer-events: none;
}

.project-hero-slide__title {
  grid-area: 1 / 1;
  align-self: center;
  padding-block: var(--clearance);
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

.project-hero-slide__more {
  grid-area: 1 / 1 / 2 / -1;
  align-self: end;
  /* Starts at the page margin, as .on-line expects. */
  margin-left: calc(var(--page-gutter) - var(--margin));
  /* The space below shows the start of the line. */
  padding: var(--space-xs) 0 var(--space-xl);
  background: none;
  border: none;
  color: inherit;
  cursor: pointer;
}

.project-hero-slide__details {
  grid-area: 1 / 2;
  align-self: center;
  justify-self: end;
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  max-width: 26rem;
  min-width: 0;
  padding-block: var(--clearance);
}

.project-hero-slide__description {
  color: var(--color-fg-muted);
}

.project-hero-slide__tags {
  display: flex;
  gap: var(--space-xs);
  flex-wrap: wrap;
}

/* The title fills the first screen and the text the second. */
@media (max-width: 900px) {
  .project-hero-slide {
    grid-template-columns: minmax(0, 1fr);
  }

  .project-hero-slide__title,
  .project-hero-slide__details {
    min-height: var(--viewport-section);
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .project-hero-slide__details {
    grid-area: 2 / 1;
    justify-self: start;
  }
}
</style>
