import { expect, test } from '@nuxt/test-utils/playwright'

// Medium has a quote that drifts while scrolling, Inspark the longest credits.
const PAGES = ['/artworks/medium', '/projects/inspark']
const SIZES = [{ width: 1280, height: 800 }, { width: 390, height: 844 }, { width: 320, height: 568 }]

for (const path of PAGES) {
  test(`the line on ${path} never crosses a text`, async ({ page, goto }) => {
    await page.route(/youtube|vimeo/, route => route.abort())
    await goto(path, { waitUntil: 'hydration' })

    for (const size of SIZES) {
      await page.setViewportSize(size)
      await expect(page.locator('.project-line__segment').first()).toBeAttached()

      const crossed = await page.evaluate(async () => {
        const found = new Set<string>()
        const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
        for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight / 2) {
          window.scrollTo(0, y)
          for (let i = 0; i < 4; i++) await frame()
          const lines = [...document.querySelectorAll('.project-line__segment')].map(el => el.getBoundingClientRect())
          const texts = document.createTreeWalker(document.querySelector('.project-case-study')!, NodeFilter.SHOW_TEXT)
          while (texts.nextNode()) {
            const range = document.createRange()
            range.selectNodeContents(texts.currentNode)
            for (const text of range.getClientRects()) {
              if (lines.some(line => line.left > text.left && line.left < text.right && line.top < text.bottom && line.bottom > text.top)) {
                found.add(texts.currentNode.textContent!.trim())
              }
            }
          }
        }
        return [...found].filter(Boolean)
      })
      expect(crossed, `at ${size.width}px`).toEqual([])

      const overflow = await page.evaluate(() => document.body.scrollWidth - document.body.clientWidth)
      expect(overflow).toBeLessThanOrEqual(0)
    }
  })
}

// Beside the title on large screens, the text comes after it on small ones.
for (const { width, target } of [
  { width: 1280, target: '.project-hero-slide + *' },
  { width: 390, target: '.project-hero-slide__details' },
]) {
  test(`"See more" scrolls and moves focus to the next content at ${width}px`, async ({ page, goto }) => {
    await page.setViewportSize({ width, height: 800 })
    await goto('/artworks/medium', { waitUntil: 'hydration' })
    await page.getByRole('button', { name: 'See more' }).click()
    await expect(page.locator(target)).toBeFocused()
    await expect.poll(() => page.locator(target).evaluate(el => Math.round(el.getBoundingClientRect().top))).toBe(0)
  })
}

test('the line on the home page leads to the first project', async ({ page, goto }) => {
  await goto('/', { waitUntil: 'hydration' })
  await page.getByRole('link', { name: 'Projects', exact: true }).click()
  await expect(page).toHaveURL(/\/projects\/josquin-des-prez$/)
})

test('the line follows a drifting quote, also when the page changes size just before scrolling', async ({ page, goto }) => {
  await page.route(/youtube|vimeo/, route => route.abort())
  await page.setViewportSize({ width: 320, height: 568 })
  await goto('/artworks/medium', { waitUntil: 'hydration' })

  const distance = await page.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
    const quote = document.querySelector('.floating-quote__text')!
    window.scrollTo(0, quote.getBoundingClientRect().top + window.scrollY - window.innerHeight)
    for (let i = 0; i < 5; i++) await frame()

    // The size change is noticed at the end of this frame, before the scroll.
    document.querySelector('.project-case-study')!.append(Object.assign(document.createElement('div'), { style: 'height: 10px' }))
    await new Promise(resolve => setTimeout(resolve))
    window.scrollBy(0, 400)
    for (let i = 0; i < 5; i++) await frame()

    const { top } = quote.getBoundingClientRect()
    const ends = [...document.querySelectorAll('.project-line__segment')].map(el => el.getBoundingClientRect().bottom)
    return Math.min(...ends.map(end => Math.abs(top - end - 20)))
  })
  expect(distance).toBeLessThan(2)
})
