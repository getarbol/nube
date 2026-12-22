# Durable Objects

A Durable Object is an instance of a class that Cloudflare runs once per name, with storage of its own and
one call at a time. This guide declares a class in `durable-objects/`, exports and binds it, reaches one
object per organization through a typed stub, stores rows and reads them back through a schema.

## Declare the class

The schedule's schemas live in `lib/`, beside the rest of the domain:

```ts
// lib/schedule.ts
import { defineId, t } from '@arbol-ai/nube';
import type { Static } from '@arbol-ai/nube';

/** A booking's id: `booking_` and 26 characters. */
export const BookingId = defineId('booking');

/** A day of the schedule. */
export const Day = t.String({ format: 'date', description: 'The day, as YYYY-MM-DD.' });

/** A slot of a day, named by its start on the hour or the half hour. */
export const Slot = t.String({
  pattern: '^([01][0-9]|2[0-3]):(00|30)$',
  description: 'The start of the slot, as HH:MM on the hour or the half hour.',
});
/** A slot of a day. */
export type Slot = Static<typeof Slot>;

/** Your system's identifier for a guest. */
export const GuestRef = t.String({
  pattern: '^[A-Za-z0-9_-]{1,64}$',
  description: "Your system's identifier for the guest, never their name.",
});

/** One slot of a day, booked for a guest. */
export const Booking = t.Object(
  {
    id: BookingId.schema,
    object: BookingId.object,
    slot: Slot,
    guestRef: GuestRef,
    bookedAt: t.String({ format: 'date-time', description: 'When the slot was booked.' }),
  },
  { $id: 'Booking', additionalProperties: false }
);
/** One slot of a day, booked for a guest. */
export type Booking = Static<typeof Booking>;
```

A module of `durable-objects/` default-exports a class that extends `DurableObject` from
`cloudflare:workers`:

```ts
// durable-objects/day-schedule.ts
import { readSchema } from '@arbol-ai/nube/schemas';
import { DurableObject } from 'cloudflare:workers';

import { Booking, BookingId } from '#lib/schedule';
import type { Slot } from '#lib/schedule';

/** A row of the bookings table. */
type BookingRow = { slot: string; booking_id: string; guest_ref: string; booked_at: string };

/** The booking a row stores, checked against the booking's schema. */
const bookingFromRow = (row: BookingRow): Booking =>
  readSchema(Booking, {
    id: row.booking_id,
    object: 'booking',
    slot: row.slot,
    guestRef: row.guest_ref,
    bookedAt: row.booked_at,
  });

/** Whether the day already has a booking that holds the slot. */
const isSlotHeld = (sql: SqlStorage, slot: Slot): boolean => {
  const bookings = sql.exec('SELECT 1 FROM bookings WHERE slot = ?', slot).toArray();
  return bookings.length > 0;
};

/** One organization's schedule for one day: its bookings, changed one call at a time. */
export default class DaySchedule extends DurableObject<Env> {
  constructor(state: DurableObjectState, env: Env) {
    super(state, env);
    state.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS bookings (slot TEXT PRIMARY KEY, booking_id TEXT NOT NULL UNIQUE, guest_ref TEXT NOT NULL, booked_at TEXT NOT NULL)'
    );
  }

  /** The day's bookings, by slot. */
  listBookings(): Booking[] {
    const rows = this.ctx.storage.sql
      .exec<BookingRow>('SELECT slot, booking_id, guest_ref, booked_at FROM bookings ORDER BY slot')
      .toArray();
    return rows.map(bookingFromRow);
  }

  /** Books the slot for the guest: the new booking, or undefined when the slot is already held. */
  book(slot: Slot, guestRef: string): Booking | undefined {
    if (isSlotHeld(this.ctx.storage.sql, slot)) {
      return undefined;
    }
    const booking: Booking = {
      id: BookingId.create(),
      object: 'booking',
      slot,
      guestRef,
      bookedAt: new Date().toISOString(),
    };
    this.ctx.storage.sql.exec(
      'INSERT INTO bookings (slot, booking_id, guest_ref, booked_at) VALUES (?, ?, ?, ?)',
      booking.slot,
      booking.id,
      booking.guestRef,
      booking.bookedAt
    );
    return booking;
  }

  /** Cancels the booking, and answers whether the day held one with this id. */
  cancel(bookingId: string): boolean {
    const { rowsWritten } = this.ctx.storage.sql.exec('DELETE FROM bookings WHERE booking_id = ?', bookingId);
    return rowsWritten > 0;
  }
}
```

The file is the declaration. `durable-objects/day-schedule.ts` is exported as `DaySchedule`, over SQLite, and bound as
`env.DAY_SCHEDULE`, typed by the class: `DurableObjectNamespace<DaySchedule>`. A stub's methods are checked against
`DaySchedule`'s, and each answers a promise. `nube gen durable-object day-schedule` writes a first one.

The file is named in kebab-case at the top level of `durable-objects/`, and no class may be exported as `NubeTasks`, the
name of the Worker's task store. Under `vp dev`, adding or removing one restarts the server so the Worker's exports
follow. In the traces, a call to an object is a span inside the call that made it, with the method in `jsrpc.method`.

## Name it yourself

State the export or the binding in `nube.config.ts` when you want another, such as a
[rename or a deletion](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/) of a
class that holds data. What you state wins:

