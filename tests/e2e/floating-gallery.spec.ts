import { expect, test } from '@nuxt/test-utils/playwright'

test('gallery images drift at different speeds while scrolling', async ({ page, goto }) => {
  await goto('/projects/inspark', { waitUntil: 'hydration' })

  const offsets = () => page.locator('.floating-gallery__item').evaluateAll(items =>
    items.map(item => Number.parseFloat((item as HTMLElement).style.translate.split(' ')[1] ?? '0')))

  await page.evaluate(() => window.scrollTo(0, 900))
  await page.waitForTimeout(150)
  const before = await offsets()
  await page.evaluate(() => window.scrollTo(0, 1100))
  await page.waitForTimeout(150)
  const after = await offsets()

  const moved = after.map((offset, index) => Math.round(offset - before[index]!)).filter(Boolean)
  expect(new Set(moved).size).toBeGreaterThan(1)
})

test('images stay still when reduced motion is requested', async ({ page, goto }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await goto('/projects/inspark', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, 1100))
  await page.waitForTimeout(150)
  await expect(page.locator('.floating-gallery__item').first()).toHaveCSS('translate', 'none')
})
