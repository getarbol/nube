/** The one profile of HL7 itself that the guides ask for. */
import { Observation } from '../r4/observation';
import { defineProfile } from './profile';

/** A vital sign, as FHIR itself asks for it: a guide takes it as it is. */
export const VitalSigns = defineProfile(Observation, {
  name: 'VitalSigns',
  url: 'http://hl7.org/fhir/StructureDefinition/vitalsigns',
  parts: {
    category: {
      list: true,
      min: 1,
      slices: {
        VSCat: {
          min: 1,
          only: {
            coding: [
              { system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs' },
            ],
          },
        },
      },
    },
    'effective[x]': { min: 1, types: ['DateTime', 'Period'] },
  },
});