```ts
// nube.config.ts
import { defineConfig } from '@arbol-ai/nube/config';
import { bindings, exports } from 'cf/config';

/** The Worker's name, which its binding to its own Durable Object class names. */
const NAME = 'appointments';

export default defineConfig({
  name: NAME,
  origin: 'https://appointments.example.com',
  compatibilityDate: '2026-12-21',
  exports: { DaySchedule: exports.durableObject({ storage: 'sqlite' }) },
  env: { SCHEDULES: bindings.durableObject({ worker: NAME, exportName: 'DaySchedule' }) },
});
```

A Preview reaches objects of its own, never production's: see
[Bindings per environment](bindings.md#bindings-per-environment).

## Reach one object per organization

`getByName(name)` answers the stub of the object with that name, which Cloudflare creates on its first
call. Name objects after the verified organization, in `context.ts`, so a caller reaches only its own
organization's:

```ts
// context.ts
import { defineContext } from '@arbol-ai/nube';

export default defineContext(({ env, principal }) => ({
  /**
   * The organization's schedule for the day: one Durable Object per organization and day, named after both,
   * so a caller reaches only its own organization's.
   */
  daySchedule: (date: string) => env.DAY_SCHEDULE.getByName(`${principal.organizationId}/${date}`),
}));
```

A route then calls the object as it would a store:

```ts
// routes/v1/days/$date/bookings.post.ts
import { defineHandler } from '@arbol-ai/nube';

import { Booking, Day, GuestRef, Slot } from '#lib/schedule';

/**
 * POST /api/v1/days/{date}/bookings, also the MCP tool book_slot: the booking of a slot of the day for a
 * guest, or SLOT_TAKEN when someone holds the slot already, however many callers ask at once.
 */
export default defineHandler({
  description:
    "Book a free slot of a day for a guest, named by your system's identifier for them, never by their name.",
  input: { date: Day, slot: Slot, guestRef: GuestRef },
  output: Booking,
  errors: ['SLOT_TAKEN'],
  http: { successStatus: 201 },
  mcp: 'book_slot',
  async handler({ input, daySchedule, errors }) {
    const booking = await daySchedule(input.date).book(input.slot, input.guestRef);
    if (!booking) {
      throw errors.SLOT_TAKEN();
    }
    return booking;
  },
});
```

The organization comes from the token, never from input, so no date a caller sends reaches another
organization's schedule. Every booking of one day passes through one object, one call at a time, so of
two callers asking for one slot at once, one books it and the other answers `409 SLOT_TAKEN`.

## Store rows and read them back

`storage: 'sqlite'` gives each object a SQLite database of its own, `this.ctx.storage.sql`. The class above
creates its table in the constructor, which runs before the object's first call, and binds every value as
a parameter.

What an object reads back is untrusted like anything stored: `readSchema` checks each row against the
booking's schema and throws when one does not match, so a row the schema refuses is the server's error,
answered as `INTERNAL_ERROR`, never as a booking. See
[Schemas and validation](schemas-and-validation.md).

## Rename or remove a class

The class's exported name is the identity of its storage. Renaming the file renames the class, and with it
the namespace the binding reaches, so a rename or a removal is a migration declared in `exports`. To rename
`DaySchedule` to `BookingSchedule`, rename the file to `booking-schedule.ts`, bind the new name and declare
the rename:

```ts
exports: {
  BookingSchedule: exports.durableObject({ storage: 'sqlite' }),
  DaySchedule: exports.durableObject({ state: 'renamed', renamedTo: 'BookingSchedule' }),
},
env: { SCHEDULES: bindings.durableObject({ worker: NAME, exportName: 'BookingSchedule' }) },
```

`exports.durableObject({ state: 'deleted' })` retires the namespace of a class removed from the code.
Deploy each migration together with the code that matches it.

## Upgrade a task store

A new Worker needs only the live `NubeTasks` export and the `NUBE_TASKS` binding. For a Worker
that already owns a SQLite `MaximusTasks` namespace, preserve the Worker name and the application
namespace. Inventory consumers and record the deployed configuration before changing it.

1. Stop accepting new asynchronous work on the old deployment, let running tasks finish and let
   callers retrieve their results before the switch. A class rename preserves storage. It cannot
   translate old authorization rules or restore in-memory inputs. Records that require the old
   credential, connection or RPC owner checks remain inaccessible through Nube.
2. In that Worker's configuration, import `bindings` and `exports` from `cf/config`. Keep unrelated
   bindings and exports. Here `NAME` is the existing Worker name. Declare both sides of the rename
   together and point the new binding at the new class.

```ts
// nube.config.ts for the existing Worker
exports: {
  NubeTasks: exports.durableObject({ storage: 'sqlite' }),
  MaximusTasks: exports.durableObject({ state: 'renamed', renamedTo: 'NubeTasks' }),
},
env: { NUBE_TASKS: bindings.durableObject({ worker: NAME, exportName: 'NubeTasks' }) },
```

3. Inspect the prebuilt configuration with `cf deploy --prebuilt --mode production --dry-run`.
   Rehearse on a separate Worker with its own test namespace. Follow Cloudflare's
   [class rename procedure](https://developers.cloudflare.com/durable-objects/reference/durable-objects-migrations/)
   for the rollout and any aliases needed during the switch. Coordinate other Workers that bind
   the class. Never delete the old namespace or copy this rename to fresh deployments.
4. Check the namespace identity after the migration. Create and retrieve a synthetic task as
   its owner, confirm a second actor cannot read it, then resume traffic. A dry run cannot
   confirm namespace continuity. Rolling back the bundle alone does not undo a migration.
