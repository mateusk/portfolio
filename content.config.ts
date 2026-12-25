import { defineContentConfig, defineCollection, z } from '@nuxt/content'

const image = z.object({
  image: z.string(),
  alt: z.string().optional(),
  // Pixel size of the file. Reserves the right space before the image loads.
  width: z.number().optional(),
  height: z.number().optional(),
})

// The markdown text below the front matter.
const body = z.object({
  type: z.string(),
  children: z.any(),
  toc: z.any(),
})

export default defineContentConfig({
  collections: {
    projects: defineCollection({
      type: 'data',
      source: 'projects/*.md',
      schema: z.object({
        slug: z.string(),
        title: z.string(),
        tagline: z.string().optional(),
        subtitle: z.string().optional(),
        year: z.string().optional(),
        body,
        tags: z.array(z.string()).optional(),
        liveUrl: z.string().optional(),
        order: z.number(),
        heroImage: z.string(),
        // Images with a device are shown in its frame, the others float.
        gallery: z.array(image.extend({
          device: z.enum(['desktop', 'tablet', 'phone']).optional(),
        })),
        credits: z.array(z.object({
          role: z.string(),
          name: z.string(),
        })).optional(),
      }),
    }),
    artworks: defineCollection({
      type: 'data',
      source: 'artworks/*.md',
      schema: z.object({
        slug: z.string(),
        title: z.string(),
        body,
        medium: z.string().optional(),
        year: z.string().optional(),
        order: z.number(),
        images: z.array(image),
      }),
    }),
    pages: defineCollection({
      type: 'page',
      source: {
        include: 'pages/*.md',
        prefix: '',
      },
      schema: z.object({
        headline: z.string(),
      }),
    }),
  },
})
