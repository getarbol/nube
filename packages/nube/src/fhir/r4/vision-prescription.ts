// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Reference } from './datatypes';
import type { BackboneElement } from './extension';

/** Eye alignment compensation. */
export interface VisionPrescriptionLensSpecificationPrism extends BackboneElement {
  /** Amount of adjustment. */
  amount: number;
  /** The id and the extensions of amount. */
  _amount?: Element;
  /** The relative base, or reference lens edge, for the prism. */
  base: 'up' | 'down' | 'in' | 'out';
  /** The id and the extensions of base. */
  _base?: Element;
}
/** Eye alignment compensation. */
export const VisionPrescriptionLensSpecificationPrism: FhirSchema<VisionPrescriptionLensSpecificationPrism> =
  backbone(
    'VisionPrescriptionLensSpecificationPrism',
    'Eye alignment compensation.',
    () => ({
      amount: one(decimal, 'Amount of adjustment.'),
      base: one(
        oneOf('up', 'down', 'in', 'out'),
        'The relative base, or reference lens edge, for the prism.'
      ),
    }),
    { required: ['amount', 'base'] }
  );

/** Vision lens authorization. */
export interface VisionPrescriptionLensSpecification extends BackboneElement {
  /** Product to be supplied. */
  product: CodeableConcept;
  /** The eye for which the lens specification applies. */
  eye: 'right' | 'left';
  /** The id and the extensions of eye. */
  _eye?: Element;
  /** Power of the lens. */
  sphere?: number;
  /** The id and the extensions of sphere. */
  _sphere?: Element;
  /** Lens power for astigmatism. */
  cylinder?: number;
  /** The id and the extensions of cylinder. */
  _cylinder?: Element;
  /** Lens meridian which contain no power for astigmatism. */
  axis?: number;
  /** The id and the extensions of axis. */
  _axis?: Element;
  /** Eye alignment compensation. */
  prism?: VisionPrescriptionLensSpecificationPrism[];
  /** Added power for multifocal levels. */
  add?: number;
  /** The id and the extensions of add. */
  _add?: Element;
  /** Contact lens power. */
  power?: number;
  /** The id and the extensions of power. */
  _power?: Element;
  /** Contact lens back curvature. */
  backCurve?: number;
  /** The id and the extensions of backCurve. */
  _backCurve?: Element;
  /** Contact lens diameter. */
  diameter?: number;
  /** The id and the extensions of diameter. */
  _diameter?: Element;
  /** Lens wear duration. */
  duration?: Quantity;
  /** Color required. */
  color?: string;
  /** The id and the extensions of color. */
  _color?: Element;
  /** Brand required. */
  brand?: string;
  /** The id and the extensions of brand. */
  _brand?: Element;
  /** Notes for coatings. */
  note?: Annotation[];
}
/** Vision lens authorization. */
export const VisionPrescriptionLensSpecification: FhirSchema<VisionPrescriptionLensSpecification> = backbone(
  'VisionPrescriptionLensSpecification',
  'Vision lens authorization.',
  () => ({
    product: one(CodeableConcept, 'Product to be supplied.'),
    eye: one(oneOf('right', 'left'), 'The eye for which the lens specification applies.'),
    sphere: one(decimal, 'Power of the lens.'),
    cylinder: one(decimal, 'Lens power for astigmatism.'),
    axis: one(integer, 'Lens meridian which contain no power for astigmatism.'),
    prism: many(VisionPrescriptionLensSpecificationPrism, 'Eye alignment compensation.'),
    add: one(decimal, 'Added power for multifocal levels.'),
    power: one(decimal, 'Contact lens power.'),
    backCurve: one(decimal, 'Contact lens back curvature.'),
    diameter: one(decimal, 'Contact lens diameter.'),
    duration: one(Quantity, 'Lens wear duration.'),
    color: one(string, 'Color required.'),
    brand: one(string, 'Brand required.'),
    note: many(Annotation, 'Notes for coatings.'),
  }),
  { required: ['product', 'eye'] }
);

/** An authorization for the provision of glasses and/or contact lenses to a patient. */
export interface VisionPrescription extends DomainResource {
  /** Which resource it is. */
  resourceType: 'VisionPrescription';
  /** Business Identifier for vision prescription. */
  identifier?: Identifier[];
  /** The status of the resource instance. */
  status: 'active' | 'cancelled' | 'draft' | 'entered-in-error';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Response creation date. */
  created: string;
  /** The id and the extensions of created. */
  _created?: Element;
  /** Who prescription is for. Refers to: Patient. */
  patient: Reference;
  /** Created during encounter / admission / stay. Refers to: Encounter. */
  encounter?: Reference;
  /** When prescription was authorized. */
  dateWritten: string;
  /** The id and the extensions of dateWritten. */
  _dateWritten?: Element;
  /** Who authorized the vision prescription. Refers to: Practitioner, PractitionerRole. */
  prescriber: Reference;
  /** Vision lens authorization. */
  lensSpecification: VisionPrescriptionLensSpecification[];
}
/** An authorization for the provision of glasses and/or contact lenses to a patient. */
export const VisionPrescription: FhirSchema<VisionPrescription> = domainResource(
  'VisionPrescription',
  'An authorization for the provision of glasses and/or contact lenses to a patient.',
  () => ({
    identifier: many(Identifier, 'Business Identifier for vision prescription.'),
    status: one(
      oneOf('active', 'cancelled', 'draft', 'entered-in-error'),
      'The status of the resource instance.'
    ),
    created: one(dateTime, 'Response creation date.'),
    patient: one(Reference, 'Who prescription is for. Refers to: Patient.'),
    encounter: one(Reference, 'Created during encounter / admission / stay. Refers to: Encounter.'),
    dateWritten: one(dateTime, 'When prescription was authorized.'),
    prescriber: one(
      Reference,
      'Who authorized the vision prescription. Refers to: Practitioner, PractitionerRole.'
    ),
    lensSpecification: many(VisionPrescriptionLensSpecification, 'Vision lens authorization.'),
  }),
  { required: ['status', 'created', 'patient', 'dateWritten', 'prescriber', 'lensSpecification'] }
);
