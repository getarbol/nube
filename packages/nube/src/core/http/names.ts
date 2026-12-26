/**
 * The names a route's method and path give it when its contract leaves them out: its operation name, such
 * as `listNotes` or `getNote`, which is also its OpenAPI `operationId` and its client method; and its group,
 * such as `Notes`, which OpenAPI publishes as its tag. `nube prepare` writes each route's name into the
 * generated application, so the name's type is that literal. The names are part of the contract: a change
 * to these rules renames operations that callers already use, so they stay as they are.
 */
import { segmentWords } from './routes';

export { routeGroup } from './routes';

/** A route's HTTP method. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

/** What a method does to one item: `GET /v1/notes/{noteId}` gets a note. */
const ITEM_VERBS = { GET: 'get', POST: 'post', PUT: 'replace', PATCH: 'update', DELETE: 'delete' } as const;
/** What a method does to a collection: `GET /v1/notes` lists notes and `POST /v1/notes` creates one. */
const COLLECTION_VERBS = {
  GET: 'list',
  POST: 'create',
  PUT: 'replace',
  PATCH: 'update',
  DELETE: 'delete',
} as const;

/**
 * Words the ending rules get wrong: plurals whose singular no rule finds (`diagnoses`), singulars that end in
 * s (`alias`, `diabetes`), and words that are their own plural or name one thing, which a path treats as a
 * singular: `GET /v1/analytics` gets analytics rather than listing them.
 */
const IRREGULAR_SINGULARS: ReadonlyMap<string, string> = new Map(
  [
    'people:person children:child men:man women:woman feet:foot teeth:tooth analyses:analysis',
    'diagnoses:diagnosis prognoses:prognosis hypotheses:hypothesis syntheses:synthesis theses:thesis',
    'crises:crisis indices:index matrices:matrix vertices:vertex appendices:appendix',
    'criteria:criterion phenomena:phenomenon aliases:alias biases:bias canvases:canvas',
    'statuses:status campuses:campus viruses:virus bonuses:bonus buses:bus censuses:census',
    'surpluses:surplus caches:cache niches:niche headaches:headache movies:movie cookies:cookie',
    'calories:calorie selfies:selfie quizzes:quiz',
    'series species news analytics genomics logistics alias bias canvas atlas gas pancreas diabetes',
    'herpes rabies scabies measles mumps',
  ]
    .join(' ')
    .split(' ')
    .map((entry) => {
      const [plural = '', singularForm = plural] = entry.split(':');
      return [plural, singularForm] as const;
    })
);

/** Ending rules, in order: the first ending a plural has gives its singular. */
const SINGULAR_ENDINGS: readonly [plural: RegExp, singular: string][] = [
  [/([^aeiou])ies$/, '$1y'],
  [/(ss|sh|ch|x|zz)es$/, '$1'],
  [/(ss|us|is)$/, '$1'],
  [/s$/, ''],
];

/** Words that complete the verb before them: `check-in` checks in, `opt-out` opts out. */
const PARTICLES = new Set(['in', 'out', 'up', 'off', 'on', 'down', 'over', 'back', 'away']);
/** Words that qualify the verb after them: `bulk-delete` deletes in bulk. */
const VERB_PREFIXES = new Set(['bulk', 'batch']);

/** The singular of an English word: `notes` is `note`, `categories` `category`, `diagnoses` `diagnosis`. */
export const singular = (word: string): string => {
  const irregular = IRREGULAR_SINGULARS.get(word);
  if (irregular !== undefined) {
    return irregular;
  }
  for (const [plural, replacement] of SINGULAR_ENDINGS) {
    if (plural.test(word)) {
      return word.replace(plural, replacement);
    }
  }
  return word;
};

/** A segment's words with the last one in the singular: `task-lists` is `task` and `list`. */
const singularWords = (segment: string): string[] => {
  const words = segmentWords(segment);
  const last = words.pop();
  if (last === undefined) {
    return words;
  }
  const singularLast = singular(last);
  return [...words, singularLast];
};

/** Whether a segment's last word is a plural its singular differs from. */
const isPlural = (segment: string): boolean => {
  const last = segmentWords(segment).at(-1);
  return last !== undefined && singular(last) !== last;
};

/** Whether a segment is a `{parameter}`. */
const isParameter = (segment: string | undefined): boolean => segment?.startsWith('{') === true;

/** A path's version and its segments after it: `/v2/notes` is version `v2` and the segment `notes`. */
const pathParts = (path: string): { version: string | undefined; segments: string[] } => {
  const segments = path.split('/').filter(Boolean);
  const [first] = segments;
  if (first !== undefined && /^v[1-9][0-9]*$/.test(first)) {
    const afterVersion = segments.slice(1);
    return { version: first, segments: afterVersion };
  }
  return { version: undefined, segments };
};

/**
 * The words the segments before an operation's target add to it: a segment followed by a parameter names
 * one item, in the singular (`days/{date}` is `day`), `me` is the caller's (`my`), and any other fixed
 * segment stays as it is (`admin`).
 */
const ownerWords = (segments: readonly string[]): string[] =>
  segments.flatMap((segment, index) => {
    if (isParameter(segment)) {
      return [];
    }
    if (segment === 'me') {
      return ['my'];
    }
    if (isParameter(segments[index + 1])) {
      return singularWords(segment);
    }
    return segmentWords(segment);
  });

