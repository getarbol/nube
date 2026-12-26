// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, many, one, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { CodeableConcept, Coding, Identifier, MarketingStatus, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Coding words or phrases of the name. */
export interface MedicinalProductNameNamePart extends BackboneElement {
  /** A fragment of a product name. */
  part: string;
  /** The id and the extensions of part. */
  _part?: Element;
  /** Idenifying type for this part of the name (e.g. strength part). */
  type: Coding;
}
/** Coding words or phrases of the name. */
export const MedicinalProductNameNamePart: FhirSchema<MedicinalProductNameNamePart> = backbone(
  'MedicinalProductNameNamePart',
  'Coding words or phrases of the name.',
  () => ({
    part: one(string, 'A fragment of a product name.'),
    type: one(Coding, 'Idenifying type for this part of the name (e.g. strength part).'),
  }),
  { required: ['part', 'type'] }
);

/** Country where the name applies. */
export interface MedicinalProductNameCountryLanguage extends BackboneElement {
  /** Country code for where this name applies. */
  country: CodeableConcept;
  /** Jurisdiction code for where this name applies. */
  jurisdiction?: CodeableConcept;
  /** Language code for this name. */
  language: CodeableConcept;
}
/** Country where the name applies. */
export const MedicinalProductNameCountryLanguage: FhirSchema<MedicinalProductNameCountryLanguage> = backbone(
  'MedicinalProductNameCountryLanguage',
  'Country where the name applies.',
  () => ({
    country: one(CodeableConcept, 'Country code for where this name applies.'),
    jurisdiction: one(CodeableConcept, 'Jurisdiction code for where this name applies.'),
    language: one(CodeableConcept, 'Language code for this name.'),
  }),
  { required: ['country', 'language'] }
);

/** The product's name, including full name and possibly coded parts. */
export interface MedicinalProductName extends BackboneElement {
  /** The full product name. */
  productName: string;
  /** The id and the extensions of productName. */
  _productName?: Element;
  /** Coding words or phrases of the name. */
  namePart?: MedicinalProductNameNamePart[];
  /** Country where the name applies. */
  countryLanguage?: MedicinalProductNameCountryLanguage[];
}
/** The product's name, including full name and possibly coded parts. */
export const MedicinalProductName: FhirSchema<MedicinalProductName> = backbone(
  'MedicinalProductName',
  "The product's name, including full name and possibly coded parts.",
  () => ({
    productName: one(string, 'The full product name.'),
    namePart: many(MedicinalProductNameNamePart, 'Coding words or phrases of the name.'),
    countryLanguage: many(MedicinalProductNameCountryLanguage, 'Country where the name applies.'),
  }),
  { required: ['productName'] }
);

/** An operation applied to the product, for manufacturing or adminsitrative purpose. */
export interface MedicinalProductManufacturingBusinessOperation extends BackboneElement {
  /** The type of manufacturing operation. */
  operationType?: CodeableConcept;
  /** Regulatory authorization reference number. */
  authorisationReferenceNumber?: Identifier;
  /** Regulatory authorization date. */
  effectiveDate?: string;
  /** The id and the extensions of effectiveDate. */
  _effectiveDate?: Element;
  /** To indicate if this proces is commercially confidential. */
  confidentialityIndicator?: CodeableConcept;
  /** The manufacturer or establishment associated with the process. Refers to: Organization. */
  manufacturer?: Reference[];
  /** A regulator which oversees the operation. Refers to: Organization. */
  regulator?: Reference;
}
/** An operation applied to the product, for manufacturing or adminsitrative purpose. */
export const MedicinalProductManufacturingBusinessOperation: FhirSchema<MedicinalProductManufacturingBusinessOperation> =
  backbone(
    'MedicinalProductManufacturingBusinessOperation',
    'An operation applied to the product, for manufacturing or adminsitrative purpose.',
    () => ({
      operationType: one(CodeableConcept, 'The type of manufacturing operation.'),
      authorisationReferenceNumber: one(Identifier, 'Regulatory authorization reference number.'),
      effectiveDate: one(dateTime, 'Regulatory authorization date.'),
      confidentialityIndicator: one(
        CodeableConcept,
        'To indicate if this proces is commercially confidential.'
      ),
      manufacturer: many(
        Reference,
        'The manufacturer or establishment associated with the process. Refers to: Organization.'
      ),
      regulator: one(Reference, 'A regulator which oversees the operation. Refers to: Organization.'),
    })
  );

