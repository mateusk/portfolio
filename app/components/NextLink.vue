<script setup lang="ts">
// Leads to the next page with a line, which continues off the bottom of this one.
const props = defineProps<{
  label: string
  title?: string
  path: string
}>()

// NuxtLink would do this by itself.
onMounted(() => preloadRouteComponents(props.path))

const { navigate } = await useScrollChainNavigation()
</script>

<template>
  <!-- Slides to the next page, like scrolling past the end does. With a
       modifier key, the browser opens it in a new tab as usual. -->
  <a
    :href="path"
    class="on-line next-link"
    :style="{ '--line-x': `${linePosition(`next ${path}`)}vw` }"
    @click.exact.prevent="navigate('down')"
  >
    <span class="label next-link__label">{{ label }}</span>
    <span v-if="title" class="next-link__title">{{ title }}</span>
  </a>
</template>

<style scoped>
.next-link {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-sm);
  max-width: min(24rem, 100%);
  text-align: center;
}

.next-link__label:not(:last-child)::after,
.next-link::after {
  content: '';
  display: block;
  width: 1px;
  height: 5rem;
  margin: var(--space-sm) auto 0;
  background: var(--color-fg);
}

.next-link::after {
  height: var(--next-tail, 8rem);
  margin-top: 0;
}

.next-link__title {
  font-family: var(--font-serif);
  font-size: var(--text-heading);
  line-height: 1.3;
}
</style>
