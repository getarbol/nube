import { Type } from 'typebox';
import type { Static, TLiteral, TObject, TOptional, TString } from 'typebox';

/**
 * The code systems of health data: how each writes a code, and its address. The lists of codes live in the
 * service's database.
 */
import { schemaPattern } from '../core/schemas/json-schema';
import { named } from '../core/schemas/named';

/** A code as FHIR writes it in a `Coding`. */
type TCoding<System extends string> = TObject<{
  system: TLiteral<System>;
  code: TString;
  version: TOptional<TString>;
  display: TOptional<TString>;
  userSelected: TOptional<ReturnType<typeof Type.Boolean>>;
}>;

/** One code system, such as `Loinc`. */
export interface KnownCodeSystem<System extends string = string> {
  /** Its address, which a coding has in `system`. */
  readonly system: System;
  /** The schema of a code alone, for an input, a column or a path. */
  readonly Code: TString;
  /** The schema of a code with its system, as FHIR writes it. */
  readonly Coding: TCoding<System>;
  /** A code as FHIR writes it: `Loinc.coding('2345-7', 'Glucose')`. */
  readonly coding: (code: string, display?: string) => Static<TCoding<System>>;
  /** The code a source wrote, as text or as a number, or undefined when this system writes none like it. */
  readonly read: (written: string | number) => string | undefined;
}

/** How a code system writes its codes. */
interface CodeRules<System extends string> {
  /** What its schemas are named after: `Loinc` names `LoincCode` and `LoincCoding`. */
  readonly $id: string;
  /** What people call it. */
  readonly name: string;
  /** Its address, which a coding has in `system`. */
  readonly system: System;
  /** How a code is written, as a regular expression. */
  readonly pattern: string;
  /** A few codes, for whoever reads the API. */
  readonly examples: readonly string[];
  /** The longest a code is: 64 when it is not said. */
  readonly maxLength?: number;
}

/**
 * A code system, HL7's or your own. A code is always text: a number loses the zeros it starts with.
 *
 * @example
 *   export const LabTest = defineCodeSystem({
 *     $id: 'LabTest',
 *     name: 'the tests of our laboratory',
 *     system: 'https://acme.example/codes/tests',
 *     pattern: '^[A-Z]{3}[0-9]{2}$',
 *     examples: ['GLU01'],
 *   });
 */
export const defineCodeSystem = <const System extends string>({
  $id,
  name,
  system,
  ...written
}: CodeRules<System>): KnownCodeSystem<System> => {
  const Code = named(
    Type.String({
      ...written,
      examples: [...written.examples],
      $id: `${$id}Code`,
      description: `A code of ${name}.`,
    }),
  );
  const isCode = (text: string) =>
    text.length <= (written.maxLength ?? 64) && schemaPattern(written.pattern).test(text);
  return {
    system,
    Code,
    Coding: named(
      Type.Object(
        {
          system: Type.Literal(system, { description: 'The code system.' }),
          code: Code,
          version: Type.Optional(
            Type.String({ minLength: 1, maxLength: 100, description: 'Its edition, as `2019` or `CO`.' }),
          ),
          display: Type.Optional(
            Type.String({ minLength: 1, maxLength: 1500, description: 'What the code means.' }),
          ),
          userSelected: Type.Optional(
            Type.Boolean({ description: 'Whether a person chose this very code.' }),
          ),
        },
        {
          $id: `${$id}Coding`,
          additionalProperties: false,
          description: `A code of ${name}, as FHIR writes it.`,
        },
      ),
    ),
    coding: (code, display) => ({ system, code, ...(display ? { display } : {}) }),
    read: (source) => {
      // A number past this one has lost digits: a code of SNOMED CT has up to 18.
      const text = typeof source === 'number' && !Number.isSafeInteger(source) ? '' : String(source).trim();
      return [text, text.toUpperCase()].find(isCode);
    },
  };
};

/**
 * How WHO writes an ICD-11 code: a letter second, a number third, and never `O` or `I`. One that stands alone
 * never starts with `X`, the letter of the extensions.
 */
const STEM = String.raw`[1-9A-HJ-NP-WYZ][A-HJ-NP-Z][0-9][0-9A-HJ-NP-Z](?:\.[0-9A-HJ-NP-Z]{1,2})?`;
const WITH_EXTENSIONS = `${STEM}(?:&X[A-HJ-NP-Z][0-9][0-9A-HJ-NP-Z]{1,3})*`;

