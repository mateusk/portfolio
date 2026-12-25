/**
 * Hands out loaded images in a random order that then repeats. An image that
 * fails to load is dropped for good. Resolves to null once there is nothing
 * new to show: every image failed, or only the one already on screen is left.
 */
export function createImageQueue<T>(urls: string[], load: (url: string) => Promise<T>) {
  const queue = [...new Set(urls)]
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[queue[i], queue[j]] = [queue[j]!, queue[i]!]
  }
  let shown: string | undefined

  return async function next(): Promise<T | null> {
    while (queue.length) {
      const url = queue.shift()!
      if (url === shown) return null
      try {
        const image = await load(url)
        queue.push(url)
        shown = url
        return image
      } catch {
        // Missing or undecodable: leave it out of the queue.
      }
    }
    return null
  }
}
