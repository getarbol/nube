/**
 * `verifyIntegration`, the tests that every integration shares: an invented service that answers as it should
 * passes them, and each of its broken versions fails for its own reason.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'bun:test';

import {
  Affiliation,
  ColombianDocument,
  defineErrors,
  defineHandler,
  nube,
  OperationError,
  PatientSummary,
  payerMapping,
  t,
} from '../../src';
import { bindRoute } from '../../src/bind';
import { createFetch, UpstreamError } from '../../src/fetch';
import { readPhone } from '../../src/phone';
import { createTestHandler, verifyIntegration } from '../../src/testing';
import type { IntegrationCases } from '../../src/testing';

const origin = 'https://payer.example.test';
const catalog = defineErrors({ SLOT_TAKEN: 409 });
const SIGN_IN_ERRORS = ['CREDENTIALS_REJECTED', 'LOGIN_COOLING_DOWN', 'SIGN_IN_OUTCOME_UNKNOWN'] as const;
const READ_ERRORS = [...SIGN_IN_ERRORS, 'AFFILIATION_UNRESOLVED', 'PROVIDER_PROTOCOL_CHANGED'] as const;
const failure = (code: (typeof READ_ERRORS)[number] | 'SLOT_TAKEN') =>
  new OperationError(catalog[code].create());

type Sheet = Readonly<Record<string, string>>;
/** What the portal shows of an invented person. */
const ana = {
  Estado: 'ACTIVO',
  Tipo: 'CC',
  Número: '1020304050',
  Nombre: 'ANA ROJAS',
  Teléfono: '300 123 4567',
  Plan: 'BÁSICO',
};
/** What the portal answers at each address, to the account that asks. */
type Site = Record<'/login' | '/people' | '/slots', (account: string) => Response>;
/** Answers with these people. */
const shows =
  (...people: Sheet[]) =>
  () =>
    Response.json({ people });
const refuses = (status: number) => () => new Response(null, { status });
/** Receives what it is sent, and its answer is lost on the way. */
const loses = () => {
  throw new TypeError('The connection was reset.');
};

/** What each broken service does wrong, and nothing else. */
type Flaw =
  | 'answers not_found when the portal is down'
  | 'blames the login for a page that changed'
  | 'takes the closest word'
  | 'sends a password with no answer again'
  | 'shares its cache between organizations'
  | 'repeats a booking with no answer'
  | 'loses a field of the portal';

const affiliation = payerMapping(Affiliation, {
  status: 'Estado',
  planName: 'Plan',
  patient: payerMapping(PatientSummary, {
    documentType: 'Tipo',
    documentNumber: 'Número',
    fullName: 'Nombre',
    phone: { title: 'Teléfono', read: readPhone('CO') },
  }),
});
const People = t.Object({ people: t.Array(t.Record(t.String(), t.String())) });

