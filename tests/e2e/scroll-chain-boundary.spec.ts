import { expect, test } from '@nuxt/test-utils/playwright'

test('a single small wheel tick at the boundary does not navigate', async ({ page, goto }) => {
  await goto('/projects/josquin-des-prez', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(150)

  // Well under the 250px BOUNDARY_TRIGGER_PX threshold.
  await page.mouse.wheel(0, 50)
  await page.waitForTimeout(400)

  await expect(page).toHaveURL(/\/projects\/josquin-des-prez$/)
})

test('continued scrolling past the threshold does navigate', async ({ page, goto }) => {
  await goto('/projects/josquin-des-prez', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(150)

  // Three ticks close together (well under the 600ms idle-reset window)
  // accumulating past 250px.
  await page.mouse.wheel(0, 200)
  await page.waitForTimeout(100)
  await page.mouse.wheel(0, 200)
  await page.waitForTimeout(100)
  await page.mouse.wheel(0, 200)

  await page.waitForURL('**/projects/your-story-matters', { timeout: 5000 })
})

test('one continuous wheel gesture (trackpad momentum) changes the page only once', async ({ page, goto }) => {
  await goto('/artworks/medium', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(150)

  // ~2s of wheel events 30ms apart: never idle long enough to start a new gesture.
  for (let i = 0; i < 65; i++) {
    await page.mouse.wheel(0, 120)
    await page.waitForTimeout(30)
  }
  await page.waitForTimeout(400)

  await expect(page).toHaveURL(/\/artworks\/gude$/)
})

test('wheel momentum does not scroll the page it lands on, and scrolling resumes after a pause', async ({ page, goto }) => {
  await goto('/projects/josquin-des-prez', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(150)

  // Like Magic Mouse / trackpad momentum: events keep coming well past the
  // 0.6s slide. The landing page is taller than the viewport, so any of them
  // getting through would scroll it.
  for (let i = 0; i < 65; i++) {
    await page.mouse.wheel(0, 120)
    await page.waitForTimeout(30)
  }
  await expect(page).toHaveURL(/\/projects\/your-story-matters$/)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  // A new gesture after the wheel goes quiet scrolls normally.
  await page.waitForTimeout(800)
  await page.mouse.wheel(0, 300)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
})

test('a new flick scrolls the page even while momentum is still running', async ({ page, goto }) => {
  await goto('/projects/josquin-des-prez', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(150)

  // Fading momentum that outlasts the slide, without a pause before the flick.
  for (let i = 0; i < 60; i++) {
    await page.mouse.wheel(0, Math.max(2, 120 * 0.93 ** i))
    await page.waitForTimeout(25)
  }
  await expect(page).toHaveURL(/\/projects\/your-story-matters$/)
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  for (const delta of [10, 30, 60, 90, 120, 120]) {
    await page.mouse.wheel(0, delta)
    await page.waitForTimeout(25)
  }
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
})

test('the project background stays in place while the page slides away', async ({ page, goto }) => {
  await goto('/projects/josquin-des-prez', { waitUntil: 'hydration' })
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(150)
  await page.evaluate(() => {
    const offsets: number[] = []
    Object.assign(window, { offsets })
    const tick = () => {
      const leaving = document.querySelector('.scroll-next-leave-active')
      const background = leaving?.querySelector('.project-background')
      if (leaving && background) offsets.push(background.getBoundingClientRect().top - leaving.getBoundingClientRect().top)
      requestAnimationFrame(tick)
    }
    tick()
  })
  await page.mouse.wheel(0, 400)
  await page.waitForURL('**/projects/your-story-matters')
  await page.waitForTimeout(1000)
  const offsets = await page.evaluate(() => (window as unknown as { offsets: number[] }).offsets)
  expect(offsets.length).toBeGreaterThan(5)
  expect(Math.max(...offsets.map(Math.abs))).toBeLessThan(1)
})
