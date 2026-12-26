/** CORS for a standalone fetch handler. A Nube API takes the same policy in http.cors. */
import { compileCors } from '../core/http/cors';
import type { CorsOptions } from '../core/http/cors';

export type { CorsOptions } from '../core/http/cors';

/**
 * Wraps a `fetch` handler: it answers the browser's preflight and adds the headers of the policy to each response.
 *
 * @see [docs/guides/cors.md](https://github.com/getarbol/nube/blob/main/docs/guides/cors.md)
 * @example
 * export default { fetch: cors({ origin: ['https://app.example.com'] })(handler) };
 */
export const cors = (options: CorsOptions) => {
  const policy = compileCors(options);
  return function wrap<A extends unknown[]>(
    handler: (request: Request, ...args: A) => Response | Promise<Response>
  ) {
    return async (request: Request, ...args: A) => {
      const method = request.headers.get('access-control-request-method');
      if (request.method === 'OPTIONS' && method && request.headers.has('origin')) {
        return policy.preflight(request, method);
      }
      const response = await handler(request, ...args);
      if (response.status === 101) {
        return response;
      }
      const answer = new Response(response.body, response);
      policy.apply(request, answer.headers, request.method);
      return answer;
    };
  };
};
