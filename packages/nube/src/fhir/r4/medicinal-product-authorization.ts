// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, itself, many, one } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Identifier, Period, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Authorization in areas within a country. */
export interface MedicinalProductAuthorizationJurisdictionalAuthorization extends BackboneElement {
  /** The assigned number for the marketing authorization. */
  identifier?: Identifier[];
  /** Country of authorization. */
  country?: CodeableConcept;
  /** Jurisdiction within a country. */
  jurisdiction?: CodeableConcept[];
  /** The legal status of supply in a jurisdiction or region. */
  legalStatusOfSupply?: CodeableConcept;
  /** The start and expected end date of the authorization. */
  validityPeriod?: Period;
}
/** Authorization in areas within a country. */
export const MedicinalProductAuthorizationJurisdictionalAuthorization: FhirSchema<MedicinalProductAuthorizationJurisdictionalAuthorization> =
  backbone(
    'MedicinalProductAuthorizationJurisdictionalAuthorization',
    'Authorization in areas within a country.',
    () => ({
      identifier: many(Identifier, 'The assigned number for the marketing authorization.'),
      country: one(CodeableConcept, 'Country of authorization.'),
      jurisdiction: many(CodeableConcept, 'Jurisdiction within a country.'),
      legalStatusOfSupply: one(CodeableConcept, 'The legal status of supply in a jurisdiction or region.'),
      validityPeriod: one(Period, 'The start and expected end date of the authorization.'),
    })
  );

/** The regulatory procedure for granting or amending a marketing authorization. */
export interface MedicinalProductAuthorizationProcedure extends BackboneElement {
  /** Identifier for this procedure. */
  identifier?: Identifier;
  /** Type of procedure. */
  type: CodeableConcept;
  /** Date of procedure. */
  datePeriod?: Period;
  /** Date of procedure. */
  dateDateTime?: string;
  /** The id and the extensions of dateDateTime. */
  _dateDateTime?: Element;
  /** Applcations submitted to obtain a marketing authorization. */
  application?: MedicinalProductAuthorizationProcedure[];
}
/** The regulatory procedure for granting or amending a marketing authorization. */
export const MedicinalProductAuthorizationProcedure: FhirSchema<MedicinalProductAuthorizationProcedure> =
  backbone(
    'MedicinalProductAuthorizationProcedure',
    'The regulatory procedure for granting or amending a marketing authorization.',
    () => ({
      identifier: one(Identifier, 'Identifier for this procedure.'),
      type: one(CodeableConcept, 'Type of procedure.'),
      datePeriod: one(Period, 'Date of procedure.'),
      dateDateTime: one(dateTime, 'Date of procedure.'),
      application: many(
        itself('MedicinalProductAuthorizationProcedure'),
        'Applcations submitted to obtain a marketing authorization.'
      ),
    }),
    { required: ['type'], choices: { 'date[x]': ['datePeriod', 'dateDateTime'] } }
  );

/** The regulatory authorization of a medicinal product. */
export interface MedicinalProductAuthorization extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProductAuthorization';
  /** Business identifier for the marketing authorization, as assigned by a regulator. */
  identifier?: Identifier[];
  /** The medicinal product that is being authorized. Refers to: MedicinalProduct, MedicinalProductPackaged. */
  subject?: Reference;
  /** The country in which the marketing authorization has been granted. */
  country?: CodeableConcept[];
  /** Jurisdiction within a country. */
  jurisdiction?: CodeableConcept[];
  /** The status of the marketing authorization. */
  status?: CodeableConcept;
  /** The date at which the given status has become applicable. */
  statusDate?: string;
  /** The id and the extensions of statusDate. */
  _statusDate?: Element;
  /** The date when a suspended the marketing or the marketing authorization of the product is anticipated to be restored. */
  restoreDate?: string;
  /** The id and the extensions of restoreDate. */
  _restoreDate?: Element;
  /** The beginning of the time period in which the marketing authorization is in the specific status shall be specified A complete date consisting of day, month and year shall be specified using the ISO 8601 date format. */
  validityPeriod?: Period;
  /** A period of time after authorization before generic product applicatiosn can be submitted. */
  dataExclusivityPeriod?: Period;
  /** The date when the first authorization was granted by a Medicines Regulatory Agency. */
  dateOfFirstAuthorization?: string;
  /** The id and the extensions of dateOfFirstAuthorization. */
  _dateOfFirstAuthorization?: Element;
  /** Date of first marketing authorization for a company's new medicinal product in any country in the World. */
  internationalBirthDate?: string;
  /** The id and the extensions of internationalBirthDate. */
  _internationalBirthDate?: Element;
  /** The legal framework against which this authorization is granted. */
  legalBasis?: CodeableConcept;
  /** Authorization in areas within a country. */
  jurisdictionalAuthorization?: MedicinalProductAuthorizationJurisdictionalAuthorization[];
  /** Marketing Authorization Holder. Refers to: Organization. */
  holder?: Reference;
  /** Medicines Regulatory Agency. Refers to: Organization. */
  regulator?: Reference;
  /** The regulatory procedure for granting or amending a marketing authorization. */
  procedure?: MedicinalProductAuthorizationProcedure;
}
/** The regulatory authorization of a medicinal product. */
export const MedicinalProductAuthorization: FhirSchema<MedicinalProductAuthorization> = domainResource(
  'MedicinalProductAuthorization',
  'The regulatory authorization of a medicinal product.',
  () => ({
    identifier: many(
      Identifier,
      'Business identifier for the marketing authorization, as assigned by a regulator.'
    ),
    subject: one(
      Reference,
      'The medicinal product that is being authorized. Refers to: MedicinalProduct, MedicinalProductPackaged.'
    ),
    country: many(CodeableConcept, 'The country in which the marketing authorization has been granted.'),
    jurisdiction: many(CodeableConcept, 'Jurisdiction within a country.'),
    status: one(CodeableConcept, 'The status of the marketing authorization.'),
    statusDate: one(dateTime, 'The date at which the given status has become applicable.'),
    restoreDate: one(
      dateTime,
      'The date when a suspended the marketing or the marketing authorization of the product is anticipated to be restored.'
    ),
    validityPeriod: one(
      Period,
      'The beginning of the time period in which the marketing authorization is in the specific status shall be specified A complete date consisting of day, month and year shall be specified using the ISO 8601 date format.'
    ),
    dataExclusivityPeriod: one(
      Period,
      'A period of time after authorization before generic product applicatiosn can be submitted.'
    ),
    dateOfFirstAuthorization: one(
      dateTime,
      'The date when the first authorization was granted by a Medicines Regulatory Agency.'
    ),
    internationalBirthDate: one(
      dateTime,
      "Date of first marketing authorization for a company's new medicinal product in any country in the World."
    ),
    legalBasis: one(CodeableConcept, 'The legal framework against which this authorization is granted.'),
    jurisdictionalAuthorization: many(
      MedicinalProductAuthorizationJurisdictionalAuthorization,
      'Authorization in areas within a country.'
    ),
    holder: one(Reference, 'Marketing Authorization Holder. Refers to: Organization.'),
    regulator: one(Reference, 'Medicines Regulatory Agency. Refers to: Organization.'),
    procedure: one(
      MedicinalProductAuthorizationProcedure,
      'The regulatory procedure for granting or amending a marketing authorization.'
    ),
  })
);
