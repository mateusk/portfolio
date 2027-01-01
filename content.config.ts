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

// Projects and artworks share the same page, see ProjectCaseStudy.vue.
const work = z.object({
  slug: z.string(),
  title: z.string(),
  tagline: z.string().optional(),
  subtitle: z.string().optional(),
  year: z.string().optional(),
  body,
  tags: z.array(z.string()).optional(),
  liveUrl: z.string().optional(),
  order: z.number(),
  heroImage: z.string().optional(),
  // YouTube or Vimeo links, or paths of video files.
  // These two play silently in a loop, over heroImage and over their own
  // image, which show while motion is paused.
  heroVideo: z.string().optional(),
  loopVideo: z.object({ src: z.string(), image: z.string() }).optional(),
  // This one has controls.
  video: z.string().optional(),
  // So does this one, which comes after the gallery.
  secondVideo: z.string().optional(),
  // Images with a device are shown in its frame, the others float.
  gallery: z.array(image.extend({
    device: z.enum(['desktop', 'laptop', 'tablet', 'phone']).optional(),
    // Plays on the device's screen, over the image. See VideoPlayer.vue.
    video: z.object({
      src: z.string(),
      aspectRatio: z.number().optional(),
      zoom: z.number().optional(),
    }).optional(),
  })),
  credits: z.array(z.object({
    role: z.string(),
    name: z.string(),
    link: z.string().optional(),
  })).optional(),
})

export default defineContentConfig({
  collections: {
    projects: defineCollection({
      type: 'data',
      source: 'projects/*.md',
      schema: work,
    }),
    artworks: defineCollection({
      type: 'data',
      source: 'artworks/*.md',
      schema: work,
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
