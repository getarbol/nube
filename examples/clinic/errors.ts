import { defineErrors } from '@arbol-ai/nube';

/** The clinic's own errors, beside the standard ones such as FORBIDDEN. */
export default defineErrors({
  PATIENT_NOT_FOUND: 404,
  ENCOUNTER_NOT_FOUND: 404,
  SERVICE_REQUEST_NOT_FOUND: 404,
  REPORT_NOT_READY: 409,
});
