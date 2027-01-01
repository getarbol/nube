import { describe, expect, expectTypeOf, it } from 'bun:test';

/**
 * What each payer shows, by its own titles and words, read into the same answer. Every person and number is
 * invented.
 */
import { Value } from 'typebox/value';

import { folded, sharedWords } from '../../src/core/schemas/payer-codes';
import {
  AffiliateType,
  Affiliation,
  AffiliationStatus,
  Authorization,
  AuthorizationStatus,
  AuthorizedService,
  DocumentType,
  HealthRegime,
  PatientSummary,
  payerMapping,
  PostalAddress,
  readDay,
  readName,
  readTimestamp,
  Sex,
  t,
} from '../../src/schemas/index';

const checkedAt = '2026-12-26T15:00:00Z';
const day = readDay('DD/MM/YYYY');

/** An EPS that shows a sheet with one title for each field. */
const eps = payerMapping(Affiliation, {
  status: 'Estado',
  regime: 'Régimen',
  affiliateType: 'Tipo de afiliado',
  category: 'Categoría',
  primaryProviderName: 'IPS primaria',
  validFrom: { title: 'Fecha de afiliación', read: day },
  patient: payerMapping(PatientSummary, {
    documentType: 'Tipo de documento',
    documentNumber: 'Número de documento',
    givenName: { title: ['Primer nombre', 'Segundo nombre'] },
    familyName: { title: ['Primer apellido', 'Segundo apellido'] },
    birthDate: { title: 'Fecha de nacimiento', read: day },
    sex: 'Sexo',
    email: 'Correo',
    address: payerMapping(PostalAddress, {
      line: { title: 'Dirección', read: (text) => [text] },
      city: 'Municipio',
    }),
  }),
  details: {
    contributedWeeks: {
      title: 'Semanas cotizadas',
      description: 'Weeks the person has paid for.',
      schema: t.Integer({ minimum: 0 }),
      read: Number,
    },
    specialAgreement: { title: 'Convenio especial', description: 'The agreement the person is in.' },
  },
});
const sheet = {
  Estado: 'ACTIVO',
  Régimen: 'CONTRIBUTIVO',
  'Tipo de afiliado': 'COTIZANTE',
  Categoría: 'A',
  'IPS primaria': 'IPS Norte',
  'Fecha de afiliación': '01/01/2020',
  'Tipo de documento': 'CC',
  'Número de documento': '1.020.304.050',
  'Primer nombre': 'ANA',
  'Segundo nombre': 'MARIA',
  'Primer apellido': 'ROJAS',
  'Segundo apellido': 'DIAZ',
  'Fecha de nacimiento': '21/03/1985',
  Sexo: 'F',
  Correo: '',
  Dirección: 'CALLE 1 # 2-3',
  Municipio: 'Bogotá',
  'Semanas cotizadas': '412',
  'Convenio especial': ' ',
};
const timeZone = 'America/Bogota';
const own = {
  payerCode: 'EPS017',
  payerName: 'EPS Norte',
  timeZone,
  checkedAt: Temporal.Instant.from(checkedAt),
};
/** An answer as the caller reads it. */
const sent = (answer: unknown): unknown => {
  const text = JSON.stringify(answer);
  return JSON.parse(text);
};

