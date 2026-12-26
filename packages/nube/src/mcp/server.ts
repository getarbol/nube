/**
 * The MCP server a request to `/mcp` meets, built with the official SDK: one stateless server per request
 * lists the caller's tools and runs them through the shared execution path, and serves the OpenAPI document
 * and the guides as resources, the guides as prompts and the skills through the Skills extension. `mcp()`
 * loads this module on the first MCP request, so a Worker's other requests never evaluate the SDK.
 */
import { createMcpHandler, McpServer, ProtocolError, ProtocolErrorCode } from '@modelcontextprotocol/server';
import type { Tool } from '@modelcontextprotocol/server';

import { MAX_BODY_BYTES_CEILING, mcpOpenWorld, operationMatchesScopes } from '../core/application/manifest';
import type { OperationShape } from '../core/application/manifest';
import { iconOf } from '../core/documents/discovery';
import { standardErrors } from '../core/errors/errors';
import type { Failure } from '../core/errors/errors';
import { err } from '../core/errors/result';
import { UnansweredError } from '../core/execution/ask';
import type { FeatureAccess } from '../core/execution/features';
import type { TransportContext } from '../core/http/dispatcher';
import { forbiddenFor } from '../core/identity/admission';
import { takesCredential } from '../core/identity/principal';
import { reportUnexpected } from '../core/observability/telemetry';
import { toolInputSchema } from '../core/tools/input';
import { toolOutputSchema } from '../core/tools/output';
import { librarySkills, skillLibrary, skillsBucketOf } from './bucket-skills';
import { readSkill, skillCatalog, skillTool } from './skills';
import {
  attachTasks,
  declaresTasks,
  mcpTask,
  serveTaskSubscription,
  taskSubscription,
  toolResult,
} from './tasks';

/** Operation tools on one `tools/list` page; the skill tool, when served, comes before them on the first. */
const PAGE_SIZE = 50;

/** An operation that declares an MCP tool. */
type ToolOperation = OperationShape & { mcp: NonNullable<OperationShape['mcp']> };

/** Each operation's tool definition, built on first listing: an application's operations never change. */
const definitions = new WeakMap<OperationShape, Tool>();

/** The tool an operation lists as. */
const toolDefinition = (op: ToolOperation): Tool => {
  let tool = definitions.get(op);
  if (!tool) {
    tool = {
      name: op.mcp.name,
      title: op.title,
      description: op.description,
      inputSchema: toolInputSchema(op.input),
      outputSchema: toolOutputSchema(op.output),
      annotations: {
        readOnlyHint: op.effect === 'read',
        destructiveHint: op.effect === 'delete',
        idempotentHint: op.mcp.idempotent,
        openWorldHint: mcpOpenWorld(op.mcp),
      },
    };
    definitions.set(op, tool);
  }
  return tool;
};

/**
 * How many JSON-RPC messages a body carries: each message of a batch, which only 2025-03-26 clients send,
 * or one. A body that is no batch is the SDK's to read and refuse.
 */
const carriedMessages = (body: string): number => {
  if (!body.trimStart().startsWith('[')) {
    return 1;
  }
  try {
    const batch: unknown = JSON.parse(body);
    if (!Array.isArray(batch)) {
      return 1;
    }
    return Math.max(batch.length, 1);
  } catch {
    return 1;
  }
};

/** Whether a feature decides if an organization is offered a tool. */
const dependsOnFeatures = ({ requires, mcp }: ToolOperation): boolean =>
  Boolean(requires?.length) || mcp.unless !== undefined;

/** Whether an organization with these features is offered a tool: it has all the tool requires, and not its `unless`. */
const isOffered = ({ requires = [], mcp }: ToolOperation, enabled: ReadonlySet<string>): boolean =>
  requires.every((slug) => enabled.has(slug)) && (mcp.unless === undefined || !enabled.has(mcp.unless));

/** How a call to a tool its caller does not see is recorded: it is forbidden to it, unless there is no such tool. */
const unseenTool = (op: OperationShape | undefined, caller: TransportContext['authenticated']): Failure => {
  if (!op) {
    return standardErrors.notFound.create();
  }
  return takesCredential(op, caller) ? standardErrors.forbidden.create() : forbiddenFor('credential');
};

/** The failure of a question nobody answered, which the call answers. Any other error stays one. */
const unanswered = (error: unknown): Failure => {
  if (error instanceof UnansweredError) {
    return error.failure;
  }
  throw error;
};

/** The tools a caller's organization is offered, by the features it has enabled. */
const enabledTools = async (
  visible: readonly [string, ToolOperation][],
  features: FeatureAccess
): Promise<[string, ToolOperation][]> => {
  if (!visible.some(([, op]) => dependsOnFeatures(op))) {
    return [...visible];
  }
  try {
    const enabled = await features.enabled();
    return visible.filter(([, op]) => isOffered(op, enabled));
  } catch {
    // `enabled` rejects only when `resolve` failed, which it has logged: list none of the tools that need it.
    return visible.filter(([, op]) => !dependsOnFeatures(op));
  }
};

