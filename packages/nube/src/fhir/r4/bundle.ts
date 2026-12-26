// Written by scripts/generate-fhir.ts from HL7 FHIR R4 (4.0.1). Edit the script, not this file.

import { backbone } from '../element';
import type { Element } from '../extension';
import type { FhirSchema } from '../fhir-object';
import { collection, decimal, instant, many, one, oneOf, string, unsignedInt, uri } from '../fields';
import { Resource, baseResource } from '../resource';
import type { BaseResource } from '../resource';
import { Identifier, Signature } from './datatypes';
import type { BackboneElement } from './extension';
import type { Resource as AnyResource } from './index';

/** Links related to this Bundle. */
export interface BundleLink extends BackboneElement {
  /** See http://www.iana.org/assignments/link-relations/link-relations.xhtml#link-relations-1. */
  relation: string;
  /** The id and the extensions of relation. */
  _relation?: Element;
  /** Reference details for the link. */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
}
/** Links related to this Bundle. */
export const BundleLink: FhirSchema<BundleLink> = backbone(
  'BundleLink',
  'Links related to this Bundle.',
  () => ({
    relation: one(
      string,
      'See http://www.iana.org/assignments/link-relations/link-relations.xhtml#link-relations-1.'
    ),
    url: one(uri, 'Reference details for the link.'),
  }),
  { required: ['relation', 'url'] }
);

/** Search related information. */
export interface BundleEntrySearch extends BackboneElement {
  /** Why this entry is in the result set - whether it's included as a match or because of an _include requirement, or to convey information or warning information about the search process. */
  mode?: 'match' | 'include' | 'outcome';
  /** The id and the extensions of mode. */
  _mode?: Element;
  /** Search ranking (between 0 and 1). */
  score?: number;
  /** The id and the extensions of score. */
  _score?: Element;
}
/** Search related information. */
export const BundleEntrySearch: FhirSchema<BundleEntrySearch> = backbone(
  'BundleEntrySearch',
  'Search related information.',
  () => ({
    mode: one(
      oneOf('match', 'include', 'outcome'),
      "Why this entry is in the result set - whether it's included as a match or because of an _include requirement, or to convey information or warning information about the search process."
    ),
    score: one(decimal, 'Search ranking (between 0 and 1).'),
  })
);

