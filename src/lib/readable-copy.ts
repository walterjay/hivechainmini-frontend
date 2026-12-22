export class ImageTimeout extends Error {}

/** Loads a picture. With `readable`, it must arrive with CORS headers so its pixels can be read. */
export type ImageLoader<T> = (src: string, readable: boolean) => Promise<T>

/**
 * Gets a small copy of a picture that the safety check can read.
 *
 * The main proxy sometimes serves a cached copy without CORS headers. The
 * browser can show that copy but won't let us read it, so the same picture is
 * fetched through the fallback proxy instead. Pictures the main proxy can't
 * show at all are left alone: the page displays them from there, so letting
 * them through would only put a broken picture in the feed.
 */
export async function readableCopy<T>(url: string, proxy: string, fallback: string, load: ImageLoader<T>): Promise<T> {
  const main = `${proxy}/320x0/${url}`
  try {
    return await load(main, true)
  } catch (err) {
    // A stalled download has already used up its time; don't hold up the queue with more tries.
    if (err instanceof ImageTimeout) throw err
  }
  await load(main, false)
  return load(`${fallback}/320x0/${url}`, true)
}
