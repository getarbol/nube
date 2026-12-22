/**
 * How a service's names and input schemas project onto the surfaces a gateway builds from its OpenAPI
 * document, so the service, the gateway and the gateway's generated clients agree without coordinating:
 * the MCP tool, the CLI's kebab-case words, a permission's description and the typed query codec.
 * Browser-safe: no runtime, no schema library.
 */

import { isToolName, refuse } from '../internal/checks';

export { queryKind } from '../http/query';
export type { QueryKind, SchemaResolver } from '../http/query';

/** A resource and the verb that acts on it, such as `appointments` and `findNearest`. */
export interface ProjectedName {
  /** The resource, in camelCase. */
  readonly resource: string;
  /** The verb, in camelCase. */
  readonly verb: string;
}

/** A camelCase name in kebab-case: `findNearest` is `find-nearest`. */
export const kebab = (name: string): string =>
  name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/** A camelCase or kebab-case name in snake_case: `findNearest` and `find-nearest` are `find_nearest`. */
export const snake = (name: string): string =>
  name.replaceAll('-', '_').replaceAll(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/**
 * What a permission lets a person do, read from its scope: `integrations:service-accounts:write` is
 * "Write service accounts". A description the service declares wins over it; one operation's title
 * never stands in, since a permission covers several operations.
 */
export const permissionDescription = (scope: string): string => {
  const [, ...segments] = scope.split(':');
  const action = segments.at(-1) ?? scope;
  const subject = segments.slice(0, -1).join(' ').replaceAll('-', ' ');
  const verb = `${action.charAt(0).toUpperCase()}${action.slice(1)}`;
  return `${verb} ${subject}`;
};

/**
 * Project the complete group path, resource and action into one MCP identifier.
 * Validate after case conversion because each word boundary adds a character.
 */
export const mcpToolName = (namespace: string | readonly string[], name: ProjectedName): string => {
  const groups = typeof namespace === 'string' ? [namespace] : namespace;
  const parts = [...groups, name.resource, name.verb];
  const tool = parts.map(snake).join('_');
  refuse(
    !groups.length || parts.some((part) => !part) || !isToolName(tool) || tool !== tool.toLowerCase(),
    `Invalid MCP tool name ${tool}.`
  );
  return tool;
};