describe('the sheet of an EPS', () => {
  it('is one plain answer, with each word as a code, nothing null and what is blank by its name', () => {
    const answer = eps.read(sheet, own);
    expect(sent(answer)).toStrictEqual({
      object: 'affiliation',
      status: 'active',
      payerStatus: 'ACTIVO',
      payerCode: 'EPS017',
      payerName: 'EPS Norte',
      regime: 'contributory',
      payerRegime: 'CONTRIBUTIVO',
      affiliateType: 'contributor',
      payerAffiliateType: 'COTIZANTE',
      category: 'A',
      primaryProviderName: 'IPS Norte',
      validFrom: '2020-01-01',
      patient: {
        documentType: 'CC',
        documentNumber: '1020304050',
        givenName: 'Ana Maria',
        familyName: 'Rojas Diaz',
        birthDate: '1985-03-21',
        sex: 'female',
        address: { line: ['CALLE 1 # 2-3'], city: 'Bogotá' },
      },
      details: { contributedWeeks: 412 },
      blankFields: ['patient.email', 'details.specialAgreement'],
      timeZone,
      checkedAt,
    });
    expect(Object.keys(answer).slice(0, 4)).toStrictEqual(['object', 'status', 'payerStatus', 'payerCode']);
    expect(Value.Errors(Affiliation, sent(answer))).toStrictEqual([]);
    expect(Value.Errors(eps.schema, sent(answer))).toStrictEqual([]);
    expectTypeOf(answer).toExtend<Affiliation>();
    expectTypeOf(answer.details).toEqualTypeOf<
      { contributedWeeks?: number; specialAgreement?: string } | undefined
    >();
  });

  it('keeps what nobody has named, and what is not what its field holds, under the title of the portal', () => {
    const answer = eps.read(
      {
        ...sheet,
        'Zona de atención': 'Urbana',
        Red: null,
        Topes: { year: 2 },
        'Semanas cotizadas': 'N/A',
        'Fecha de nacimiento': '**/**/1985',
        'Tipo de documento': 'ME',
        Sexo: 'X',
      },
      own,
    );
    expect(answer.customFields).toStrictEqual({
      'Zona de atención': 'Urbana',
      Topes: '{"year":2}',
      'Semanas cotizadas': 'N/A',
      'Fecha de nacimiento': '**/**/1985',
    });
    expect(answer.patient).toMatchObject({
      documentType: 'custom',
      payerDocumentType: 'ME',
      sex: 'custom',
      payerSex: 'X',
    });
    expect(answer.blankFields).toStrictEqual(['patient.email', 'details.specialAgreement', 'Red']);
    expect(answer.patient?.birthDate).toBeUndefined();
    expect(Value.Errors(eps.schema, sent(answer))).toStrictEqual([]);
  });

  it('finds a title whatever its capitals, accents and colons, and keeps apart two that say the same', () => {
    const answer = eps.read({ 'ESTADO :': 'activo', CATEGORIA: 'A', 'Categoría:': 'B', Sexo: '--' }, own);
    expect(answer).toMatchObject({ status: 'active', payerStatus: 'activo', category: 'A' });
    expect(answer.customFields).toStrictEqual({ 'Categoría:': 'B' });
    expect(answer.blankFields).toStrictEqual(['patient.sex']);
  });

  it('takes what the service works out beside what the payer shows', () => {
    const table = payerMapping(Affiliation, {
      status: 'Estado',
      details: {
        family: { title: 'Familia', description: 'The number of the family.' },
        otherPlans: { description: 'Its other plans.', schema: t.Array(t.String()) },
      },
    });
    const answer = table.read(
      { Estado: 'VIGENTE', Familia: '7' },
      { ...own, details: { otherPlans: ['B'] } },
    );
    expect(answer.details).toStrictEqual({ family: '7', otherPlans: ['B'] });
    expect(Value.Errors(table.schema, sent(answer))).toStrictEqual([]);
    // @ts-expect-error A detail that the table does not name.
    table.read({}, { ...own, details: { another: 1 } });
  });

  it('gives a word that nobody has mapped the code custom, and never that of another', () => {
    const answer = eps.read({ Estado: 'REACTIVADO', 'Tipo de afiliado': 'UPC ADICIONAL ESPECIAL' }, own);
    expect(sent(answer)).toStrictEqual({
      object: 'affiliation',
      status: 'custom',
      payerStatus: 'REACTIVADO',
      payerCode: 'EPS017',
      payerName: 'EPS Norte',
      affiliateType: 'custom',
      payerAffiliateType: 'UPC ADICIONAL ESPECIAL',
      timeZone,
      checkedAt,
    });
    expect(eps.read({ Estado: ' ' }, own)).toMatchObject({ status: 'not_reported', blankFields: ['status'] });
    expect(sent(eps.read({}, { ...own, status: 'not_found' }))).toStrictEqual({
      object: 'affiliation',
      status: 'not_found',
      payerCode: 'EPS017',
      payerName: 'EPS Norte',
      timeZone,
      checkedAt,
    });
  });

  it('keeps every title apart, also one that an object has of its own', () => {
    const shown = JSON.parse('{"__proto__":"a","constructor":"b","Estado":"constructor"}') as Record<
      string,
      unknown
    >;
    const { status, customFields = {} } = eps.read(shown, own);
    expect(status).toBe('custom');
    expect(Object.entries(customFields)).toStrictEqual([
      ['__proto__', 'a'],
      ['constructor', 'b'],
    ]);
  });

  it('publishes its details with what each is, and asks for what the table does not say', () => {
    const published = JSON.stringify(eps.schema);
    expect(published).toContain('Weeks the person has paid for.');
    expect(published).toContain('Only active and job_protected say that it covers them today.');
    expect(published).not.toContain('"null"');
    // @ts-expect-error The name of the payer is for the service to say.
    expect(Value.Check(eps.schema, eps.read(sheet, { timeZone, checkedAt }))).toBe(false);
    // @ts-expect-error A code that Nube does not have.
    payerMapping(Affiliation, { status: { title: 'Estado', words: { X: 'approved' } } });
    // @ts-expect-error A field the answer does not have goes in `details`.
    payerMapping(Affiliation, { semanas: 'Semanas cotizadas' });
  });
});

