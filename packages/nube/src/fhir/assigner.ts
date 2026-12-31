/**
 * Who assigned an identifier: a reference, whose own identifier is again an `Identifier`, the type it is
 * inside of.
 */
import { Type } from 'typebox';

import { itself, one, string, uri } from './fields';

/** What `Identifier.assigner` takes: the fields of a `Reference`, none required. */
export const assigner = Type.Object(
  {
    reference: Type.Optional(one(string, 'Where the organization is: a relative, internal or absolute URL.')),
    type: Type.Optional(one(uri, 'The type it refers to, such as `Organization`.')),
    identifier: Type.Optional(one(itself('Identifier'), 'What the organization is known by.')),
    display: Type.Optional(one(string, 'The name of the organization.')),
  },
  { additionalProperties: false },
);
