import { Day, List, ListQuery, t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';
import { defineResourceId, IdentityDocument, Patient } from '@arbol-ai/nube/fhir';
import type { StaticDecode } from '@arbol-ai/nube/schemas';

export const PatientId = defineResourceId('Patient');

/** A patient, in the fields of FHIR's `Patient` that this clinic keeps. It loads and answers no other. */
export const ClinicPatient = t.Object(
  {
    ...t.Pick(Patient, ['resourceType', 'identifier', 'name', 'birthDate']).properties,
    id: PatientId.schema,
  },
  { $id: 'ClinicPatient', description: 'A patient of the clinic.' },
);
export type ClinicPatient = Static<typeof ClinicPatient>;
export const ClinicPatients = List(ClinicPatient, { url: true });

const Name = t.String({ minLength: 1, maxLength: 60 });

export const CreatePatient = t.Object({
  document: IdentityDocument,
  given: t.Array(Name, { description: 'The first name and any other, in order.', maxItems: 4 }),
  family: t.Array(Name, { description: 'The family name, or both.', minItems: 1, maxItems: 2 }),
  birthDate: t.With(Day, { description: 'The day of birth.' }),
});
export type CreatePatient = StaticDecode<typeof CreatePatient>;

export const ListPatients = ListQuery(PatientId);
export type ListPatients = StaticDecode<typeof ListPatients>;