/** Indicates if the medicinal product has an orphan designation for the treatment of a rare disease. */
export interface MedicinalProductSpecialDesignation extends BackboneElement {
  /** Identifier for the designation, or procedure number. */
  identifier?: Identifier[];
  /** The type of special designation, e.g. orphan drug, minor use. */
  type?: CodeableConcept;
  /** The intended use of the product, e.g. prevention, treatment. */
  intendedUse?: CodeableConcept;
  /** Condition for which the medicinal use applies. Refers to: MedicinalProductIndication. */
  indicationCodeableConcept?: CodeableConcept;
  /** Condition for which the medicinal use applies. Refers to: MedicinalProductIndication. */
  indicationReference?: Reference;
  /** For example granted, pending, expired or withdrawn. */
  status?: CodeableConcept;
  /** Date when the designation was granted. */
  date?: string;
  /** The id and the extensions of date. */
  _date?: Element;
  /** Animal species for which this applies. */
  species?: CodeableConcept;
}
/** Indicates if the medicinal product has an orphan designation for the treatment of a rare disease. */
export const MedicinalProductSpecialDesignation: FhirSchema<MedicinalProductSpecialDesignation> = backbone(
  'MedicinalProductSpecialDesignation',
  'Indicates if the medicinal product has an orphan designation for the treatment of a rare disease.',
  () => ({
    identifier: many(Identifier, 'Identifier for the designation, or procedure number.'),
    type: one(CodeableConcept, 'The type of special designation, e.g. orphan drug, minor use.'),
    intendedUse: one(CodeableConcept, 'The intended use of the product, e.g. prevention, treatment.'),
    indicationCodeableConcept: one(
      CodeableConcept,
      'Condition for which the medicinal use applies. Refers to: MedicinalProductIndication.'
    ),
    indicationReference: one(
      Reference,
      'Condition for which the medicinal use applies. Refers to: MedicinalProductIndication.'
    ),
    status: one(CodeableConcept, 'For example granted, pending, expired or withdrawn.'),
    date: one(dateTime, 'Date when the designation was granted.'),
    species: one(CodeableConcept, 'Animal species for which this applies.'),
  }),
  { choices: { 'indication[x]': ['indicationCodeableConcept', 'indicationReference'] } }
);

