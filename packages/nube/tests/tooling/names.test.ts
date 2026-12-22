/** The names a route's method and path give it when its contract leaves them out. */
import { describe, expect, it } from 'vite-plus/test';

import { routeName, singular } from '../../src/core/http/names';

describe('route names', () => {
  it.each([
    ['GET', '/v1/notes', 'listNotes'],
    ['GET', '/v1/notes/{noteId}', 'getNote'],
    ['POST', '/v1/notes', 'createNote'],
    ['PATCH', '/v1/notes/{noteId}', 'updateNote'],
    ['POST', '/v1/notes/{noteId}/archive', 'archiveNote'],
    ['GET', '/v1/days/{date}/slots', 'listDaySlots'],
    ['POST', '/v1/notes/{noteId}/mark-read', 'markNoteRead'],
    ['POST', '/v1/bookings/{bookingId}/check-in', 'checkInBooking'],
    ['POST', '/v1/notes/bulk-delete', 'bulkDeleteNotes'],
    ['POST', '/v1/me/verify-email', 'verifyMyEmail'],
    ['POST', '/v1/greeting', 'createGreeting'],
    ['GET', '/v1/analytics', 'getAnalytics'],
    ['GET', '/v1/invoices/{invoiceId}', 'getInvoice'],
    ['GET', '/v2/notes', 'listNotesV2'],
  ] as const)('%s %s is %s', (method, path, name) => {
    expect(routeName(method, path)).toBe(name);
  });

  it('finds the singular of regular, irregular and invariant words', () => {
    expect(
      ['notes', 'categories', 'boxes', 'diagnoses', 'statuses', 'people', 'series', 'alias'].map(singular)
    ).toEqual(['note', 'category', 'box', 'diagnosis', 'status', 'person', 'series', 'alias']);
  });
});