/** A service that signs in to an invented portal, keeps what it read, and books. */
const createService = (changes: Partial<Site> = {}, flaw?: Flaw) => {
  const site: Site = { '/login': refuses(204), '/people': shows(ana), '/slots': refuses(204), ...changes };
  const asked: string[] = [];
  const times = (path: string) => asked.filter((one) => one === path).length;
  const portal = createFetch({
    origin: 'https://portal.acme.example',
    fetcher: {
      fetch: async (address, init) => {
        const { pathname } = new URL(address);
        asked.push(pathname);
        return site[pathname as keyof Site](new Headers(init?.headers).get('account') ?? '');
      },
    },
  });
  const sessions = new Set<string>();
  const unanswered = new Set<string>();
  const taken = new Set<string>();
  const cache = new Map<string, readonly Sheet[]>();

  const signIn = async (account: string) => {
    if (unanswered.has(account)) {
      throw failure('LOGIN_COOLING_DOWN');
    }
    try {
      await portal('/login', { method: 'POST', headers: { account } });
      sessions.add(account);
    } catch (error) {
      if (error instanceof UpstreamError && error.isOutcomeUnknown) {
        if (flaw !== 'sends a password with no answer again') {
          unanswered.add(account);
        }
        throw failure('SIGN_IN_OUTCOME_UNKNOWN');
      }
      throw error instanceof UpstreamError && error.status === 401 ? failure('CREDENTIALS_REJECTED') : error;
    }
  };
  /** The people the portal shows to an account, which signs in first and again when its session ended. */
  const readPeople = async (account: string): Promise<readonly Sheet[]> => {
    if (!sessions.has(account)) {
      await signIn(account);
    }
    try {
      return (await portal('/people', { headers: { account }, answer: People })).people;
    } catch (error) {
      if (!(error instanceof UpstreamError)) {
        throw error;
      }
      if (error.status === 401) {
        sessions.delete(account);
        return await readPeople(account);
      }
      if (error.fault === 'unreadable') {
        const isBlamed = flaw === 'blames the login for a page that changed';
        throw failure(isBlamed ? 'CREDENTIALS_REJECTED' : 'PROVIDER_PROTOCOL_CHANGED');
      }
      if (flaw === 'answers not_found when the portal is down') {
        return [];
      }
      throw error;
    }
  };
  /** The same, which the service keeps for a while. */
  const readKept = async (account: string) => {
    const key = flaw === 'shares its cache between organizations' ? 'people' : account;
    const people = cache.get(key) ?? (await readPeople(account));
    cache.set(key, people);
    return people;
  };
  /** What the service answers of a person. */
  const present = (sheet: Sheet | undefined) => {
    const own = { payerName: 'EPS Ejemplo', timeZone: 'America/Bogota', checkedAt: Temporal.Now.instant() };
    if (!sheet) {
      return affiliation.read({}, { ...own, status: 'not_found' });
    }
    const isGuessed = flaw === 'takes the closest word' && sheet.Estado?.includes('ACTIVO');
    const { customFields, ...said } = affiliation.read(sheet, isGuessed ? { ...own, status: 'active' } : own);
    return flaw === 'loses a field of the portal' || !customFields ? said : { ...said, customFields };
  };

  const lookup = defineHandler({
    description: 'Say whether the payer covers a person.',
    permissions: false,
    errors: [...READ_ERRORS] as never,
    input: ColombianDocument,
    output: affiliation.schema,
    handler: async ({ auth, input }) => {
      const people = await readKept(auth.organizationId ?? '');
      return present(
        people.find(({ Tipo, Número }) => Tipo === input.documentType && Número === input.documentNumber),
      );
    },
  });
  const book = defineHandler({
    description: 'Book a slot.',
    permissions: false,
    errors: ['SLOT_TAKEN'] as never,
    input: t.Object({ slotId: t.String({ description: 'The slot.' }) }),
    output: { id: t.String({ description: 'The booking.' }) },
    handler: async ({ input: { slotId } }) => {
      if (taken.has(slotId)) {
        throw failure('SLOT_TAKEN');
      }
      taken.add(slotId);
      const send = async () => await portal('/slots', { method: 'POST' });
      await (flaw === 'repeats a booking with no answer' ? send().catch(send) : send());
      return { id: `booking-${slotId}` };
    },
  });
  const base = nube({
    name: 'payer',
    namespace: 'payer',
    title: 'Payer',
    version: '1',
    origin,
    tokens: {},
    errors: catalog,
  });
  const app = base
    .mount(
      bindRoute(base, lookup, { method: 'GET', path: '/v1/affiliations/lookup', name: 'lookupAffiliation' }),
    )
    .mount(bindRoute(base, book, { method: 'POST', path: '/v1/bookings', name: 'createBooking' }))
    .build();
  const handler = createTestHandler(app, {
    verify: async (token) => ({ sub: 'user_1', client_id: 'client_web', org_id: token }),
  });
  const headers = { authorization: 'Bearer org_1', 'content-type': 'application/json' };
  const askLookup = async (organization: string) =>
    await handler(
      new Request(`${origin}/v1/affiliations/lookup?documentType=CC&documentNumber=1020304050`, {
        headers: { authorization: `Bearer ${organization}` },
      }),
      {},
    );
  return {
    ask: () => askLookup('org_1'),
    askAsAnother: () => askLookup('org_2'),
    passwordsSent: () => times('/login'),
    booking: {
      ask: async () =>
        await handler(
          new Request(`${origin}/v1/bookings`, { method: 'POST', headers, body: '{"slotId":"slot-1"}' }),
          {},
        ),
      bookingsSent: () => times('/slots'),
      bookingsMade: () => times('/slots'),
    },
  };
};