const readStatuses = (answer: typeof Affiliation | typeof Authorization, words: string[]): unknown[] =>
  words.map((word) =>
    answer === Affiliation
      ? payerMapping(Affiliation, { status: 'Estado' }).read({ Estado: word }, own).status
      : payerMapping(Authorization, { status: 'Estado' }).read(
          { Estado: word },
          { ...own, id: '1', services: [] },
        ).status,
  );

describe('the words of payers', () => {
  it('has one code for each thing an authorization can be, and none stands for two', () => {
    const words = {
      GENERADA: 'issued',
      ENTREGADA: 'delivered',
      PAGADA: 'paid',
      'POR CONVENIO': 'by_agreement',
      'En proceso de auditoría': 'in_review',
      ANULADA: 'voided',
      CANCELADA: 'cancelled',
      Autorizado: 'approved',
      NEGADA: 'denied',
      TRAMITADO: 'processed',
      ATENDIDO: 'used',
      ATENDIDA: 'used',
      DISPONIBLE: 'available',
      VIGENTE: 'valid',
      VENCIDA: 'expired',
      'Orden de Direccionamiento': 'directed',
      'Certified in total': 'approved',
      'Certified - partial': 'partially_approved',
      Pended: 'in_review',
      DEVUELTA: 'custom',
    };
    expect(readStatuses(Authorization, Object.keys(words))).toStrictEqual(Object.values(words));
  });

  it('has one code for each way a person can stand with a payer', () => {
    const words = {
      ACTIVO: 'active',
      Activa: 'active',
      'Active Coverage': 'active',
      'PROTECCIÓN LABORAL': 'job_protected',
      SUSPENDIDO: 'suspended',
      'INHABILITADO POR MORA': 'suspended_for_payment',
      SD: 'suspended_for_documents',
      INACTIVO: 'inactive',
      'NO VIGENTE': 'inactive',
      RETIRADO: 'withdrawn',
      DESAFILIADO: 'disenrolled',
      TRASLADADO: 'transferred',
      MULTIAFILIADO: 'multi_enrolled',
      CANCELADO: 'cancelled',
      FALLECIDO: 'deceased',
      'NO AFILIADO': 'custom',
    };
    expect(readStatuses(Affiliation, Object.keys(words))).toStrictEqual(Object.values(words));
  });

  it.each([
    ['AffiliationStatus', AffiliationStatus],
    ['AuthorizationStatus', AuthorizationStatus],
    ['AffiliateType', AffiliateType],
    ['HealthRegime', HealthRegime],
    ['Sex', Sex],
    ['DocumentType', DocumentType],
  ])('%s says what each code means, and gives a word one code alone', (name, schema) => {
    const { description = '', enum: codes } = schema as unknown as { description?: string; enum: string[] };
    expect(codes.filter((code) => !description.includes(` ${code}: `))).toStrictEqual([]);
    const words = sharedWords(name);
    expect(words.length).toBeGreaterThan(0);
    expect(new Set(words.map(([word]) => folded(word))).size).toBe(words.length);
    expect(words.filter(([, code]) => !codes.includes(code))).toStrictEqual([]);
  });

  it('takes the word of one payer over that of the others', () => {
    const table = payerMapping(Affiliation, {
      status: {
        title: 'Estado',
        words: { 'NO AFILIADO': 'not_found', Vigente: 'job_protected' },
        description: 'VIGENTE lasts for a month after the job.',
      },
    });
    expect(
      ['no afiliado', 'VIGENTE', 'ACTIVO'].map((Estado) => table.read({ Estado }, own).status),
    ).toStrictEqual(['not_found', 'job_protected', 'active']);
    expect(JSON.stringify(table.schema)).toContain('VIGENTE lasts for a month after the job.');
  });

  it('names a document as the Ministry does, also the permit that the register calls PT', () => {
    const table = payerMapping(PatientSummary, { documentType: 'Tipo', documentNumber: 'Número' });
    const types = {
      CC: 'CC',
      'C.C.': 'CC',
      'Cédula de ciudadanía': 'CC',
      'Registro civil de nacimiento': 'RC',
      'NACIDO VIVO': 'CN',
      'Menor sin identificación': 'MS',
      'ADULTO SIN IDENTIFICAR': 'AS',
      PT: 'PPT',
      PASAPORTE: 'PA',
      NIT: 'RUT',
      MC: 'MC',
      'Medicaid number': 'MA',
      NUIP: 'NU',
      'PASAPORTE DIPLOMÁTICO': 'PD',
      'Tarjeta de extranjería': 'TE',
      'Registro Médico': 'RM',
    };
    const readDocument = (Tipo: string) => sent(table.read({ Tipo }, {}));
    expect(Object.keys(types).map(readDocument)).toStrictEqual(
      Object.values(types).map((documentType) => ({ documentType })),
    );
    expect(readDocument('CÓDIGO')).toStrictEqual({ documentType: 'custom', payerDocumentType: 'CÓDIGO' });
    expect(table.read({ Número: '1eg4-te5-mk73' }, {}).documentNumber).toBe('1EG4TE5MK73');
    expect(table.read({ Número: '10****50' }, {})).toStrictEqual({ customFields: { Número: '10****50' } });
  });
});

