/** The names a route's method and path give it when its contract leaves them out. */
import { describe, expect, it } from 'vite-plus/test';

import { resourceMethod, routeName, singular } from '../../src/core/http/names';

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
    ['GET', '/v1/visits/{visitId}', 'getVisit'],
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

describe('names by resource', () => {
  it.each([
    ['GET', '/v1/notes', 'notes.list'],
    ['GET', '/v1/notes/{noteId}', 'notes.get'],
    ['POST', '/v1/notes', 'notes.create'],
    ['PATCH', '/v1/notes/{noteId}', 'notes.update'],
    ['DELETE', '/v1/notes/{noteId}', 'notes.delete'],
    ['GET', '/v1/notes/search', 'notes.search'],
    ['GET', '/v1/notes/{noteId}/versions', 'notes.versions.list'],
    ['GET', '/v1/notes/{noteId}/versions/{versionId}', 'notes.versions.get'],
    ['POST', '/v1/notes/{noteId}/versions/{versionId}/restore', 'notes.versions.restore'],
    ['PUT', '/v1/notes/{noteId}/readers', 'notes.readers.replace'],
    ['POST', '/v1/notes/{noteId}/mark-read', 'notes.markRead'],
    ['POST', '/v1/notes/bulk-delete', 'notes.bulkDelete'],
    ['GET', '/v1/notes/{noteId}/summary', 'notes.summary.get'],
    ['GET', '/v1/task-lists', 'taskLists.list'],
    ['GET', '/v1/me', 'me.get'],
    ['GET', '/v1/me/notes', 'me.notes.list'],
    ['POST', '/v1/me/verify-email', 'me.verifyEmail'],
    ['POST', '/v1/greeting', 'greeting.create'],
    ['GET', '/v2/notes/{noteId}/versions', 'notes.versions.listV2'],
  ] as const)('%s %s is %s', (method, path, name) => {
    expect(resourceMethod(routeName(method, path), { method, path }, false).join('.')).toBe(name);
  });

  it('lists a singular resource that answers a list', () => {
    const history = { method: 'GET', path: '/v1/notes/{noteId}/history' } as const;
    expect(resourceMethod('getNoteHistory', history, true)).toEqual(['notes', 'history', 'list']);
    expect(resourceMethod('getNoteHistory', history, false)).toEqual(['notes', 'history', 'get']);
  });

  it('puts a route its contract names in its group', () => {
    const summary = { method: 'POST', path: '/v1/notes/{noteId}/summary' } as const;
    expect(resourceMethod('createNoteSummary', summary, false)).toEqual(['notes', 'createSummary']);
  });
});
