import { afterEach, describe, expect, it } from 'bun:test';

import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Settings } from 'typebox/system';

import { readSchema } from '../../src/core/schemas/validation';

/** A schema that reads what it admits as this text, to see which choice of a union read a value. */
const createChoice = (schema: TSchema, text: string) =>
  Type.Codec(schema)
    .Decode(() => text)
    .Encode(() => text);
const anyText = createChoice(Type.String(), 'any text');
const word = createChoice(Type.Literal('word'), 'the word');

describe('a union whose choices overlap', () => {
  afterEach(() => Settings.Set({ unionPrioritySort: true }));

  it('reads a value with its narrowest choice, in every call', () => {
    const union = Type.Union([anyText, word]);
    expect([1, 2].map(() => readSchema(union, 'word'))).toEqual(['the word', 'the word']);
    expect(readSchema(union, 'other')).toBe('any text');
  });

  it('is sorted once for all the calls', () => {
    const union = Type.Union([anyText, word]);
    const choices = union.anyOf;
    let reads = 0;
    Object.defineProperty(union, 'anyOf', {
      enumerable: true,
      get: () => {
        reads += 1;
        return choices;
      },
    });
    readSchema(union, 'word');
    const readsOfFirst = reads;
    expect(readSchema(union, 'word')).toBe('the word');
    expect(reads).toBe(readsOfFirst);
  });

  it('is sorted too when the codec of another schema reads it', () => {
    const inner = Type.Union([anyText, word]);
    const outer = Type.Codec(Type.String())
      .Decode((text) => readSchema(inner, text))
      .Encode(String);
    expect(readSchema(outer, 'word')).toBe('the word');
  });

  it('leaves the setting of TypeBox as it was, also when a codec throws', () => {
    const failing = Type.Codec(Type.String())
      .Decode(() => {
        throw new Error('It reads nothing.');
      })
      .Encode(String);
    expect(() => readSchema(failing, 'word')).toThrow('It reads nothing.');
    expect(Settings.Get().unionPrioritySort).toBe(true);
    Settings.Set({ unionPrioritySort: false });
    expect(readSchema(Type.Union([anyText, word]), 'word')).toBe('any text');
    expect(Settings.Get().unionPrioritySort).toBe(false);
  });
});
