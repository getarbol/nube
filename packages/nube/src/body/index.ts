/**
 * `@arbol-ai/nube/body`: bounded readers of Web API bodies, request and response, and the URLs a Worker may
 * send a request to for someone it does not control, safe in a browser.
 */
export { readBodyText, readBodyBytes } from '../core/http/read-body';
export { publicDestination } from '../core/http/destination';
export type { BodyReadOptions, HttpBodyFailure, HttpBodyFailureReason } from '../core/http/read-body';
export { readJsonResponse, readJsonBody, retryAfterSeconds, isJsonMediaType } from '../core/http/json';
