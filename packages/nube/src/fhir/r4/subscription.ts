// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { code, instant, many, one, oneOf, string, url } from '../fields';
import { domainResource } from '../resource';
import type { DomainResource } from '../resource';
import { ContactPoint } from './datatypes';
import type { BackboneElement } from './extension';

/** The channel on which to report matches to the criteria. */
export interface SubscriptionChannel extends BackboneElement {
  /** The type of channel to send notifications on. */
  type: 'rest-hook' | 'websocket' | 'email' | 'sms' | 'message';
  /** The id and the extensions of type. */
  _type?: Element;
  /** Where the channel points to. */
  endpoint?: string;
  /** The id and the extensions of endpoint. */
  _endpoint?: Element;
  /** MIME type to send, or omit for no payload. */
  payload?: string;
  /** The id and the extensions of payload. */
  _payload?: Element;
  /** Usage depends on the channel type. */
  header?: string[];
  /** The id and the extensions of header. */
  _header?: (Element | null)[];
}
/** The channel on which to report matches to the criteria. */
export const SubscriptionChannel: FhirSchema<SubscriptionChannel> = backbone(
  'SubscriptionChannel',
  'The channel on which to report matches to the criteria.',
  () => ({
    type: one(
      oneOf('rest-hook', 'websocket', 'email', 'sms', 'message'),
      'The type of channel to send notifications on.'
    ),
    endpoint: one(url, 'Where the channel points to.'),
    payload: one(code, 'MIME type to send, or omit for no payload.'),
    header: many(string, 'Usage depends on the channel type.'),
  }),
  { required: ['type'] }
);

/** The subscription resource is used to define a push-based subscription from a server to another system. */
export interface Subscription extends DomainResource {
  /** Which resource it is. */
  resourceType: 'Subscription';
  /** The status of the subscription, which marks the server state for managing the subscription. */
  status: 'requested' | 'active' | 'error' | 'off';
  /** The id and the extensions of status. */
  _status?: Element;
  /** Contact details for source (e.g. troubleshooting). */
  contact?: ContactPoint[];
  /** When to automatically delete the subscription. */
  end?: string;
  /** The id and the extensions of end. */
  _end?: Element;
  /** Description of why this subscription was created. */
  reason: string;
  /** The id and the extensions of reason. */
  _reason?: Element;
  /** Rule for server push. */
  criteria: string;
  /** The id and the extensions of criteria. */
  _criteria?: Element;
  /** Latest error note. */
  error?: string;
  /** The id and the extensions of error. */
  _error?: Element;
  /** The channel on which to report matches to the criteria. */
  channel: SubscriptionChannel;
}
/** The subscription resource is used to define a push-based subscription from a server to another system. */
export const Subscription: FhirSchema<Subscription> = domainResource(
  'Subscription',
  'The subscription resource is used to define a push-based subscription from a server to another system.',
  () => ({
    status: one(
      oneOf('requested', 'active', 'error', 'off'),
      'The status of the subscription, which marks the server state for managing the subscription.'
    ),
    contact: many(ContactPoint, 'Contact details for source (e.g. troubleshooting).'),
    end: one(instant, 'When to automatically delete the subscription.'),
    reason: one(string, 'Description of why this subscription was created.'),
    criteria: one(string, 'Rule for server push.'),
    error: one(string, 'Latest error note.'),
    channel: one(SubscriptionChannel, 'The channel on which to report matches to the criteria.'),
  }),
  { required: ['status', 'reason', 'criteria', 'channel'] }
);
