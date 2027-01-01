/**
 * The message of an error a project chose to log, `errorMessages: 'logged'`: whole but for what opens a door,
 * such as a password, a token, a cookie or a key. It hides no personal data.
 */

/** What takes the place of a credential. */
const HIDDEN = '[hidden]';
/** The most of a message that is read, and that is logged. */
const LIMITS = { read: 20_000, logged: 2000 };

/** A word a credential is named by, alone or within a longer name: `x-api-key`, `client_secret`. */
const NAMED = String.raw`[\w\-]{0,40}(?:password|passwd|passphrase|pwd|contrase(?:ñ|n)a|clave|secret|token|api[\-_]?key|private[\-_]?key|access[\-_]?key|signature|credential|session[\-_]?id)[\w\-]{0,40}`;
/** The secret after its name: quoted, with its escapes, or up to the next separator. */
const SECRET = String.raw`(?:\\"[^]*?(?:\\"|$)|"(?:\\[^]|[^"\\])*"?|'(?:\\[^]|[^'\\])*'?|[^\s,;&\}\)]+)`;

/** Each form of a credential, and what is kept of it. */
const CREDENTIALS: readonly (readonly [RegExp, string])[] = [
  // Values without a name, as Drizzle lists those of a query: one may be a password.
  [/(?<kept>\bparams:)[^]*$/iv, `$<kept> ${HIDDEN}`],
  [/-----BEGIN [^\-]+-----[^]*?(?:-----END [^\-]+-----|$)/gv, HIDDEN],
  // A header holds its credential up to the end of its line.
  [
    /(?<kept>\b(?:set-cookie|cookie|(?:proxy-)?authorization)\\?["']?\s*[:=]\s*)[^\r\n]+/giv,
    `$<kept>${HIDDEN}`,
  ],
  [/(?<kept>\b(?:bearer|basic)\s+)[\w.~+\/=\-]+/giv, `$<kept>${HIDDEN}`],
  [
    new RegExp(String.raw`(?<kept>${NAMED}\\?["']?\s*(?:[:=]\s*|\bis\s+(?=["'])))${SECRET}`, 'giv'),
    `$<kept>${HIDDEN}`,
  ],
  [/(?<kept>\b[a-z][a-z0-9+.\-]*:\/\/)[^\s\/@]+@/giv, `$<kept>${HIDDEN}@`],
  [/\beyJ[\w\-]+(?:\.[\w\-]*)+/gv, HIDDEN],
  [/\b(?:sk|pk|rk|whsec|gh[opsu]|github_pat|xox[abp])[_\-][\w\-]{8,}/giv, HIDDEN],
  // A long opaque word with letters and digits, unless it is a UUID.
  [
    /(?<![\w+\-])(?![0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}(?![\w+\-]))(?=[\w+\-]*\d)(?=[\w+\-]*[a-z])[\w+\-]{32,}={0,2}/giv,
    HIDDEN,
  ],
];

/** A message with its credentials hidden, at most 2,000 characters of it. */
export const withoutCredentials = (message: string): string => {
  let text = message.slice(0, LIMITS.read);
  for (const [credential, kept] of CREDENTIALS) {
    text = text.replace(credential, kept);
  }
  return text.slice(0, LIMITS.logged);
};
