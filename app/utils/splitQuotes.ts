/** Separates the block quotes of a markdown text from the rest of it. */
export function splitQuotes<Body extends object>(body: Body) {
  // Nuxt Content stores the text as a list of nodes in `value`, which its types leave out.
  const nodes = ('value' in body && Array.isArray(body.value) ? body.value : []) as unknown[]
  const isQuote = (node: unknown) => Array.isArray(node) && node[0] === 'blockquote'
  const quotes = nodes.filter(isQuote)
  if (!quotes.length) return { text: body, quotes: undefined }
  return {
    text: { ...body, value: nodes.filter(node => !isQuote(node)) },
    quotes: { ...body, value: quotes },
  }
}