/** Every case, over the service with this flaw or with none. */
const createCases = (flaw?: Flaw): IntegrationCases => {
  const over = (changes?: Partial<Site>) => createService(changes, flaw);
  return {
    person: { documentType: 'CC', documentNumber: '1020304050' },
    active: () => over(),
    inactive: () => over({ '/people': shows({ ...ana, Estado: 'RETIRADO' }) }),
    notFound: () => over({ '/people': shows() }),
    unknownWord: (word) => over({ '/people': shows({ ...ana, Estado: word }) }),
    unknownField: ({ title, value }) => over({ '/people': shows({ ...ana, [title]: value }) }),
    blankFields: () => over({ '/people': shows({ ...ana, Teléfono: '-', Plan: '' }) }),
    severalResults: () => over({ '/people': shows({ ...ana, Tipo: 'TI', Nombre: 'LUIS PEREZ' }, ana) }),
    portalDown: () => over({ '/people': refuses(503) }),
    credentialsRefused: () => over({ '/login': refuses(401) }),
    pageChanged: () => over({ '/people': () => Response.json({ welcome: 'to the new portal' }) }),
    sessionExpired: () => {
      // It forgot the session that it has just opened.
      const answers = [refuses(401)];
      return over({ '/people': () => (answers.pop() ?? shows(ana))() });
    },
    passwordUnanswered: () => over({ '/login': loses }),
    twoOrganizations: () => over({ '/people': (account) => (account === 'org_1' ? shows(ana) : shows())() }),
    bookingUnanswered: () => over({ '/slots': loses }).booking,
    sameSlot: () => over().booking,
  };
};

/** What the checks printed. */
let printed: string[] = [];
beforeEach(() => {
  printed = [];
  vi.spyOn(console, 'info').mockImplementation((line) => {
    printed.push(String(line));
  });
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
  vi.restoreAllMocks();
});

/** The message that the checks refuse a service with. */
const refusal = async (cases: IntegrationCases): Promise<string> => {
  try {
    await verifyIntegration(cases);
  } catch (error) {
    return (error as Error).message;
  }
  return 'It passed.';
};
const refusalText = (...faults: string[]) =>
  [
    'The service does not answer as every integration does:',
    ...faults.map((fault) => `- ${fault}`),
    'The guide of integrations covers this under "The tests that every integration shares".',
  ].join('\n');

describe('a service that answers as every integration does', () => {
  it('passes, and the output says what became of each case', async () => {
    const cases = { ...createCases(), severalResults: { doesNotApply: 'The portal finds one person.' } };
    const report = await verifyIntegration(cases);
    expect(report).toMatchObject({
      active: 'passed',
      severalResults: 'does not apply: The portal finds one person.',
    });
    expect(Object.values(report).filter((said) => said === 'passed')).toHaveLength(14);
    expect(printed.join('\n').split('\n')).toEqual(
      Object.entries(report).map(([name, said]) => `${name.padEnd(18)}  ${said}`),
    );
  });
});

describe('a broken service', () => {
  it.each<[flaw: Flaw, fault: string]>([
    [
      'answers not_found when the portal is down',
      'portalDown: the portal did not answer, and the service answered "not_found". Answer UPSTREAM_UNAVAILABLE: a failure says what happened, and nothing of the person.',
    ],
    [
      'blames the login for a page that changed',
      'pageChanged: the portal showed a page that the service cannot read, and the service answered CREDENTIALS_REJECTED (422). Answer PROVIDER_PROTOCOL_CHANGED: a failure says what happened, and nothing of the person.',
    ],
    [
      'takes the closest word',
      'unknownWord: the portal said "PREACTIVO EN REVISIÓN", which no payer says, and the service answered "active". Answer "custom", with the word in payerStatus: the closest code is never chosen.',
    ],
    [
      'sends a password with no answer again',
      'passwordUnanswered: the portal received the password and its answer was lost, and the service sent it 2 times. Send it once: a wrong one that is repeated locks the account.',
    ],
    [
      'shares its cache between organizations',
      'twoOrganizations: the portal knows the person for one organization and not for the other, and the service gave the second what the portal says to the first. Keep a cache, a session and whatever else under the organization that asked.',
    ],
    [
      'repeats a booking with no answer',
      'bookingUnanswered: the portal took the booking and its answer was lost, and the service sent it 2 times. Send it once: nobody knows whether the first one was made.',
    ],
    [
      'loses a field of the portal',
      'unknownField: the portal showed one more field, "Campo de prueba", and the service left it out without saying so. Answer it in customFields, under the title of the portal.',
    ],
  ])('%s, and fails for that alone', async (flaw, fault) => {
    expect(await refusal(createCases(flaw))).toBe(refusalText(fault));
  });
});