describe('an authorization with its services', () => {
  const service = payerMapping(AuthorizedService, {
    payerServiceCode: 'Código',
    serviceName: 'Servicio',
    quantity: { title: 'Cantidad', read: Number },
    status: 'Estado',
  });
  const authorization = payerMapping(Authorization, {
    id: 'Número',
    authorizationNumber: 'Número',
    status: 'Estado',
    issuedOn: { title: 'Fecha', read: readDay('YYYY/MM/DD') },
    details: {
      copayMinor: {
        title: 'Copago',
        description: 'What the person pays, in cents.',
        schema: t.Integer({ minimum: 0 }),
        read: (text) => (/^\d+$/v.test(text) ? Number(text) * 100 : text),
      },
    },
  });

  it('has the status of each service apart from its own, and the payer’s code apart from the country’s', () => {
    const rows = [
      { Código: 'CE-01', Servicio: 'Consulta', Cantidad: '1', Estado: 'ATENDIDO' },
      { Código: '890202', Servicio: 'Control', Cantidad: '2', Estado: 'DISPONIBLE' },
    ];
    const answer = authorization.read(
      { Número: '158203344', Estado: 'TRAMITADO', Fecha: '2026/12/20', Copago: '4500' },
      { ...own, services: rows.map((row) => service.read(row, {})) },
    );
    expect(sent(answer)).toStrictEqual({
      id: '158203344',
      object: 'authorization',
      status: 'processed',
      payerStatus: 'TRAMITADO',
      payerCode: 'EPS017',
      payerName: 'EPS Norte',
      authorizationNumber: '158203344',
      issuedOn: '2026-12-20',
      services: [
        {
          payerServiceCode: 'CE-01',
          serviceName: 'Consulta',
          quantity: 1,
          status: 'used',
          payerStatus: 'ATENDIDO',
        },
        {
          payerServiceCode: '890202',
          serviceName: 'Control',
          quantity: 2,
          status: 'available',
          payerStatus: 'DISPONIBLE',
        },
      ],
      details: { copayMinor: 450_000 },
      timeZone,
      checkedAt,
    });
    expect(Value.Errors(Authorization, sent(answer))).toStrictEqual([]);
    expect(Value.Errors(authorization.schema, sent(answer))).toStrictEqual([]);
  });

  it('publishes what the table of its services says of each, and leaves the rows to the service', () => {
    const ward = { title: 'Sala', description: 'Where the person receives it.' };
    const row = payerMapping(AuthorizedService, { serviceName: 'Servicio', details: { ward } });
    const table = payerMapping(Authorization, { id: 'Número', services: row });
    const services = table.schema as unknown as {
      properties: { services: { type: string; maxItems: number; items: unknown } };
      required: string[];
    };
    expect(services.properties.services).toMatchObject({ type: 'array', maxItems: 1000 });
    expect(services.properties.services.items).toStrictEqual(row.schema);
    expect(services.required).toContain('services');
    const answer = table.read(
      { Número: '7', Servicio: 'Not of a service: a title of the authorization' },
      { ...own, status: 'issued', services: [row.read({ Servicio: 'Consulta', Sala: 'Norte' }, {})] },
    );
    expect(answer.services).toStrictEqual([{ serviceName: 'Consulta', details: { ward: 'Norte' } }]);
    expect(Object.keys(answer.customFields ?? {})).toStrictEqual(['Servicio']);
    expect(Value.Errors(table.schema, sent(answer))).toStrictEqual([]);
    const unnamed = { ...answer, services: [{ details: { floor: '2' } }] };
    expect(Value.Check(table.schema, sent(unnamed))).toBe(false);
    // A table with nothing of its own leaves the schema every payer shares.
    const plain = payerMapping(AuthorizedService, { serviceName: 'Servicio' });
    expect(payerMapping(Authorization, { id: 'Número', services: plain }).schema).toBe<unknown>(
      Authorization,
    );
    // @ts-expect-error The service still gives the services.
    table.read({ Número: '7' }, { ...own, status: 'issued' });
  });

  it('says so when a payer shows no status', () => {
    const table = payerMapping(Authorization, { id: 'Número' });
    // @ts-expect-error A table with no status asks the service for one.
    table.read({ Número: '1' }, { ...own, services: [] });
    expect(table.read({ Número: '1' }, { ...own, status: 'not_reported', services: [] }).status).toBe(
      'not_reported',
    );
  });
});

