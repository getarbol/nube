/** The number of a document in the one way that every service compares. Every person here is invented. */
import { describe, expect, it } from 'bun:test';

import { ColombianDocument, ColombianDocumentType, DocumentType, readDocument } from '../../src';
import { Value } from '../../src/core/schemas/typebox';
import * as schemas from '../../src/schemas';
import { documentCases } from '../../src/testing';

describe('readDocument', () => {
  it.each([...documentCases])('$title', ({ document, clean }) => {
    expect(readDocument(document)).toStrictEqual(clean);
  });

  it('has a case for each type of Colombia, and no two of one name', () => {
    const types = new Set(documentCases.map(({ document }) => document.documentType));
    expect(types).toStrictEqual(new Set(ColombianDocumentType.enum));
    expect(new Set(documentCases.map(({ title }) => title)).size).toBe(documentCases.length);
  });

  it('gives a clean number back as it is', () => {
    for (const { clean } of documentCases) {
      expect(clean && readDocument(clean)).toStrictEqual(clean);
    }
  });

  it('removes no zeros from a type that the Ministry of Health does not have', () => {
    const others = DocumentType.enum.filter(
      (type) => !(ColombianDocumentType.enum as string[]).includes(type),
    );
    expect(others).toStrictEqual(['NU', 'PD', 'TE', 'RM', 'SS', 'MC', 'MA', 'DL', 'PRC', 'PPN', 'custom']);
    for (const documentType of others) {
      const { documentNumber } = readDocument({ documentType, documentNumber: '00-12.345 678' }) ?? {};
      expect(documentNumber).toBe('0012345678');
    }
  });

  it('says which types are of one person', () => {
    const ofSeveral = DocumentType.enum.filter(
      (documentType) => !readDocument({ documentType, documentNumber: '12345678' })?.identifiesPerson,
    );
    expect(ofSeveral).toStrictEqual(['AS', 'MS', 'SI', 'MA', 'DL', 'PPN', 'custom']);
  });

  it('cleans and does not check: a CC still has 10 digits at most', () => {
    const document = { documentType: 'CC', documentNumber: '12345678901' } as const;
    expect(readDocument(document)?.documentNumber).toBe('12345678901');
    expect(Value.Check(ColombianDocument, document)).toBe(false);
  });

  it('is in the entry that a browser imports', () => {
    expect(schemas.readDocument).toBe(readDocument);
  });
});
