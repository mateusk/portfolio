import { expect, it } from 'vitest'
import { splitQuotes } from '~/utils/splitQuotes'

const paragraph = ['p', {}, 'Text']
const quote = ['blockquote', {}, ['p', {}, 'Quote']]

it('separates quotes from the text', () => {
  const body = { type: 'minimark', value: [paragraph, quote, paragraph] }
  expect(splitQuotes(body)).toEqual({
    text: { type: 'minimark', value: [paragraph, paragraph] },
    quotes: { type: 'minimark', value: [quote] },
  })
})

it('leaves a text without quotes as it is', () => {
  const body = { type: 'minimark', value: [paragraph] }
  expect(splitQuotes(body)).toEqual({ text: body, quotes: undefined })
})