/** Detailed definition of a medicinal product, typically for uses other than direct patient care (e.g. regulatory use). */
export interface MedicinalProduct extends DomainResource {
  /** Which resource it is. */
  resourceType: 'MedicinalProduct';
  /** Business identifier for this product. */
  identifier?: Identifier[];
  /** Regulatory type, e.g. Investigational or Authorized. */
  type?: CodeableConcept;
  /** If this medicine applies to human or veterinary uses. */
  domain?: Coding;
  /** The dose form for a single part product, or combined form of a multiple part product. */
  combinedPharmaceuticalDoseForm?: CodeableConcept;
  /** The legal status of supply of the medicinal product as classified by the regulator. */
  legalStatusOfSupply?: CodeableConcept;
  /** Whether the Medicinal Product is subject to additional monitoring for regulatory reasons. */
  additionalMonitoringIndicator?: CodeableConcept;
  /** Whether the Medicinal Product is subject to special measures for regulatory reasons. */
  specialMeasures?: string[];
  /** The id and the extensions of specialMeasures. */
  _specialMeasures?: (Element | null)[];
  /** If authorised for use in children. */
  paediatricUseIndicator?: CodeableConcept;
  /** Allows the product to be classified by various systems. */
  productClassification?: CodeableConcept[];
  /** Marketing status of the medicinal product, in contrast to marketing authorizaton. */
  marketingStatus?: MarketingStatus[];
  /** Pharmaceutical aspects of product. Refers to: MedicinalProductPharmaceutical. */
  pharmaceuticalProduct?: Reference[];
  /** Package representation for the product. Refers to: MedicinalProductPackaged. */
  packagedMedicinalProduct?: Reference[];
  /** Supporting documentation, typically for regulatory submission. Refers to: DocumentReference. */
  attachedDocument?: Reference[];
  /** A master file for to the medicinal product (e.g. Pharmacovigilance System Master File). Refers to: DocumentReference. */
  masterFile?: Reference[];
  /** A product specific contact, person (in a role), or an organization. Refers to: Organization, PractitionerRole. */
  contact?: Reference[];
  /** Clinical trials or studies that this product is involved in. Refers to: ResearchStudy. */
  clinicalTrial?: Reference[];
  /** The product's name, including full name and possibly coded parts. */
  name: MedicinalProductName[];
  /** Reference to another product, e.g. for linking authorised to investigational product. */
  crossReference?: Identifier[];
  /** An operation applied to the product, for manufacturing or adminsitrative purpose. */
  manufacturingBusinessOperation?: MedicinalProductManufacturingBusinessOperation[];
  /** Indicates if the medicinal product has an orphan designation for the treatment of a rare disease. */
  specialDesignation?: MedicinalProductSpecialDesignation[];
}
/** Detailed definition of a medicinal product, typically for uses other than direct patient care (e.g. regulatory use). */
export const MedicinalProduct: FhirSchema<MedicinalProduct> = domainResource(
  'MedicinalProduct',
  'Detailed definition of a medicinal product, typically for uses other than direct patient care (e.g. regulatory use).',
  () => ({
    identifier: many(Identifier, 'Business identifier for this product.'),
    type: one(CodeableConcept, 'Regulatory type, e.g. Investigational or Authorized.'),
    domain: one(Coding, 'If this medicine applies to human or veterinary uses.'),
    combinedPharmaceuticalDoseForm: one(
      CodeableConcept,
      'The dose form for a single part product, or combined form of a multiple part product.'
    ),
    legalStatusOfSupply: one(
      CodeableConcept,
      'The legal status of supply of the medicinal product as classified by the regulator.'
    ),
    additionalMonitoringIndicator: one(
      CodeableConcept,
      'Whether the Medicinal Product is subject to additional monitoring for regulatory reasons.'
    ),
    specialMeasures: many(
      string,
      'Whether the Medicinal Product is subject to special measures for regulatory reasons.'
    ),
    paediatricUseIndicator: one(CodeableConcept, 'If authorised for use in children.'),
    productClassification: many(CodeableConcept, 'Allows the product to be classified by various systems.'),
    marketingStatus: many(
      MarketingStatus,
      'Marketing status of the medicinal product, in contrast to marketing authorizaton.'
    ),
    pharmaceuticalProduct: many(
      Reference,
      'Pharmaceutical aspects of product. Refers to: MedicinalProductPharmaceutical.'
    ),
    packagedMedicinalProduct: many(
      Reference,
      'Package representation for the product. Refers to: MedicinalProductPackaged.'
    ),
    attachedDocument: many(
      Reference,
      'Supporting documentation, typically for regulatory submission. Refers to: DocumentReference.'
    ),
    masterFile: many(
      Reference,
      'A master file for to the medicinal product (e.g. Pharmacovigilance System Master File). Refers to: DocumentReference.'
    ),
    contact: many(
      Reference,
      'A product specific contact, person (in a role), or an organization. Refers to: Organization, PractitionerRole.'
    ),
    clinicalTrial: many(
      Reference,
      'Clinical trials or studies that this product is involved in. Refers to: ResearchStudy.'
    ),
    name: many(MedicinalProductName, "The product's name, including full name and possibly coded parts."),
    crossReference: many(
      Identifier,
      'Reference to another product, e.g. for linking authorised to investigational product.'
    ),
    manufacturingBusinessOperation: many(
      MedicinalProductManufacturingBusinessOperation,
      'An operation applied to the product, for manufacturing or adminsitrative purpose.'
    ),
    specialDesignation: many(
      MedicinalProductSpecialDesignation,
      'Indicates if the medicinal product has an orphan designation for the treatment of a rare disease.'
    ),
  }),
  { required: ['name'] }
);
