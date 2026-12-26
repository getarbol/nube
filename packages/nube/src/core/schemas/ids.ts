/**
 * Prefixed, time-ordered ids in the TypeID format (https://github.com/jetify-com/typeid, version 0.3.0): a
 * lowercase prefix that names the kind, `_`, and 26 base32 characters that encode a UUIDv7, such as
 * `note_01jfw8c3zqe5s9t0hbg2mz8x4k`. The prefix tells a reader and a log what an id points at, ids sort by
 * when they were created, and each converts to the UUID it encodes for a Postgres `uuid` column.
 */
import { Type } from 'typebox';
import type { TLiteral, TUnsafe } from 'typebox';

import { nowMs } from '../internal/clock';
import { UUID_PATTERN as UUID } from '../internal/identifiers';

/** An id of the kind named by `Prefix`: the prefix, `_` and 26 base32 characters. */
export type TypeId<Prefix extends string> = `${Prefix}_${string}`;

/** One kind of id, such as notes: how to make one, check one, describe one and convert one. */
export interface IdKind<Prefix extends string> {
  /** The prefix every id of this kind starts with, before `_`. */
  readonly prefix: Prefix;
  /** The schema of an id of this kind, for an operation's input or output, its OpenAPI and its MCP tool. */
  readonly schema: TUnsafe<TypeId<Prefix>>;
  /**
   * The schema of the `object` field of the resource this id names: the prefix as a literal, so `note_…` ids
   * belong to `object: 'note'`. A resource declares `id: NoteId.schema, object: NoteId.object` first.
   */
  readonly object: TLiteral<Prefix>;
  /** A new id. Ids made later sort after it, also within one millisecond in one isolate. */
  readonly create: () => TypeId<Prefix>;
  /** Whether a value is an id of this kind, in the canonical lowercase form. */
  readonly is: (value: unknown) => value is TypeId<Prefix>;
  /** The lowercase UUID an id of this kind encodes, for a `uuid` column. Throws for anything else. */
  readonly toUuid: (id: string) => string;
  /** The id of this kind that encodes a UUID of any version. Throws for anything but a UUID. */
  readonly fromUuid: (uuid: string) => TypeId<Prefix>;
}

/** The base32 alphabet of TypeID: Crockford's, in lowercase. */
const ALPHABET = '0123456789abcdefghjkmnpqrstvwxyz';
/** Every pair of characters, by the 10 bits it encodes, so an id is 13 lookups. */
const PAIRS = Array.from({ length: 1024 }, (_, bits) => `${ALPHABET[bits >> 5]}${ALPHABET[bits & 31]}`);
/** The value of each character of the alphabet by its code, and -1 for every other character. */
const DIGITS = new Int8Array(128).fill(-1);
for (const [value, character] of [...ALPHABET].entries()) {
  DIGITS[character.charCodeAt(0)] = value;
}
/** The digits of a UUID. */
const HEX = '0123456789abcdef';
/** A valid prefix, as the specification states it, without the empty one. */
const PREFIX = /^[a-z](?:[a-z_]{0,61}[a-z])?$/u;
/** A valid suffix: 26 characters, the first up to 7, since they encode 128 bits. */
const SUFFIX = /^[0-7][0-9a-hjkmnp-tv-z]{25}$/u;

/** Random words drawn in batches: one call to the platform for every 256 ids. */
const words = new Uint32Array(512);
let drawn = words.length;
/** The next random word, from a new batch when the last one is spent. */
const randomWord = (): number => {
  if (drawn === words.length) {
    crypto.getRandomValues(words);
    drawn = 0;
  }
  const word = words[drawn] as number;
  drawn += 1;
  return word;
};

/** The millisecond and the 12-bit counter of the last id this isolate made (RFC 9562, method 1). */
let lastTime = 0;
let counter = 0;