describe('a name', () => {
  it('has the capitals of a name, whoever writes it all in capitals', () => {
    const names = {
      'ANA MARIA ROJAS DIAZ': 'Ana Maria Rojas Diaz',
      'ana maría': 'Ana María',
      'MUÑOZ_PEÑA  JOSÉ': 'Muñoz Peña José',
      'ROJAS DE LA CRUZ ANA': 'Rojas de la Cruz Ana',
      'DE LOS RIOS': 'De los Rios',
      "O'NEILL PEREZ-GOMEZ": "O'Neill Perez-Gomez",
      'JUAN B. SMITH II': 'Juan B. Smith II',
      'DRA. GOMEZ': 'Dra. Gomez',
      'BOGOTA, D.C.': 'Bogota, D.C.',
      'BOGOTA DC': 'Bogota DC',
      'Mary McDonald': 'Mary McDonald',
      'Ana de la Cruz': 'Ana de la Cruz',
    };
    expect(Object.keys(names).map(readName)).toStrictEqual(Object.values(names));
  });

  it('is read so in the person and the place of an answer, and in nothing else', () => {
    const table = payerMapping(PatientSummary, {
      fullName: 'Nombre',
      address: payerMapping(PostalAddress, {
        line: { title: 'Dirección', read: (text) => [text] },
        city: 'Municipio',
        state: 'Departamento',
      }),
      details: { plan: { title: 'Plan', description: 'The plan.' } },
    });
    const shown = { Nombre: 'ANA ROJAS', Dirección: 'CL 1 # 2-3', Municipio: 'IBAGUE', Plan: 'ORO' };
    expect(table.read({ ...shown, Departamento: 'TOLIMA' }, {})).toStrictEqual({
      fullName: 'Ana Rojas',
      address: { line: ['CL 1 # 2-3'], city: 'Ibague', state: 'Tolima' },
      details: { plan: 'ORO' },
    });
    expect(table.read({ Departamento: 'TX' }, {}).address).toStrictEqual({ state: 'TX' });
  });
});

