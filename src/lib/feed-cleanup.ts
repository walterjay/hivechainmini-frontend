import type { Post } from './hive'

// Rules that need to see the whole list, unlike noiseReason() which judges one
// post at a time. No runtime imports, so `npm test` can run them under Node.

/** Shorter openings than this ("Good morning") are normal to repeat. */
const MIN_REPEAT_LENGTH = 20

/** The start of a post reduced to its letters, so "Door 12 🎄" and "Door 13 🎄" match. */
function opening(body: string): string {
  return body
    .replace(/!\[[^\]]*\]\([^)]*\)|<[^>]*>|https?:\/\/\S+/g, ' ')
    .toLowerCase()
    .replace(/[^\p{L}]+/gu, ' ')
    .trim()
    .slice(0, 60)
}

/**
 * Stops one account or one copied text from filling a feed. Keeps the first
 * item of each repeated text and the first `perAuthor` items of each account,
 * so sort the list best-first before calling this.
 */
export function limitRepeats<T extends Pick<Post, 'author' | 'body'>>(items: T[], perAuthor: number): T[] {
  const texts = new Set<string>()
  const counts = new Map<string, number>()
  return items.filter((p) => {
    const n = counts.get(p.author) ?? 0
    if (n >= perAuthor) return false
    const text = opening(p.body ?? '')
    if (text.length >= MIN_REPEAT_LENGTH) {
      if (texts.has(text)) return false
      texts.add(text)
    }
    counts.set(p.author, n + 1)
    return true
  })
}
