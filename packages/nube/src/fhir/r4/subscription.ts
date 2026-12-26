// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { code, instant, many, one, oneOf, string, url } from '../fields';
import { domainResource } from '../resource';
import { ContactPoint } from './datatypes';

/** The channel on which to report matches to the criteria. */
export type SubscriptionChannel = R4.SubscriptionChannel;
export const SubscriptionChannel: FhirSchema<SubscriptionChannel> = backbone("SubscriptionChannel", "The channel on which to report matches to the criteria.", () => ({
  type: one(oneOf("rest-hook", "websocket", "email", "sms", "message"), "The type of channel to send notifications on."),
  endpoint: one(url, "Where the channel points to."),
  payload: one(code, "MIME type to send, or omit for no payload."),
  header: many(string, "Usage depends on the channel type."),
}), { required: ["type"] });

/** The subscription resource is used to define a push-based subscription from a server to another system. */
export type Subscription = R4.Subscription;
export const Subscription: FhirSchema<Subscription> = domainResource("Subscription", "The subscription resource is used to define a push-based subscription from a server to another system.", () => ({
  status: one(oneOf("requested", "active", "error", "off"), "The status of the subscription, which marks the server state for managing the subscription."),
  contact: many(ContactPoint, "Contact details for source (e.g. troubleshooting)."),
  end: one(instant, "When to automatically delete the subscription."),
  reason: one(string, "Description of why this subscription was created."),
  criteria: one(string, "Rule for server push."),
  error: one(string, "Latest error note."),
  channel: one(SubscriptionChannel, "The channel on which to report matches to the criteria."),
}), { required: ["status", "reason", "criteria", "channel"] });

