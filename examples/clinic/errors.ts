import { defineErrors } from '@arbol-ai/nube';

/** The clinic's own errors, beside the standard ones such as FORBIDDEN. */
export default defineErrors({
  PATIENT_NOT_FOUND: { status: 404, message: 'No patient of your organization has this id.' },
  SERVICE_REQUEST_NOT_FOUND: { status: 404, message: 'No request of your organization has this id.' },
  REPORT_NOT_READY: { status: 409, message: 'The report is written once the laboratory sends its result.' },
});
