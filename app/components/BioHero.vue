<script setup lang="ts">
const { data: page } = await useAsyncData("page-about", () =>
  queryCollection("pages").path("/about").first(),
);

// Every image in the portfolio, for the background to pick from.
const { data: portfolioImages } = await useAsyncData("portfolio-images", async () => {
  const [projects, artworks] = await Promise.all([
    queryCollection("projects").select("heroImage", "gallery").all(),
    queryCollection("artworks").select("heroImage", "gallery").all(),
  ]);
  return [
    // Not tied to a project page yet.
    "/images/background/tablet.jpg",
    "/images/background/map.jpg",
    ...[...projects, ...artworks].flatMap(({ heroImage, gallery }) => [heroImage, ...gallery.map(({ image }) => image)]),
  ].filter(src => !!src) as string[];
});

// Blurred anyway, so a modest size is plenty.
const img = useImage();
const backgroundImages = computed(() =>
  (portfolioImages.value ?? []).map((src) => img(src, { width: 1280, quality: 75 })),
);

const { next } = await useNextInChain("/");
</script>

<template>
  <section
    v-if="page"
    class="bio-hero"
  >
    <ShaderBackground :images="backgroundImages" />

    <div class="bio-hero__inner">
      <div class="headline">
        <h1>{{ page.headline }}</h1>
      </div>

      <div class="content">
        <ContentRenderer :value="page" />
      </div>
    </div>

    <SocialLinks class="bio-hero__socials" />

    <NextLink v-if="next" class="bio-hero__next" label="Projects" :path="next.path" />
  </section>
</template>

<style scoped>
.bio-hero {
  /* Shorter than on the project pages, to leave room for the text. */
  --next-tail: 5rem;
  position: relative;
  min-height: var(--viewport-section);
  display: grid;
  padding: 0 var(--page-gutter);
}

.bio-hero__inner {
  position: relative;
  width: 100%;
  max-width: var(--content-max-width);
  margin: auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  grid-area: 1 / 1;
  /* Clear of the header, and as much of the line below. */
  padding-block: calc(var(--page-gutter) * 4);
}

.bio-hero__next {
  grid-area: 1 / 1;
  align-self: end;
}

.headline {
  min-width: 0;
}

.headline h1 {
  font-family: var(--font-serif);
  font-weight: 400;
  font-size: var(--text-display);
  line-height: 1.3;
  margin: 0;
  max-width: 24rem;
  width: 100%;
  overflow-wrap: break-word;
}

.content {
  font-family: var(--font-serif);
  color: var(--color-fg-muted);
  max-width: 28rem;
  min-width: 0;
  justify-self: end;
}

.content :deep(p) {
  margin: 0 0 1em;
}

.content :deep(p:last-child) {
  margin-bottom: 0;
}

.bio-hero__socials {
  position: absolute;
  right: var(--page-gutter);
  bottom: var(--page-gutter);
  color: var(--color-fg);
}

@media (max-width: 900px) {
  .bio-hero {
    display: flex;
    flex-direction: column;
    gap: var(--space-lg);
  }

  .bio-hero__next {
    align-self: start;
  }

  .bio-hero__inner {
    grid-template-columns: 1fr;
    gap: var(--space-lg);
    padding-bottom: 0;
  }

  .headline h1 {
    font-size: 2rem;
    max-width: none;
  }

  .content {
    justify-self: start;
    max-width: none;
  }

  .bio-hero__socials {
    position: relative;
    inset: auto;
  }
}
</style>