/**
 * What an operation says, in words: its verb, what it acts on and the words that follow, such as `mark`,
 * `note` and `read` for `POST /v1/notes/{noteId}/mark-read`.
 */
interface OperationPhrase {
  /** The verb, with the particle or prefix that belongs to it: `get`, `check in`, `bulk delete`. */
  verb: string[];
  /** What the operation acts on: `note`, `day booking`, `my notes`. */
  object: string[];
  /** The words after the object: `read` in `markNoteRead`. */
  rest: string[];
}

/**
 * An action's words split around what it acts on: its verb first, with a particle that completes it
 * (`check-in`) or after a prefix that qualifies it (`bulk-delete`), then the rest (`mark-read`).
 */
const actionWords = (action: string): { verb: string[]; rest: string[] } => {
  const words = segmentWords(action);
  const [first = '', second] = words;
  const verbLength = second !== undefined && (PARTICLES.has(second) || VERB_PREFIXES.has(first)) ? 2 : 1;
  const verb = words.slice(0, verbLength);
  const rest = words.slice(verbLength);
  return { verb, rest };
};

/** The phrase of an operation on the segments after its version. */
const operationPhrase = (method: HttpMethod, segments: readonly string[]): OperationPhrase => {
  const target = segments.at(-1);
  const bare = { verb: [method.toLowerCase()], object: [], rest: [] };
  if (target === undefined) {
    return bare;
  }
  if (isParameter(target)) {
    const collection = segments.at(-2);
    if (collection === undefined || isParameter(collection)) {
      return bare;
    }
    const nouns = [...ownerWords(segments.slice(0, -2)), ...singularWords(collection)];
    return { verb: [ITEM_VERBS[method]], object: nouns, rest: [] };
  }
  const owners = ownerWords(segments.slice(0, -1));
  if (isPlural(target)) {
    const words = method === 'POST' ? singularWords(target) : segmentWords(target);
    return { verb: [COLLECTION_VERBS[method]], object: [...owners, ...words], rest: [] };
  }
  if (method === 'POST' && !owners.length) {
    const createdWords = segmentWords(target);
    return { verb: ['create'], object: createdWords, rest: [] };
  }
  if (method === 'POST') {
    const { verb, rest } = actionWords(target);
    // `me` is the caller's when a word follows it (`verifyMyEmail`), and the caller when none does (`logoutMe`).
    const nouns = owners.at(-1) === 'my' && !rest.length ? [...owners.slice(0, -1), 'me'] : owners;
    return { verb, object: nouns, rest };
  }
  // A singleton, such as `/v1/me` or `/v1/notes/{noteId}/summary`.
  const singletonWords = segmentWords(target);
  return { verb: [ITEM_VERBS[method]], object: [...owners, ...singletonWords], rest: [] };
};

/** Words in camelCase: `get`, `day` and `booking` are `getDayBooking`. */
const camelCase = (words: readonly string[]): string =>
  words.map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1))).join('');

/**
 * A route's operation name: `GET /v1/notes` is `listNotes`, `GET /v1/notes/{noteId}` is `getNote`, `POST
 * /v1/notes` is `createNote`, `PATCH /v1/notes/{noteId}` is `updateNote`, `POST /v1/notes/{noteId}/archive`
 * is `archiveNote` and `GET /v1/days/{date}/slots` is `listDaySlots`.
 */
export const routeName = (method: HttpMethod, path: string): string => {
  const { version, segments } = pathParts(path);
  const { verb, object, rest } = operationPhrase(method, segments);
  const suffix = version === undefined || version === 'v1' ? '' : version.toUpperCase();
  const name = camelCase([...verb, ...object, ...rest]);
  return `${name}${suffix}`;
};

/** A tool's operation name, from its file's: `summarize-tasks` is `summarizeTasks`. */
export const toolName = (file: string): string =>
  file.replaceAll(/[-_](.)/g, (_, letter: string) => letter.toUpperCase());

/** The name of a route's former address, by the method it answers: `getNote` at the POST it once was is `getNoteByPost`. */
export const formerName = (operation: string, method: HttpMethod): string =>
  `${operation}By${method.charAt(0)}${method.slice(1).toLowerCase()}`;

/**
 * Where the typed client keeps an operation: `getNote` on `/v1/notes/{noteId}` is `api.notes.get`. The group is
 * the resource the path starts with, and the method the operation's name without it.
 */
export const clientMethod = (operation: string, path: string): { group: string; method: string } => {
  const [resource = operation] = pathParts(path).segments;
  // The client's types read the group from the path the same way: only a hyphen joins words.
  const group = resource.replaceAll(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
  const plural = group.charAt(0).toUpperCase() + group.slice(1);
  const single = plural.replace(/[A-Z][a-z0-9]*$/, (word) => {
    const noun = singular(word.toLowerCase());
    return noun.charAt(0).toUpperCase() + noun.slice(1);
  });
  const bare = operation.replace(operation.includes(plural) ? plural : single, '') || operation;
  const method = bare.charAt(0).toLowerCase() + bare.slice(1);
  return { group, method };
};
