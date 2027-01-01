<script setup lang="ts">
const route = useRoute()
const slug = route.params.slug as string

const { data: artwork } = await useAsyncData(`artwork-${slug}`, () =>
  queryCollection('artworks').where('slug', '=', slug).first(),
)

if (!artwork.value) {
  throw createError({ statusCode: 404, statusMessage: 'Artwork not found', fatal: true })
}

const { next } = await useNextInChain(`/artworks/${slug}`)

useHead({ title: () => `${artwork.value?.title} · Mateus Knelsen` })
</script>

<template>
  <div>
    <ProjectCaseStudy
      v-if="artwork"
      :project="artwork"
      :next-title="next?.title"
      :next-path="next?.path"
    />
  </div>
</template>
