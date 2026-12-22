import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ImageTimeout, readableCopy } from './readable-copy.ts'

const PIC = 'https://example.com/a.jpg'
const MAIN = `https://main/320x0/${PIC}`
const BACKUP = `https://backup/320x0/${PIC}`

/** Runs readableCopy with a loader that fails for the listed calls, and records every call. */
async function run(failures: Record<string, Error>) {
  const calls: string[] = []
  const result = await readableCopy(PIC, 'https://main', 'https://backup', async (src, readable) => {
    const call = `${readable ? 'read' : 'show'} ${src}`
    calls.push(call)
    if (failures[call]) throw failures[call]
    return src
  }).catch((err: Error) => err)
  return { calls, result }
}

test('uses only the main proxy when its copy is readable', async () => {
  const { calls, result } = await run({})
  assert.equal(result, MAIN)
  assert.deepEqual(calls, [`read ${MAIN}`])
})

test('falls back when the main copy can be shown but not read', async () => {
  const { calls, result } = await run({ [`read ${MAIN}`]: new Error('blocked') })
  assert.equal(result, BACKUP)
  assert.deepEqual(calls, [`read ${MAIN}`, `show ${MAIN}`, `read ${BACKUP}`])
})

test('does not fall back for a picture the main proxy cannot show', async () => {
  const gone = new Error('gone')
  const { calls, result } = await run({ [`read ${MAIN}`]: gone, [`show ${MAIN}`]: gone })
  assert.equal(result, gone)
  assert.ok(!calls.some((c) => c.includes('backup')))
})

test('does not retry after a timeout', async () => {
  const { calls, result } = await run({ [`read ${MAIN}`]: new ImageTimeout('slow') })
  assert.ok(result instanceof ImageTimeout)
  assert.equal(calls.length, 1)
})

test('fails when no copy is readable', async () => {
  const { result } = await run({ [`read ${MAIN}`]: new Error('blocked'), [`read ${BACKUP}`]: new Error('down') })
  assert.ok(result instanceof Error)
})
