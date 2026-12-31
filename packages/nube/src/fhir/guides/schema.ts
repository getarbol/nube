/** A guide as a schema: TypeBox checks and writes it as any other, and what the guide asks for goes beside it. */
import { Type } from 'typebox';
import type { TSchema } from 'typebox';
import { Memory } from 'typebox/system';

import { MAX_FIELD_ISSUES } from '../../core/errors/errors';
import { ProjectError } from '../../core/internal/checks';
import { getWriter, onceEach, stops, WRITER } from '../../core/schemas/writer';
import type { GuideIssue, GuideNote, Writer, Written } from '../../core/schemas/writer';
import { refuseIncomplete } from './issues';
import type { ProfileGuide } from './rules';

/** What a guide says of itself where a reader of the API sees it. */
interface Named {
  readonly name: string;
  readonly url: string;
}
/** What a schema of a guide keeps out of its JSON. */
interface GuideWriter extends Writer {
  /** The rules of a profile, for the documents that take it. */
  readonly rules?: ProfileGuide | undefined;
}

/** The rules of a profile, and nothing of a schema that FHIR alone says. */
export const getProfileRules = (schema: TSchema): ProfileGuide | undefined =>
  (getWriter(schema) as GuideWriter | undefined)?.rules;

/**
 * The schema of what a guide asks for: its JSON is that of `json`, which stays the one component of OpenAPI,
 * and in code it is what `write` takes.
 */
export const guideSchema = <S extends TSchema>(
  json: S,
  { name, url }: Named,
  write: Writer['write'],
  rules?: ProfileGuide,
): S => {
  const writeOnce = (said: never): Written => {
    const written = write(said);
    return { ...written, notes: onceEach(written.notes) };
  };
  const described = Type.With(json, { description: `As ${name} asks for it: ${url}.` }) as TSchema;
  const codec = Type.Codec(described)
    .Decode((): never => {
      throw new ProjectError(
        `${name} says how a record goes out, and reads none. Read what another system sends as FHIR has it, such as a Bundle.`,
      );
    })
    .Encode((said) => {
      const written = writeOnce(said);
      refuseIncomplete(written.notes);
      return written.json;
    });
  const writer: GuideWriter = { write: writeOnce, rules };
  return Memory.Update(codec, { [WRITER]: writer }, {}) as S;
};

const collectNotes = (schema: TSchema, said: unknown): readonly GuideNote[] =>
  getWriter(schema)?.write(said as never).notes ?? [];

/**
 * What a record lacks to go out as a guide asks for it: the list of `RECORD_INCOMPLETE`, without throwing it.
 * With none, the record goes out. A route or a tool answers it as `FieldIssues`.
 *
 * @example
 *   guideIssues(AmbulatoryRDA, visit); // [{ code: 'MISSING', path: '/patient/birthDate', message: 'must be present' }]
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const guideIssues = <S extends TSchema>(
  /** The guide, such as `AmbulatoryRDA`. */
  schema: S,
  /** The record, as the code has it. */
  said: Type.StaticDecode<S>,
): GuideIssue[] => collectNotes(schema, said).filter(stops).slice(0, MAX_FIELD_ISSUES);

/**
 * What a guide has no place for, such as a phone in the RDA: where each is in the record. The document goes
 * without it, and you still have it.
 *
 * @example
 *   guideOmissions(AmbulatoryRDA, visit); // ['/patient/telecom']
 *
 * @see [docs/guides/interoperability.md](https://github.com/getarbol/nube/blob/main/docs/guides/interoperability.md)
 */
export const guideOmissions = <S extends TSchema>(
  /** The guide, such as `AmbulatoryRDA`. */
  schema: S,
  /** The record, as the code has it. */
  said: Type.StaticDecode<S>,
): string[] => collectNotes(schema, said).flatMap((note) => (stops(note) ? [] : [note.path]));
