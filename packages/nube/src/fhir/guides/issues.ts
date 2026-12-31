/** What a guide says of a record, each by its place in it, and what stops one from going out. */
import type { TSchema } from 'typebox';

import { MAX_FIELD_ISSUES, standardErrors } from '../../core/errors/errors';
import { OperationError } from '../../core/errors/operation-error';
import { jsonPointer, valueIssues } from '../../core/schemas/issues';
import { stops } from '../../core/schemas/writer';
import type { GuideIssue, GuideNote } from '../../core/schemas/writer';

/** The longest message that `FieldIssues` takes. */
const MAX_MESSAGE = 256;

/** Something that the guide asks for and nobody said. */
export const missing = (path: string, message = 'must be present'): GuideIssue => ({
  code: 'MISSING',
  path,
  message,
});
/** Something that the guide does not take, and without which the record means another thing. */
export const refused = (path: string, message = 'must be what the guide takes'): GuideIssue => ({
  code: 'INVALID',
  path,
  message,
});
/** Something that the guide has no place for. */
export const leftOut = (path: string): GuideNote => ({
  code: 'LEFT_OUT',
  path,
  message: 'has no place in the guide',
});

/** What FHIR itself does not take of a value. */
export const findSchemaIssues = (schema: TSchema, value: unknown, at = ''): GuideIssue[] =>
  valueIssues(schema, value).map(({ path, message }) =>
    (message === 'must be present' ? missing : refused)(
      `${at}${jsonPointer(path)}`,
      message.slice(0, MAX_MESSAGE),
    ),
  );

/**
 * What a record that lacks something throws when it is written as a guide asks for it. Left alone, it answers
 * `RECORD_INCOMPLETE`, with each field to correct in `errors`.
 */
export class RecordIncompleteError extends OperationError<'RECORD_INCOMPLETE'> {
  /** What to correct in the record, field by field. */
  readonly issues: readonly GuideIssue[];
  constructor(issues: readonly GuideIssue[]) {
    const told = issues.slice(0, MAX_FIELD_ISSUES);
    super(standardErrors.RECORD_INCOMPLETE.create({ issues: told }));
    this.name = 'RecordIncompleteError';
    this.issues = told;
  }
}

/** Throws what stops a value, if anything does. */
export const refuseIncomplete = (notes: readonly GuideNote[]): void => {
  const issues = notes.filter(stops);
  if (issues.length > 0) {
    throw new RecordIncompleteError(issues);
  }
};