/** ICD-10 (CIE-10): the diagnoses of WHO, and of Colombia, which leaves out the point. */
export const Icd10 = defineCodeSystem({
  $id: 'Icd10',
  name: 'ICD-10 (CIE-10)',
  system: 'http://hl7.org/fhir/sid/icd-10',
  pattern: '^[A-Z][0-9]{2}(?:\\.?[0-9]{1,2}|X)?$',
  examples: ['A09.0', 'I10X'],
});
/** ICD-10-CM: the diagnoses of the United States. */
export const Icd10Cm = defineCodeSystem({
  $id: 'Icd10Cm',
  name: 'ICD-10-CM, of the United States',
  system: 'http://hl7.org/fhir/sid/icd-10-cm',
  pattern: '^[A-Z][0-9][0-9A-Z](?:\\.[0-9A-Z]{1,4})?$',
  examples: ['E11.9', 'S52.501A'],
});
/** ICD-11 (CIE-11) for mortality and morbidity statistics: `/` joins codes and `&` adds an extension. */
export const Icd11 = defineCodeSystem({
  $id: 'Icd11',
  name: 'ICD-11 (CIE-11)',
  system: 'http://id.who.int/icd/release/11/mms',
  pattern: `^${WITH_EXTENSIONS}(?:/${WITH_EXTENSIONS})*$`,
  maxLength: 256,
  examples: ['1A03.0', 'DA63.Z/ME24.90'],
});

/** SNOMED CT: clinical terms of every kind. */
export const SnomedCt = defineCodeSystem({
  $id: 'SnomedCt',
  name: 'SNOMED CT',
  system: 'http://snomed.info/sct',
  pattern: '^[1-9][0-9]{5,17}$',
  examples: ['73211009'],
});
/** LOINC: laboratory tests, measurements and kinds of document. */
export const Loinc = defineCodeSystem({
  $id: 'Loinc',
  name: 'LOINC',
  system: 'http://loinc.org',
  pattern: '^(?:L[AGLP])?[0-9]{1,8}-[0-9]$',
  examples: ['2345-7'],
});

/** CUPS: the procedures and services of Colombia. */
export const Cups = defineCodeSystem({
  $id: 'Cups',
  name: 'CUPS, the services of Colombia',
  system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS',
  pattern: '^[0-9A-Z]{6}$',
  examples: ['890201'],
});
/** CUM: the medicines of Colombia. */
export const Cum = defineCodeSystem({
  $id: 'Cum',
  name: 'CUM, the medicines of Colombia',
  system: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS',
  pattern: '^[0-9]{1,10}-[0-9]{1,3}$',
  examples: ['19934768-1'],
});

/** CPT: the procedures and services of the United States. */
export const Cpt = defineCodeSystem({
  $id: 'Cpt',
  name: 'CPT, the services of the United States',
  system: 'http://www.ama-assn.org/go/cpt',
  pattern: '^[0-9]{4}[0-9AFMTU]$',
  examples: ['99213'],
});
/** HCPCS level II: supplies, equipment and other services in the United States. */
export const Hcpcs = defineCodeSystem({
  $id: 'Hcpcs',
  name: 'HCPCS level II, the supplies of the United States',
  system: 'http://www.cms.gov/Medicare/Coding/HCPCSReleaseCodeSets',
  pattern: '^[A-V][0-9]{4}$',
  examples: ['E1223'],
});
/** ICD-10-PCS: the procedures of a hospital stay in the United States. */
export const Icd10Pcs = defineCodeSystem({
  $id: 'Icd10Pcs',
  name: 'ICD-10-PCS, the hospital procedures of the United States',
  system: 'http://www.cms.gov/Medicare/Coding/ICD10',
  pattern: '^[0-9A-HJ-NP-Z]{7}$',
  examples: ['HZ30ZZZ'],
});
/** RxNorm: the medicines of the United States, by what they contain. */
export const RxNorm = defineCodeSystem({
  $id: 'RxNorm',
  name: 'RxNorm, the medicines of the United States',
  system: 'http://www.nlm.nih.gov/research/umls/rxnorm',
  pattern: '^[0-9]{1,8}$',
  examples: ['582620'],
});
/** NDC: the medicines of the United States, by package. */
export const Ndc = defineCodeSystem({
  $id: 'Ndc',
  name: 'NDC, the medicine packages of the United States',
  system: 'http://hl7.org/fhir/sid/ndc',
  pattern: '^(?:[0-9]{4,5}-[0-9]{3,4}-[0-9]{1,2}|[0-9]{11})$',
  examples: ['0777-3105-02'],
});
/** CVX: the vaccines of the United States. */
export const Cvx = defineCodeSystem({
  $id: 'Cvx',
  name: 'CVX, the vaccines of the United States',
  system: 'http://hl7.org/fhir/sid/cvx',
  pattern: '^[0-9]{2,3}$',
  examples: ['08', '208'],
});

/** UCUM: the units of a `Quantity`, which `quantity` writes. */
export const UCUM = 'http://unitsofmeasure.org';
/** HL7's kinds of identifier, such as `SS` or `DL`. */
export const IDENTIFIER_TYPES = 'http://terminology.hl7.org/CodeSystem/v2-0203';
