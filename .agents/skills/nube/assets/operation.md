# Read a note

## Who can do it?

An organization member with `notebook:notes:read` can read a note in that organization.
Record which other credential kinds the product admits, who grants access and how they
revoke it. Include resource checks, consent and billing conditions when applicable.

## What can a caller do?

| Consumer | Entry | Successful result |
| --- | --- | --- |
| Agent | `get_note` with `{"noteId":"note_example"}` | A note with its ID and title |
| HTTP client | `GET /api/v1/notes/note_example` | The same fields in the HTTP response |
| App | Note details | Render the title only for an authorized session |

## What should a caller do next?

- Missing or inaccessible note — show `NOTE_NOT_FOUND` and let the user choose another note.
- Missing grant — request the appropriate access. A retry alone cannot change authority.
- Dependency unavailable — preserve the error. A failed read gives no evidence of absence.

## What did we verify?

Record the package version, command, build mode and resulting operation-to-tool mapping.
List any synthetic permission checks separately from runtime evidence. State what remains
unverified, the consumer affected by a rename and how to restore the previous contract.
