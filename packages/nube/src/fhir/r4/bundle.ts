// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import type * as R4 from 'fhir/r4';

import { backbone } from '../element';
import type { FhirSchema } from '../fhir-object';
import { collection, decimal, instant, many, one, oneOf, string, unsignedInt, uri } from '../fields';
import { Resource, baseResource } from '../resource';
import { Identifier, Signature } from './datatypes';

/** Links related to this Bundle. */
export type BundleLink = R4.BundleLink;
export const BundleLink: FhirSchema<BundleLink> = backbone("BundleLink", "Links related to this Bundle.", () => ({
  relation: one(string, "See http://www.iana.org/assignments/link-relations/link-relations.xhtml#link-relations-1."),
  url: one(uri, "Reference details for the link."),
}), { required: ["relation", "url"] });

/** Search related information. */
export type BundleEntrySearch = R4.BundleEntrySearch;
export const BundleEntrySearch: FhirSchema<BundleEntrySearch> = backbone("BundleEntrySearch", "Search related information.", () => ({
  mode: one(oneOf("match", "include", "outcome"), "Why this entry is in the result set - whether it's included as a match or because of an _include requirement, or to convey information or warning information about the search process."),
  score: one(decimal, "Search ranking (between 0 and 1)."),
}));

/** Additional execution information (transaction/batch/history). */
export type BundleEntryRequest = R4.BundleEntryRequest;
export const BundleEntryRequest: FhirSchema<BundleEntryRequest> = backbone("BundleEntryRequest", "Additional execution information (transaction/batch/history).", () => ({
  method: one(oneOf("GET", "HEAD", "POST", "PUT", "DELETE", "PATCH"), "In a transaction or batch, this is the HTTP action to be executed for this entry."),
  url: one(uri, "URL for HTTP equivalent of this entry."),
  ifNoneMatch: one(string, "For managing cache currency."),
  ifModifiedSince: one(instant, "For managing cache currency."),
  ifMatch: one(string, "For managing update contention."),
  ifNoneExist: one(string, "For conditional creates."),
}), { required: ["method", "url"] });

/** Results of execution (transaction/batch/history). */
export type BundleEntryResponse = R4.BundleEntryResponse;
export const BundleEntryResponse: FhirSchema<BundleEntryResponse> = backbone("BundleEntryResponse", "Results of execution (transaction/batch/history).", () => ({
  status: one(string, "Status response code (text optional)."),
  location: one(uri, "The location (if the operation returns a location)."),
  etag: one(string, "The Etag for the resource (if relevant)."),
  lastModified: one(instant, "Server's date time modified."),
  outcome: one(Resource, "OperationOutcome with hints and warnings (for batch/transaction)."),
}), { required: ["status"] });

/** Entry in the bundle - will have a resource or information. */
export type BundleEntry = R4.BundleEntry<R4.FhirResource>;
export const BundleEntry: FhirSchema<BundleEntry> = backbone("BundleEntry", "Entry in the bundle - will have a resource or information.", () => ({
  link: many(BundleLink, "Links related to this entry."),
  fullUrl: one(uri, "URI for resource (Absolute URL server address or URI for UUID/OID)."),
  resource: one(Resource, "A resource in the bundle."),
  search: one(BundleEntrySearch, "Search related information."),
  request: one(BundleEntryRequest, "Additional execution information (transaction/batch/history)."),
  response: one(BundleEntryResponse, "Results of execution (transaction/batch/history)."),
}));

/** A container for a collection of resources. */
export type Bundle = R4.Bundle<R4.FhirResource>;
export const Bundle: FhirSchema<Bundle> = baseResource("Bundle", "A container for a collection of resources.", () => ({
  identifier: one(Identifier, "Persistent identifier for the bundle."),
  type: one(oneOf("document", "message", "transaction", "transaction-response", "batch", "batch-response", "history", "searchset", "collection"), "Indicates the purpose of this bundle - how it is intended to be used."),
  timestamp: one(instant, "When the bundle was assembled."),
  total: one(unsignedInt, "If search, the total number of matches."),
  link: many(BundleLink, "Links related to this Bundle."),
  entry: collection(BundleEntry, "Entry in the bundle - will have a resource or information."),
  signature: one(Signature, "Digital Signature."),
}), { required: ["type"] });

