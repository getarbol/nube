/** What a caller already has: the comparison behind a `304 Not Modified`. */

/** A tag without the mark of a weak one, which Cloudflare adds when it compresses an answer. */
const opaqueTag = (tag: string): string => tag.trim().replace(/^W\//, '');

/**
 * Whether a caller has the answer this tag names, so a `304` is enough: it sent the tag, alone or in a list, or `*`. A weak tag
 * counts as the strong one: https://www.rfc-editor.org/rfc/rfc9110#section-13.1.2
 */
export const hasCurrentCopy = ({ headers }: Request, etag: string): boolean =>
  (headers.get('if-none-match') ?? '')
    .split(',')
    .some((held) => held.trim() === '*' || opaqueTag(held) === opaqueTag(etag));
