/**
 * The ids of what the tests talk about, made as a service makes its own. `known.note(1)` is always the same
 * one.
 */
import { defineId } from '../src/index';
import type { IdKind } from '../src/index';

export const FolderId = defineId('folder');
export const GreetingId = defineId('greeting');
export const NoteId = defineId('note');
export const PatientId = defineId('patient');
export const ProjectId = defineId('project');
export const WorkspaceId = defineId('workspace');

const numbered =
  <Prefix extends string>({ fromUuid }: IdKind<Prefix>) =>
  (number: number) =>
    fromUuid(`01890a5d-ac96-774b-bcce-${String(number).padStart(12, '0')}`);

/** An id of each kind, by its number. */
export const known = {
  folder: numbered(FolderId),
  greeting: numbered(GreetingId),
  labRequest: numbered(defineId('lab_request')),
  note: numbered(NoteId),
  patient: numbered(PatientId),
  project: numbered(ProjectId),
  visit: numbered(defineId('visit')),
  workspace: numbered(WorkspaceId),
};
