import type { UsageEvent } from '@arbol-ai/nube/meter';
import { DurableObject } from 'cloudflare:workers';

import type { LabResult } from '#lib/observations/schemas';
import type { ClinicPatient } from '#lib/patients/schemas';
import type { LabRequest } from '#lib/service-requests/schemas';

/** What the records keep, by its type in FHIR. */
interface Kept {
  Patient: ClinicPatient;
  ServiceRequest: LabRequest;
  Observation: LabResult;
}

/**
 * One organization's records, in a SQLite database of its own beside the code that reads it. Calls to it run
 * one at a time, so two changes of a record never race.
 */
export default class HealthRecords extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS resources (type TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY (type, id));
      CREATE TABLE IF NOT EXISTS usage (id TEXT PRIMARY KEY, feature TEXT NOT NULL, value REAL NOT NULL);
    `);
  }

  /** Keeps a record, new or changed. */
  save(resource: Kept[keyof Kept]): void {
    this.ctx.storage.sql.exec(
      'INSERT INTO resources (type, id, body) VALUES (?1, ?2, ?3) ON CONFLICT (type, id) DO UPDATE SET body = ?3',
      resource.resourceType,
      resource.id,
      JSON.stringify(resource),
    );
  }

  /** The records of a type, newest first, since their ids sort by when they were made; or the one with an id. */
  #read<Type extends keyof Kept>(type: Type, id?: string): Kept[Type][] {
    return this.ctx.storage.sql
      .exec<{ body: string }>(
        'SELECT body FROM resources WHERE type = ?1 AND id = coalesce(?2, id) ORDER BY id DESC',
        type,
        id ?? null,
      )
      .toArray()
      .map(({ body }) => JSON.parse(body) as Kept[Type]);
  }

  /** Every patient, newest first. */
  patients(): ClinicPatient[] {
    return this.#read('Patient');
  }

  /** The patient with an id, or undefined. */
  patient(patientId: string): ClinicPatient | undefined {
    return this.#read('Patient', patientId).at(0);
  }

  /** Every request, newest first. */
  requests(): LabRequest[] {
    return this.#read('ServiceRequest');
  }

  /** The request with an id, or undefined. */
  request(serviceRequestId: string): LabRequest | undefined {
    return this.#read('ServiceRequest', serviceRequestId).at(0);
  }

  /** Moves a request to a status of FHIR and answers it, or undefined when there is none. */
  moveRequest(serviceRequestId: string, status: LabRequest['status']): LabRequest | undefined {
    const [request] = this.#read('ServiceRequest', serviceRequestId);
    const moved = request && { ...request, status };
    if (moved) {
      this.save(moved);
    }
    return moved;
  }

  /** Counts usage, each event once: the queue may deliver one twice. */
  countUsage(events: readonly Pick<UsageEvent, 'id' | 'type' | 'data'>[]): void {
    for (const { id, type, data } of events) {
      this.ctx.storage.sql.exec(
        'INSERT INTO usage (id, feature, value) VALUES (?, ?, ?) ON CONFLICT (id) DO NOTHING',
        id,
        type,
        data.value,
      );
    }
  }

  /** How many units of a feature were used. */
  totalUsage(feature: string): number {
    return this.ctx.storage.sql
      .exec<{ units: number }>(
        'SELECT coalesce(sum(value), 0) AS units FROM usage WHERE feature = ?',
        feature,
      )
      .one().units;
  }
}