/** Answers one MCP request of an admitted caller. */
export const handleMcp = async ({
  request,
  requestId,
  authenticated,
  application,
  binding,
  operations,
  contractText,
  url,
  invoke,
  admitCarried,
  refused,
  body,
  bodyLimit,
  tasks,
  features,
}: TransportContext): Promise<Response> => {
  // Every message of a batch passes the rate limit as a request of its own, whatever it asks, before any
  // of them runs: a batch over the caller's limit is refused whole, never run in part.
  const refusal = await admitCarried(carriedMessages(body) - 1);
  if (refusal) {
    return refusal;
  }
  const bodyBytes = new TextEncoder().encode(body).byteLength;
  /** The cursor of the page after the one that ends with an operation, valid for this version only. */
  const pageCursor = (name: string) => `${application.version}:${name}`;
  /**
   * Runs one of the server's own handlers: a protocol error answers as thrown, and any other failure is reported by
   * its safe description, recorded as the refusal it is and answers a generic internal error, never its message.
   */
  const answer = async <R>(work: () => R | Promise<R>): Promise<R> => {
    try {
      return await work();
    } catch (error) {
      if (error instanceof ProtocolError) {
        throw error;
      }
      reportUnexpected(error, 'mcp', requestId);
      refused(standardErrors.internal.create());
      throw new ProtocolError(ProtocolErrorCode.InternalError, 'Internal error');
    }
  };
  const visible = operations.filter(
    (entry): entry is [string, ToolOperation] =>
      Boolean(entry[1].mcp) &&
      operationMatchesScopes(entry[1], authenticated.scopes) &&
      (!entry[1].actorKinds || entry[1].actorKinds.includes(authenticated.actorKind)) &&
      takesCredential(entry[1], authenticated)
  );
  const servesTasks = tasks !== undefined && visible.some(([, op]) => op.task);
  // The SDK drops the task ids of a subscription, so one that names tasks is answered before it.
  const subscription = servesTasks ? taskSubscription(request, body) : undefined;
  if (tasks && subscription) {
    const subscriptionResponse = await serveTaskSubscription(subscription, tasks, {
      signal: request.signal,
      serverInfo: { name: application.name, version: application.version },
      onerror: (error) => reportUnexpected(error, 'mcp', requestId),
    });
    return subscriptionResponse;
  }
  const icon = iconOf(application);
  const {
    instructions,
    guides = [],
    skills = [],
    skillsBucket,
    skillTool: skillToolName,
  } = application.mcp ?? {};
  const report = (error: unknown) => reportUnexpected(error, 'mcp', requestId);
  /** The skills of the bucket and the code, read when a client asks for them and never for another call. */
  const library =
    skillsBucket === undefined
      ? undefined
      : async () =>
          await skillLibrary({ bucket: skillsBucketOf(skillsBucket, binding(skillsBucket)), skills, report });

  /** The skills the tool reads: those of the code, and of the bucket when there is one. */
  const servedSkills = async () => {
    if (!library) {
      return skills;
    }
    const served = await library();
    return served.skills;
  };

  /** What the skill tool lists. A bucket that cannot be read takes no other tool away, and leaves those of the code. */
  const listedSkills = async () => {
    try {
      return await servedSkills();
    } catch (error) {
      report(error);
      return skills;
    }
  };

  /**
   * The tool a caller may run under a name, which is the one its organization is offered. One it lacks a feature for is
   * selected too, so the call says which. A refusal records what the caller asked for and tells it nothing more.
   */
  const callableTool = async (name: string): Promise<[string, ToolOperation]> => {
    const named = visible.filter(([, op]) => op.mcp.name === name);
    const isAsked = named.some(([, op]) => op.mcp.unless !== undefined);
    const enabled = isAsked ? await features.enabled() : new Set<string>();
    const selected =
      named.find(([, op]) => isOffered(op, enabled)) ?? named.find(([, op]) => op.mcp.unless === undefined);
    if (selected) {
      return selected;
    }
    // The caller learns only that it has no such tool; the record names a tool it may not call.
    const hidden = operations.find(([, op]) => op.mcp?.name === name);
    refused(unseenTool(hidden?.[1], authenticated), hidden?.[0]);
    throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'Tool not found');
  };

  /** Refuses a call before its operation runs, as a tool error an agent reads. */
  const refusedCall = (failure: Failure, name: string | undefined) => {
    refused(failure, name);
    return toolResult(err(failure));
  };

  /** Runs a tool, or answers its task to a client that takes one when the call outlasts the wait. */
  const callTool = async (called: string, args: Record<string, unknown>, takesTasks: boolean) => {
    if (skillToolName && called === skillToolName) {
      return readSkill(await servedSkills(), args);
    }
    const selected = await callableTool(called).catch(unanswered);
    if ('code' in selected) {
      return refusedCall(selected, undefined);
    }
    const [name, op] = selected;
    if (bodyBytes > bodyLimit(op)) {
      return refusedCall(standardErrors.tooLarge.create(), name);
    }
    const stored = op.task && takesTasks ? await tasks?.start(name, args) : undefined;
    if (stored?.status === 'working') {
      const workingTask = mcpTask(stored);
      return { ...workingTask, resultType: 'task' } as never;
    }
    const outcome = stored?.result ?? (await invoke(name, op, args));
    return toolResult(outcome);
  };

  /** One page of the tools the caller may run, less those whose features the organization has not enabled. */
  const toolPage = async (cursor: string | undefined) => {
    const listable = await enabledTools(visible, features);
    const previous = cursor === undefined ? -1 : listable.findIndex(([name]) => pageCursor(name) === cursor);
    if (cursor !== undefined && previous < 0) {
      // Not a cursor this version issued for this caller's tools: the client lists from the start.
      throw new ProtocolError(ProtocolErrorCode.InvalidParams, 'Invalid cursor');
    }
    const page = listable.slice(previous + 1, previous + 1 + PAGE_SIZE);
    const last = page.at(-1);
    // Skills lead the first page: tool-only clients meet the workflows before the operations.
    const offered = skillToolName && cursor === undefined ? await listedSkills() : [];
    const continues = last && previous + 1 + PAGE_SIZE < listable.length;
    return {
      tools: [
        ...(skillToolName && offered.length ? [skillTool(skillToolName, offered)] : []),
        ...page.map(([, op]) => toolDefinition(op)),
      ],
      ...(continues ? { nextCursor: pageCursor(last[0]) } : {}),
    };
  };

  const response = await createMcpHandler(
    async () => {
      const server = new McpServer(
        {
          name: application.name,
          title: application.title,
          version: application.version,
          ...(icon ? { icons: [icon] } : {}),
        },
        {
          ...(instructions === undefined ? {} : { instructions }),
          // The lists change only with a deployment, and a stateless server sends no notifications:
          // listChanged stays false, which the SDK would otherwise declare true, so a
          // `subscriptions/listen` stream closes at once instead of waiting for changes that never come.
          capabilities: {
            tools: { listChanged: false },
            resources: { listChanged: false },
            prompts: { listChanged: false },
          },
        }
      );
      // The SDK validates JSON-RPC; Nube owns the business input/output schemas once.
      server.server.setRequestHandler('tools/call', (call, ctx) => {
        const { name, arguments: args = {} } = call.params;
        const takesTasks = declaresTasks(ctx.mcpReq.envelope);
        return answer(() => callTool(name, args, takesTasks));
      });
      if (tasks && servesTasks) {
        attachTasks(server, {
          ...tasks,
          get: (id) => answer(() => tasks.get(id)),
          cancel: (id) => answer(() => tasks.cancel(id)),
        });
      }
      // Discovery shares the same permission-filtered operation set as execution.
      server.server.setRequestHandler('tools/list', (listing) =>
        answer(() => toolPage(listing.params?.cursor))
      );
      for (const extension of ['json', 'yaml'] as const) {
        // The URL that serves the document, below the base path, so a client can also fetch it.
        const uri = url(`/openapi.${extension}`);
        const mimeType = extension === 'json' ? 'application/json' : 'application/yaml';
        server.registerResource(
          `openapi-${extension}`,
          uri,
          {
            title: `${application.title} OpenAPI (${extension.toUpperCase()})`,
            description:
              "The service's OpenAPI document. Reading it grants no authority to run its operations.",
            mimeType,
          },
          () => answer(() => ({ contents: [{ uri, mimeType, text: contractText(extension) }] }))
        );
      }
      for (const guide of guides) {
        const uri = `${application.origin}/guides/${guide.name}`;
        server.registerResource(guide.name, uri, { title: guide.title, mimeType: 'text/markdown' }, () =>
          answer(() => ({ contents: [{ uri, mimeType: 'text/markdown', text: guide.text }] }))
        );
        server.registerPrompt(
          guide.name,
          { title: guide.title, description: 'Read the integration usage guide.' },
          () =>
            answer(() => ({
              messages: [{ role: 'user' as const, content: { type: 'text' as const, text: guide.text } }],
            }))
        );
      }
      if (library) {
        librarySkills(() => answer(library)).attach(server);
      } else if (skills.length) {
        const catalog = await skillCatalog(skills);
        // Declares the Skills extension and serves `skills/list`, `skills/get` and each skill's files.
        catalog.attach(server);
      }
      return server;
    },
    {
      // Admission already bounded the body by the largest tool's limit, and each call is held to its
      // own operation's: the SDK's default of 4 MiB would refuse a call its operation admits.
      maxRequestBodySize: MAX_BODY_BYTES_CEILING,
    }
  ).fetch(request);
  // The SDK answers a client's mistake, such as a missing header or an unsupported revision, with a 4xx:
  // only a 5xx is the server's own error.
  if (response.status >= 500) {
    reportUnexpected(new Error('MCP transport failure'), 'mcp', requestId);
  }
  return response;
};
