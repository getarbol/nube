/**
 * What the fields of a declaration take, as one table: a field's schema checks it, and the schema's `description` ends the
 * sentence that refuses it, `maxBodyBytes takes a whole number of bytes, up to 16 MiB`. The types say the same as someone
 * writes; this is for what reaches a build all the same, through a cast or from JavaScript.
 */
import { Type } from 'typebox';
import type { TProperties } from 'typebox';

import { isRecord, refuse } from '../internal/checks';
import type { SchemaKeywords } from './json-schema';
import { Value } from './typebox';

/** What is wrong with the fields of a declaration: one the table does not know, else each that holds something else. */
const faultsOf = (stated: Record<string, unknown>, table: TProperties, owner = ''): string[] => {
  const fields = Object.entries<SchemaKeywords>(table);
  const unknown = Object.keys(stated).filter((name) => !Object.hasOwn(table, name));
  if (unknown.length) {
    // A field with no words is one the project does not state, such as the path its file's name gives a route.
    const known = fields.filter(([, { description }]) => description).map(([name]) => name);
    return [`${owner || 'it'} does not take ${unknown.join(', ')}. It takes ${known.join(', ')}`];
  }
  return fields.flatMap(([name, field]) => {
    const held = stated[name];
    const path = owner ? `${owner}.${name}` : name;
    if (held === undefined && Type.IsOptional(field)) {
      return [];
    }
    if (field.properties && isRecord(held)) {
      return faultsOf(held, field.properties, path);
    }
    return Value.Check(field, held) ? [] : [`${path} takes ${field.description}`];
  });
};

/** Refuses a declaration whose fields are not what its table says, naming every one and what it takes. */
export const refuseWrongFields = (declaration: string, stated: object, table: TProperties): void => {
  const faults = faultsOf(stated as Record<string, unknown>, table);
  refuse(faults.length, `${declaration}: ${faults.join('; ')}.`);
};
