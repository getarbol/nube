/**
 * The ids of what the Ministry of Health has in its registries, as section 5.3 of its operations manual
 * (version 1.5) writes them in an RDA. No file of the guide has them.
 */
import type { FhirResource, Identifier } from 'fhir/r4';

const RDA = 'https://fhir.minsalud.gov.co/rda';
/** The code of a site: the ten digits of its provider, and its number. */
const SITE = /^(?<provider>\d{10})(?<site>\d+)$/v;

/** The type and number of a person's document: `CC-1234567890`. */
const readDocumentId = (identifiers: readonly Identifier[] = []): string | undefined =>
  identifiers.flatMap(({ type, value }) => {
    const kind = type?.coding?.find(({ system }) => system === `${RDA}/CodeSystem/ColombianPersonIdentifier`);
    return kind?.code !== undefined && value !== undefined ? [`${kind.code}-${value}`] : [];
  })[0];
const readCode = (registry: string, identifiers: readonly Identifier[] = []): string | undefined =>
  identifiers.find(({ system }) => system === `${RDA}/NamingSystem/${registry}`)?.value;

/** The id of what a registry has: a person, a provider and its site, or an insurer. None for the rest. */
export const registeredId = (resource: FhirResource): string | undefined => {
  switch (resource.resourceType) {
    case 'Patient':
    case 'Practitioner': {
      return readDocumentId(resource.identifier);
    }
    case 'Organization': {
      return readCode('REPS', resource.identifier) ?? readCode('EAPB', resource.identifier);
    }
    case 'Location': {
      return readCode('REPS', resource.identifier)?.replace(SITE, '$<provider>-$<site>');
    }
    default: {
      return undefined;
    }
  }
};
