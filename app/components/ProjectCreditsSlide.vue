<script setup lang="ts">
const props = defineProps<{
  credits?: { role: string, name: string, link?: string }[]
  /** Change this text to get a different random layout. */
  seed: string
  nextTitle?: string
  nextPath?: string
}>()

const placedCredits = computed(() => {
  const places = creditsLayout(props.credits?.length ?? 0, props.seed)
  return (props.credits ?? []).map((credit, index) => {
    const { vertical, position, length, drop } = places[index]!
    return {
      ...credit,
      vertical,
      style: {
        '--before': `${position}fr`,
        '--after': `${1 - position}fr`,
        '--length': `${length}rem`,
        '--drop': `${drop}rem`,
      },
    }
  })
})
</script>

<template>
  <section class="project-credits-slide">
    <div :data-line-end="placedCredits.length ? undefined : ''">
      <template v-if="placedCredits.length">
        <h2 class="label on-line project-credits-slide__heading" data-line-end>Credits</h2>
        <dl class="project-credits-slide__list">
          <div
            v-for="credit in placedCredits"
            :key="credit.role"
            class="project-credits-slide__credit"
            :class="{ 'project-credits-slide__credit--vertical': credit.vertical }"
            :style="credit.style"
          >
            <dt class="label">{{ credit.role }}</dt>
            <dd>
              <a v-if="credit.link" :href="credit.link" target="_blank" rel="noopener noreferrer">{{ credit.name }}</a>
              <template v-else>{{ credit.name }}</template>
            </dd>
          </div>
        </dl>
      </template>
    </div>

    <NextLink v-if="nextPath" label="Next" :title="nextTitle ?? ''" :path="nextPath" />
  </section>
</template>

<style scoped>
.project-credits-slide {
  min-height: var(--viewport-section);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: var(--space-xl);
  padding: var(--space-xl) var(--page-gutter) 0;
}

.project-credits-slide__heading {
  margin: 0 0 var(--space-lg);
  font-weight: 400;
}

/* As many credits per row as fit. Each one floats within its share of it. */
.project-credits-slide__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md) var(--space-xl);
  margin: 0;
}

.project-credits-slide__credit {
  flex: 1 1 auto;
  display: grid;
  grid-template-columns: minmax(0, var(--before)) auto auto minmax(0, var(--after));
  align-items: center;
  align-content: start;
  column-gap: var(--space-sm);
  margin-top: var(--drop);
}

.project-credits-slide__credit dt {
  grid-column: 2;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
}

/* The line between the role and the name. */
.project-credits-slide__credit dt::after {
  content: '';
  flex: none;
  width: var(--length);
  height: 1px;
  background: var(--color-fg);
}

.project-credits-slide__credit dd {
  grid-column: 3;
  margin: 0;
  font-family: var(--font-serif);
  text-wrap: balance;
}

.project-credits-slide__credit a {
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.project-credits-slide__credit--vertical {
  row-gap: var(--space-sm);
}

.project-credits-slide__credit--vertical dt {
  flex-direction: column;
  text-align: center;
}

.project-credits-slide__credit--vertical dt::after {
  width: 1px;
  height: var(--length);
}

.project-credits-slide__credit--vertical dd {
  grid-column: 2;
  text-align: center;
}

@media (max-width: 900px) {
  .project-credits-slide__credit:not(.project-credits-slide__credit--vertical) dt::after {
    width: calc(var(--length) / 6);
  }
}
</style>