/** Additional execution information (transaction/batch/history). */
export interface BundleEntryRequest extends BackboneElement {
  /** In a transaction or batch, this is the HTTP action to be executed for this entry. */
  method: 'GET' | 'HEAD' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  /** The id and the extensions of method. */
  _method?: Element;
  /** URL for HTTP equivalent of this entry. */
  url: string;
  /** The id and the extensions of url. */
  _url?: Element;
  /** For managing cache currency. */
  ifNoneMatch?: string;
  /** The id and the extensions of ifNoneMatch. */
  _ifNoneMatch?: Element;
  /** For managing cache currency. */
  ifModifiedSince?: string;
  /** The id and the extensions of ifModifiedSince. */
  _ifModifiedSince?: Element;
  /** For managing update contention. */
  ifMatch?: string;
  /** The id and the extensions of ifMatch. */
  _ifMatch?: Element;
  /** For conditional creates. */
  ifNoneExist?: string;
  /** The id and the extensions of ifNoneExist. */
  _ifNoneExist?: Element;
}
/** Additional execution information (transaction/batch/history). */
export const BundleEntryRequest: FhirSchema<BundleEntryRequest> = backbone(
  'BundleEntryRequest',
  'Additional execution information (transaction/batch/history).',
  () => ({
    method: one(
      oneOf('GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'PATCH'),
      'In a transaction or batch, this is the HTTP action to be executed for this entry.'
    ),
    url: one(uri, 'URL for HTTP equivalent of this entry.'),
    ifNoneMatch: one(string, 'For managing cache currency.'),
    ifModifiedSince: one(instant, 'For managing cache currency.'),
    ifMatch: one(string, 'For managing update contention.'),
    ifNoneExist: one(string, 'For conditional creates.'),
  }),
  { required: ['method', 'url'] }
);

/** Results of execution (transaction/batch/history). */
export interface BundleEntryResponse extends BackboneElement {
  /** Status response code (text optional). */
  status: string;
  /** The id and the extensions of status. */
  _status?: Element;
  /** The location (if the operation returns a location). */
  location?: string;
  /** The id and the extensions of location. */
  _location?: Element;
  /** The Etag for the resource (if relevant). */
  etag?: string;
  /** The id and the extensions of etag. */
  _etag?: Element;
  /** Server's date time modified. */
  lastModified?: string;
  /** The id and the extensions of lastModified. */
  _lastModified?: Element;
  /** OperationOutcome with hints and warnings (for batch/transaction). */
  outcome?: AnyResource;
}
/** Results of execution (transaction/batch/history). */
export const BundleEntryResponse: FhirSchema<BundleEntryResponse> = backbone(
  'BundleEntryResponse',
  'Results of execution (transaction/batch/history).',
  () => ({
    status: one(string, 'Status response code (text optional).'),
    location: one(uri, 'The location (if the operation returns a location).'),
    etag: one(string, 'The Etag for the resource (if relevant).'),
    lastModified: one(instant, "Server's date time modified."),
    outcome: one(Resource, 'OperationOutcome with hints and warnings (for batch/transaction).'),
  }),
  { required: ['status'] }
);

/** Entry in the bundle - will have a resource or information. */
export interface BundleEntry extends BackboneElement {
  /** Links related to this entry. */
  link?: BundleLink[];
  /** URI for resource (Absolute URL server address or URI for UUID/OID). */
  fullUrl?: string;
  /** The id and the extensions of fullUrl. */
  _fullUrl?: Element;
  /** A resource in the bundle. */
  resource?: AnyResource;
  /** Search related information. */
  search?: BundleEntrySearch;
  /** Additional execution information (transaction/batch/history). */
  request?: BundleEntryRequest;
  /** Results of execution (transaction/batch/history). */
  response?: BundleEntryResponse;
}
/** Entry in the bundle - will have a resource or information. */
export const BundleEntry: FhirSchema<BundleEntry> = backbone(
  'BundleEntry',
  'Entry in the bundle - will have a resource or information.',
  () => ({
    link: many(BundleLink, 'Links related to this entry.'),
    fullUrl: one(uri, 'URI for resource (Absolute URL server address or URI for UUID/OID).'),
    resource: one(Resource, 'A resource in the bundle.'),
    search: one(BundleEntrySearch, 'Search related information.'),
    request: one(BundleEntryRequest, 'Additional execution information (transaction/batch/history).'),
    response: one(BundleEntryResponse, 'Results of execution (transaction/batch/history).'),
  })
);

/** A container for a collection of resources. */
export interface Bundle extends BaseResource {
  /** Which resource it is. */
  resourceType: 'Bundle';
  /** Persistent identifier for the bundle. */
  identifier?: Identifier;
  /** Indicates the purpose of this bundle - how it is intended to be used. */
  type:
    | 'document'
    | 'message'
    | 'transaction'
    | 'transaction-response'
    | 'batch'
    | 'batch-response'
    | 'history'
    | 'searchset'
    | 'collection';
  /** The id and the extensions of type. */
  _type?: Element;
  /** When the bundle was assembled. */
  timestamp?: string;
  /** The id and the extensions of timestamp. */
  _timestamp?: Element;
  /** If search, the total number of matches. */
  total?: number;
  /** The id and the extensions of total. */
  _total?: Element;
  /** Links related to this Bundle. */
  link?: BundleLink[];
  /** Entry in the bundle - will have a resource or information. */
  entry?: BundleEntry[];
  /** Digital Signature. */
  signature?: Signature;
}
/** A container for a collection of resources. */
export const Bundle: FhirSchema<Bundle> = baseResource(
  'Bundle',
  'A container for a collection of resources.',
  () => ({
    identifier: one(Identifier, 'Persistent identifier for the bundle.'),
    type: one(
      oneOf(
        'document',
        'message',
        'transaction',
        'transaction-response',
        'batch',
        'batch-response',
        'history',
        'searchset',
        'collection'
      ),
      'Indicates the purpose of this bundle - how it is intended to be used.'
    ),
    timestamp: one(instant, 'When the bundle was assembled.'),
    total: one(unsignedInt, 'If search, the total number of matches.'),
    link: many(BundleLink, 'Links related to this Bundle.'),
    entry: collection(BundleEntry, 'Entry in the bundle - will have a resource or information.'),
    signature: one(Signature, 'Digital Signature.'),
  }),
  { required: ['type'] }
);
