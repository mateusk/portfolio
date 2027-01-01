import { expect, test } from '@nuxt/test-utils/playwright'

test('opening the nav overlay and navigating to a project closes it', async ({ page, goto }) => {
  await goto('/', { waitUntil: 'hydration' })

  const toggle = page.locator('.app-header__toggle')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')

  await page.locator('.nav-overlay').getByRole('link', { name: 'Josquin des Prez' }).click()

  await page.waitForURL('**/projects/josquin-des-prez')
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('a link opens the next project at its top', async ({ page, goto }) => {
  await goto('/projects/josquin-des-prez', { waitUntil: 'hydration' })
  await page.locator('.next-link').click()
  await page.waitForURL('**/projects/your-story-matters')
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
})

test('the home page is called About, and replaces the old about and contact pages', async ({ page, goto }) => {
  await goto('/artworks/monomyth', { waitUntil: 'hydration' })
  await page.locator('.app-header__toggle').click()
  await expect(page.locator('.nav-overlay').getByRole('link', { name: 'Contact' })).toHaveCount(0)
  await page.locator('.nav-overlay').getByRole('link', { name: 'About' }).click()
  await expect(page).toHaveURL(/:\d+\/$/)

  for (const path of ['/about', '/contact']) {
    await goto(path)
    await expect(page).toHaveURL(/:\d+\/$/)
  }
})