describe('what each case takes', () => {
  /** A service that gives these answers, one after another. */
  const answering =
    (...responses: Response[]) =>
    () => ({ ask: () => responses.shift() ?? new Response(null, { status: 500 }) });
  const says = (facts: object) => Response.json({ object: 'affiliation', ...facts });
  const lists = (...authorizations: object[]) => Response.json({ object: 'list', data: authorizations });
  const fails = (code: string) => Response.json({ code }, { status: 502 });
  const patient = { documentType: 'CC', documentNumber: '1020304050' };

  it.each<[told: string, cases: Partial<IntegrationCases>, fault: string]>([
    [
      'another status',
      { active: answering(says({ status: 'custom' })) },
      'answered "custom". Answer "active"',
    ],
    [
      'nobody for a person who is not covered',
      { inactive: answering(says({ status: 'not_found' })) },
      'answered "not_found". Answer one of suspended, ',
    ],
    [
      'a person beside not_found',
      { notFound: answering(says({ status: 'not_found', patient })) },
      'answered "not_found" with a person beside it. Leave the person out',
    ],
    [
      'custom without the word',
      { unknownWord: answering(says({ status: 'custom' })) },
      'answered "custom" without the word. Answer "custom", with the word in payerStatus',
    ],
    [
      'null for a blank field',
      { blankFields: answering(says({ status: 'active', patient: { phone: null } })) },
      'answered null in patient.phone. Leave each one out, and name it in blankFields',
    ],
    [
      'no name of a blank field',
      { blankFields: answering(says({ status: 'active' })) },
      'named none of them. Leave each one out',
    ],
    [
      'the name of one blank field and not of the others',
      {
        active: () => ({ ask: () => says({ status: 'active', planName: 'A', patient, regime: 'special' }) }),
        blankFields: answering(says({ status: 'active', blankFields: ['patient'] })),
      },
      'left out planName, regime without saying so',
    ],
    [
      'somebody else',
      {
        severalResults: answering(
          says({ status: 'active', patient: { ...patient, documentNumber: '1020304051' } }),
        ),
      },
      'answered one that does not have the document that was asked for',
    ],
    [
      'an empty list when the portal is down, beside an error',
      { portalDown: () => ({ ask: () => [fails('UPSTREAM_TIMEOUT'), lists()] }) },
      'answered an empty list. Answer UPSTREAM_UNAVAILABLE',
    ],
    ['nothing when the portal is down', { portalDown: () => ({ ask: () => [] }) }, 'was asked nothing'],
    [
      'a session that never comes back',
      { sessionExpired: answering(fails('SESSION_EXPIRED'), fails('SESSION_EXPIRED')) },
      'answered SESSION_EXPIRED (502). Sign in again and answer',
    ],
    [
      'the same slot to two callers',
      {
        sameSlot: () => {
          const ids = ['booking-1', 'booking-2'];
          const ask = () => {
            const id = ids.pop();
            return id ? Response.json({ id }) : fails('SLOT_TAKEN');
          };
          return { ask, bookingsMade: () => 2 };
        },
      },
      'booked it 2 times and answered 2 bookings. Book it once',
    ],
    [
      'what was thrown',
      {
        active: () => {
          throw new Error('No fixture.');
        },
      },
      'active: its service threw Error: No fixture.',
    ],
    [
      'an empty reason',
      { sameSlot: { doesNotApply: ' ' } },
      "sameSlot: it is not declared. Prepare its service, or say why it does not apply: { doesNotApply: 'The portal asks for no login.' }.",
    ],
  ])('refuses %s', async (_told, cases, fault) => {
    expect(await refusal({ ...createCases(), ...cases })).toContain(fault);
  });

  it('takes every answer that is as true', async () => {
    const cases: IntegrationCases = {
      ...createCases(),
      notFound: answering(lists()),
      unknownWord: (word) => answering(lists({ status: 'custom', payerStatus: word }))(),
      severalResults: answering(fails('AFFILIATION_UNRESOLVED')),
      portalDown: answering(fails('UPSTREAM_TIMEOUT')),
      credentialsRefused: answering(fails('LOGIN_FORM_RETURNED')),
      pageChanged: answering(fails('AFFILIATION_UNRESOLVED')),
      sessionExpired: answering(fails('SESSION_EXPIRED'), says({ status: 'active', patient })),
    };
    expect(await refusal(cases)).toBe('It passed.');
  });

  it('says every fault at once, and keeps what a case threw', async () => {
    const thrown = new Error('No fixture.');
    const cases: IntegrationCases = {
      ...createCases('takes the closest word'),
      // @ts-expect-error Each case is declared, and says why when it does not apply.
      sameSlot: undefined,
      portalDown: () => Promise.reject(thrown),
    };
    expect((await refusal(cases)).split('\n').map((line) => line.split(':')[0])).toEqual([
      'The service does not answer as every integration does',
      '- unknownWord',
      '- portalDown',
      '- sameSlot',
      'The guide of integrations covers this under "The tests that every integration shares".',
    ]);
    await expect(verifyIntegration(cases)).rejects.toHaveProperty('cause', thrown);
  });
});
