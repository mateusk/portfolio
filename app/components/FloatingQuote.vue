<script setup lang="ts">
const SPEED = 0.2

const section = ref<HTMLElement>()
const quote = ref<HTMLElement>()
useScrollDrift(section, computed(() => quote.value ? [quote.value] : []), () => SPEED)
</script>

<template>
  <section ref="section" class="floating-quote">
    <div ref="quote" data-line-gap class="floating-quote__text">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.floating-quote {
  position: relative;
  /* Room to drift without reaching the section above. The gallery below
     brings its own. */
  padding: 25vh var(--page-gutter) 0;
}

.floating-quote__text {
  width: min(38rem, 100%);
  margin-left: 12%;
  font-size: 1.25rem;
}

.floating-quote__text :deep(blockquote) {
  margin: 0;
}

.floating-quote__text :deep(ol) {
  padding-left: 1.25em;
}

@media (max-width: 900px) {
  .floating-quote__text {
    margin-left: 0;
    font-size: 1.125rem;
  }
}
</style>
