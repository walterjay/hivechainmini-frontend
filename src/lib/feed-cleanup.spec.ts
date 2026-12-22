import { test } from 'node:test'
import assert from 'node:assert/strict'
import { limitRepeats } from './feed-cleanup.ts'

const p = (author: string, body: string) => ({ author, body })

test('keeps the first N items per account, in order', () => {
  const list = [p('a', 'one'), p('a', 'two'), p('b', 'three'), p('a', 'four')]
  assert.deepEqual(limitRepeats(list, 2), [list[0], list[1], list[2]])
})

test('the same text from different accounts shows once, ignoring numbers, links and emoji', () => {
  const list = [
    p('a', 'I opened door 12 of the big calendar 🎄 https://x.test/a'),
    p('b', 'I opened door 13 of the big calendar'),
    p('c', 'Something else entirely, written by hand'),
  ]
  assert.deepEqual(limitRepeats(list, 3), [list[0], list[2]])
})

test('short greetings and image-only posts are not treated as copies', () => {
  const list = [p('a', 'Good morning'), p('b', 'Good morning'), p('c', '![](https://x.test/1.jpg)'), p('d', '![](https://x.test/2.jpg)')]
  assert.equal(limitRepeats(list, 3).length, 4)
})
