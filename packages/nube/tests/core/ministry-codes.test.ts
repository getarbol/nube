/** The code of each report of Colombia's Ministry of Health, from one meaning. */
import { describe, expect, it } from 'bun:test';

import { ColombianDocumentType, DocumentType, documentTypeCode, residenceZoneCode } from '../../src';
import { documentIdentifier } from '../../src/fhir';
import { extensionResidenceZone } from '../../src/fhir/guides/colombia';
import * as schemas from '../../src/schemas';

describe('documentTypeCode', () => {
  it('writes the temporary protection permit as PPT in the RDA and as PT in RIPS', () => {
    expect(documentTypeCode('PPT', 'rda')).toBe('PPT');
    expect(documentTypeCode('PPT', 'rips')).toBe('PT');
  });

  it('has no RIPS code for the PT of the RDA, nor for a RUT, and gives no other', () => {
    expect(documentTypeCode('PT', 'rda')).toBe('PT');
    expect(documentTypeCode('PT', 'rips')).toBeUndefined();
    expect(documentTypeCode('RUT', 'rips')).toBeUndefined();
  });

  it('writes in the RDA the code that documentIdentifier writes, for each type of Colombia', () => {
    for (const documentType of ColombianDocumentType.enum) {
      const { type } = documentIdentifier({ documentType, documentNumber: '1020304050' });
      const codes = type?.coding?.map(({ code }) => code) ?? [];
      expect(codes).toContain(documentTypeCode(documentType, 'rda'));
    }
  });

  it('writes no code of RIPS twice, and each one is of two letters', () => {
    const codes = ColombianDocumentType.enum.flatMap((type) => documentTypeCode(type, 'rips') ?? []);
    expect(new Set(codes)).toStrictEqual(
      // `TipoIdPISIS` also has NI, of a company, and NV, another name of the CN.
      new Set(['AS', 'CC', 'CD', 'CE', 'CN', 'DE', 'MS', 'PA', 'PC', 'PE', 'PT', 'RC', 'SC', 'SI', 'TI']),
    );
    expect(codes).toHaveLength(15);
  });

  it('has no code for a type that the Ministry does not have', () => {
    const ofTheMinistry: readonly string[] = ColombianDocumentType.enum;
    const others = DocumentType.enum.filter((type) => !ofTheMinistry.includes(type));
    expect(
      others.flatMap((type) => [documentTypeCode(type, 'rda'), documentTypeCode(type, 'rips')]),
    ).toStrictEqual(others.flatMap(() => [undefined, undefined]));
  });
});

describe('residenceZoneCode', () => {
  it('writes opposite codes in the two reports', () => {
    expect(residenceZoneCode('urban', 'rda')).toBe('01');
    expect(residenceZoneCode('urban', 'rips')).toBe('02');
    expect(residenceZoneCode('rural', 'rda')).toBe('02');
    expect(residenceZoneCode('rural', 'rips')).toBe('01');
  });

  it('writes in the RDA what its own list names so', () => {
    expect(extensionResidenceZone(residenceZoneCode('urban', 'rda'))).toMatchObject({
      valueCoding: { code: '01', display: 'Urbana' },
    });
    expect(extensionResidenceZone(residenceZoneCode('rural', 'rda'))).toMatchObject({
      valueCoding: { code: '02', display: 'Rural' },
    });
  });

  it('is in the entry that a browser imports', () => {
    expect(schemas.residenceZoneCode).toBe(residenceZoneCode);
    expect(schemas.documentTypeCode).toBe(documentTypeCode);
  });
});