describe('a status', () => {
  it.each([
    ['SOLICITADA', 'requested'],
    ['RADICADA', 'filed'],
    ['GENERADA', 'issued'],
    ['ENTREGADA', 'delivered'],
    ['PAGADA', 'paid'],
    ['ANULADA', 'voided'],
    ['CANCELADA', 'cancelled'],
    ['NEGADA', 'denied'],
    // It may be one that nobody has looked at yet.
    ['NO APROBADA', 'custom'],
  ])('%s is never taken for another: %s', (payerStatus, status) => {
    const table = payerMapping(Authorization, { id: 'Número', status: 'Estado' });
    expect(table.read({ Número: '1', Estado: payerStatus }, { ...own, services: [] })).toMatchObject({
      status,
      payerStatus,
    });
  });
});

describe('a day', () => {
  it('is read in the order its payer writes it', () => {
    expect(String(day('21-03-1985'))).toBe('1985-03-21');
    expect(String(day('1/2/2026'))).toBe('2026-02-01');
    expect(String(day('31/12/2999 00:00:00'))).toBe('2999-12-31');
    expect(String(readDay('MM/DD/YYYY')('03/21/1985'))).toBe('1985-03-21');
    expect(String(readDay('YYYY/MM/DD')('2026.12.20'))).toBe('2026-12-20');
    for (const text of ['31/02/2026', '20/12/26', '20/12/2026 14:30', 'N/A', '', '**/**/1985']) {
      expect(day(text)).toBeUndefined();
    }
  });

  it('has its hour in the time zone where it was written', () => {
    const readBogota = readTimestamp('DD/MM/YYYY', 'America/Bogota');
    expect(String(readBogota('20/12/2026 14:30'))).toBe('2026-12-20T19:30:00Z');
    expect(String(readBogota('20/12/2026, 2:30:05 p. m.'))).toBe('2026-12-20T19:30:05Z');
    expect(String(readBogota('20/12/2026 12:05 AM'))).toBe('2026-12-20T05:05:00Z');
    expect(String(readTimestamp('MM/DD/YYYY', 'America/New_York')('07/04/2026 09:00'))).toBe(
      '2026-07-04T13:00:00Z',
    );
    for (const text of ['20/12/2026', '20/12/2026 24:00', '20/12/2026 13:00 pm', '31/02/2026 10:00', '']) {
      expect(readBogota(text)).toBeUndefined();
    }
  });
});
