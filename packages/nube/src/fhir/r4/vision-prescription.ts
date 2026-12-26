// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { dateTime, decimal, integer, many, one, oneOf, string } from '../fields';
import { domainResource } from '../resource';
import { Annotation, CodeableConcept, Identifier, Quantity, Reference } from './datatypes';

/** Eye alignment compensation. */
export type VisionPrescriptionLensSpecificationPrism = R4.VisionPrescriptionLensSpecificationPrism;
export const VisionPrescriptionLensSpecificationPrism: FhirSchema<VisionPrescriptionLensSpecificationPrism> = backbone("VisionPrescriptionLensSpecificationPrism", "Eye alignment compensation.", () => ({
  amount: one(decimal, "Amount of adjustment."),
  base: one(oneOf("up", "down", "in", "out"), "The relative base, or reference lens edge, for the prism."),
}), { required: ["amount", "base"] });

/** Vision lens authorization. */
export type VisionPrescriptionLensSpecification = R4.VisionPrescriptionLensSpecification;
export const VisionPrescriptionLensSpecification: FhirSchema<VisionPrescriptionLensSpecification> = backbone("VisionPrescriptionLensSpecification", "Vision lens authorization.", () => ({
  product: one(CodeableConcept, "Product to be supplied."),
  eye: one(oneOf("right", "left"), "The eye for which the lens specification applies."),
  sphere: one(decimal, "Power of the lens."),
  cylinder: one(decimal, "Lens power for astigmatism."),
  axis: one(integer, "Lens meridian which contain no power for astigmatism."),
  prism: many(VisionPrescriptionLensSpecificationPrism, "Eye alignment compensation."),
  add: one(decimal, "Added power for multifocal levels."),
  power: one(decimal, "Contact lens power."),
  backCurve: one(decimal, "Contact lens back curvature."),
  diameter: one(decimal, "Contact lens diameter."),
  duration: one(Quantity, "Lens wear duration."),
  color: one(string, "Color required."),
  brand: one(string, "Brand required."),
  note: many(Annotation, "Notes for coatings."),
}), { required: ["product", "eye"] });

/** An authorization for the provision of glasses and/or contact lenses to a patient. */
export type VisionPrescription = R4.VisionPrescription;
export const VisionPrescription: FhirSchema<VisionPrescription> = domainResource("VisionPrescription", "An authorization for the provision of glasses and/or contact lenses to a patient.", () => ({
  identifier: many(Identifier, "Business Identifier for vision prescription."),
  status: one(oneOf("active", "cancelled", "draft", "entered-in-error"), "The status of the resource instance."),
  created: one(dateTime, "Response creation date."),
  patient: one(Reference, "Who prescription is for. Refers to: Patient."),
  encounter: one(Reference, "Created during encounter / admission / stay. Refers to: Encounter."),
  dateWritten: one(dateTime, "When prescription was authorized."),
  prescriber: one(Reference, "Who authorized the vision prescription. Refers to: Practitioner, PractitionerRole."),
  lensSpecification: many(VisionPrescriptionLensSpecification, "Vision lens authorization."),
}), { required: ["status", "created", "patient", "dateWritten", "prescriber", "lensSpecification"] });