/** The 26 characters of a new UUIDv7: 48 bits of time, version 7, the counter, the variant, 62 random bits. */
const newSuffix = (): string => {
  const now = nowMs();
  if (now > lastTime) {
    lastTime = now;
    counter = randomWord() & 0x7_ff;
  } else {
    counter += 1;
    if (counter > 0xf_ff) {
      lastTime += 1;
      counter = randomWord() & 0x7_ff;
    }
  }
  // Two zero bits lead the 130 bits; in 10-bit pairs: the time is pairs 0 to 4, version and counter 5 and 6.
  const high = Math.floor(lastTime / 0x40_00_00_00);
  const low = lastTime - high * 0x40_00_00_00;
  const first = randomWord();
  const second = randomWord();
  const versioned = 0x7_00_00 | (counter << 4) | 0b1000 | (second >>> 30);
  const middle = ((first & 0xf_ff) << 8) | ((second >>> 22) & 0xff);
  const last = second & 0xf_ff_ff;
  return (
    `${PAIRS[high >> 10]}${PAIRS[high & 1023]}${PAIRS[low >> 20]}${PAIRS[(low >> 10) & 1023]}` +
    `${PAIRS[low & 1023]}${PAIRS[versioned >> 10]}${PAIRS[versioned & 1023]}${PAIRS[first >>> 22]}` +
    `${PAIRS[(first >>> 12) & 1023]}${PAIRS[middle >> 10]}${PAIRS[middle & 1023]}${PAIRS[last >> 10]}` +
    `${PAIRS[last & 1023]}`
  );
};

/** The UUID 26 characters encode: their 130 bits without the two leading zero bits. */
const suffixToUuid = (suffix: string): string => {
  let hex = '';
  let buffer = 0;
  let bits = -2;
  for (let index = 0; index < suffix.length; index += 1) {
    buffer = (buffer << 5) | (DIGITS[suffix.charCodeAt(index)] as number);
    bits += 5;
    while (bits >= 4) {
      bits -= 4;
      hex += HEX[(buffer >> bits) & 15];
    }
    buffer &= (1 << bits) - 1;
  }
  const uuid = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  return uuid;
};

/** The 26 characters that encode a UUID: two zero bits, then its 128 bits. */
const uuidToSuffix = (uuid: string): string => {
  let suffix = '';
  let buffer = 0;
  let bits = 2;
  for (const nibble of uuid.replaceAll('-', '').toLowerCase()) {
    buffer = (buffer << 4) | HEX.indexOf(nibble);
    bits += 4;
    while (bits >= 5) {
      bits -= 5;
      suffix += ALPHABET[(buffer >> bits) & 31];
    }
    buffer &= (1 << bits) - 1;
  }
  return suffix;
};

/**
 * A new UUIDv7 from the same generator as every `defineId` id, for the ids Nube makes itself (a request,
 * a task, a capture record or a usage event): they sort by when they were made, also within one millisecond.
 */
export const timeOrderedUuid = (): string => suffixToUuid(newSuffix());

/**
 * One kind of id, named by its prefix: lowercase letters and inner underscores, at most 63 characters, such as
 * `note` or `invoice_line`. Define each kind once, beside the resource it names.
 *
 * @see [docs/guides/ids.md](https://github.com/getarbol/nube/blob/main/docs/guides/ids.md)
 * @example
 * export const NoteId = defineId('note');
 * const id = NoteId.create(); // 'note_01jfw8c3zqe5s9t0hbg2mz8x4k'
 * const input = { noteId: NoteId.schema };
 * const Note = t.Object({ id: NoteId.schema, object: NoteId.object, title: t.String() });
 */
export const defineId = <const Prefix extends string>(prefix: Prefix): IdKind<Prefix> => {
  if (!PREFIX.test(prefix)) {
    throw new TypeError(
      `defineId: "${prefix}" is no TypeID prefix. Use lowercase letters, with underscores only between them, up to 63 characters.`
    );
  }
  const start = `${prefix}_`;
  const is = (value: unknown): value is TypeId<Prefix> =>
    typeof value === 'string' &&
    value.length === start.length + 26 &&
    value.startsWith(start) &&
    SUFFIX.test(value.slice(start.length));
  const schema = Type.Unsafe<TypeId<Prefix>>(
    Type.String({
      pattern: `^${start}[0-7][0-9a-hjkmnp-tv-z]{25}$`,
      description: `A ${prefix.replaceAll('_', ' ')} id: "${start}" and 26 characters.`,
      examples: [`${start}${uuidToSuffix('01890a5d-ac96-774b-bcce-b302099a8057')}`],
    })
  );
  const prefixSchema = Type.Literal(prefix, { description: `Always "${prefix}".` });
  return {
    prefix,
    schema,
    object: prefixSchema,
    create: () => `${start}${newSuffix()}` as TypeId<Prefix>,
    is,
    toUuid: (id) => {
      if (!is(id)) {
        throw new TypeError(`toUuid: the value is no ${prefix} id.`);
      }
      return suffixToUuid(id.slice(start.length));
    },
    fromUuid: (uuid) => {
      if (!UUID.test(uuid)) {
        throw new TypeError('fromUuid: the value is no UUID.');
      }
      return `${start}${uuidToSuffix(uuid)}` as TypeId<Prefix>;
    },
  };
};
