/**
 * What a refused union tells its caller. TypeBox lists what refused each of its choices, and then the union. Here it is
 * what is wrong in the choice the value is meant for, such as the title of a note that may be null, or one error.
 */
import type { TLocalizedValidationError as ValueError } from 'typebox/error';

/** Whether an error says that a value is not the literal its schema takes. */
const isLiteral = ({ keyword }: ValueError): boolean => keyword === 'const' || keyword === 'enum';

/** How long a list of values may be, below what a refusal says of one field: a longer one ends in an ellipsis. */
const MAX_VALUES_TEXT = 200;

/** What a value that is none of those a field takes is told: which they are. They are the schema's, never the caller's. */
const valuesMessage = (literals: readonly ValueError[]): string => {
  const allowed = literals.flatMap((literal): readonly unknown[] => {
    if (literal.keyword === 'enum') {
      return literal.params.allowedValues;
    }
    return literal.keyword === 'const' ? [literal.params.allowedValue] : [];
  });
  const [first = '', ...others] = new Set(allowed.map((choice) => JSON.stringify(choice)));
  let named = first;
  for (const other of others) {
    if (named.length + other.length > MAX_VALUES_TEXT) {
      return `must be one of ${named}, …`;
    }
    named += `, ${other}`;
  }
  return `must be ${others.length ? 'one of ' : ''}${named}`;
};

/** The error of a value of none of the types a union takes, as TypeBox says a list of them. */
const typeError = (union: ValueError, own: readonly ValueError[]): ValueError => {
  const type = [...new Set(own.flatMap(({ keyword, params }) => (keyword === 'type' ? params.type : [])))];
  const message = `must be ${type.length > 1 ? 'either ' : ''}${type.join(' or ')}`;
  return { ...union, keyword: 'type', params: { type }, message };
};

/**
 * What the literal of a value tells, its own or that of a field such as `kind`: what is wrong in the one choice that takes
 * it when every other refuses it, or that no choice does.
 */
const literalErrors = (at: string, choices: readonly ValueError[][]): ValueError[] | undefined => {
  const literals = choices
    .flat()
    .filter(
      (error) =>
        isLiteral(error) && (error.instancePath === at || error.instancePath.lastIndexOf('/') === at.length)
    );
  const takers = literals.map((literal) =>
    choices.filter((errors) => !errors.some(({ instancePath }) => instancePath === literal.instancePath))
  );
  const [chosen, ...others] = new Set(takers.filter(({ length }) => length === 1).flat());
  if (chosen) {
    return others.length ? undefined : chosen;
  }
  const unknown = literals.find(({ instancePath }) =>
    choices.every((errors) => errors.some((error) => error.instancePath === instancePath && isLiteral(error)))
  );
  const allowed = literals.filter(({ instancePath }) => instancePath === unknown?.instancePath);
  return unknown && [{ ...unknown, message: valuesMessage(allowed) }];
};

/** A refused union by what is wrong in the one choice of the value's type or literal, or as a single error. */
const unionErrors = (union: ValueError, choices: readonly ValueError[][]): ValueError[] => {
  const own = choices.map((errors) =>
    errors.filter(({ instancePath }) => instancePath === union.instancePath)
  );
  const ofType = choices.filter((_, index) => !own[index]?.some(({ keyword }) => keyword === 'type'));
  if (choices.length && !ofType.length) {
    return [typeError(union, own.flat())];
  }
  return (ofType.length > 1 ? literalErrors(union.instancePath, ofType) : ofType[0]) ?? [union];
};

/**
 * TypeBox's errors with each refused union told by `unionErrors`, in place of what refused its choices right before it, and
 * each value out of a few told which they are.
 */
export const tellUnions = (errors: readonly ValueError[]): ValueError[] => {
  const told: ValueError[] = [];
  for (const error of errors) {
    if (error.keyword === 'anyOf' || error.keyword === 'oneOf') {
      const path = `${error.schemaPath}/${error.keyword}/`;
      const isOther = ({ schemaPath, instancePath }: ValueError) =>
        !schemaPath.startsWith(path) || !`${instancePath}/`.startsWith(`${error.instancePath}/`);
      const refused = told.splice(told.findLastIndex(isOther) + 1);
      const choices = Map.groupBy(
        refused,
        ({ schemaPath }) => schemaPath.slice(path.length).split('/', 1)[0]
      );
      told.push(...unionErrors(error, [...choices.values()]));
    } else {
      told.push(isLiteral(error) ? { ...error, message: valuesMessage([error]) } : error);
    }
  }
  return told;
};
