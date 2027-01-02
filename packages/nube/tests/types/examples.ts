import type { expect as expectValue, vi as vitest } from 'bun:test';

/**
 * The project that the examples of the doc comments are part of: each finds the names below as a file of it
 * does. They are what `scripts/check-comments.ts` has the type check compile them with, so an example that
 * needs another name of the project declares it here.
 */
import type { MutationCache as QueryMutationCache } from '@tanstack/react-query';
import type { bindings as cloudflare } from 'cf/config';

import type {
  AccessCheck,
  ApplicationBuilder,
  AppManifest,
  Auth,
  Invocation,
  List,
  ListQuery,
  OperationErrors,
  OperationShape,
  Principal,
  SearchConditions,
  SearchQuery,
  TokenPrincipal,
  TypeId,
} from '../../src';
import { defineErrors, defineId, defineScopes, t } from '../../src';
import type { ScopedMethod } from '../../src/client';
import type { AmbulatoryRDA } from '../../src/fhir/guides/colombia';
import type { McpOAuthStorage } from '../../src/mcp/oauth';
import type { Static } from '../../src/schemas';
import type { createTestHandler } from '../../src/testing';
import type { WorkerOptions } from '../../src/workers/runtime';

const noteId = defineId('note');
const noteSchema = t.Object(
  { id: noteId.schema, object: noteId.object, title: t.String(), fileKey: t.String() },
  { $id: 'Note' },
);
const noteStatus = t.Enum(['open', 'closed']);
const userIdKind = defineId('user');
const userSchema = t.Object(
  { id: userIdKind.schema, object: userIdKind.object, fullName: t.String() },
  { $id: 'User' },
);
const claims = t.Object({ claims: t.Array(t.String()) });
const login = t.Object({ username: t.String(), password: t.String() });
const scope = defineScopes('notebook', { notes: ['read', 'write'], users: ['read'] });
const schemas = t;
const catalog = defineErrors({ NOTE_NOT_FOUND: 404 });
type Row = Static<typeof noteSchema>;
interface Database {
  query: { notes: { findMany: (question: object) => Promise<Row[]> } };
}

declare global {
  /** What `nube.config.ts` binds. */
  interface ExampleEnv {
    WORKOS_API_KEY: string;
    // As `bindings.text` types them: a test has other values.
    AUTH0_CLIENT_ID: 'client_auth0';
    FGA_API_URL: string;
    FGA_STORE_ID: string;
    FGA_CLIENT_ID: string;
    FGA_CLIENT_SECRET: string;
    WORKOS_SESSION_ISSUER: string;
    WORKOS_CLIENT_ID: 'client_workos';
    WORKOS_CONNECT_CLIENT_ID: string;
    WORKOS_CONNECT_CLIENT_SECRET: string;
    CLERK_SECRET_KEY: string;
    PDP_URL: string;
    PDP_TOKEN: string;
    CREDENTIALS_KEY: string;
    HOOK_SECRET: string;
    NOTES_WEBHOOK_SECRET: string;
    METER_URL: string;
    AUTUMN_SECRET_KEY: string;
    METER_KEY: string;
    FILES_SECRET: string;
    CLINIC_API_KEY: string;
    ORIGIN: string;
    DATABASE: Hyperdrive;
    ATTACHMENTS: R2Bucket;
    CALLS: { send: (records: object[]) => Promise<void> };
  }
  interface ImportMeta {
    env: Readonly<Record<string, string | undefined>> & { DEV: boolean };
  }
  interface NubeRegister {
    base: ApplicationBuilder<ExampleEnv, Invocation<ExampleEnv> & { db: Database }, Record<never, never>>;
    errors: typeof catalog;
  }
  const t: typeof schemas;
  const NoteId: typeof noteId;
  type NoteId = TypeId<'note'>;
  const Note: typeof noteSchema;
  const NoteStatus: typeof noteStatus;
  const UserId: typeof userIdKind;
  const User: typeof userSchema;
  const AcmeClaims: typeof claims;
  const Login: typeof login;
  const Scope: typeof scope;
  // What a handler receives, and the functions of `lib/` it calls.
  const env: ExampleEnv;
  const auth: Auth;
  const principal: Principal;
  const access: AccessCheck;
  const db: Database;
  const errors: OperationErrors<keyof typeof catalog.definitions & string>;
  const input: { token: string; connectionId?: string };
  const query: ListQuery;
  const search: SearchQuery;
  const database: (binding: Hyperdrive) => Database;
  const findNote: (db: Database, organizationId: string, noteId: string | undefined) => Promise<Row>;
  const findNotes: (db: Database, organizationId: string, text: string) => Promise<List<Row>>;
  const searchNotes: (
    db: Database,
    asked: SearchConditions,
    range: { after: string | undefined; limit: number },
  ) => Promise<Row[]>;
  const findKey: (binding: Hyperdrive, key: string) => Promise<TokenPrincipal | null>;
  const acceptDelivery: (env: ExampleEnv, id: string | null, event: object) => Promise<void>;
  // What it has read of a record, a form or an address.
  const visit: AmbulatoryRDA;
  const note: Row & { projectId: string };
  const row: { token: string; organizationId: string };
  const id: string;
  const day: Temporal.PlainDate;
  const key: string;
  const user: string;
  const password: string;
  const userId: string;
  const memberId: string;
  const organizationId: string;
  const projectId: string;
  const workspaceId: string;
  // A connection to somebody else's MCP server.
  const connection: string;
  const serverUrl: string;
  const redirectUrl: string;
  const callback: URLSearchParams;
  const storage: McpOAuthStorage;
  // What `.nube/` generates and a test imports.
  const app: AppManifest<ExampleEnv, object, Record<string, OperationShape>>;
  const application: { origin: string; tokens: { issuer: string } };
  const worker: Pick<WorkerOptions<ExampleEnv>, 'http'>;
  const handler: ReturnType<
    typeof createTestHandler<Partial<ExampleEnv>, object, Record<string, OperationShape>>
  >;
  // What the tests of an integration have: its service, over an invented portal.
  type PortalPage = (account: string) => Response;
  const ana: Readonly<Record<string, string>>;
  const shows: (...people: (typeof ana)[]) => PortalPage;
  const refuses: (status: number, then?: PortalPage) => PortalPage;
  const loses: PortalPage;
  const openService: (site: Readonly<Record<string, PortalPage>>) => {
    ask: () => Promise<Response>;
    passwordsSent: () => number;
  };
  // What a page has: the client, and what a route of the project says of the person.
  const MutationCache: typeof QueryMutationCache;
  const api: { notes: { update: ScopedMethod } };
  const me: { permissions: string[] };
  // The browser SDK of an identity provider.
  const identity: {
    finishSignIn: () => Promise<undefined>;
    getSession: (options: {
      renew: boolean;
    }) => Promise<Record<'token' | 'userId' | 'organizationId', string> | null>;
    signIn: (options: { returnTo: string }) => Promise<void>;
    signOut: () => Promise<void>;
  };
  const bindings: typeof cloudflare;
  const expect: typeof expectValue;
  const vi: typeof vitest;
}
