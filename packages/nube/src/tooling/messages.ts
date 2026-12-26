/**
 * The messages of every error by language, which a project imports from `#nube/errors` to show them to people. The API
 * answers in English, so no Worker carries the Spanish of the standard errors: it is here alone.
 */
import type { ErrorCatalog } from '../core/errors/errors';
import type { StandardCode } from '../core/errors/standard';
import { translations } from '../core/http/problems';

/** What `core/errors/standard.ts` says in English, sentence by sentence. Impersonal: an application says `tú` or `usted`. */
const SPANISH: Readonly<Record<StandardCode, string>> = {
  INVALID_INPUT: 'La solicitud no cumple el esquema publicado.',
  UNAUTHORIZED: 'Se necesita un token de acceso válido.',
  FORBIDDEN: 'El token no autoriza esta operación.',
  NOT_FOUND: 'El recurso solicitado no existe.',
  USAGE_LIMIT_REACHED: 'A la organización no le queda uso disponible para esta operación.',
  FEATURE_NOT_ENABLED: 'La organización no tiene activada esta función.',
  HTTP_METHOD_NOT_ALLOWED: 'Este recurso no admite ese método HTTP.',
  REQUEST_TOO_LARGE: 'La solicitud supera el tamaño permitido.',
  UNSUPPORTED_MEDIA_TYPE: 'No se admite el tipo de contenido de la solicitud.',
  RATE_LIMITED: 'Se superó el límite de solicitudes. Hay que volver a intentarlo más tarde.',
  INTERNAL_ERROR: 'El servicio no pudo completar la operación.',
  UPSTREAM_UNAVAILABLE: 'El servicio externo no pudo completar la solicitud.',
  UPSTREAM_TIMEOUT: 'El servicio externo no respondió dentro del plazo.',
  OUTCOME_UNKNOWN:
    'Es posible que la operación se haya aplicado; hay que revisar su resultado antes de repetirla.',
};

/** The Spanish of a standard error, and none for one of the project, which words its own. */
const inSpanish = (code: string): { es?: string } =>
  Object.hasOwn(SPANISH, code) ? { es: SPANISH[code as StandardCode] } : {};

/** `.nube/errors.ts`: what each error of a catalog says, in every language it has. */
export const messagesModule = (definitions: ErrorCatalog['definitions']): string => {
  const messages = Object.fromEntries(
    Object.values(definitions).map((definition) => [
      definition.code,
      { ...translations(definition), ...inSpanish(definition.code) },
    ])
  );
  const comment =
    'What each error says to people, by its code and their language: `messages[error.code].en`.';
  return `/** ${comment} */\nexport const messages = ${JSON.stringify(messages)} as const;\n`;
};
