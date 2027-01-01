import { expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import VideoPlayer from '~/components/VideoPlayer.vue'
import { useMotionPaused } from '~/composables/useMotionPaused'

const silentLoop = { controls: false, loop: true }

it.each([
  ['https://youtu.be/LtcsjJtjmwg', {}, 'https://www.youtube-nocookie.com/embed/LtcsjJtjmwg'],
  ['https://youtu.be/LtcsjJtjmwg?si=abc', {}, 'https://www.youtube-nocookie.com/embed/LtcsjJtjmwg'],
  ['https://www.youtube.com/watch?v=LtcsjJtjmwg&t=10s', {}, 'https://www.youtube-nocookie.com/embed/LtcsjJtjmwg'],
  ['https://youtu.be/LtcsjJtjmwg', silentLoop, 'https://www.youtube-nocookie.com/embed/LtcsjJtjmwg?autoplay=1&mute=1&controls=0&playsinline=1&loop=1&playlist=LtcsjJtjmwg'],
  ['https://vimeo.com/697444200', {}, 'https://player.vimeo.com/video/697444200?dnt=1&loop=0'],
  ['https://player.vimeo.com/video/697444200?muted=1', silentLoop, 'https://player.vimeo.com/video/697444200?dnt=1&loop=1&background=1'],
])('embeds %s with %o', async (src, options, embedUrl) => {
  const wrapper = await mountSuspended(VideoPlayer, { props: { src, title: 'Video', ...options } })
  expect(wrapper.find('iframe').attributes('src')).toBe(embedUrl)
})

it('plays video files without an embed', async () => {
  const wrapper = await mountSuspended(VideoPlayer, { props: { src: '/videos/demo.mp4', title: 'Video', ...silentLoop } })
  expect(wrapper.find('iframe').exists()).toBe(false)
  const video = wrapper.find('video').element as HTMLVideoElement
  expect(video.getAttribute('src')).toBe('/videos/demo.mp4')
  expect([video.controls, video.loop, video.autoplay, video.muted]).toEqual([false, true, true, true])
})

it('removes only silent videos while motion is paused', async () => {
  const props = { src: 'https://vimeo.com/697444200', title: 'Video' }
  const silent = await mountSuspended(VideoPlayer, { props: { ...props, ...silentLoop } })
  const withControls = await mountSuspended(VideoPlayer, { props })
  useMotionPaused().value = true
  await nextTick()
  expect(silent.find('iframe').exists()).toBe(false)
  expect(withControls.find('iframe').exists()).toBe(true)
  useMotionPaused().value = false
})
