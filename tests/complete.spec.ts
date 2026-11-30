import { test } from 'node:test'
import assert from 'node:assert/strict'

import { complete, isOurs } from '../hooks/complete.ts'
import { STYLES } from '../hooks/styles.ts'

const words = (d: string) => complete(d, 'en')?.map(c => c.word) ?? null

test('only the command itself with a space offers anything', () => {
  assert.equal(complete('', 'en'), null)
  assert.equal(complete('/usage-bar', 'en'), null) // the name is the typeahead's job
  assert.equal(complete('hello /usage-bar ', 'en'), null)
  assert.equal(complete('/usage-barx ', 'en'), null)
  assert.ok(isOurs('/usage-bar'))
  assert.ok(!isOurs('/usage'))
})

test('after the space: every subcommand, in help order', () => {
  assert.deepEqual(words('/usage-bar '), ['stats', 'demo', 'full', 'compact', 'off', 'style', 'lang', 'anim', 'sound', 'toasts', 'face'])
})

test('a prefix narrows the list and says how much is typed', () => {
  assert.deepEqual(words('/usage-bar st'), ['stats', 'style'])
  assert.deepEqual(words('/usage-bar s'), ['stats', 'style', 'sound'])
  assert.deepEqual(complete('/usage-bar st', 'en')!.map(c => c.typed), [2, 2])
  assert.deepEqual(words('/usage-bar STA'), ['stats'])
})

test('bare styles are offered once something is typed', () => {
  assert.deepEqual(words('/usage-bar pa'), ['pacman'])
  assert.ok(!words('/usage-bar ')!.includes('pacman'))
})

test('the second word follows the first', () => {
  assert.deepEqual(words('/usage-bar style '), [...STYLES])
  assert.deepEqual(words('/usage-bar style b'), ['bars', 'beer', 'battery'])
  assert.deepEqual(words('/usage-bar lang '), ['en', 'de'])
  assert.deepEqual(words('/usage-bar sound o'), ['on', 'off'])
  assert.deepEqual(words('/usage-bar  face  of'), ['off'])
})

test('nothing to offer: no follow-up, no match, too many words', () => {
  assert.equal(complete('/usage-bar stats ', 'en'), null)
  assert.equal(complete('/usage-bar xyz', 'en'), null)
  assert.equal(complete('/usage-bar style tank ', 'en'), null)
})

test('the hint is in the chosen language', () => {
  assert.equal(complete('/usage-bar stats', 'en')![0]!.hint, 'rate, projection, history, record')
  assert.equal(complete('/usage-bar stats', 'de')![0]!.hint, 'Rate, Hochrechnung, Verlauf, Rekord')
})

test('every subcommand offered is one the mod answers', async () => {
  const { readFileSync } = await import('node:fs')
  const src = readFileSync(new URL('../hooks/register.tsx', import.meta.url), 'utf8')
  for (const w of words('/usage-bar ')!) assert.ok(new RegExp(`['\\s{]${w}['\\s:]`).test(src) || ['full', 'compact', 'off'].includes(w), `the mod does not answer ${w}`)
})
