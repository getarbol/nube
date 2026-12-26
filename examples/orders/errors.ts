import { defineErrors } from '@arbol-ai/nube';

/** The orders service's own errors, beside the standard ones such as FORBIDDEN. */
export default defineErrors({
  ORDER_NOT_FOUND: { status: 404, message: 'No order of your organization has this id.' },
  RECEIPT_NOT_READY: { status: 409, message: 'The receipt is written once the order is paid.' },
});
