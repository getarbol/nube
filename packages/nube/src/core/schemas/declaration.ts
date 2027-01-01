/**
 * What the fields of a declaration take, as one table. A schema's `description` ends the sentence that
 * refuses it.
 */
import { Type } from 'typebox';
import type { TProperties } from 'typebox';

import { isRecord, refuse } from '../internal/checks';
import type { SchemaKeywords } from './json-schema';
import { Value } from './typebox';

/**
 * What is wrong with the fields of a declaration: one the table does not know, else each that holds something
 * else.
 */
const listFieldFaults = (stated: Record<string, unknown>, table: TProperties, owner = ''): string[] => {
  const fields = Object.entries<SchemaKeywords>(table);
  const unknown = Object.keys(stated).filter((name) => !Object.hasOwn(table, name));
  if (unknown.length > 0) {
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
      return listFieldFaults(held, field.properties, path);
    }
    return Value.Check(field, held) ? [] : [`${path} takes ${field.description}`];
  });
};

/** Refuses a declaration whose fields are not what its table says, naming every one and what it takes. */
export const refuseWrongFields = (declaration: string, stated: object, table: TProperties): void => {
  const faults = listFieldFaults(stated as Record<string, unknown>, table);
  refuse(faults.length, `${declaration}: ${faults.join('; ')}.`);
};
