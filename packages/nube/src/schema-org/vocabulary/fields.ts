// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { some, text, thingOf, number, yesOrNo, date, dateTime, time, duration } from '../entity';
import type { Fields, OneOrMany, AnyThing } from '../entity';
import {
  ActionStatusType,
  AdultOrientedEnumeration,
  BoardingPolicyType,
  BookFormatType,
  CertificationStatusEnumeration,
  DayOfWeek,
  DeliveryMethod,
  DigitalDocumentPermissionType,
  EUEnergyEfficiencyEnumeration,
  EventAttendanceModeEnumeration,
  EventStatusType,
  GamePlayMode,
  GameServerStatus,
  HealthAspectEnumeration,
  IPTCDigitalSourceEnumeration,
  IncentiveQualifiedExpenseType,
  IncentiveStatus,
  IncentiveType,
  ItemAvailability,
  LegalForceStatus,
  LegalValueLevel,
  MapCategoryType,
  MediaManipulationRatingEnumeration,
  MedicalSpecialty,
  MerchantReturnEnumeration,
  MusicAlbumProductionType,
  MusicAlbumReleaseType,
  MusicReleaseFormatType,
  OfferItemCondition,
  OrderStatus,
  PaymentMethodType,
  PurchaseType,
  RefundTypeEnumeration,
  ReservationStatusType,
  RestrictedDiet,
  ReturnFeesEnumeration,
  ReturnLabelSourceEnumeration,
  ReturnMethodEnumeration,
  RsvpResponseType,
  SteeringPositionValue,
  TierBenefitEnumeration,
} from './enumerations';
import {
  LocationFeatureSpecification,
  PropertyValue,
  AggregateRating,
  CDCPMDRecord,
  CompoundPriceSpecification,
  GeoCircle,
  GeoShape,
  OpeningHoursSpecification,
  ContactPoint,
  PostalAddress,
  EmployerAggregateRating,
  DeliveryChargeSpecification,
  EndorsementRating,
  Observation,
  QuantitativeValue,
  EngineSpecification,
  UnitPriceSpecification,
  MonetaryAmount,
  InteractionCounter,
  MonetaryAmountDistribution,
  NutritionInformation,
  ShippingService,
  OfferShippingDetails,
  OrderItem,
  PaymentChargeSpecification,
  PriceSpecification,
  Rating,
  RepaymentSpecification,
  Schedule,
  TypeAndQuantityNode,
  WarrantyPromise,
  placeFields,
  thingFields,
} from './parts';
import type { PlaceFields, ThingFields } from './parts';

/** The fields of a 3 D model. */
export interface Model3DFields extends MediaObjectFields {
  /** [isResizable](https://schema.org/isResizable). */
  isResizable?: OneOrMany<boolean>;
}
/** The fields of a 3 D model. */
export const model3DFields = (): Fields => ({
  ...mediaObjectFields(),
  isResizable: some(yesOrNo),
});

/** The fields of an API reference. */
export interface APIReferenceFields extends TechArticleFields {
  /** [assemblyVersion](https://schema.org/assemblyVersion). */
  assemblyVersion?: OneOrMany<string>;
  /** [executableLibraryName](https://schema.org/executableLibraryName). */
  executableLibraryName?: OneOrMany<string>;
  /** [programmingModel](https://schema.org/programmingModel). */
  programmingModel?: OneOrMany<string>;
  /** [targetPlatform](https://schema.org/targetPlatform). */
  targetPlatform?: OneOrMany<string>;
}
/** The fields of an API reference. */
export const aPIReferenceFields = (): Fields => ({
  ...techArticleFields(),
  assemblyVersion: some(text),
  executableLibraryName: some(text),
  programmingModel: some(text),
  targetPlatform: some(text),
});

/** The fields of an accommodation. */
export interface AccommodationFields extends PlaceFields {
  /** [accommodationCategory](https://schema.org/accommodationCategory). */
  accommodationCategory?: OneOrMany<string>;
  /** [accommodationFloorPlan](https://schema.org/accommodationFloorPlan). */
  accommodationFloorPlan?: OneOrMany<AnyThing>;
  /** [amenityFeature](https://schema.org/amenityFeature). */
  amenityFeature?: OneOrMany<LocationFeatureSpecification>;
  /** [bed](https://schema.org/bed). */
  bed?: OneOrMany<string | AnyThing>;
  /** [floorLevel](https://schema.org/floorLevel). */
  floorLevel?: OneOrMany<string>;
  /** [floorSize](https://schema.org/floorSize). */
  floorSize?: OneOrMany<Observation | QuantitativeValue>;
  /** [leaseLength](https://schema.org/leaseLength). */
  leaseLength?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [numberOfBathroomsTotal](https://schema.org/numberOfBathroomsTotal). */
  numberOfBathroomsTotal?: OneOrMany<number>;
  /** [numberOfBedrooms](https://schema.org/numberOfBedrooms). */
  numberOfBedrooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [numberOfFullBathrooms](https://schema.org/numberOfFullBathrooms). */
  numberOfFullBathrooms?: OneOrMany<number>;
  /** [numberOfPartialBathrooms](https://schema.org/numberOfPartialBathrooms). */
  numberOfPartialBathrooms?: OneOrMany<number>;
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [occupancy](https://schema.org/occupancy). */
  occupancy?: OneOrMany<Observation | QuantitativeValue>;
  /** [permittedUsage](https://schema.org/permittedUsage). */
  permittedUsage?: OneOrMany<string>;
  /** [petsAllowed](https://schema.org/petsAllowed). */
  petsAllowed?: OneOrMany<boolean | string>;
  /** [tourBookingPage](https://schema.org/tourBookingPage). */
  tourBookingPage?: OneOrMany<string>;
  /** [yearBuilt](https://schema.org/yearBuilt). */
  yearBuilt?: OneOrMany<number>;
}
/** The fields of an accommodation. */
export const accommodationFields = (): Fields => ({
  ...placeFields(),
  accommodationCategory: some(text),
  accommodationFloorPlan: some(thingOf('FloorPlan')),
  amenityFeature: some(LocationFeatureSpecification),
  bed: some(text, thingOf('BedDetails', 'BedType')),
  floorLevel: some(text),
  floorSize: some(Observation, QuantitativeValue),
  leaseLength: some(duration, Observation, QuantitativeValue),
  numberOfBathroomsTotal: some(number),
  numberOfBedrooms: some(number, Observation, QuantitativeValue),
  numberOfFullBathrooms: some(number),
  numberOfPartialBathrooms: some(number),
  numberOfRooms: some(number, Observation, QuantitativeValue),
  occupancy: some(Observation, QuantitativeValue),
  permittedUsage: some(text),
  petsAllowed: some(yesOrNo, text),
  tourBookingPage: some(text),
  yearBuilt: some(number),
});

/** The fields of an action. */
export interface ActionFields extends ThingFields {
  /** [actionProcess](https://schema.org/actionProcess). */
  actionProcess?: OneOrMany<AnyThing>;
  /** [actionStatus](https://schema.org/actionStatus). */
  actionStatus?: OneOrMany<ActionStatusType>;
  /** [agent](https://schema.org/agent). */
  agent?: OneOrMany<AnyThing>;
  /** [endTime](https://schema.org/endTime). */
  endTime?: OneOrMany<string>;
  /** [error](https://schema.org/error). */
  error?: OneOrMany<AnyThing>;
  /** [instrument](https://schema.org/instrument). */
  instrument?: OneOrMany<AnyThing>;
  /** [location](https://schema.org/location). */
  location?: OneOrMany<string | PostalAddress | AnyThing>;
  /** [object](https://schema.org/object). */
  object?: OneOrMany<AnyThing>;
  /** [participant](https://schema.org/participant). */
  participant?: OneOrMany<AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [result](https://schema.org/result). */
  result?: OneOrMany<AnyThing>;
  /** [startTime](https://schema.org/startTime). */
  startTime?: OneOrMany<string>;
  /** [target](https://schema.org/target). */
  target?: OneOrMany<string | AnyThing>;
}
/** The fields of an action. */
export const actionFields = (): Fields => ({
  ...thingFields(),
  actionProcess: some(thingOf('HowTo')),
  actionStatus: some(ActionStatusType),
  agent: some(thingOf('Organization', 'Person')),
  endTime: some(dateTime, time),
  error: some(thingOf('Thing')),
  instrument: some(thingOf('Thing')),
  location: some(text, PostalAddress, thingOf('Place', 'VirtualLocation')),
  object: some(thingOf('Thing')),
  participant: some(thingOf('Organization', 'Person')),
  provider: some(thingOf('Organization', 'Person')),
  result: some(thingOf('Thing')),
  startTime: some(dateTime, time),
  target: some(text, thingOf('EntryPoint')),
});

/** The fields of an action access specification. */
export interface ActionAccessSpecificationFields extends ThingFields {
  /** [availabilityEnds](https://schema.org/availabilityEnds). */
  availabilityEnds?: OneOrMany<string>;
  /** [availabilityStarts](https://schema.org/availabilityStarts). */
  availabilityStarts?: OneOrMany<string>;
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [eligibleRegion](https://schema.org/eligibleRegion). */
  eligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [expectsAcceptanceOf](https://schema.org/expectsAcceptanceOf). */
  expectsAcceptanceOf?: OneOrMany<AnyThing>;
  /** [ineligibleRegion](https://schema.org/ineligibleRegion). */
  ineligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [requiresSubscription](https://schema.org/requiresSubscription). */
  requiresSubscription?: OneOrMany<boolean | AnyThing>;
}
/** The fields of an action access specification. */
export const actionAccessSpecificationFields = (): Fields => ({
  ...thingFields(),
  availabilityEnds: some(date, dateTime, time),
  availabilityStarts: some(date, dateTime, time),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  eligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  expectsAcceptanceOf: some(thingOf('Offer')),
  ineligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  requiresSubscription: some(yesOrNo, thingOf('MediaSubscription')),
});

/** The fields of an aggregate offer. */
export interface AggregateOfferFields extends OfferFields {
  /** [highPrice](https://schema.org/highPrice). */
  highPrice?: OneOrMany<number | string>;
  /** [lowPrice](https://schema.org/lowPrice). */
  lowPrice?: OneOrMany<number | string>;
  /** [offerCount](https://schema.org/offerCount). */
  offerCount?: OneOrMany<number>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
}
/** The fields of an aggregate offer. */
export const aggregateOfferFields = (): Fields => ({
  ...offerFields(),
  highPrice: some(number, text),
  lowPrice: some(number, text),
  offerCount: some(number),
  offers: some(thingOf('Demand', 'Offer')),
});

/** The fields of an airline. */
export interface AirlineFields extends OrganizationFields {
  /** [boardingPolicy](https://schema.org/boardingPolicy). */
  boardingPolicy?: OneOrMany<BoardingPolicyType>;
  /** [iataCode](https://schema.org/iataCode). */
  iataCode?: OneOrMany<string>;
}
/** The fields of an airline. */
export const airlineFields = (): Fields => ({
  ...organizationFields(),
  boardingPolicy: some(BoardingPolicyType),
  iataCode: some(text),
});

/** The fields of an airport. */
export interface AirportFields extends CivicStructureFields {
  /** [iataCode](https://schema.org/iataCode). */
  iataCode?: OneOrMany<string>;
  /** [icaoCode](https://schema.org/icaoCode). */
  icaoCode?: OneOrMany<string>;
}
/** The fields of an airport. */
export const airportFields = (): Fields => ({
  ...civicStructureFields(),
  iataCode: some(text),
  icaoCode: some(text),
});

/** The fields of an alignment object. */
export interface AlignmentObjectFields extends ThingFields {
  /** [alignmentType](https://schema.org/alignmentType). */
  alignmentType?: OneOrMany<string>;
  /** [educationalFramework](https://schema.org/educationalFramework). */
  educationalFramework?: OneOrMany<string>;
  /** [targetDescription](https://schema.org/targetDescription). */
  targetDescription?: OneOrMany<string>;
  /** [targetName](https://schema.org/targetName). */
  targetName?: OneOrMany<string>;
  /** [targetUrl](https://schema.org/targetUrl). */
  targetUrl?: OneOrMany<string>;
}
/** The fields of an alignment object. */
export const alignmentObjectFields = (): Fields => ({
  ...thingFields(),
  alignmentType: some(text),
  educationalFramework: some(text),
  targetDescription: some(text),
  targetName: some(text),
  targetUrl: some(text),
});

/** The fields of an answer. */
export interface AnswerFields extends CommentFields {
  /** [answerExplanation](https://schema.org/answerExplanation). */
  answerExplanation?: OneOrMany<AnyThing>;
  /** [parentItem](https://schema.org/parentItem). */
  parentItem?: OneOrMany<AnyThing>;
}
/** The fields of an answer. */
export const answerFields = (): Fields => ({
  ...commentFields(),
  answerExplanation: some(thingOf('Comment', 'WebContent')),
  parentItem: some(thingOf('Comment', 'CreativeWork')),
});

/** The fields of an apartment. */
export interface ApartmentFields extends AccommodationFields {
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [occupancy](https://schema.org/occupancy). */
  occupancy?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of an apartment. */
export const apartmentFields = (): Fields => ({
  ...accommodationFields(),
  numberOfRooms: some(number, Observation, QuantitativeValue),
  occupancy: some(Observation, QuantitativeValue),
});

/** The fields of an apartment complex. */
export interface ApartmentComplexFields extends ResidenceFields {
  /** [numberOfAccommodationUnits](https://schema.org/numberOfAccommodationUnits). */
  numberOfAccommodationUnits?: OneOrMany<Observation | QuantitativeValue>;
  /** [numberOfAvailableAccommodationUnits](https://schema.org/numberOfAvailableAccommodationUnits). */
  numberOfAvailableAccommodationUnits?: OneOrMany<Observation | QuantitativeValue>;
  /** [numberOfBedrooms](https://schema.org/numberOfBedrooms). */
  numberOfBedrooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [petsAllowed](https://schema.org/petsAllowed). */
  petsAllowed?: OneOrMany<boolean | string>;
  /** [tourBookingPage](https://schema.org/tourBookingPage). */
  tourBookingPage?: OneOrMany<string>;
}
/** The fields of an apartment complex. */
export const apartmentComplexFields = (): Fields => ({
  ...residenceFields(),
  numberOfAccommodationUnits: some(Observation, QuantitativeValue),
  numberOfAvailableAccommodationUnits: some(Observation, QuantitativeValue),
  numberOfBedrooms: some(number, Observation, QuantitativeValue),
  petsAllowed: some(yesOrNo, text),
  tourBookingPage: some(text),
});

/** The fields of an archive component. */
export interface ArchiveComponentFields extends CreativeWorkFields {
  /** [holdingArchive](https://schema.org/holdingArchive). */
  holdingArchive?: OneOrMany<AnyThing>;
  /** [itemLocation](https://schema.org/itemLocation). */
  itemLocation?: OneOrMany<string | PostalAddress | AnyThing>;
}
/** The fields of an archive component. */
export const archiveComponentFields = (): Fields => ({
  ...creativeWorkFields(),
  holdingArchive: some(thingOf('ArchiveOrganization')),
  itemLocation: some(text, PostalAddress, thingOf('Place')),
});

/** The fields of an archive organization. */
export interface ArchiveOrganizationFields extends LocalBusinessFields {
  /** [archiveHeld](https://schema.org/archiveHeld). */
  archiveHeld?: OneOrMany<AnyThing>;
}
/** The fields of an archive organization. */
export const archiveOrganizationFields = (): Fields => ({
  ...localBusinessFields(),
  archiveHeld: some(thingOf('ArchiveComponent')),
});

/** The fields of an article. */
export interface ArticleFields extends CreativeWorkFields {
  /** [articleBody](https://schema.org/articleBody). */
  articleBody?: OneOrMany<string>;
  /** [articleSection](https://schema.org/articleSection). */
  articleSection?: OneOrMany<string>;
  /** [backstory](https://schema.org/backstory). */
  backstory?: OneOrMany<string | AnyThing>;
  /** [pageEnd](https://schema.org/pageEnd). */
  pageEnd?: OneOrMany<number | string>;
  /** [pageStart](https://schema.org/pageStart). */
  pageStart?: OneOrMany<number | string>;
  /** [pagination](https://schema.org/pagination). */
  pagination?: OneOrMany<string>;
  /** [speakable](https://schema.org/speakable). */
  speakable?: OneOrMany<string | AnyThing>;
  /** [wordCount](https://schema.org/wordCount). */
  wordCount?: OneOrMany<number>;
}
/** The fields of an article. */
export const articleFields = (): Fields => ({
  ...creativeWorkFields(),
  articleBody: some(text),
  articleSection: some(text),
  backstory: some(text, thingOf('CreativeWork')),
  pageEnd: some(number, text),
  pageStart: some(number, text),
  pagination: some(text),
  speakable: some(text, thingOf('SpeakableSpecification')),
  wordCount: some(number),
});

/** The fields of an ask action. */
export interface AskActionFields extends CommunicateActionFields {
  /** [question](https://schema.org/question). */
  question?: OneOrMany<AnyThing>;
}
/** The fields of an ask action. */
export const askActionFields = (): Fields => ({
  ...communicateActionFields(),
  question: some(thingOf('Question')),
});

/** The fields of an audience. */
export interface AudienceFields extends ThingFields {
  /** [audienceType](https://schema.org/audienceType). */
  audienceType?: OneOrMany<string>;
  /** [geographicArea](https://schema.org/geographicArea). */
  geographicArea?: OneOrMany<AnyThing>;
}
/** The fields of an audience. */
export const audienceFields = (): Fields => ({
  ...thingFields(),
  audienceType: some(text),
  geographicArea: some(thingOf('AdministrativeArea')),
});

/** The fields of an audio object. */
export interface AudioObjectFields extends MediaObjectFields {
  /** [caption](https://schema.org/caption). */
  caption?: OneOrMany<string | AnyThing>;
  /** [embeddedTextCaption](https://schema.org/embeddedTextCaption). */
  embeddedTextCaption?: OneOrMany<string>;
  /** [transcript](https://schema.org/transcript). */
  transcript?: OneOrMany<string>;
}
/** The fields of an audio object. */
export const audioObjectFields = (): Fields => ({
  ...mediaObjectFields(),
  caption: some(text, thingOf('MediaObject')),
  embeddedTextCaption: some(text),
  transcript: some(text),
});

/** The fields of an audiobook. */
export interface AudiobookFields extends AudioObjectFields, BookFields {
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [readBy](https://schema.org/readBy). */
  readBy?: OneOrMany<AnyThing>;
}
/** The fields of an audiobook. */
export const audiobookFields = (): Fields => ({
  ...audioObjectFields(),
  ...bookFields(),
  duration: some(duration, Observation, QuantitativeValue),
  readBy: some(thingOf('Person')),
});

/** The fields of an authorize action. */
export interface AuthorizeActionFields extends ActionFields {
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of an authorize action. */
export const authorizeActionFields = (): Fields => ({
  ...actionFields(),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a bank account. */
export interface BankAccountFields extends FinancialProductFields {
  /** [accountMinimumInflow](https://schema.org/accountMinimumInflow). */
  accountMinimumInflow?: OneOrMany<MonetaryAmount>;
  /** [accountOverdraftLimit](https://schema.org/accountOverdraftLimit). */
  accountOverdraftLimit?: OneOrMany<MonetaryAmount>;
  /** [bankAccountType](https://schema.org/bankAccountType). */
  bankAccountType?: OneOrMany<string>;
}
/** The fields of a bank account. */
export const bankAccountFields = (): Fields => ({
  ...financialProductFields(),
  accountMinimumInflow: some(MonetaryAmount),
  accountOverdraftLimit: some(MonetaryAmount),
  bankAccountType: some(text),
});

/** The fields of a bed details. */
export interface BedDetailsFields extends ThingFields {
  /** [numberOfBeds](https://schema.org/numberOfBeds). */
  numberOfBeds?: OneOrMany<number>;
  /** [typeOfBed](https://schema.org/typeOfBed). */
  typeOfBed?: OneOrMany<string | AnyThing>;
}
/** The fields of a bed details. */
export const bedDetailsFields = (): Fields => ({
  ...thingFields(),
  numberOfBeds: some(number),
  typeOfBed: some(text, thingOf('BedType')),
});

/** The fields of a bio chem entity. */
export interface BioChemEntityFields extends ThingFields {
  /** [associatedDisease](https://schema.org/associatedDisease). */
  associatedDisease?: OneOrMany<string | LocationFeatureSpecification | PropertyValue | AnyThing>;
  /** [bioChemInteraction](https://schema.org/bioChemInteraction). */
  bioChemInteraction?: OneOrMany<AnyThing>;
  /** [bioChemSimilarity](https://schema.org/bioChemSimilarity). */
  bioChemSimilarity?: OneOrMany<AnyThing>;
  /** [biologicalRole](https://schema.org/biologicalRole). */
  biologicalRole?: OneOrMany<AnyThing>;
  /** [funding](https://schema.org/funding). */
  funding?: OneOrMany<AnyThing>;
  /** [hasBioChemEntityPart](https://schema.org/hasBioChemEntityPart). */
  hasBioChemEntityPart?: OneOrMany<AnyThing>;
  /** [hasMolecularFunction](https://schema.org/hasMolecularFunction). */
  hasMolecularFunction?: OneOrMany<string | LocationFeatureSpecification | PropertyValue | AnyThing>;
  /** [hasRepresentation](https://schema.org/hasRepresentation). */
  hasRepresentation?: OneOrMany<string | LocationFeatureSpecification | PropertyValue>;
  /** [isEncodedByBioChemEntity](https://schema.org/isEncodedByBioChemEntity). */
  isEncodedByBioChemEntity?: OneOrMany<AnyThing>;
  /** [isInvolvedInBiologicalProcess](https://schema.org/isInvolvedInBiologicalProcess). */
  isInvolvedInBiologicalProcess?: OneOrMany<string | LocationFeatureSpecification | PropertyValue | AnyThing>;
  /** [isLocatedInSubcellularLocation](https://schema.org/isLocatedInSubcellularLocation). */
  isLocatedInSubcellularLocation?: OneOrMany<
    string | LocationFeatureSpecification | PropertyValue | AnyThing
  >;
  /** [isPartOfBioChemEntity](https://schema.org/isPartOfBioChemEntity). */
  isPartOfBioChemEntity?: OneOrMany<AnyThing>;
  /** [taxonomicRange](https://schema.org/taxonomicRange). */
  taxonomicRange?: OneOrMany<string | AnyThing>;
}
/** The fields of a bio chem entity. */
export const bioChemEntityFields = (): Fields => ({
  ...thingFields(),
  associatedDisease: some(text, LocationFeatureSpecification, PropertyValue, thingOf('MedicalCondition')),
  bioChemInteraction: some(thingOf('BioChemEntity')),
  bioChemSimilarity: some(thingOf('BioChemEntity')),
  biologicalRole: some(thingOf('DefinedTerm')),
  funding: some(thingOf('Grant')),
  hasBioChemEntityPart: some(thingOf('BioChemEntity')),
  hasMolecularFunction: some(text, LocationFeatureSpecification, PropertyValue, thingOf('DefinedTerm')),
  hasRepresentation: some(text, LocationFeatureSpecification, PropertyValue),
  isEncodedByBioChemEntity: some(thingOf('Gene')),
  isInvolvedInBiologicalProcess: some(
    text,
    LocationFeatureSpecification,
    PropertyValue,
    thingOf('DefinedTerm')
  ),
  isLocatedInSubcellularLocation: some(
    text,
    LocationFeatureSpecification,
    PropertyValue,
    thingOf('DefinedTerm')
  ),
  isPartOfBioChemEntity: some(thingOf('BioChemEntity')),
  taxonomicRange: some(text, thingOf('DefinedTerm', 'Taxon')),
});

/** The fields of a blog. */
export interface BlogFields extends CreativeWorkFields {
  /** [blogPost](https://schema.org/blogPost). */
  blogPost?: OneOrMany<AnyThing>;
  /** [issn](https://schema.org/issn). */
  issn?: OneOrMany<string>;
}
/** The fields of a blog. */
export const blogFields = (): Fields => ({
  ...creativeWorkFields(),
  blogPost: some(thingOf('BlogPosting')),
  issn: some(text),
});

/** The fields of a boat trip. */
export interface BoatTripFields extends TripFields {
  /** [arrivalBoatTerminal](https://schema.org/arrivalBoatTerminal). */
  arrivalBoatTerminal?: OneOrMany<AnyThing>;
  /** [departureBoatTerminal](https://schema.org/departureBoatTerminal). */
  departureBoatTerminal?: OneOrMany<AnyThing>;
}
/** The fields of a boat trip. */
export const boatTripFields = (): Fields => ({
  ...tripFields(),
  arrivalBoatTerminal: some(thingOf('BoatTerminal')),
  departureBoatTerminal: some(thingOf('BoatTerminal')),
});

/** The fields of a book. */
export interface BookFields extends CreativeWorkFields {
  /** [abridged](https://schema.org/abridged). */
  abridged?: OneOrMany<boolean>;
  /** [bookEdition](https://schema.org/bookEdition). */
  bookEdition?: OneOrMany<string>;
  /** [bookFormat](https://schema.org/bookFormat). */
  bookFormat?: OneOrMany<BookFormatType>;
  /** [illustrator](https://schema.org/illustrator). */
  illustrator?: OneOrMany<AnyThing>;
  /** [isbn](https://schema.org/isbn). */
  isbn?: OneOrMany<string>;
  /** [numberOfPages](https://schema.org/numberOfPages). */
  numberOfPages?: OneOrMany<number>;
}
/** The fields of a book. */
export const bookFields = (): Fields => ({
  ...creativeWorkFields(),
  abridged: some(yesOrNo),
  bookEdition: some(text),
  bookFormat: some(BookFormatType),
  illustrator: some(thingOf('Person')),
  isbn: some(text),
  numberOfPages: some(number),
});

/** The fields of a borrow action. */
export interface BorrowActionFields extends TransferActionFields {
  /** [lender](https://schema.org/lender). */
  lender?: OneOrMany<AnyThing>;
}
/** The fields of a borrow action. */
export const borrowActionFields = (): Fields => ({
  ...transferActionFields(),
  lender: some(thingOf('Organization', 'Person')),
});

/** The fields of a brand. */
export interface BrandFields extends ThingFields {
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [logo](https://schema.org/logo). */
  logo?: OneOrMany<string | AnyThing>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [slogan](https://schema.org/slogan). */
  slogan?: OneOrMany<string>;
}
/** The fields of a brand. */
export const brandFields = (): Fields => ({
  ...thingFields(),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  logo: some(text, thingOf('ImageObject')),
  review: some(thingOf('Review')),
  slogan: some(text),
});

/** The fields of a broadcast channel. */
export interface BroadcastChannelFields extends ThingFields {
  /** [broadcastChannelId](https://schema.org/broadcastChannelId). */
  broadcastChannelId?: OneOrMany<string>;
  /** [broadcastFrequency](https://schema.org/broadcastFrequency). */
  broadcastFrequency?: OneOrMany<string | AnyThing>;
  /** [broadcastServiceTier](https://schema.org/broadcastServiceTier). */
  broadcastServiceTier?: OneOrMany<string>;
  /** [genre](https://schema.org/genre). */
  genre?: OneOrMany<string | AnyThing>;
  /** [inBroadcastLineup](https://schema.org/inBroadcastLineup). */
  inBroadcastLineup?: OneOrMany<AnyThing>;
  /** [providesBroadcastService](https://schema.org/providesBroadcastService). */
  providesBroadcastService?: OneOrMany<AnyThing>;
}
/** The fields of a broadcast channel. */
export const broadcastChannelFields = (): Fields => ({
  ...thingFields(),
  broadcastChannelId: some(text),
  broadcastFrequency: some(text, thingOf('BroadcastFrequencySpecification')),
  broadcastServiceTier: some(text),
  genre: some(text, thingOf('DefinedTerm')),
  inBroadcastLineup: some(thingOf('CableOrSatelliteService')),
  providesBroadcastService: some(thingOf('BroadcastService')),
});

/** The fields of a broadcast event. */
export interface BroadcastEventFields extends PublicationEventFields {
  /** [broadcastOfEvent](https://schema.org/broadcastOfEvent). */
  broadcastOfEvent?: OneOrMany<AnyThing>;
  /** [isLiveBroadcast](https://schema.org/isLiveBroadcast). */
  isLiveBroadcast?: OneOrMany<boolean>;
  /** [subtitleLanguage](https://schema.org/subtitleLanguage). */
  subtitleLanguage?: OneOrMany<string | AnyThing>;
  /** [videoFormat](https://schema.org/videoFormat). */
  videoFormat?: OneOrMany<string>;
}
/** The fields of a broadcast event. */
export const broadcastEventFields = (): Fields => ({
  ...publicationEventFields(),
  broadcastOfEvent: some(thingOf('Event')),
  isLiveBroadcast: some(yesOrNo),
  subtitleLanguage: some(text, thingOf('Language')),
  videoFormat: some(text),
});

/** The fields of a broadcast frequency specification. */
export interface BroadcastFrequencySpecificationFields extends ThingFields {
  /** [broadcastFrequencyValue](https://schema.org/broadcastFrequencyValue). */
  broadcastFrequencyValue?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [broadcastSignalModulation](https://schema.org/broadcastSignalModulation). */
  broadcastSignalModulation?: OneOrMany<string | AnyThing>;
  /** [broadcastSubChannel](https://schema.org/broadcastSubChannel). */
  broadcastSubChannel?: OneOrMany<string>;
}
/** The fields of a broadcast frequency specification. */
export const broadcastFrequencySpecificationFields = (): Fields => ({
  ...thingFields(),
  broadcastFrequencyValue: some(number, Observation, QuantitativeValue),
  broadcastSignalModulation: some(text, thingOf('QualitativeValue')),
  broadcastSubChannel: some(text),
});

/** The fields of a broadcast service. */
export interface BroadcastServiceFields extends ServiceFields {
  /** [broadcastAffiliateOf](https://schema.org/broadcastAffiliateOf). */
  broadcastAffiliateOf?: OneOrMany<AnyThing>;
  /** [broadcastDisplayName](https://schema.org/broadcastDisplayName). */
  broadcastDisplayName?: OneOrMany<string>;
  /** [broadcastFrequency](https://schema.org/broadcastFrequency). */
  broadcastFrequency?: OneOrMany<string | AnyThing>;
  /** [broadcastTimezone](https://schema.org/broadcastTimezone). */
  broadcastTimezone?: OneOrMany<string>;
  /** [broadcaster](https://schema.org/broadcaster). */
  broadcaster?: OneOrMany<AnyThing>;
  /** [callSign](https://schema.org/callSign). */
  callSign?: OneOrMany<string>;
  /** [hasBroadcastChannel](https://schema.org/hasBroadcastChannel). */
  hasBroadcastChannel?: OneOrMany<AnyThing>;
  /** [inLanguage](https://schema.org/inLanguage). */
  inLanguage?: OneOrMany<string | AnyThing>;
  /** [parentService](https://schema.org/parentService). */
  parentService?: OneOrMany<AnyThing>;
  /** [videoFormat](https://schema.org/videoFormat). */
  videoFormat?: OneOrMany<string>;
}
/** The fields of a broadcast service. */
export const broadcastServiceFields = (): Fields => ({
  ...serviceFields(),
  broadcastAffiliateOf: some(thingOf('Organization')),
  broadcastDisplayName: some(text),
  broadcastFrequency: some(text, thingOf('BroadcastFrequencySpecification')),
  broadcastTimezone: some(text),
  broadcaster: some(thingOf('Organization')),
  callSign: some(text),
  hasBroadcastChannel: some(thingOf('BroadcastChannel')),
  inLanguage: some(text, thingOf('Language')),
  parentService: some(thingOf('BroadcastService')),
  videoFormat: some(text),
});

/** The fields of a bus or coach. */
export interface BusOrCoachFields extends VehicleFields {
  /** [acrissCode](https://schema.org/acrissCode). */
  acrissCode?: OneOrMany<string>;
  /** [roofLoad](https://schema.org/roofLoad). */
  roofLoad?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a bus or coach. */
export const busOrCoachFields = (): Fields => ({
  ...vehicleFields(),
  acrissCode: some(text),
  roofLoad: some(Observation, QuantitativeValue),
});

/** The fields of a bus trip. */
export interface BusTripFields extends TripFields {
  /** [arrivalBusStop](https://schema.org/arrivalBusStop). */
  arrivalBusStop?: OneOrMany<AnyThing>;
  /** [busName](https://schema.org/busName). */
  busName?: OneOrMany<string>;
  /** [busNumber](https://schema.org/busNumber). */
  busNumber?: OneOrMany<string>;
  /** [departureBusStop](https://schema.org/departureBusStop). */
  departureBusStop?: OneOrMany<AnyThing>;
}
/** The fields of a bus trip. */
export const busTripFields = (): Fields => ({
  ...tripFields(),
  arrivalBusStop: some(thingOf('BusStation', 'BusStop')),
  busName: some(text),
  busNumber: some(text),
  departureBusStop: some(thingOf('BusStation', 'BusStop')),
});

/** The fields of a business audience. */
export interface BusinessAudienceFields extends AudienceFields {
  /** [numberOfEmployees](https://schema.org/numberOfEmployees). */
  numberOfEmployees?: OneOrMany<Observation | QuantitativeValue>;
  /** [yearlyRevenue](https://schema.org/yearlyRevenue). */
  yearlyRevenue?: OneOrMany<Observation | QuantitativeValue>;
  /** [yearsInOperation](https://schema.org/yearsInOperation). */
  yearsInOperation?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a business audience. */
export const businessAudienceFields = (): Fields => ({
  ...audienceFields(),
  numberOfEmployees: some(Observation, QuantitativeValue),
  yearlyRevenue: some(Observation, QuantitativeValue),
  yearsInOperation: some(Observation, QuantitativeValue),
});

/** The fields of a buy action. */
export interface BuyActionFields extends TradeActionFields {
  /** [seller](https://schema.org/seller). */
  seller?: OneOrMany<AnyThing>;
}
/** The fields of a buy action. */
export const buyActionFields = (): Fields => ({
  ...tradeActionFields(),
  seller: some(thingOf('Organization', 'Person')),
});

/** The fields of a car. */
export interface CarFields extends VehicleFields {
  /** [acrissCode](https://schema.org/acrissCode). */
  acrissCode?: OneOrMany<string>;
  /** [roofLoad](https://schema.org/roofLoad). */
  roofLoad?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a car. */
export const carFields = (): Fields => ({
  ...vehicleFields(),
  acrissCode: some(text),
  roofLoad: some(Observation, QuantitativeValue),
});

/** The fields of a category code. */
export interface CategoryCodeFields extends DefinedTermFields {
  /** [codeValue](https://schema.org/codeValue). */
  codeValue?: OneOrMany<string>;
  /** [inCodeSet](https://schema.org/inCodeSet). */
  inCodeSet?: OneOrMany<string | AnyThing>;
}
/** The fields of a category code. */
export const categoryCodeFields = (): Fields => ({
  ...definedTermFields(),
  codeValue: some(text),
  inCodeSet: some(text, thingOf('CategoryCodeSet')),
});

/** The fields of a category code set. */
export interface CategoryCodeSetFields extends DefinedTermSetFields {
  /** [hasCategoryCode](https://schema.org/hasCategoryCode). */
  hasCategoryCode?: OneOrMany<AnyThing>;
}
/** The fields of a category code set. */
export const categoryCodeSetFields = (): Fields => ({
  ...definedTermSetFields(),
  hasCategoryCode: some(thingOf('CategoryCode')),
});

/** The fields of a certification. */
export interface CertificationFields extends CreativeWorkFields {
  /** [about](https://schema.org/about). */
  about?: OneOrMany<AnyThing>;
  /** [auditDate](https://schema.org/auditDate). */
  auditDate?: OneOrMany<string>;
  /** [certificationIdentification](https://schema.org/certificationIdentification). */
  certificationIdentification?: OneOrMany<string | AnyThing>;
  /** [certificationRating](https://schema.org/certificationRating). */
  certificationRating?: OneOrMany<AggregateRating | EmployerAggregateRating | EndorsementRating | Rating>;
  /** [certificationStatus](https://schema.org/certificationStatus). */
  certificationStatus?: OneOrMany<CertificationStatusEnumeration>;
  /** [datePublished](https://schema.org/datePublished). */
  datePublished?: OneOrMany<string>;
  /** [expires](https://schema.org/expires). */
  expires?: OneOrMany<string>;
  /** [hasMeasurement](https://schema.org/hasMeasurement). */
  hasMeasurement?: OneOrMany<Observation | QuantitativeValue>;
  /** [issuedBy](https://schema.org/issuedBy). */
  issuedBy?: OneOrMany<AnyThing>;
  /** [logo](https://schema.org/logo). */
  logo?: OneOrMany<string | AnyThing>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validIn](https://schema.org/validIn). */
  validIn?: OneOrMany<AnyThing>;
}
/** The fields of a certification. */
export const certificationFields = (): Fields => ({
  ...creativeWorkFields(),
  about: some(thingOf('Thing')),
  auditDate: some(date, dateTime),
  certificationIdentification: some(text, thingOf('DefinedTerm')),
  certificationRating: some(AggregateRating, EmployerAggregateRating, EndorsementRating, Rating),
  certificationStatus: some(CertificationStatusEnumeration),
  datePublished: some(date, dateTime),
  expires: some(date, dateTime),
  hasMeasurement: some(Observation, QuantitativeValue),
  issuedBy: some(thingOf('Organization')),
  logo: some(text, thingOf('ImageObject')),
  validFrom: some(date, dateTime),
  validIn: some(thingOf('AdministrativeArea')),
});

/** The fields of a chapter. */
export interface ChapterFields extends CreativeWorkFields {
  /** [pageEnd](https://schema.org/pageEnd). */
  pageEnd?: OneOrMany<number | string>;
  /** [pageStart](https://schema.org/pageStart). */
  pageStart?: OneOrMany<number | string>;
  /** [pagination](https://schema.org/pagination). */
  pagination?: OneOrMany<string>;
}
/** The fields of a chapter. */
export const chapterFields = (): Fields => ({
  ...creativeWorkFields(),
  pageEnd: some(number, text),
  pageStart: some(number, text),
  pagination: some(text),
});

/** The fields of a chemical substance. */
export interface ChemicalSubstanceFields extends BioChemEntityFields {
  /** [chemicalComposition](https://schema.org/chemicalComposition). */
  chemicalComposition?: OneOrMany<string>;
  /** [chemicalRole](https://schema.org/chemicalRole). */
  chemicalRole?: OneOrMany<AnyThing>;
  /** [potentialUse](https://schema.org/potentialUse). */
  potentialUse?: OneOrMany<AnyThing>;
}
/** The fields of a chemical substance. */
export const chemicalSubstanceFields = (): Fields => ({
  ...bioChemEntityFields(),
  chemicalComposition: some(text),
  chemicalRole: some(thingOf('DefinedTerm')),
  potentialUse: some(thingOf('DefinedTerm')),
});

/** The fields of a choose action. */
export interface ChooseActionFields extends ActionFields {
  /** [actionOption](https://schema.org/actionOption). */
  actionOption?: OneOrMany<string | AnyThing>;
}
/** The fields of a choose action. */
export const chooseActionFields = (): Fields => ({
  ...actionFields(),
  actionOption: some(text, thingOf('Thing')),
});

/** The fields of a civic structure. */
export interface CivicStructureFields extends PlaceFields {
  /** [openingHours](https://schema.org/openingHours). */
  openingHours?: OneOrMany<string>;
}
/** The fields of a civic structure. */
export const civicStructureFields = (): Fields => ({
  ...placeFields(),
  openingHours: some(text),
});

/** The fields of a claim. */
export interface ClaimFields extends CreativeWorkFields {
  /** [appearance](https://schema.org/appearance). */
  appearance?: OneOrMany<AnyThing>;
  /** [claimInterpreter](https://schema.org/claimInterpreter). */
  claimInterpreter?: OneOrMany<AnyThing>;
  /** [firstAppearance](https://schema.org/firstAppearance). */
  firstAppearance?: OneOrMany<AnyThing>;
}
/** The fields of a claim. */
export const claimFields = (): Fields => ({
  ...creativeWorkFields(),
  appearance: some(thingOf('CreativeWork')),
  claimInterpreter: some(thingOf('Organization', 'Person')),
  firstAppearance: some(thingOf('CreativeWork')),
});

/** The fields of a claim review. */
export interface ClaimReviewFields extends ReviewFields {
  /** [claimReviewed](https://schema.org/claimReviewed). */
  claimReviewed?: OneOrMany<string>;
}
/** The fields of a claim review. */
export const claimReviewFields = (): Fields => ({
  ...reviewFields(),
  claimReviewed: some(text),
});

/** The fields of a clip. */
export interface ClipFields extends CreativeWorkFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [clipNumber](https://schema.org/clipNumber). */
  clipNumber?: OneOrMany<number | string>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [endOffset](https://schema.org/endOffset). */
  endOffset?: OneOrMany<number | AnyThing>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [partOfEpisode](https://schema.org/partOfEpisode). */
  partOfEpisode?: OneOrMany<AnyThing>;
  /** [partOfSeason](https://schema.org/partOfSeason). */
  partOfSeason?: OneOrMany<AnyThing>;
  /** [partOfSeries](https://schema.org/partOfSeries). */
  partOfSeries?: OneOrMany<AnyThing>;
  /** [startOffset](https://schema.org/startOffset). */
  startOffset?: OneOrMany<number | AnyThing>;
}
/** The fields of a clip. */
export const clipFields = (): Fields => ({
  ...creativeWorkFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  clipNumber: some(number, text),
  director: some(thingOf('Person')),
  endOffset: some(number, thingOf('HyperTocEntry')),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  partOfEpisode: some(thingOf('Episode')),
  partOfSeason: some(thingOf('CreativeWorkSeason')),
  partOfSeries: some(thingOf('CreativeWorkSeries')),
  startOffset: some(number, thingOf('HyperTocEntry')),
});

/** The fields of a collection. */
export interface CollectionFields extends CreativeWorkFields {
  /** [collectionSize](https://schema.org/collectionSize). */
  collectionSize?: OneOrMany<number>;
}
/** The fields of a collection. */
export const collectionFields = (): Fields => ({
  ...creativeWorkFields(),
  collectionSize: some(number),
});

/** The fields of a comic issue. */
export interface ComicIssueFields extends PublicationIssueFields {
  /** [artist](https://schema.org/artist). */
  artist?: OneOrMany<AnyThing>;
  /** [colorist](https://schema.org/colorist). */
  colorist?: OneOrMany<AnyThing>;
  /** [inker](https://schema.org/inker). */
  inker?: OneOrMany<AnyThing>;
  /** [letterer](https://schema.org/letterer). */
  letterer?: OneOrMany<AnyThing>;
  /** [penciler](https://schema.org/penciler). */
  penciler?: OneOrMany<AnyThing>;
  /** [variantCover](https://schema.org/variantCover). */
  variantCover?: OneOrMany<string>;
}
/** The fields of a comic issue. */
export const comicIssueFields = (): Fields => ({
  ...publicationIssueFields(),
  artist: some(thingOf('Person')),
  colorist: some(thingOf('Person')),
  inker: some(thingOf('Person')),
  letterer: some(thingOf('Person')),
  penciler: some(thingOf('Person')),
  variantCover: some(text),
});

/** The fields of a comic story. */
export interface ComicStoryFields extends CreativeWorkFields {
  /** [artist](https://schema.org/artist). */
  artist?: OneOrMany<AnyThing>;
  /** [colorist](https://schema.org/colorist). */
  colorist?: OneOrMany<AnyThing>;
  /** [inker](https://schema.org/inker). */
  inker?: OneOrMany<AnyThing>;
  /** [letterer](https://schema.org/letterer). */
  letterer?: OneOrMany<AnyThing>;
  /** [penciler](https://schema.org/penciler). */
  penciler?: OneOrMany<AnyThing>;
}
/** The fields of a comic story. */
export const comicStoryFields = (): Fields => ({
  ...creativeWorkFields(),
  artist: some(thingOf('Person')),
  colorist: some(thingOf('Person')),
  inker: some(thingOf('Person')),
  letterer: some(thingOf('Person')),
  penciler: some(thingOf('Person')),
});

/** The fields of a comment. */
export interface CommentFields extends CreativeWorkFields {
  /** [downvoteCount](https://schema.org/downvoteCount). */
  downvoteCount?: OneOrMany<number>;
  /** [parentItem](https://schema.org/parentItem). */
  parentItem?: OneOrMany<AnyThing>;
  /** [sharedContent](https://schema.org/sharedContent). */
  sharedContent?: OneOrMany<AnyThing>;
  /** [upvoteCount](https://schema.org/upvoteCount). */
  upvoteCount?: OneOrMany<number>;
}
/** The fields of a comment. */
export const commentFields = (): Fields => ({
  ...creativeWorkFields(),
  downvoteCount: some(number),
  parentItem: some(thingOf('Comment', 'CreativeWork')),
  sharedContent: some(thingOf('CreativeWork')),
  upvoteCount: some(number),
});

/** The fields of a comment action. */
export interface CommentActionFields extends CommunicateActionFields {
  /** [resultComment](https://schema.org/resultComment). */
  resultComment?: OneOrMany<AnyThing>;
}
/** The fields of a comment action. */
export const commentActionFields = (): Fields => ({
  ...communicateActionFields(),
  resultComment: some(thingOf('Comment')),
});

/** The fields of a communicate action. */
export interface CommunicateActionFields extends ActionFields {
  /** [about](https://schema.org/about). */
  about?: OneOrMany<AnyThing>;
  /** [inLanguage](https://schema.org/inLanguage). */
  inLanguage?: OneOrMany<string | AnyThing>;
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a communicate action. */
export const communicateActionFields = (): Fields => ({
  ...actionFields(),
  about: some(thingOf('Thing')),
  inLanguage: some(text, thingOf('Language')),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a constraint node. */
export interface ConstraintNodeFields extends ThingFields {
  /** [constraintProperty](https://schema.org/constraintProperty). */
  constraintProperty?: OneOrMany<string | AnyThing>;
  /** [numConstraints](https://schema.org/numConstraints). */
  numConstraints?: OneOrMany<number>;
}
/** The fields of a constraint node. */
export const constraintNodeFields = (): Fields => ({
  ...thingFields(),
  constraintProperty: some(text, thingOf('Property')),
  numConstraints: some(number),
});

/** The fields of a consume action. */
export interface ConsumeActionFields extends ActionFields {
  /** [actionAccessibilityRequirement](https://schema.org/actionAccessibilityRequirement). */
  actionAccessibilityRequirement?: OneOrMany<AnyThing>;
  /** [expectsAcceptanceOf](https://schema.org/expectsAcceptanceOf). */
  expectsAcceptanceOf?: OneOrMany<AnyThing>;
}
/** The fields of a consume action. */
export const consumeActionFields = (): Fields => ({
  ...actionFields(),
  actionAccessibilityRequirement: some(thingOf('ActionAccessSpecification')),
  expectsAcceptanceOf: some(thingOf('Offer')),
});

/** The fields of a cook action. */
export interface CookActionFields extends ActionFields {
  /** [foodEstablishment](https://schema.org/foodEstablishment). */
  foodEstablishment?: OneOrMany<AnyThing>;
  /** [foodEvent](https://schema.org/foodEvent). */
  foodEvent?: OneOrMany<AnyThing>;
  /** [recipe](https://schema.org/recipe). */
  recipe?: OneOrMany<AnyThing>;
}
/** The fields of a cook action. */
export const cookActionFields = (): Fields => ({
  ...actionFields(),
  foodEstablishment: some(thingOf('FoodEstablishment', 'Place')),
  foodEvent: some(thingOf('FoodEvent')),
  recipe: some(thingOf('Recipe')),
});

/** The fields of a corporation. */
export interface CorporationFields extends OrganizationFields {
  /** [tickerSymbol](https://schema.org/tickerSymbol). */
  tickerSymbol?: OneOrMany<string>;
}
/** The fields of a corporation. */
export const corporationFields = (): Fields => ({
  ...organizationFields(),
  tickerSymbol: some(text),
});

/** The fields of a course. */
export interface CourseFields extends CreativeWorkFields, LearningResourceFields {
  /** [availableLanguage](https://schema.org/availableLanguage). */
  availableLanguage?: OneOrMany<string | AnyThing>;
  /** [courseCode](https://schema.org/courseCode). */
  courseCode?: OneOrMany<string>;
  /** [coursePrerequisites](https://schema.org/coursePrerequisites). */
  coursePrerequisites?: OneOrMany<string | AnyThing>;
  /** [educationalCredentialAwarded](https://schema.org/educationalCredentialAwarded). */
  educationalCredentialAwarded?: OneOrMany<string | AnyThing>;
  /** [financialAidEligible](https://schema.org/financialAidEligible). */
  financialAidEligible?: OneOrMany<string | AnyThing>;
  /** [hasCourseInstance](https://schema.org/hasCourseInstance). */
  hasCourseInstance?: OneOrMany<AnyThing>;
  /** [numberOfCredits](https://schema.org/numberOfCredits). */
  numberOfCredits?: OneOrMany<number | AnyThing>;
  /** [occupationalCredentialAwarded](https://schema.org/occupationalCredentialAwarded). */
  occupationalCredentialAwarded?: OneOrMany<string | AnyThing>;
  /** [syllabusSections](https://schema.org/syllabusSections). */
  syllabusSections?: OneOrMany<AnyThing>;
  /** [totalHistoricalEnrollment](https://schema.org/totalHistoricalEnrollment). */
  totalHistoricalEnrollment?: OneOrMany<number>;
}
/** The fields of a course. */
export const courseFields = (): Fields => ({
  ...creativeWorkFields(),
  ...learningResourceFields(),
  availableLanguage: some(text, thingOf('Language')),
  courseCode: some(text),
  coursePrerequisites: some(text, thingOf('AlignmentObject', 'Course')),
  educationalCredentialAwarded: some(text, thingOf('EducationalOccupationalCredential')),
  financialAidEligible: some(text, thingOf('DefinedTerm')),
  hasCourseInstance: some(thingOf('CourseInstance')),
  numberOfCredits: some(number, thingOf('StructuredValue')),
  occupationalCredentialAwarded: some(text, thingOf('EducationalOccupationalCredential')),
  syllabusSections: some(thingOf('Syllabus')),
  totalHistoricalEnrollment: some(number),
});

/** The fields of a course instance. */
export interface CourseInstanceFields extends EventFields {
  /** [courseMode](https://schema.org/courseMode). */
  courseMode?: OneOrMany<string>;
  /** [courseSchedule](https://schema.org/courseSchedule). */
  courseSchedule?: OneOrMany<Schedule>;
  /** [courseWorkload](https://schema.org/courseWorkload). */
  courseWorkload?: OneOrMany<string>;
  /** [instructor](https://schema.org/instructor). */
  instructor?: OneOrMany<AnyThing>;
}
/** The fields of a course instance. */
export const courseInstanceFields = (): Fields => ({
  ...eventFields(),
  courseMode: some(text),
  courseSchedule: some(Schedule),
  courseWorkload: some(text),
  instructor: some(thingOf('Person')),
});

/** The fields of a creative work. */
export interface CreativeWorkFields extends ThingFields {
  /** [about](https://schema.org/about). */
  about?: OneOrMany<AnyThing>;
  /** [abstract](https://schema.org/abstract). */
  abstract?: OneOrMany<string>;
  /** [accessMode](https://schema.org/accessMode). */
  accessMode?: OneOrMany<string>;
  /** [accessModeSufficient](https://schema.org/accessModeSufficient). */
  accessModeSufficient?: OneOrMany<AnyThing>;
  /** [accessibilityAPI](https://schema.org/accessibilityAPI). */
  accessibilityAPI?: OneOrMany<string>;
  /** [accessibilityControl](https://schema.org/accessibilityControl). */
  accessibilityControl?: OneOrMany<string>;
  /** [accessibilityFeature](https://schema.org/accessibilityFeature). */
  accessibilityFeature?: OneOrMany<string>;
  /** [accessibilityHazard](https://schema.org/accessibilityHazard). */
  accessibilityHazard?: OneOrMany<string>;
  /** [accessibilitySummary](https://schema.org/accessibilitySummary). */
  accessibilitySummary?: OneOrMany<string>;
  /** [accountablePerson](https://schema.org/accountablePerson). */
  accountablePerson?: OneOrMany<AnyThing>;
  /** [acquireLicensePage](https://schema.org/acquireLicensePage). */
  acquireLicensePage?: OneOrMany<string | AnyThing>;
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [alternativeHeadline](https://schema.org/alternativeHeadline). */
  alternativeHeadline?: OneOrMany<string>;
  /** [archivedAt](https://schema.org/archivedAt). */
  archivedAt?: OneOrMany<string | AnyThing>;
  /** [assesses](https://schema.org/assesses). */
  assesses?: OneOrMany<string | AnyThing>;
  /** [associatedMedia](https://schema.org/associatedMedia). */
  associatedMedia?: OneOrMany<AnyThing>;
  /** [audience](https://schema.org/audience). */
  audience?: OneOrMany<AnyThing>;
  /** [audio](https://schema.org/audio). */
  audio?: OneOrMany<AnyThing>;
  /** [author](https://schema.org/author). */
  author?: OneOrMany<AnyThing>;
  /** [award](https://schema.org/award). */
  award?: OneOrMany<string>;
  /** [character](https://schema.org/character). */
  character?: OneOrMany<AnyThing>;
  /** [citation](https://schema.org/citation). */
  citation?: OneOrMany<string | AnyThing>;
  /** [comment](https://schema.org/comment). */
  comment?: OneOrMany<AnyThing>;
  /** [commentCount](https://schema.org/commentCount). */
  commentCount?: OneOrMany<number>;
  /** [conditionsOfAccess](https://schema.org/conditionsOfAccess). */
  conditionsOfAccess?: OneOrMany<string>;
  /** [contentLocation](https://schema.org/contentLocation). */
  contentLocation?: OneOrMany<AnyThing>;
  /** [contentRating](https://schema.org/contentRating). */
  contentRating?: OneOrMany<string | AggregateRating | EmployerAggregateRating | EndorsementRating | Rating>;
  /** [contentReferenceTime](https://schema.org/contentReferenceTime). */
  contentReferenceTime?: OneOrMany<string>;
  /** [contributor](https://schema.org/contributor). */
  contributor?: OneOrMany<AnyThing>;
  /** [copyrightHolder](https://schema.org/copyrightHolder). */
  copyrightHolder?: OneOrMany<AnyThing>;
  /** [copyrightNotice](https://schema.org/copyrightNotice). */
  copyrightNotice?: OneOrMany<string>;
  /** [copyrightYear](https://schema.org/copyrightYear). */
  copyrightYear?: OneOrMany<number>;
  /** [correction](https://schema.org/correction). */
  correction?: OneOrMany<string | AnyThing>;
  /** [countryOfOrigin](https://schema.org/countryOfOrigin). */
  countryOfOrigin?: OneOrMany<AnyThing>;
  /** [creativeWorkStatus](https://schema.org/creativeWorkStatus). */
  creativeWorkStatus?: OneOrMany<string | AnyThing>;
  /** [creator](https://schema.org/creator). */
  creator?: OneOrMany<AnyThing>;
  /** [creditText](https://schema.org/creditText). */
  creditText?: OneOrMany<string>;
  /** [dateCreated](https://schema.org/dateCreated). */
  dateCreated?: OneOrMany<string>;
  /** [dateModified](https://schema.org/dateModified). */
  dateModified?: OneOrMany<string>;
  /** [datePublished](https://schema.org/datePublished). */
  datePublished?: OneOrMany<string>;
  /** [digitalSourceType](https://schema.org/digitalSourceType). */
  digitalSourceType?: OneOrMany<IPTCDigitalSourceEnumeration>;
  /** [discussionUrl](https://schema.org/discussionUrl). */
  discussionUrl?: OneOrMany<string>;
  /** [displayLocation](https://schema.org/displayLocation). */
  displayLocation?: OneOrMany<AnyThing>;
  /** [editEIDR](https://schema.org/editEIDR). */
  editEIDR?: OneOrMany<string>;
  /** [editor](https://schema.org/editor). */
  editor?: OneOrMany<AnyThing>;
  /** [educationalAlignment](https://schema.org/educationalAlignment). */
  educationalAlignment?: OneOrMany<AnyThing>;
  /** [educationalLevel](https://schema.org/educationalLevel). */
  educationalLevel?: OneOrMany<string | AnyThing>;
  /** [educationalUse](https://schema.org/educationalUse). */
  educationalUse?: OneOrMany<string | AnyThing>;
  /** [encoding](https://schema.org/encoding). */
  encoding?: OneOrMany<AnyThing>;
  /** [encodingFormat](https://schema.org/encodingFormat). */
  encodingFormat?: OneOrMany<string>;
  /** [exampleOfWork](https://schema.org/exampleOfWork). */
  exampleOfWork?: OneOrMany<AnyThing>;
  /** [expires](https://schema.org/expires). */
  expires?: OneOrMany<string>;
  /** [funder](https://schema.org/funder). */
  funder?: OneOrMany<AnyThing>;
  /** [funding](https://schema.org/funding). */
  funding?: OneOrMany<AnyThing>;
  /** [genre](https://schema.org/genre). */
  genre?: OneOrMany<string | AnyThing>;
  /** [hasPart](https://schema.org/hasPart). */
  hasPart?: OneOrMany<AnyThing>;
  /** [headline](https://schema.org/headline). */
  headline?: OneOrMany<string>;
  /** [inLanguage](https://schema.org/inLanguage). */
  inLanguage?: OneOrMany<string | AnyThing>;
  /** [interactionStatistic](https://schema.org/interactionStatistic). */
  interactionStatistic?: OneOrMany<InteractionCounter>;
  /** [interactivityType](https://schema.org/interactivityType). */
  interactivityType?: OneOrMany<string>;
  /** [interpretedAsClaim](https://schema.org/interpretedAsClaim). */
  interpretedAsClaim?: OneOrMany<AnyThing>;
  /** [isAccessibleForFree](https://schema.org/isAccessibleForFree). */
  isAccessibleForFree?: OneOrMany<boolean>;
  /** [isBasedOn](https://schema.org/isBasedOn). */
  isBasedOn?: OneOrMany<string | AnyThing>;
  /** [isFamilyFriendly](https://schema.org/isFamilyFriendly). */
  isFamilyFriendly?: OneOrMany<boolean>;
  /** [isPartOf](https://schema.org/isPartOf). */
  isPartOf?: OneOrMany<string | AnyThing>;
  /** [keywords](https://schema.org/keywords). */
  keywords?: OneOrMany<string | AnyThing>;
  /** [learningResourceType](https://schema.org/learningResourceType). */
  learningResourceType?: OneOrMany<string | AnyThing>;
  /** [license](https://schema.org/license). */
  license?: OneOrMany<string | AnyThing>;
  /** [locationCreated](https://schema.org/locationCreated). */
  locationCreated?: OneOrMany<AnyThing>;
  /** [mainEntity](https://schema.org/mainEntity). */
  mainEntity?: OneOrMany<AnyThing>;
  /** [maintainer](https://schema.org/maintainer). */
  maintainer?: OneOrMany<AnyThing>;
  /** [material](https://schema.org/material). */
  material?: OneOrMany<string | AnyThing>;
  /** [materialExtent](https://schema.org/materialExtent). */
  materialExtent?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [mentions](https://schema.org/mentions). */
  mentions?: OneOrMany<AnyThing>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [pattern](https://schema.org/pattern). */
  pattern?: OneOrMany<string | AnyThing>;
  /** [position](https://schema.org/position). */
  position?: OneOrMany<number | string>;
  /** [producer](https://schema.org/producer). */
  producer?: OneOrMany<AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [publication](https://schema.org/publication). */
  publication?: OneOrMany<AnyThing>;
  /** [publisher](https://schema.org/publisher). */
  publisher?: OneOrMany<AnyThing>;
  /** [publisherImprint](https://schema.org/publisherImprint). */
  publisherImprint?: OneOrMany<AnyThing>;
  /** [publishingPrinciples](https://schema.org/publishingPrinciples). */
  publishingPrinciples?: OneOrMany<string | AnyThing>;
  /** [recordedAt](https://schema.org/recordedAt). */
  recordedAt?: OneOrMany<AnyThing>;
  /** [releasedEvent](https://schema.org/releasedEvent). */
  releasedEvent?: OneOrMany<AnyThing>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [schemaVersion](https://schema.org/schemaVersion). */
  schemaVersion?: OneOrMany<string>;
  /** [sdDatePublished](https://schema.org/sdDatePublished). */
  sdDatePublished?: OneOrMany<string>;
  /** [sdLicense](https://schema.org/sdLicense). */
  sdLicense?: OneOrMany<string | AnyThing>;
  /** [sdPublisher](https://schema.org/sdPublisher). */
  sdPublisher?: OneOrMany<AnyThing>;
  /** [size](https://schema.org/size). */
  size?: OneOrMany<string | Observation | QuantitativeValue | AnyThing>;
  /** [sourceOrganization](https://schema.org/sourceOrganization). */
  sourceOrganization?: OneOrMany<AnyThing>;
  /** [spatial](https://schema.org/spatial). */
  spatial?: OneOrMany<AnyThing>;
  /** [spatialCoverage](https://schema.org/spatialCoverage). */
  spatialCoverage?: OneOrMany<AnyThing>;
  /** [sponsor](https://schema.org/sponsor). */
  sponsor?: OneOrMany<AnyThing>;
  /** [teaches](https://schema.org/teaches). */
  teaches?: OneOrMany<string | AnyThing>;
  /** [temporal](https://schema.org/temporal). */
  temporal?: OneOrMany<string>;
  /** [temporalCoverage](https://schema.org/temporalCoverage). */
  temporalCoverage?: OneOrMany<string>;
  /** [text](https://schema.org/text). */
  text?: OneOrMany<string>;
  /** [thumbnail](https://schema.org/thumbnail). */
  thumbnail?: OneOrMany<AnyThing>;
  /** [thumbnailUrl](https://schema.org/thumbnailUrl). */
  thumbnailUrl?: OneOrMany<string>;
  /** [timeRequired](https://schema.org/timeRequired). */
  timeRequired?: OneOrMany<string>;
  /** [translationOfWork](https://schema.org/translationOfWork). */
  translationOfWork?: OneOrMany<AnyThing>;
  /** [translator](https://schema.org/translator). */
  translator?: OneOrMany<AnyThing>;
  /** [typicalAgeRange](https://schema.org/typicalAgeRange). */
  typicalAgeRange?: OneOrMany<string>;
  /** [usageInfo](https://schema.org/usageInfo). */
  usageInfo?: OneOrMany<string | AnyThing>;
  /** [version](https://schema.org/version). */
  version?: OneOrMany<number | string>;
  /** [video](https://schema.org/video). */
  video?: OneOrMany<AnyThing>;
  /** [wordCount](https://schema.org/wordCount). */
  wordCount?: OneOrMany<number>;
  /** [workExample](https://schema.org/workExample). */
  workExample?: OneOrMany<AnyThing>;
  /** [workTranslation](https://schema.org/workTranslation). */
  workTranslation?: OneOrMany<AnyThing>;
}
/** The fields of a creative work. */
export const creativeWorkFields = (): Fields => ({
  ...thingFields(),
  about: some(thingOf('Thing')),
  abstract: some(text),
  accessMode: some(text),
  accessModeSufficient: some(thingOf('ItemList')),
  accessibilityAPI: some(text),
  accessibilityControl: some(text),
  accessibilityFeature: some(text),
  accessibilityHazard: some(text),
  accessibilitySummary: some(text),
  accountablePerson: some(thingOf('Person')),
  acquireLicensePage: some(text, thingOf('CreativeWork')),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  alternativeHeadline: some(text),
  archivedAt: some(text, thingOf('WebPage')),
  assesses: some(text, thingOf('DefinedTerm')),
  associatedMedia: some(thingOf('MediaObject')),
  audience: some(thingOf('Audience')),
  audio: some(thingOf('AudioObject', 'Clip', 'MusicRecording')),
  author: some(thingOf('Organization', 'Person')),
  award: some(text),
  character: some(thingOf('Person')),
  citation: some(text, thingOf('CreativeWork')),
  comment: some(thingOf('Comment')),
  commentCount: some(number),
  conditionsOfAccess: some(text),
  contentLocation: some(thingOf('Place')),
  contentRating: some(text, AggregateRating, EmployerAggregateRating, EndorsementRating, Rating),
  contentReferenceTime: some(dateTime),
  contributor: some(thingOf('Organization', 'Person')),
  copyrightHolder: some(thingOf('Organization', 'Person')),
  copyrightNotice: some(text),
  copyrightYear: some(number),
  correction: some(text, thingOf('CorrectionComment')),
  countryOfOrigin: some(thingOf('Country')),
  creativeWorkStatus: some(text, thingOf('DefinedTerm')),
  creator: some(thingOf('Organization', 'Person')),
  creditText: some(text),
  dateCreated: some(date, dateTime),
  dateModified: some(date, dateTime),
  datePublished: some(date, dateTime),
  digitalSourceType: some(IPTCDigitalSourceEnumeration),
  discussionUrl: some(text),
  displayLocation: some(thingOf('Place')),
  editEIDR: some(text),
  editor: some(thingOf('Person')),
  educationalAlignment: some(thingOf('AlignmentObject')),
  educationalLevel: some(text, thingOf('DefinedTerm')),
  educationalUse: some(text, thingOf('DefinedTerm')),
  encoding: some(thingOf('MediaObject')),
  encodingFormat: some(text),
  exampleOfWork: some(thingOf('CreativeWork')),
  expires: some(date, dateTime),
  funder: some(thingOf('Organization', 'Person')),
  funding: some(thingOf('Grant')),
  genre: some(text, thingOf('DefinedTerm')),
  hasPart: some(thingOf('CreativeWork')),
  headline: some(text),
  inLanguage: some(text, thingOf('Language')),
  interactionStatistic: some(InteractionCounter),
  interactivityType: some(text),
  interpretedAsClaim: some(thingOf('Claim')),
  isAccessibleForFree: some(yesOrNo),
  isBasedOn: some(text, thingOf('CreativeWork', 'Product')),
  isFamilyFriendly: some(yesOrNo),
  isPartOf: some(text, thingOf('CreativeWork')),
  keywords: some(text, thingOf('DefinedTerm')),
  learningResourceType: some(text, thingOf('DefinedTerm')),
  license: some(text, thingOf('CreativeWork')),
  locationCreated: some(thingOf('Place')),
  mainEntity: some(thingOf('Thing')),
  maintainer: some(thingOf('Organization', 'Person')),
  material: some(text, thingOf('Product')),
  materialExtent: some(text, Observation, QuantitativeValue),
  mentions: some(thingOf('Thing')),
  offers: some(thingOf('Demand', 'Offer')),
  pattern: some(text, thingOf('DefinedTerm')),
  position: some(number, text),
  producer: some(thingOf('Organization', 'Person')),
  provider: some(thingOf('Organization', 'Person')),
  publication: some(thingOf('PublicationEvent')),
  publisher: some(thingOf('Organization', 'Person')),
  publisherImprint: some(thingOf('Organization')),
  publishingPrinciples: some(text, thingOf('CreativeWork')),
  recordedAt: some(thingOf('Event')),
  releasedEvent: some(thingOf('PublicationEvent')),
  review: some(thingOf('Review')),
  schemaVersion: some(text),
  sdDatePublished: some(date),
  sdLicense: some(text, thingOf('CreativeWork')),
  sdPublisher: some(thingOf('Organization', 'Person')),
  size: some(text, Observation, QuantitativeValue, thingOf('DefinedTerm', 'SizeSpecification')),
  sourceOrganization: some(thingOf('Organization')),
  spatial: some(thingOf('Place')),
  spatialCoverage: some(thingOf('Place')),
  sponsor: some(thingOf('Organization', 'Person')),
  teaches: some(text, thingOf('DefinedTerm')),
  temporal: some(text),
  temporalCoverage: some(text),
  text: some(text),
  thumbnail: some(thingOf('ImageObject')),
  thumbnailUrl: some(text),
  timeRequired: some(duration),
  translationOfWork: some(thingOf('CreativeWork')),
  translator: some(thingOf('Organization', 'Person')),
  typicalAgeRange: some(text),
  usageInfo: some(text, thingOf('CreativeWork')),
  version: some(number, text),
  video: some(thingOf('Clip', 'VideoObject')),
  wordCount: some(number),
  workExample: some(thingOf('CreativeWork')),
  workTranslation: some(thingOf('CreativeWork')),
});

/** The fields of a creative work season. */
export interface CreativeWorkSeasonFields extends CreativeWorkFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [episode](https://schema.org/episode). */
  episode?: OneOrMany<AnyThing>;
  /** [numberOfEpisodes](https://schema.org/numberOfEpisodes). */
  numberOfEpisodes?: OneOrMany<number>;
  /** [partOfSeries](https://schema.org/partOfSeries). */
  partOfSeries?: OneOrMany<AnyThing>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [seasonNumber](https://schema.org/seasonNumber). */
  seasonNumber?: OneOrMany<number | string>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a creative work season. */
export const creativeWorkSeasonFields = (): Fields => ({
  ...creativeWorkFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  director: some(thingOf('Person')),
  endDate: some(date, dateTime),
  episode: some(thingOf('Episode')),
  numberOfEpisodes: some(number),
  partOfSeries: some(thingOf('CreativeWorkSeries')),
  productionCompany: some(thingOf('Organization')),
  seasonNumber: some(number, text),
  startDate: some(date, dateTime),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a creative work series. */
export interface CreativeWorkSeriesFields extends CreativeWorkFields, ThingFields {
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [issn](https://schema.org/issn). */
  issn?: OneOrMany<string>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
}
/** The fields of a creative work series. */
export const creativeWorkSeriesFields = (): Fields => ({
  ...creativeWorkFields(),
  ...thingFields(),
  endDate: some(date, dateTime),
  issn: some(text),
  startDate: some(date, dateTime),
});

/** The fields of a credential. */
export interface CredentialFields extends CreativeWorkFields {
  /** [credentialCategory](https://schema.org/credentialCategory). */
  credentialCategory?: OneOrMany<string | AnyThing>;
  /** [recognizedBy](https://schema.org/recognizedBy). */
  recognizedBy?: OneOrMany<AnyThing>;
  /** [validFor](https://schema.org/validFor). */
  validFor?: OneOrMany<string>;
  /** [validIn](https://schema.org/validIn). */
  validIn?: OneOrMany<AnyThing>;
}
/** The fields of a credential. */
export const credentialFields = (): Fields => ({
  ...creativeWorkFields(),
  credentialCategory: some(text, thingOf('DefinedTerm')),
  recognizedBy: some(thingOf('Organization')),
  validFor: some(duration),
  validIn: some(thingOf('AdministrativeArea')),
});

/** The fields of a data catalog. */
export interface DataCatalogFields extends CreativeWorkFields {
  /** [dataset](https://schema.org/dataset). */
  dataset?: OneOrMany<AnyThing>;
  /** [measurementMethod](https://schema.org/measurementMethod). */
  measurementMethod?: OneOrMany<string | AnyThing>;
  /** [measurementTechnique](https://schema.org/measurementTechnique). */
  measurementTechnique?: OneOrMany<string | AnyThing>;
}
/** The fields of a data catalog. */
export const dataCatalogFields = (): Fields => ({
  ...creativeWorkFields(),
  dataset: some(thingOf('Dataset')),
  measurementMethod: some(text, thingOf('DefinedTerm')),
  measurementTechnique: some(text, thingOf('DefinedTerm')),
});

/** The fields of a data download. */
export interface DataDownloadFields extends MediaObjectFields {
  /** [measurementMethod](https://schema.org/measurementMethod). */
  measurementMethod?: OneOrMany<string | AnyThing>;
  /** [measurementTechnique](https://schema.org/measurementTechnique). */
  measurementTechnique?: OneOrMany<string | AnyThing>;
}
/** The fields of a data download. */
export const dataDownloadFields = (): Fields => ({
  ...mediaObjectFields(),
  measurementMethod: some(text, thingOf('DefinedTerm')),
  measurementTechnique: some(text, thingOf('DefinedTerm')),
});

/** The fields of a data feed. */
export interface DataFeedFields extends DatasetFields {
  /** [dataFeedElement](https://schema.org/dataFeedElement). */
  dataFeedElement?: OneOrMany<string | AnyThing>;
}
/** The fields of a data feed. */
export const dataFeedFields = (): Fields => ({
  ...datasetFields(),
  dataFeedElement: some(text, thingOf('DataFeedItem', 'Thing')),
});

/** The fields of a data feed item. */
export interface DataFeedItemFields extends ThingFields {
  /** [dateCreated](https://schema.org/dateCreated). */
  dateCreated?: OneOrMany<string>;
  /** [dateDeleted](https://schema.org/dateDeleted). */
  dateDeleted?: OneOrMany<string>;
  /** [dateModified](https://schema.org/dateModified). */
  dateModified?: OneOrMany<string>;
  /** [item](https://schema.org/item). */
  item?: OneOrMany<AnyThing>;
}
/** The fields of a data feed item. */
export const dataFeedItemFields = (): Fields => ({
  ...thingFields(),
  dateCreated: some(date, dateTime),
  dateDeleted: some(date, dateTime),
  dateModified: some(date, dateTime),
  item: some(thingOf('Thing')),
});

/** The fields of a dataset. */
export interface DatasetFields extends CreativeWorkFields {
  /** [distribution](https://schema.org/distribution). */
  distribution?: OneOrMany<AnyThing>;
  /** [includedInDataCatalog](https://schema.org/includedInDataCatalog). */
  includedInDataCatalog?: OneOrMany<AnyThing>;
  /** [issn](https://schema.org/issn). */
  issn?: OneOrMany<string>;
  /** [measurementMethod](https://schema.org/measurementMethod). */
  measurementMethod?: OneOrMany<string | AnyThing>;
  /** [measurementTechnique](https://schema.org/measurementTechnique). */
  measurementTechnique?: OneOrMany<string | AnyThing>;
  /** [variableMeasured](https://schema.org/variableMeasured). */
  variableMeasured?: OneOrMany<string | LocationFeatureSpecification | PropertyValue | AnyThing>;
}
/** The fields of a dataset. */
export const datasetFields = (): Fields => ({
  ...creativeWorkFields(),
  distribution: some(thingOf('DataDownload')),
  includedInDataCatalog: some(thingOf('DataCatalog')),
  issn: some(text),
  measurementMethod: some(text, thingOf('DefinedTerm')),
  measurementTechnique: some(text, thingOf('DefinedTerm')),
  variableMeasured: some(
    text,
    LocationFeatureSpecification,
    PropertyValue,
    thingOf('Property', 'StatisticalVariable')
  ),
});

/** The fields of a defined term. */
export interface DefinedTermFields extends ThingFields {
  /** [about](https://schema.org/about). */
  about?: OneOrMany<AnyThing>;
  /** [inDefinedTermSet](https://schema.org/inDefinedTermSet). */
  inDefinedTermSet?: OneOrMany<string | AnyThing>;
  /** [termCode](https://schema.org/termCode). */
  termCode?: OneOrMany<string>;
}
/** The fields of a defined term. */
export const definedTermFields = (): Fields => ({
  ...thingFields(),
  about: some(thingOf('Thing')),
  inDefinedTermSet: some(text, thingOf('DefinedTermSet')),
  termCode: some(text),
});

/** The fields of a defined term set. */
export interface DefinedTermSetFields extends CreativeWorkFields {
  /** [about](https://schema.org/about). */
  about?: OneOrMany<AnyThing>;
  /** [hasDefinedTerm](https://schema.org/hasDefinedTerm). */
  hasDefinedTerm?: OneOrMany<AnyThing>;
}
/** The fields of a defined term set. */
export const definedTermSetFields = (): Fields => ({
  ...creativeWorkFields(),
  about: some(thingOf('Thing')),
  hasDefinedTerm: some(thingOf('DefinedTerm')),
});

/** The fields of a delivery event. */
export interface DeliveryEventFields extends EventFields {
  /** [accessCode](https://schema.org/accessCode). */
  accessCode?: OneOrMany<string>;
  /** [availableFrom](https://schema.org/availableFrom). */
  availableFrom?: OneOrMany<string>;
  /** [availableThrough](https://schema.org/availableThrough). */
  availableThrough?: OneOrMany<string>;
  /** [hasDeliveryMethod](https://schema.org/hasDeliveryMethod). */
  hasDeliveryMethod?: OneOrMany<DeliveryMethod>;
}
/** The fields of a delivery event. */
export const deliveryEventFields = (): Fields => ({
  ...eventFields(),
  accessCode: some(text),
  availableFrom: some(dateTime),
  availableThrough: some(dateTime),
  hasDeliveryMethod: some(DeliveryMethod),
});

/** The fields of a demand. */
export interface DemandFields extends ThingFields {
  /** [acceptedPaymentMethod](https://schema.org/acceptedPaymentMethod). */
  acceptedPaymentMethod?: OneOrMany<string | AnyThing>;
  /** [advanceBookingRequirement](https://schema.org/advanceBookingRequirement). */
  advanceBookingRequirement?: OneOrMany<Observation | QuantitativeValue>;
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [asin](https://schema.org/asin). */
  asin?: OneOrMany<string>;
  /** [availability](https://schema.org/availability). */
  availability?: OneOrMany<ItemAvailability>;
  /** [availabilityEnds](https://schema.org/availabilityEnds). */
  availabilityEnds?: OneOrMany<string>;
  /** [availabilityStarts](https://schema.org/availabilityStarts). */
  availabilityStarts?: OneOrMany<string>;
  /** [availableAtOrFrom](https://schema.org/availableAtOrFrom). */
  availableAtOrFrom?: OneOrMany<AnyThing>;
  /** [availableDeliveryMethod](https://schema.org/availableDeliveryMethod). */
  availableDeliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [businessFunction](https://schema.org/businessFunction). */
  businessFunction?: OneOrMany<AnyThing>;
  /** [deliveryLeadTime](https://schema.org/deliveryLeadTime). */
  deliveryLeadTime?: OneOrMany<Observation | QuantitativeValue>;
  /** [eligibleCustomerType](https://schema.org/eligibleCustomerType). */
  eligibleCustomerType?: OneOrMany<AnyThing>;
  /** [eligibleDuration](https://schema.org/eligibleDuration). */
  eligibleDuration?: OneOrMany<Observation | QuantitativeValue>;
  /** [eligibleQuantity](https://schema.org/eligibleQuantity). */
  eligibleQuantity?: OneOrMany<Observation | QuantitativeValue>;
  /** [eligibleRegion](https://schema.org/eligibleRegion). */
  eligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [eligibleTransactionVolume](https://schema.org/eligibleTransactionVolume). */
  eligibleTransactionVolume?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [gtin](https://schema.org/gtin). */
  gtin?: OneOrMany<string>;
  /** [gtin12](https://schema.org/gtin12). */
  gtin12?: OneOrMany<string>;
  /** [gtin13](https://schema.org/gtin13). */
  gtin13?: OneOrMany<string>;
  /** [gtin14](https://schema.org/gtin14). */
  gtin14?: OneOrMany<string>;
  /** [gtin8](https://schema.org/gtin8). */
  gtin8?: OneOrMany<string>;
  /** [includesObject](https://schema.org/includesObject). */
  includesObject?: OneOrMany<TypeAndQuantityNode>;
  /** [ineligibleRegion](https://schema.org/ineligibleRegion). */
  ineligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [inventoryLevel](https://schema.org/inventoryLevel). */
  inventoryLevel?: OneOrMany<Observation | QuantitativeValue>;
  /** [itemCondition](https://schema.org/itemCondition). */
  itemCondition?: OneOrMany<OfferItemCondition>;
  /** [itemOffered](https://schema.org/itemOffered). */
  itemOffered?: OneOrMany<AnyThing>;
  /** [mpn](https://schema.org/mpn). */
  mpn?: OneOrMany<string>;
  /** [priceSpecification](https://schema.org/priceSpecification). */
  priceSpecification?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [seller](https://schema.org/seller). */
  seller?: OneOrMany<AnyThing>;
  /** [serialNumber](https://schema.org/serialNumber). */
  serialNumber?: OneOrMany<string>;
  /** [sku](https://schema.org/sku). */
  sku?: OneOrMany<string>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
  /** [warranty](https://schema.org/warranty). */
  warranty?: OneOrMany<WarrantyPromise>;
}
/** The fields of a demand. */
export const demandFields = (): Fields => ({
  ...thingFields(),
  acceptedPaymentMethod: some(text, thingOf('LoanOrCredit', 'PaymentMethod')),
  advanceBookingRequirement: some(Observation, QuantitativeValue),
  areaServed: some(text, GeoCircle, GeoShape, thingOf('AdministrativeArea', 'Place')),
  asin: some(text),
  availability: some(ItemAvailability),
  availabilityEnds: some(date, dateTime, time),
  availabilityStarts: some(date, dateTime, time),
  availableAtOrFrom: some(thingOf('Place')),
  availableDeliveryMethod: some(DeliveryMethod),
  businessFunction: some(thingOf('BusinessFunction')),
  deliveryLeadTime: some(Observation, QuantitativeValue),
  eligibleCustomerType: some(thingOf('BusinessEntityType')),
  eligibleDuration: some(Observation, QuantitativeValue),
  eligibleQuantity: some(Observation, QuantitativeValue),
  eligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  eligibleTransactionVolume: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  gtin: some(text),
  gtin12: some(text),
  gtin13: some(text),
  gtin14: some(text),
  gtin8: some(text),
  includesObject: some(TypeAndQuantityNode),
  ineligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  inventoryLevel: some(Observation, QuantitativeValue),
  itemCondition: some(OfferItemCondition),
  itemOffered: some(
    thingOf('AggregateOffer', 'CreativeWork', 'Event', 'MenuItem', 'Product', 'Service', 'Trip')
  ),
  mpn: some(text),
  priceSpecification: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  seller: some(thingOf('Organization', 'Person')),
  serialNumber: some(text),
  sku: some(text),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
  warranty: some(WarrantyPromise),
});

/** The fields of a diagnostic lab. */
export interface DiagnosticLabFields extends MedicalOrganizationFields {
  /** [availableTest](https://schema.org/availableTest). */
  availableTest?: OneOrMany<AnyThing>;
}
/** The fields of a diagnostic lab. */
export const diagnosticLabFields = (): Fields => ({
  ...medicalOrganizationFields(),
  availableTest: some(thingOf('MedicalTest')),
});

/** The fields of a digital document. */
export interface DigitalDocumentFields extends CreativeWorkFields {
  /** [hasDigitalDocumentPermission](https://schema.org/hasDigitalDocumentPermission). */
  hasDigitalDocumentPermission?: OneOrMany<AnyThing>;
}
/** The fields of a digital document. */
export const digitalDocumentFields = (): Fields => ({
  ...creativeWorkFields(),
  hasDigitalDocumentPermission: some(thingOf('DigitalDocumentPermission')),
});

/** The fields of a digital document permission. */
export interface DigitalDocumentPermissionFields extends ThingFields {
  /** [grantee](https://schema.org/grantee). */
  grantee?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
  /** [permissionType](https://schema.org/permissionType). */
  permissionType?: OneOrMany<DigitalDocumentPermissionType>;
}
/** The fields of a digital document permission. */
export const digitalDocumentPermissionFields = (): Fields => ({
  ...thingFields(),
  grantee: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
  permissionType: some(DigitalDocumentPermissionType),
});

/** The fields of a donate action. */
export interface DonateActionFields extends TransferActionFields {
  /** [price](https://schema.org/price). */
  price?: OneOrMany<number | string>;
  /** [priceCurrency](https://schema.org/priceCurrency). */
  priceCurrency?: OneOrMany<string>;
  /** [priceSpecification](https://schema.org/priceSpecification). */
  priceSpecification?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a donate action. */
export const donateActionFields = (): Fields => ({
  ...transferActionFields(),
  price: some(number, text),
  priceCurrency: some(text),
  priceSpecification: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of an education event. */
export interface EducationEventFields extends EventFields {
  /** [assesses](https://schema.org/assesses). */
  assesses?: OneOrMany<string | AnyThing>;
  /** [educationalLevel](https://schema.org/educationalLevel). */
  educationalLevel?: OneOrMany<string | AnyThing>;
  /** [teaches](https://schema.org/teaches). */
  teaches?: OneOrMany<string | AnyThing>;
}
/** The fields of an education event. */
export const educationEventFields = (): Fields => ({
  ...eventFields(),
  assesses: some(text, thingOf('DefinedTerm')),
  educationalLevel: some(text, thingOf('DefinedTerm')),
  teaches: some(text, thingOf('DefinedTerm')),
});

/** The fields of an educational audience. */
export interface EducationalAudienceFields extends AudienceFields {
  /** [educationalRole](https://schema.org/educationalRole). */
  educationalRole?: OneOrMany<string>;
}
/** The fields of an educational audience. */
export const educationalAudienceFields = (): Fields => ({
  ...audienceFields(),
  educationalRole: some(text),
});

/** The fields of an educational occupational credential. */
export interface EducationalOccupationalCredentialFields extends CredentialFields {
  /** [competencyRequired](https://schema.org/competencyRequired). */
  competencyRequired?: OneOrMany<string | AnyThing>;
  /** [educationalLevel](https://schema.org/educationalLevel). */
  educationalLevel?: OneOrMany<string | AnyThing>;
}
/** The fields of an educational occupational credential. */
export const educationalOccupationalCredentialFields = (): Fields => ({
  ...credentialFields(),
  competencyRequired: some(text, thingOf('DefinedTerm')),
  educationalLevel: some(text, thingOf('DefinedTerm')),
});

/** The fields of an educational occupational program. */
export interface EducationalOccupationalProgramFields extends ThingFields {
  /** [applicationDeadline](https://schema.org/applicationDeadline). */
  applicationDeadline?: OneOrMany<string>;
  /** [applicationStartDate](https://schema.org/applicationStartDate). */
  applicationStartDate?: OneOrMany<string>;
  /** [dayOfWeek](https://schema.org/dayOfWeek). */
  dayOfWeek?: OneOrMany<DayOfWeek>;
  /** [educationalCredentialAwarded](https://schema.org/educationalCredentialAwarded). */
  educationalCredentialAwarded?: OneOrMany<string | AnyThing>;
  /** [educationalProgramMode](https://schema.org/educationalProgramMode). */
  educationalProgramMode?: OneOrMany<string>;
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [financialAidEligible](https://schema.org/financialAidEligible). */
  financialAidEligible?: OneOrMany<string | AnyThing>;
  /** [hasCourse](https://schema.org/hasCourse). */
  hasCourse?: OneOrMany<AnyThing>;
  /** [maximumEnrollment](https://schema.org/maximumEnrollment). */
  maximumEnrollment?: OneOrMany<number>;
  /** [numberOfCredits](https://schema.org/numberOfCredits). */
  numberOfCredits?: OneOrMany<number | AnyThing>;
  /** [occupationalCategory](https://schema.org/occupationalCategory). */
  occupationalCategory?: OneOrMany<string | AnyThing>;
  /** [occupationalCredentialAwarded](https://schema.org/occupationalCredentialAwarded). */
  occupationalCredentialAwarded?: OneOrMany<string | AnyThing>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [programPrerequisites](https://schema.org/programPrerequisites). */
  programPrerequisites?: OneOrMany<string | AnyThing>;
  /** [programType](https://schema.org/programType). */
  programType?: OneOrMany<string | AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [salaryUponCompletion](https://schema.org/salaryUponCompletion). */
  salaryUponCompletion?: OneOrMany<MonetaryAmountDistribution>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
  /** [termDuration](https://schema.org/termDuration). */
  termDuration?: OneOrMany<string>;
  /** [termsPerYear](https://schema.org/termsPerYear). */
  termsPerYear?: OneOrMany<number>;
  /** [timeOfDay](https://schema.org/timeOfDay). */
  timeOfDay?: OneOrMany<string>;
  /** [timeToComplete](https://schema.org/timeToComplete). */
  timeToComplete?: OneOrMany<string>;
  /** [trainingSalary](https://schema.org/trainingSalary). */
  trainingSalary?: OneOrMany<MonetaryAmountDistribution>;
  /** [typicalCreditsPerTerm](https://schema.org/typicalCreditsPerTerm). */
  typicalCreditsPerTerm?: OneOrMany<number | AnyThing>;
}
/** The fields of an educational occupational program. */
export const educationalOccupationalProgramFields = (): Fields => ({
  ...thingFields(),
  applicationDeadline: some(text),
  applicationStartDate: some(date),
  dayOfWeek: some(DayOfWeek),
  educationalCredentialAwarded: some(text, thingOf('EducationalOccupationalCredential')),
  educationalProgramMode: some(text),
  endDate: some(date, dateTime),
  financialAidEligible: some(text, thingOf('DefinedTerm')),
  hasCourse: some(thingOf('Course')),
  maximumEnrollment: some(number),
  numberOfCredits: some(number, thingOf('StructuredValue')),
  occupationalCategory: some(text, thingOf('CategoryCode')),
  occupationalCredentialAwarded: some(text, thingOf('EducationalOccupationalCredential')),
  offers: some(thingOf('Demand', 'Offer')),
  programPrerequisites: some(text, thingOf('AlignmentObject', 'Course', 'EducationalOccupationalCredential')),
  programType: some(text, thingOf('DefinedTerm')),
  provider: some(thingOf('Organization', 'Person')),
  salaryUponCompletion: some(MonetaryAmountDistribution),
  startDate: some(date, dateTime),
  termDuration: some(duration),
  termsPerYear: some(number),
  timeOfDay: some(text),
  timeToComplete: some(duration),
  trainingSalary: some(MonetaryAmountDistribution),
  typicalCreditsPerTerm: some(number, thingOf('StructuredValue')),
});

/** The fields of an educational organization. */
export interface EducationalOrganizationFields extends CivicStructureFields, OrganizationFields {
  /** [alumni](https://schema.org/alumni). */
  alumni?: OneOrMany<AnyThing>;
}
/** The fields of an educational organization. */
export const educationalOrganizationFields = (): Fields => ({
  ...civicStructureFields(),
  ...organizationFields(),
  alumni: some(thingOf('Person')),
});

/** The fields of an employee role. */
export interface EmployeeRoleFields extends OrganizationRoleFields {
  /** [baseSalary](https://schema.org/baseSalary). */
  baseSalary?: OneOrMany<
    | number
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | MonetaryAmount
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [salaryCurrency](https://schema.org/salaryCurrency). */
  salaryCurrency?: OneOrMany<string>;
}
/** The fields of an employee role. */
export const employeeRoleFields = (): Fields => ({
  ...organizationRoleFields(),
  baseSalary: some(
    number,
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    MonetaryAmount,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  salaryCurrency: some(text),
});

/** The fields of an endorse action. */
export interface EndorseActionFields extends ActionFields {
  /** [endorsee](https://schema.org/endorsee). */
  endorsee?: OneOrMany<AnyThing>;
}
/** The fields of an endorse action. */
export const endorseActionFields = (): Fields => ({
  ...actionFields(),
  endorsee: some(thingOf('Organization', 'Person')),
});

/** The fields of an energy consumption details. */
export interface EnergyConsumptionDetailsFields extends ThingFields {
  /** [energyEfficiencyScaleMax](https://schema.org/energyEfficiencyScaleMax). */
  energyEfficiencyScaleMax?: OneOrMany<EUEnergyEfficiencyEnumeration>;
  /** [energyEfficiencyScaleMin](https://schema.org/energyEfficiencyScaleMin). */
  energyEfficiencyScaleMin?: OneOrMany<EUEnergyEfficiencyEnumeration>;
  /** [hasEnergyEfficiencyCategory](https://schema.org/hasEnergyEfficiencyCategory). */
  hasEnergyEfficiencyCategory?: OneOrMany<AnyThing>;
}
/** The fields of an energy consumption details. */
export const energyConsumptionDetailsFields = (): Fields => ({
  ...thingFields(),
  energyEfficiencyScaleMax: some(EUEnergyEfficiencyEnumeration),
  energyEfficiencyScaleMin: some(EUEnergyEfficiencyEnumeration),
  hasEnergyEfficiencyCategory: some(thingOf('EnergyEfficiencyEnumeration')),
});

/** The fields of an entry point. */
export interface EntryPointFields extends ThingFields {
  /** [actionApplication](https://schema.org/actionApplication). */
  actionApplication?: OneOrMany<AnyThing>;
  /** [actionPlatform](https://schema.org/actionPlatform). */
  actionPlatform?: OneOrMany<string>;
  /** [contentType](https://schema.org/contentType). */
  contentType?: OneOrMany<string>;
  /** [encodingType](https://schema.org/encodingType). */
  encodingType?: OneOrMany<string>;
  /** [httpMethod](https://schema.org/httpMethod). */
  httpMethod?: OneOrMany<string>;
  /** [urlTemplate](https://schema.org/urlTemplate). */
  urlTemplate?: OneOrMany<string>;
}
/** The fields of an entry point. */
export const entryPointFields = (): Fields => ({
  ...thingFields(),
  actionApplication: some(thingOf('SoftwareApplication')),
  actionPlatform: some(text),
  contentType: some(text),
  encodingType: some(text),
  httpMethod: some(text),
  urlTemplate: some(text),
});

/** The fields of an episode. */
export interface EpisodeFields extends CreativeWorkFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [episodeNumber](https://schema.org/episodeNumber). */
  episodeNumber?: OneOrMany<number | string>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [partOfSeason](https://schema.org/partOfSeason). */
  partOfSeason?: OneOrMany<AnyThing>;
  /** [partOfSeries](https://schema.org/partOfSeries). */
  partOfSeries?: OneOrMany<AnyThing>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of an episode. */
export const episodeFields = (): Fields => ({
  ...creativeWorkFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  director: some(thingOf('Person')),
  duration: some(duration, Observation, QuantitativeValue),
  episodeNumber: some(number, text),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  partOfSeason: some(thingOf('CreativeWorkSeason')),
  partOfSeries: some(thingOf('CreativeWorkSeries')),
  productionCompany: some(thingOf('Organization')),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of an event. */
export interface EventFields extends ThingFields {
  /** [about](https://schema.org/about). */
  about?: OneOrMany<AnyThing>;
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [attendee](https://schema.org/attendee). */
  attendee?: OneOrMany<AnyThing>;
  /** [audience](https://schema.org/audience). */
  audience?: OneOrMany<AnyThing>;
  /** [composer](https://schema.org/composer). */
  composer?: OneOrMany<AnyThing>;
  /** [contributor](https://schema.org/contributor). */
  contributor?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [doorTime](https://schema.org/doorTime). */
  doorTime?: OneOrMany<string>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [eventAttendanceMode](https://schema.org/eventAttendanceMode). */
  eventAttendanceMode?: OneOrMany<EventAttendanceModeEnumeration>;
  /** [eventSchedule](https://schema.org/eventSchedule). */
  eventSchedule?: OneOrMany<Schedule>;
  /** [eventStatus](https://schema.org/eventStatus). */
  eventStatus?: OneOrMany<EventStatusType>;
  /** [funder](https://schema.org/funder). */
  funder?: OneOrMany<AnyThing>;
  /** [funding](https://schema.org/funding). */
  funding?: OneOrMany<AnyThing>;
  /** [hasParticipationOffer](https://schema.org/hasParticipationOffer). */
  hasParticipationOffer?: OneOrMany<AnyThing>;
  /** [hasSponsorshipOffer](https://schema.org/hasSponsorshipOffer). */
  hasSponsorshipOffer?: OneOrMany<AnyThing>;
  /** [inLanguage](https://schema.org/inLanguage). */
  inLanguage?: OneOrMany<string | AnyThing>;
  /** [isAccessibleForFree](https://schema.org/isAccessibleForFree). */
  isAccessibleForFree?: OneOrMany<boolean>;
  /** [keywords](https://schema.org/keywords). */
  keywords?: OneOrMany<string | AnyThing>;
  /** [location](https://schema.org/location). */
  location?: OneOrMany<string | PostalAddress | AnyThing>;
  /** [maximumAttendeeCapacity](https://schema.org/maximumAttendeeCapacity). */
  maximumAttendeeCapacity?: OneOrMany<number>;
  /** [maximumPhysicalAttendeeCapacity](https://schema.org/maximumPhysicalAttendeeCapacity). */
  maximumPhysicalAttendeeCapacity?: OneOrMany<number>;
  /** [maximumVirtualAttendeeCapacity](https://schema.org/maximumVirtualAttendeeCapacity). */
  maximumVirtualAttendeeCapacity?: OneOrMany<number>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [organizer](https://schema.org/organizer). */
  organizer?: OneOrMany<AnyThing>;
  /** [performer](https://schema.org/performer). */
  performer?: OneOrMany<AnyThing>;
  /** [previousStartDate](https://schema.org/previousStartDate). */
  previousStartDate?: OneOrMany<string>;
  /** [recordedIn](https://schema.org/recordedIn). */
  recordedIn?: OneOrMany<AnyThing>;
  /** [remainingAttendeeCapacity](https://schema.org/remainingAttendeeCapacity). */
  remainingAttendeeCapacity?: OneOrMany<number>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [sponsor](https://schema.org/sponsor). */
  sponsor?: OneOrMany<AnyThing>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
  /** [subEvent](https://schema.org/subEvent). */
  subEvent?: OneOrMany<AnyThing>;
  /** [superEvent](https://schema.org/superEvent). */
  superEvent?: OneOrMany<AnyThing>;
  /** [translator](https://schema.org/translator). */
  translator?: OneOrMany<AnyThing>;
  /** [typicalAgeRange](https://schema.org/typicalAgeRange). */
  typicalAgeRange?: OneOrMany<string>;
  /** [workFeatured](https://schema.org/workFeatured). */
  workFeatured?: OneOrMany<AnyThing>;
  /** [workPerformed](https://schema.org/workPerformed). */
  workPerformed?: OneOrMany<AnyThing>;
}
/** The fields of an event. */
export const eventFields = (): Fields => ({
  ...thingFields(),
  about: some(thingOf('Thing')),
  actor: some(thingOf('PerformingGroup', 'Person')),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  attendee: some(thingOf('Organization', 'Person')),
  audience: some(thingOf('Audience')),
  composer: some(thingOf('Organization', 'Person')),
  contributor: some(thingOf('Organization', 'Person')),
  director: some(thingOf('Person')),
  doorTime: some(dateTime, time),
  duration: some(duration, Observation, QuantitativeValue),
  endDate: some(date, dateTime),
  eventAttendanceMode: some(EventAttendanceModeEnumeration),
  eventSchedule: some(Schedule),
  eventStatus: some(EventStatusType),
  funder: some(thingOf('Organization', 'Person')),
  funding: some(thingOf('Grant')),
  hasParticipationOffer: some(thingOf('Offer')),
  hasSponsorshipOffer: some(thingOf('Offer')),
  inLanguage: some(text, thingOf('Language')),
  isAccessibleForFree: some(yesOrNo),
  keywords: some(text, thingOf('DefinedTerm')),
  location: some(text, PostalAddress, thingOf('Place', 'VirtualLocation')),
  maximumAttendeeCapacity: some(number),
  maximumPhysicalAttendeeCapacity: some(number),
  maximumVirtualAttendeeCapacity: some(number),
  offers: some(thingOf('Demand', 'Offer')),
  organizer: some(thingOf('Organization', 'Person')),
  performer: some(thingOf('Organization', 'Person')),
  previousStartDate: some(date, dateTime),
  recordedIn: some(thingOf('CreativeWork')),
  remainingAttendeeCapacity: some(number),
  review: some(thingOf('Review')),
  sponsor: some(thingOf('Organization', 'Person')),
  startDate: some(date, dateTime),
  subEvent: some(thingOf('Event')),
  superEvent: some(thingOf('Event')),
  translator: some(thingOf('Organization', 'Person')),
  typicalAgeRange: some(text),
  workFeatured: some(thingOf('CreativeWork')),
  workPerformed: some(thingOf('CreativeWork')),
});

/** The fields of an exercise action. */
export interface ExerciseActionFields extends PlayActionFields {
  /** [diet](https://schema.org/diet). */
  diet?: OneOrMany<AnyThing>;
  /** [distance](https://schema.org/distance). */
  distance?: OneOrMany<string>;
  /** [exerciseCourse](https://schema.org/exerciseCourse). */
  exerciseCourse?: OneOrMany<AnyThing>;
  /** [exercisePlan](https://schema.org/exercisePlan). */
  exercisePlan?: OneOrMany<AnyThing>;
  /** [exerciseRelatedDiet](https://schema.org/exerciseRelatedDiet). */
  exerciseRelatedDiet?: OneOrMany<AnyThing>;
  /** [exerciseType](https://schema.org/exerciseType). */
  exerciseType?: OneOrMany<string>;
  /** [fromLocation](https://schema.org/fromLocation). */
  fromLocation?: OneOrMany<AnyThing>;
  /** [opponent](https://schema.org/opponent). */
  opponent?: OneOrMany<AnyThing>;
  /** [sportsActivityLocation](https://schema.org/sportsActivityLocation). */
  sportsActivityLocation?: OneOrMany<AnyThing>;
  /** [sportsEvent](https://schema.org/sportsEvent). */
  sportsEvent?: OneOrMany<AnyThing>;
  /** [sportsTeam](https://schema.org/sportsTeam). */
  sportsTeam?: OneOrMany<AnyThing>;
  /** [toLocation](https://schema.org/toLocation). */
  toLocation?: OneOrMany<AnyThing>;
}
/** The fields of an exercise action. */
export const exerciseActionFields = (): Fields => ({
  ...playActionFields(),
  diet: some(thingOf('Diet')),
  distance: some(text),
  exerciseCourse: some(thingOf('Place')),
  exercisePlan: some(thingOf('ExercisePlan')),
  exerciseRelatedDiet: some(thingOf('Diet')),
  exerciseType: some(text),
  fromLocation: some(thingOf('Place')),
  opponent: some(thingOf('Person')),
  sportsActivityLocation: some(thingOf('SportsActivityLocation')),
  sportsEvent: some(thingOf('SportsEvent')),
  sportsTeam: some(thingOf('SportsTeam')),
  toLocation: some(thingOf('Place')),
});

/** The fields of a financial incentive. */
export interface FinancialIncentiveFields extends ThingFields {
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [eligibleWithSupplier](https://schema.org/eligibleWithSupplier). */
  eligibleWithSupplier?: OneOrMany<AnyThing>;
  /** [incentiveAmount](https://schema.org/incentiveAmount). */
  incentiveAmount?: OneOrMany<Observation | QuantitativeValue | UnitPriceSpecification | AnyThing>;
  /** [incentiveStatus](https://schema.org/incentiveStatus). */
  incentiveStatus?: OneOrMany<IncentiveStatus>;
  /** [incentiveType](https://schema.org/incentiveType). */
  incentiveType?: OneOrMany<IncentiveType>;
  /** [incentivizedItem](https://schema.org/incentivizedItem). */
  incentivizedItem?: OneOrMany<AnyThing>;
  /** [incomeLimit](https://schema.org/incomeLimit). */
  incomeLimit?: OneOrMany<string | MonetaryAmount>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [publisher](https://schema.org/publisher). */
  publisher?: OneOrMany<AnyThing>;
  /** [purchasePriceLimit](https://schema.org/purchasePriceLimit). */
  purchasePriceLimit?: OneOrMany<MonetaryAmount>;
  /** [purchaseType](https://schema.org/purchaseType). */
  purchaseType?: OneOrMany<PurchaseType>;
  /** [qualifiedExpense](https://schema.org/qualifiedExpense). */
  qualifiedExpense?: OneOrMany<IncentiveQualifiedExpenseType>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
}
/** The fields of a financial incentive. */
export const financialIncentiveFields = (): Fields => ({
  ...thingFields(),
  areaServed: some(text, GeoCircle, GeoShape, thingOf('AdministrativeArea', 'Place')),
  eligibleWithSupplier: some(thingOf('Organization')),
  incentiveAmount: some(Observation, QuantitativeValue, UnitPriceSpecification, thingOf('LoanOrCredit')),
  incentiveStatus: some(IncentiveStatus),
  incentiveType: some(IncentiveType),
  incentivizedItem: some(thingOf('DefinedTerm', 'Product')),
  incomeLimit: some(text, MonetaryAmount),
  provider: some(thingOf('Organization', 'Person')),
  publisher: some(thingOf('Organization', 'Person')),
  purchasePriceLimit: some(MonetaryAmount),
  purchaseType: some(PurchaseType),
  qualifiedExpense: some(IncentiveQualifiedExpenseType),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
});

/** The fields of a financial product. */
export interface FinancialProductFields extends ServiceFields {
  /** [annualPercentageRate](https://schema.org/annualPercentageRate). */
  annualPercentageRate?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [feesAndCommissionsSpecification](https://schema.org/feesAndCommissionsSpecification). */
  feesAndCommissionsSpecification?: OneOrMany<string>;
  /** [interestRate](https://schema.org/interestRate). */
  interestRate?: OneOrMany<number | Observation | QuantitativeValue>;
}
/** The fields of a financial product. */
export const financialProductFields = (): Fields => ({
  ...serviceFields(),
  annualPercentageRate: some(number, Observation, QuantitativeValue),
  feesAndCommissionsSpecification: some(text),
  interestRate: some(number, Observation, QuantitativeValue),
});

/** The fields of a financial service. */
export interface FinancialServiceFields extends LocalBusinessFields {
  /** [feesAndCommissionsSpecification](https://schema.org/feesAndCommissionsSpecification). */
  feesAndCommissionsSpecification?: OneOrMany<string>;
}
/** The fields of a financial service. */
export const financialServiceFields = (): Fields => ({
  ...localBusinessFields(),
  feesAndCommissionsSpecification: some(text),
});

/** The fields of a flight. */
export interface FlightFields extends TripFields {
  /** [aircraft](https://schema.org/aircraft). */
  aircraft?: OneOrMany<string | AnyThing>;
  /** [arrivalAirport](https://schema.org/arrivalAirport). */
  arrivalAirport?: OneOrMany<AnyThing>;
  /** [arrivalGate](https://schema.org/arrivalGate). */
  arrivalGate?: OneOrMany<string>;
  /** [arrivalTerminal](https://schema.org/arrivalTerminal). */
  arrivalTerminal?: OneOrMany<string>;
  /** [boardingPolicy](https://schema.org/boardingPolicy). */
  boardingPolicy?: OneOrMany<BoardingPolicyType>;
  /** [departureAirport](https://schema.org/departureAirport). */
  departureAirport?: OneOrMany<AnyThing>;
  /** [departureGate](https://schema.org/departureGate). */
  departureGate?: OneOrMany<string>;
  /** [departureTerminal](https://schema.org/departureTerminal). */
  departureTerminal?: OneOrMany<string>;
  /** [estimatedFlightDuration](https://schema.org/estimatedFlightDuration). */
  estimatedFlightDuration?: OneOrMany<string>;
  /** [flightDistance](https://schema.org/flightDistance). */
  flightDistance?: OneOrMany<string>;
  /** [flightNumber](https://schema.org/flightNumber). */
  flightNumber?: OneOrMany<string>;
  /** [mealService](https://schema.org/mealService). */
  mealService?: OneOrMany<string>;
  /** [seller](https://schema.org/seller). */
  seller?: OneOrMany<AnyThing>;
  /** [webCheckinTime](https://schema.org/webCheckinTime). */
  webCheckinTime?: OneOrMany<string>;
}
/** The fields of a flight. */
export const flightFields = (): Fields => ({
  ...tripFields(),
  aircraft: some(text, thingOf('Vehicle')),
  arrivalAirport: some(thingOf('Airport')),
  arrivalGate: some(text),
  arrivalTerminal: some(text),
  boardingPolicy: some(BoardingPolicyType),
  departureAirport: some(thingOf('Airport')),
  departureGate: some(text),
  departureTerminal: some(text),
  estimatedFlightDuration: some(text),
  flightDistance: some(text),
  flightNumber: some(text),
  mealService: some(text),
  seller: some(thingOf('Organization', 'Person')),
  webCheckinTime: some(dateTime),
});

/** The fields of a flight reservation. */
export interface FlightReservationFields extends ReservationFields {
  /** [boardingGroup](https://schema.org/boardingGroup). */
  boardingGroup?: OneOrMany<string>;
  /** [passengerPriorityStatus](https://schema.org/passengerPriorityStatus). */
  passengerPriorityStatus?: OneOrMany<string | AnyThing>;
  /** [passengerSequenceNumber](https://schema.org/passengerSequenceNumber). */
  passengerSequenceNumber?: OneOrMany<string>;
  /** [securityScreening](https://schema.org/securityScreening). */
  securityScreening?: OneOrMany<string>;
}
/** The fields of a flight reservation. */
export const flightReservationFields = (): Fields => ({
  ...reservationFields(),
  boardingGroup: some(text),
  passengerPriorityStatus: some(text, thingOf('QualitativeValue')),
  passengerSequenceNumber: some(text),
  securityScreening: some(text),
});

/** The fields of a floor plan. */
export interface FloorPlanFields extends ThingFields {
  /** [amenityFeature](https://schema.org/amenityFeature). */
  amenityFeature?: OneOrMany<LocationFeatureSpecification>;
  /** [floorSize](https://schema.org/floorSize). */
  floorSize?: OneOrMany<Observation | QuantitativeValue>;
  /** [isPlanForApartment](https://schema.org/isPlanForApartment). */
  isPlanForApartment?: OneOrMany<AnyThing>;
  /** [layoutImage](https://schema.org/layoutImage). */
  layoutImage?: OneOrMany<string | AnyThing>;
  /** [numberOfAccommodationUnits](https://schema.org/numberOfAccommodationUnits). */
  numberOfAccommodationUnits?: OneOrMany<Observation | QuantitativeValue>;
  /** [numberOfAvailableAccommodationUnits](https://schema.org/numberOfAvailableAccommodationUnits). */
  numberOfAvailableAccommodationUnits?: OneOrMany<Observation | QuantitativeValue>;
  /** [numberOfBathroomsTotal](https://schema.org/numberOfBathroomsTotal). */
  numberOfBathroomsTotal?: OneOrMany<number>;
  /** [numberOfBedrooms](https://schema.org/numberOfBedrooms). */
  numberOfBedrooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [numberOfFullBathrooms](https://schema.org/numberOfFullBathrooms). */
  numberOfFullBathrooms?: OneOrMany<number>;
  /** [numberOfPartialBathrooms](https://schema.org/numberOfPartialBathrooms). */
  numberOfPartialBathrooms?: OneOrMany<number>;
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [petsAllowed](https://schema.org/petsAllowed). */
  petsAllowed?: OneOrMany<boolean | string>;
}
/** The fields of a floor plan. */
export const floorPlanFields = (): Fields => ({
  ...thingFields(),
  amenityFeature: some(LocationFeatureSpecification),
  floorSize: some(Observation, QuantitativeValue),
  isPlanForApartment: some(thingOf('Accommodation')),
  layoutImage: some(text, thingOf('ImageObject')),
  numberOfAccommodationUnits: some(Observation, QuantitativeValue),
  numberOfAvailableAccommodationUnits: some(Observation, QuantitativeValue),
  numberOfBathroomsTotal: some(number),
  numberOfBedrooms: some(number, Observation, QuantitativeValue),
  numberOfFullBathrooms: some(number),
  numberOfPartialBathrooms: some(number),
  numberOfRooms: some(number, Observation, QuantitativeValue),
  petsAllowed: some(yesOrNo, text),
});

/** The fields of a follow action. */
export interface FollowActionFields extends ActionFields {
  /** [followee](https://schema.org/followee). */
  followee?: OneOrMany<AnyThing>;
}
/** The fields of a follow action. */
export const followActionFields = (): Fields => ({
  ...actionFields(),
  followee: some(thingOf('Organization', 'Person')),
});

/** The fields of a food establishment. */
export interface FoodEstablishmentFields extends LocalBusinessFields {
  /** [acceptsReservations](https://schema.org/acceptsReservations). */
  acceptsReservations?: OneOrMany<boolean | string>;
  /** [hasMenu](https://schema.org/hasMenu). */
  hasMenu?: OneOrMany<string | AnyThing>;
  /** [servesCuisine](https://schema.org/servesCuisine). */
  servesCuisine?: OneOrMany<string>;
  /** [starRating](https://schema.org/starRating). */
  starRating?: OneOrMany<AggregateRating | EmployerAggregateRating | EndorsementRating | Rating>;
}
/** The fields of a food establishment. */
export const foodEstablishmentFields = (): Fields => ({
  ...localBusinessFields(),
  acceptsReservations: some(yesOrNo, text),
  hasMenu: some(text, thingOf('Menu')),
  servesCuisine: some(text),
  starRating: some(AggregateRating, EmployerAggregateRating, EndorsementRating, Rating),
});

/** The fields of a food establishment reservation. */
export interface FoodEstablishmentReservationFields extends ReservationFields {
  /** [endTime](https://schema.org/endTime). */
  endTime?: OneOrMany<string>;
  /** [partySize](https://schema.org/partySize). */
  partySize?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [startTime](https://schema.org/startTime). */
  startTime?: OneOrMany<string>;
}
/** The fields of a food establishment reservation. */
export const foodEstablishmentReservationFields = (): Fields => ({
  ...reservationFields(),
  endTime: some(dateTime, time),
  partySize: some(number, Observation, QuantitativeValue),
  startTime: some(dateTime, time),
});

/** The fields of a game. */
export interface GameFields extends CreativeWorkFields {
  /** [characterAttribute](https://schema.org/characterAttribute). */
  characterAttribute?: OneOrMany<AnyThing>;
  /** [gameItem](https://schema.org/gameItem). */
  gameItem?: OneOrMany<AnyThing>;
  /** [gameLocation](https://schema.org/gameLocation). */
  gameLocation?: OneOrMany<string | PostalAddress | AnyThing>;
  /** [numberOfPlayers](https://schema.org/numberOfPlayers). */
  numberOfPlayers?: OneOrMany<Observation | QuantitativeValue>;
  /** [quest](https://schema.org/quest). */
  quest?: OneOrMany<AnyThing>;
}
/** The fields of a game. */
export const gameFields = (): Fields => ({
  ...creativeWorkFields(),
  characterAttribute: some(thingOf('Thing')),
  gameItem: some(thingOf('Thing')),
  gameLocation: some(text, PostalAddress, thingOf('Place')),
  numberOfPlayers: some(Observation, QuantitativeValue),
  quest: some(thingOf('Thing')),
});

/** The fields of a game server. */
export interface GameServerFields extends ThingFields {
  /** [game](https://schema.org/game). */
  game?: OneOrMany<AnyThing>;
  /** [playersOnline](https://schema.org/playersOnline). */
  playersOnline?: OneOrMany<number>;
  /** [serverStatus](https://schema.org/serverStatus). */
  serverStatus?: OneOrMany<GameServerStatus>;
}
/** The fields of a game server. */
export const gameServerFields = (): Fields => ({
  ...thingFields(),
  game: some(thingOf('VideoGame')),
  playersOnline: some(number),
  serverStatus: some(GameServerStatus),
});

/** The fields of a gene. */
export interface GeneFields extends BioChemEntityFields {
  /** [alternativeOf](https://schema.org/alternativeOf). */
  alternativeOf?: OneOrMany<AnyThing>;
  /** [encodesBioChemEntity](https://schema.org/encodesBioChemEntity). */
  encodesBioChemEntity?: OneOrMany<AnyThing>;
  /** [expressedIn](https://schema.org/expressedIn). */
  expressedIn?: OneOrMany<AnyThing>;
  /** [hasBioPolymerSequence](https://schema.org/hasBioPolymerSequence). */
  hasBioPolymerSequence?: OneOrMany<string>;
}
/** The fields of a gene. */
export const geneFields = (): Fields => ({
  ...bioChemEntityFields(),
  alternativeOf: some(thingOf('Gene')),
  encodesBioChemEntity: some(thingOf('BioChemEntity')),
  expressedIn: some(thingOf('AnatomicalStructure', 'AnatomicalSystem', 'BioChemEntity', 'DefinedTerm')),
  hasBioPolymerSequence: some(text),
});

/** The fields of a geospatial geometry. */
export interface GeospatialGeometryFields extends ThingFields {
  /** [geoContains](https://schema.org/geoContains). */
  geoContains?: OneOrMany<AnyThing>;
  /** [geoCoveredBy](https://schema.org/geoCoveredBy). */
  geoCoveredBy?: OneOrMany<AnyThing>;
  /** [geoCovers](https://schema.org/geoCovers). */
  geoCovers?: OneOrMany<AnyThing>;
  /** [geoCrosses](https://schema.org/geoCrosses). */
  geoCrosses?: OneOrMany<AnyThing>;
  /** [geoDisjoint](https://schema.org/geoDisjoint). */
  geoDisjoint?: OneOrMany<AnyThing>;
  /** [geoEquals](https://schema.org/geoEquals). */
  geoEquals?: OneOrMany<AnyThing>;
  /** [geoIntersects](https://schema.org/geoIntersects). */
  geoIntersects?: OneOrMany<AnyThing>;
  /** [geoOverlaps](https://schema.org/geoOverlaps). */
  geoOverlaps?: OneOrMany<AnyThing>;
  /** [geoTouches](https://schema.org/geoTouches). */
  geoTouches?: OneOrMany<AnyThing>;
  /** [geoWithin](https://schema.org/geoWithin). */
  geoWithin?: OneOrMany<AnyThing>;
}
/** The fields of a geospatial geometry. */
export const geospatialGeometryFields = (): Fields => ({
  ...thingFields(),
  geoContains: some(thingOf('GeospatialGeometry', 'Place')),
  geoCoveredBy: some(thingOf('GeospatialGeometry', 'Place')),
  geoCovers: some(thingOf('GeospatialGeometry', 'Place')),
  geoCrosses: some(thingOf('GeospatialGeometry', 'Place')),
  geoDisjoint: some(thingOf('GeospatialGeometry', 'Place')),
  geoEquals: some(thingOf('GeospatialGeometry', 'Place')),
  geoIntersects: some(thingOf('GeospatialGeometry', 'Place')),
  geoOverlaps: some(thingOf('GeospatialGeometry', 'Place')),
  geoTouches: some(thingOf('GeospatialGeometry', 'Place')),
  geoWithin: some(thingOf('GeospatialGeometry', 'Place')),
});

/** The fields of a give action. */
export interface GiveActionFields extends TransferActionFields {
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a give action. */
export const giveActionFields = (): Fields => ({
  ...transferActionFields(),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a government service. */
export interface GovernmentServiceFields extends ServiceFields {
  /** [jurisdiction](https://schema.org/jurisdiction). */
  jurisdiction?: OneOrMany<string | AnyThing>;
  /** [serviceOperator](https://schema.org/serviceOperator). */
  serviceOperator?: OneOrMany<AnyThing>;
}
/** The fields of a government service. */
export const governmentServiceFields = (): Fields => ({
  ...serviceFields(),
  jurisdiction: some(text, thingOf('AdministrativeArea')),
  serviceOperator: some(thingOf('Organization')),
});

/** The fields of a grant. */
export interface GrantFields extends ThingFields {
  /** [fundedItem](https://schema.org/fundedItem). */
  fundedItem?: OneOrMany<AnyThing>;
  /** [funder](https://schema.org/funder). */
  funder?: OneOrMany<AnyThing>;
  /** [sponsor](https://schema.org/sponsor). */
  sponsor?: OneOrMany<AnyThing>;
}
/** The fields of a grant. */
export const grantFields = (): Fields => ({
  ...thingFields(),
  fundedItem: some(
    thingOf('BioChemEntity', 'CreativeWork', 'Event', 'MedicalEntity', 'Organization', 'Person', 'Product')
  ),
  funder: some(thingOf('Organization', 'Person')),
  sponsor: some(thingOf('Organization', 'Person')),
});

/** The fields of a guide. */
export interface GuideFields extends CreativeWorkFields {
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [reviewAspect](https://schema.org/reviewAspect). */
  reviewAspect?: OneOrMany<string | AnyThing>;
}
/** The fields of a guide. */
export const guideFields = (): Fields => ({
  ...creativeWorkFields(),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  reviewAspect: some(text, thingOf('StructuredValue')),
});

/** The fields of a health insurance plan. */
export interface HealthInsurancePlanFields extends ThingFields {
  /** [benefitsSummaryUrl](https://schema.org/benefitsSummaryUrl). */
  benefitsSummaryUrl?: OneOrMany<string>;
  /** [contactPoint](https://schema.org/contactPoint). */
  contactPoint?: OneOrMany<ContactPoint | PostalAddress>;
  /** [healthPlanDrugOption](https://schema.org/healthPlanDrugOption). */
  healthPlanDrugOption?: OneOrMany<string>;
  /** [healthPlanDrugTier](https://schema.org/healthPlanDrugTier). */
  healthPlanDrugTier?: OneOrMany<string>;
  /** [healthPlanId](https://schema.org/healthPlanId). */
  healthPlanId?: OneOrMany<string>;
  /** [healthPlanMarketingUrl](https://schema.org/healthPlanMarketingUrl). */
  healthPlanMarketingUrl?: OneOrMany<string>;
  /** [includesHealthPlanFormulary](https://schema.org/includesHealthPlanFormulary). */
  includesHealthPlanFormulary?: OneOrMany<AnyThing>;
  /** [includesHealthPlanNetwork](https://schema.org/includesHealthPlanNetwork). */
  includesHealthPlanNetwork?: OneOrMany<AnyThing>;
  /** [usesHealthPlanIdStandard](https://schema.org/usesHealthPlanIdStandard). */
  usesHealthPlanIdStandard?: OneOrMany<string>;
}
/** The fields of a health insurance plan. */
export const healthInsurancePlanFields = (): Fields => ({
  ...thingFields(),
  benefitsSummaryUrl: some(text),
  contactPoint: some(ContactPoint, PostalAddress),
  healthPlanDrugOption: some(text),
  healthPlanDrugTier: some(text),
  healthPlanId: some(text),
  healthPlanMarketingUrl: some(text),
  includesHealthPlanFormulary: some(thingOf('HealthPlanFormulary')),
  includesHealthPlanNetwork: some(thingOf('HealthPlanNetwork')),
  usesHealthPlanIdStandard: some(text),
});

/** The fields of a health plan cost sharing specification. */
export interface HealthPlanCostSharingSpecificationFields extends ThingFields {
  /** [healthPlanCoinsuranceOption](https://schema.org/healthPlanCoinsuranceOption). */
  healthPlanCoinsuranceOption?: OneOrMany<string>;
  /** [healthPlanCoinsuranceRate](https://schema.org/healthPlanCoinsuranceRate). */
  healthPlanCoinsuranceRate?: OneOrMany<number>;
  /** [healthPlanCopay](https://schema.org/healthPlanCopay). */
  healthPlanCopay?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [healthPlanCopayOption](https://schema.org/healthPlanCopayOption). */
  healthPlanCopayOption?: OneOrMany<string>;
  /** [healthPlanPharmacyCategory](https://schema.org/healthPlanPharmacyCategory). */
  healthPlanPharmacyCategory?: OneOrMany<string>;
}
/** The fields of a health plan cost sharing specification. */
export const healthPlanCostSharingSpecificationFields = (): Fields => ({
  ...thingFields(),
  healthPlanCoinsuranceOption: some(text),
  healthPlanCoinsuranceRate: some(number),
  healthPlanCopay: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  healthPlanCopayOption: some(text),
  healthPlanPharmacyCategory: some(text),
});

/** The fields of a health plan formulary. */
export interface HealthPlanFormularyFields extends ThingFields {
  /** [healthPlanCostSharing](https://schema.org/healthPlanCostSharing). */
  healthPlanCostSharing?: OneOrMany<boolean | AnyThing>;
  /** [healthPlanDrugTier](https://schema.org/healthPlanDrugTier). */
  healthPlanDrugTier?: OneOrMany<string>;
  /** [offersPrescriptionByMail](https://schema.org/offersPrescriptionByMail). */
  offersPrescriptionByMail?: OneOrMany<boolean>;
}
/** The fields of a health plan formulary. */
export const healthPlanFormularyFields = (): Fields => ({
  ...thingFields(),
  healthPlanCostSharing: some(yesOrNo, thingOf('HealthPlanCostSharingSpecification')),
  healthPlanDrugTier: some(text),
  offersPrescriptionByMail: some(yesOrNo),
});

/** The fields of a health plan network. */
export interface HealthPlanNetworkFields extends ThingFields {
  /** [healthPlanCostSharing](https://schema.org/healthPlanCostSharing). */
  healthPlanCostSharing?: OneOrMany<boolean | AnyThing>;
  /** [healthPlanNetworkId](https://schema.org/healthPlanNetworkId). */
  healthPlanNetworkId?: OneOrMany<string>;
  /** [healthPlanNetworkTier](https://schema.org/healthPlanNetworkTier). */
  healthPlanNetworkTier?: OneOrMany<string>;
}
/** The fields of a health plan network. */
export const healthPlanNetworkFields = (): Fields => ({
  ...thingFields(),
  healthPlanCostSharing: some(yesOrNo, thingOf('HealthPlanCostSharingSpecification')),
  healthPlanNetworkId: some(text),
  healthPlanNetworkTier: some(text),
});

/** The fields of a health topic content. */
export interface HealthTopicContentFields extends CreativeWorkFields {
  /** [hasHealthAspect](https://schema.org/hasHealthAspect). */
  hasHealthAspect?: OneOrMany<HealthAspectEnumeration>;
}
/** The fields of a health topic content. */
export const healthTopicContentFields = (): Fields => ({
  ...creativeWorkFields(),
  hasHealthAspect: some(HealthAspectEnumeration),
});

/** The fields of a hospital. */
export interface HospitalFields extends CivicStructureFields, LocalBusinessFields, MedicalOrganizationFields {
  /** [availableService](https://schema.org/availableService). */
  availableService?: OneOrMany<AnyThing>;
  /** [healthcareReportingData](https://schema.org/healthcareReportingData). */
  healthcareReportingData?: OneOrMany<CDCPMDRecord | AnyThing>;
  /** [medicalSpecialty](https://schema.org/medicalSpecialty). */
  medicalSpecialty?: OneOrMany<MedicalSpecialty>;
}
/** The fields of a hospital. */
export const hospitalFields = (): Fields => ({
  ...civicStructureFields(),
  ...localBusinessFields(),
  ...medicalOrganizationFields(),
  availableService: some(thingOf('MedicalProcedure', 'MedicalTest', 'MedicalTherapy')),
  healthcareReportingData: some(CDCPMDRecord, thingOf('Dataset')),
  medicalSpecialty: some(MedicalSpecialty),
});

/** The fields of a hotel room. */
export interface HotelRoomFields extends AccommodationFields {
  /** [bed](https://schema.org/bed). */
  bed?: OneOrMany<string | AnyThing>;
  /** [occupancy](https://schema.org/occupancy). */
  occupancy?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a hotel room. */
export const hotelRoomFields = (): Fields => ({
  ...accommodationFields(),
  bed: some(text, thingOf('BedDetails', 'BedType')),
  occupancy: some(Observation, QuantitativeValue),
});

/** The fields of a house. */
export interface HouseFields extends AccommodationFields {
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
}
/** The fields of a house. */
export const houseFields = (): Fields => ({
  ...accommodationFields(),
  numberOfRooms: some(number, Observation, QuantitativeValue),
});

/** The fields of a how to. */
export interface HowToFields extends CreativeWorkFields {
  /** [estimatedCost](https://schema.org/estimatedCost). */
  estimatedCost?: OneOrMany<string | MonetaryAmount>;
  /** [performTime](https://schema.org/performTime). */
  performTime?: OneOrMany<string>;
  /** [prepTime](https://schema.org/prepTime). */
  prepTime?: OneOrMany<string>;
  /** [step](https://schema.org/step). */
  step?: OneOrMany<string | AnyThing>;
  /** [supply](https://schema.org/supply). */
  supply?: OneOrMany<string | AnyThing>;
  /** [tool](https://schema.org/tool). */
  tool?: OneOrMany<string | AnyThing>;
  /** [totalTime](https://schema.org/totalTime). */
  totalTime?: OneOrMany<string>;
  /** [yield](https://schema.org/yield). */
  yield?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a how to. */
export const howToFields = (): Fields => ({
  ...creativeWorkFields(),
  estimatedCost: some(text, MonetaryAmount),
  performTime: some(duration),
  prepTime: some(duration),
  step: some(text, thingOf('CreativeWork', 'HowToSection', 'HowToStep')),
  supply: some(text, thingOf('HowToSupply')),
  tool: some(text, thingOf('HowToTool')),
  totalTime: some(duration),
  yield: some(text, Observation, QuantitativeValue),
});

/** The fields of a how to direction. */
export interface HowToDirectionFields extends CreativeWorkFields, ListItemFields {
  /** [afterMedia](https://schema.org/afterMedia). */
  afterMedia?: OneOrMany<string | AnyThing>;
  /** [beforeMedia](https://schema.org/beforeMedia). */
  beforeMedia?: OneOrMany<string | AnyThing>;
  /** [duringMedia](https://schema.org/duringMedia). */
  duringMedia?: OneOrMany<string | AnyThing>;
  /** [performTime](https://schema.org/performTime). */
  performTime?: OneOrMany<string>;
  /** [prepTime](https://schema.org/prepTime). */
  prepTime?: OneOrMany<string>;
  /** [supply](https://schema.org/supply). */
  supply?: OneOrMany<string | AnyThing>;
  /** [tool](https://schema.org/tool). */
  tool?: OneOrMany<string | AnyThing>;
  /** [totalTime](https://schema.org/totalTime). */
  totalTime?: OneOrMany<string>;
}
/** The fields of a how to direction. */
export const howToDirectionFields = (): Fields => ({
  ...creativeWorkFields(),
  ...listItemFields(),
  afterMedia: some(text, thingOf('MediaObject')),
  beforeMedia: some(text, thingOf('MediaObject')),
  duringMedia: some(text, thingOf('MediaObject')),
  performTime: some(duration),
  prepTime: some(duration),
  supply: some(text, thingOf('HowToSupply')),
  tool: some(text, thingOf('HowToTool')),
  totalTime: some(duration),
});

/** The fields of a how to item. */
export interface HowToItemFields extends ListItemFields {
  /** [requiredQuantity](https://schema.org/requiredQuantity). */
  requiredQuantity?: OneOrMany<number | string | Observation | QuantitativeValue>;
}
/** The fields of a how to item. */
export const howToItemFields = (): Fields => ({
  ...listItemFields(),
  requiredQuantity: some(number, text, Observation, QuantitativeValue),
});

/** The fields of a how to supply. */
export interface HowToSupplyFields extends HowToItemFields {
  /** [estimatedCost](https://schema.org/estimatedCost). */
  estimatedCost?: OneOrMany<string | MonetaryAmount>;
}
/** The fields of a how to supply. */
export const howToSupplyFields = (): Fields => ({
  ...howToItemFields(),
  estimatedCost: some(text, MonetaryAmount),
});

/** The fields of a hyper toc. */
export interface HyperTocFields extends CreativeWorkFields {
  /** [associatedMedia](https://schema.org/associatedMedia). */
  associatedMedia?: OneOrMany<AnyThing>;
  /** [tocEntry](https://schema.org/tocEntry). */
  tocEntry?: OneOrMany<AnyThing>;
}
/** The fields of a hyper toc. */
export const hyperTocFields = (): Fields => ({
  ...creativeWorkFields(),
  associatedMedia: some(thingOf('MediaObject')),
  tocEntry: some(thingOf('HyperTocEntry')),
});

/** The fields of a hyper toc entry. */
export interface HyperTocEntryFields extends CreativeWorkFields {
  /** [associatedMedia](https://schema.org/associatedMedia). */
  associatedMedia?: OneOrMany<AnyThing>;
  /** [tocContinuation](https://schema.org/tocContinuation). */
  tocContinuation?: OneOrMany<AnyThing>;
  /** [utterances](https://schema.org/utterances). */
  utterances?: OneOrMany<string>;
}
/** The fields of a hyper toc entry. */
export const hyperTocEntryFields = (): Fields => ({
  ...creativeWorkFields(),
  associatedMedia: some(thingOf('MediaObject')),
  tocContinuation: some(thingOf('HyperTocEntry')),
  utterances: some(text),
});

/** The fields of an image object. */
export interface ImageObjectFields extends MediaObjectFields {
  /** [caption](https://schema.org/caption). */
  caption?: OneOrMany<string | AnyThing>;
  /** [embeddedTextCaption](https://schema.org/embeddedTextCaption). */
  embeddedTextCaption?: OneOrMany<string>;
  /** [exifData](https://schema.org/exifData). */
  exifData?: OneOrMany<string | LocationFeatureSpecification | PropertyValue>;
  /** [representativeOfPage](https://schema.org/representativeOfPage). */
  representativeOfPage?: OneOrMany<boolean>;
}
/** The fields of an image object. */
export const imageObjectFields = (): Fields => ({
  ...mediaObjectFields(),
  caption: some(text, thingOf('MediaObject')),
  embeddedTextCaption: some(text),
  exifData: some(text, LocationFeatureSpecification, PropertyValue),
  representativeOfPage: some(yesOrNo),
});

/** The fields of an individual physician. */
export interface IndividualPhysicianFields extends PhysicianFields {
  /** [practicesAt](https://schema.org/practicesAt). */
  practicesAt?: OneOrMany<AnyThing>;
}
/** The fields of an individual physician. */
export const individualPhysicianFields = (): Fields => ({
  ...physicianFields(),
  practicesAt: some(thingOf('MedicalOrganization')),
});

/** The fields of an individual product. */
export interface IndividualProductFields extends ProductFields {
  /** [serialNumber](https://schema.org/serialNumber). */
  serialNumber?: OneOrMany<string>;
}
/** The fields of an individual product. */
export const individualProductFields = (): Fields => ({
  ...productFields(),
  serialNumber: some(text),
});

/** The fields of an inform action. */
export interface InformActionFields extends CommunicateActionFields {
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
}
/** The fields of an inform action. */
export const informActionFields = (): Fields => ({
  ...communicateActionFields(),
  event: some(thingOf('Event')),
});

/** The fields of an insert action. */
export interface InsertActionFields extends UpdateActionFields {
  /** [toLocation](https://schema.org/toLocation). */
  toLocation?: OneOrMany<AnyThing>;
}
/** The fields of an insert action. */
export const insertActionFields = (): Fields => ({
  ...updateActionFields(),
  toLocation: some(thingOf('Place')),
});

/** The fields of an investment or deposit. */
export interface InvestmentOrDepositFields extends FinancialProductFields {
  /** [amount](https://schema.org/amount). */
  amount?: OneOrMany<number | MonetaryAmount>;
}
/** The fields of an investment or deposit. */
export const investmentOrDepositFields = (): Fields => ({
  ...financialProductFields(),
  amount: some(number, MonetaryAmount),
});

/** The fields of an invite action. */
export interface InviteActionFields extends CommunicateActionFields {
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
}
/** The fields of an invite action. */
export const inviteActionFields = (): Fields => ({
  ...communicateActionFields(),
  event: some(thingOf('Event')),
});

/** The fields of an invoice. */
export interface InvoiceFields extends ThingFields {
  /** [accountId](https://schema.org/accountId). */
  accountId?: OneOrMany<string>;
  /** [billingPeriod](https://schema.org/billingPeriod). */
  billingPeriod?: OneOrMany<string>;
  /** [broker](https://schema.org/broker). */
  broker?: OneOrMany<AnyThing>;
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [confirmationNumber](https://schema.org/confirmationNumber). */
  confirmationNumber?: OneOrMany<string>;
  /** [customer](https://schema.org/customer). */
  customer?: OneOrMany<AnyThing>;
  /** [minimumPaymentDue](https://schema.org/minimumPaymentDue). */
  minimumPaymentDue?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | MonetaryAmount
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [paymentDueDate](https://schema.org/paymentDueDate). */
  paymentDueDate?: OneOrMany<string>;
  /** [paymentMethod](https://schema.org/paymentMethod). */
  paymentMethod?: OneOrMany<string | AnyThing>;
  /** [paymentMethodId](https://schema.org/paymentMethodId). */
  paymentMethodId?: OneOrMany<string>;
  /** [paymentStatus](https://schema.org/paymentStatus). */
  paymentStatus?: OneOrMany<string>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [referencesOrder](https://schema.org/referencesOrder). */
  referencesOrder?: OneOrMany<AnyThing>;
  /** [scheduledPaymentDate](https://schema.org/scheduledPaymentDate). */
  scheduledPaymentDate?: OneOrMany<string>;
  /** [totalPaymentDue](https://schema.org/totalPaymentDue). */
  totalPaymentDue?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | MonetaryAmount
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
}
/** The fields of an invoice. */
export const invoiceFields = (): Fields => ({
  ...thingFields(),
  accountId: some(text),
  billingPeriod: some(duration),
  broker: some(thingOf('Organization', 'Person')),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  confirmationNumber: some(text),
  customer: some(thingOf('Organization', 'Person')),
  minimumPaymentDue: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    MonetaryAmount,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  paymentDueDate: some(date, dateTime),
  paymentMethod: some(text, thingOf('PaymentMethod')),
  paymentMethodId: some(text),
  paymentStatus: some(text),
  provider: some(thingOf('Organization', 'Person')),
  referencesOrder: some(thingOf('Order')),
  scheduledPaymentDate: some(date),
  totalPaymentDue: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    MonetaryAmount,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
});

/** The fields of an item list. */
export interface ItemListFields extends ThingFields {
  /** [aggregateElement](https://schema.org/aggregateElement). */
  aggregateElement?: OneOrMany<AnyThing>;
  /** [itemListElement](https://schema.org/itemListElement). */
  itemListElement?: OneOrMany<string | AnyThing>;
  /** [itemListOrder](https://schema.org/itemListOrder). */
  itemListOrder?: OneOrMany<string>;
  /** [numberOfItems](https://schema.org/numberOfItems). */
  numberOfItems?: OneOrMany<number>;
}
/** The fields of an item list. */
export const itemListFields = (): Fields => ({
  ...thingFields(),
  aggregateElement: some(thingOf('Thing')),
  itemListElement: some(text, thingOf('ListItem', 'Thing')),
  itemListOrder: some(text),
  numberOfItems: some(number),
});

/** The fields of a job posting. */
export interface JobPostingFields extends ThingFields {
  /** [applicantLocationRequirements](https://schema.org/applicantLocationRequirements). */
  applicantLocationRequirements?: OneOrMany<AnyThing>;
  /** [applicationContact](https://schema.org/applicationContact). */
  applicationContact?: OneOrMany<ContactPoint | PostalAddress>;
  /** [baseSalary](https://schema.org/baseSalary). */
  baseSalary?: OneOrMany<
    | number
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | MonetaryAmount
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [datePosted](https://schema.org/datePosted). */
  datePosted?: OneOrMany<string>;
  /** [directApply](https://schema.org/directApply). */
  directApply?: OneOrMany<boolean>;
  /** [educationRequirements](https://schema.org/educationRequirements). */
  educationRequirements?: OneOrMany<string | AnyThing>;
  /** [eligibilityToWorkRequirement](https://schema.org/eligibilityToWorkRequirement). */
  eligibilityToWorkRequirement?: OneOrMany<string>;
  /** [employerOverview](https://schema.org/employerOverview). */
  employerOverview?: OneOrMany<string>;
  /** [employmentType](https://schema.org/employmentType). */
  employmentType?: OneOrMany<string>;
  /** [employmentUnit](https://schema.org/employmentUnit). */
  employmentUnit?: OneOrMany<AnyThing>;
  /** [estimatedSalary](https://schema.org/estimatedSalary). */
  estimatedSalary?: OneOrMany<number | MonetaryAmount | MonetaryAmountDistribution>;
  /** [experienceInPlaceOfEducation](https://schema.org/experienceInPlaceOfEducation). */
  experienceInPlaceOfEducation?: OneOrMany<boolean>;
  /** [experienceRequirements](https://schema.org/experienceRequirements). */
  experienceRequirements?: OneOrMany<string | AnyThing>;
  /** [hiringOrganization](https://schema.org/hiringOrganization). */
  hiringOrganization?: OneOrMany<AnyThing>;
  /** [incentiveCompensation](https://schema.org/incentiveCompensation). */
  incentiveCompensation?: OneOrMany<string>;
  /** [industry](https://schema.org/industry). */
  industry?: OneOrMany<string | AnyThing>;
  /** [jobBenefits](https://schema.org/jobBenefits). */
  jobBenefits?: OneOrMany<string>;
  /** [jobDuration](https://schema.org/jobDuration). */
  jobDuration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [jobImmediateStart](https://schema.org/jobImmediateStart). */
  jobImmediateStart?: OneOrMany<boolean>;
  /** [jobLocation](https://schema.org/jobLocation). */
  jobLocation?: OneOrMany<AnyThing>;
  /** [jobLocationType](https://schema.org/jobLocationType). */
  jobLocationType?: OneOrMany<string>;
  /** [jobStartDate](https://schema.org/jobStartDate). */
  jobStartDate?: OneOrMany<string>;
  /** [occupationalCategory](https://schema.org/occupationalCategory). */
  occupationalCategory?: OneOrMany<string | AnyThing>;
  /** [physicalRequirement](https://schema.org/physicalRequirement). */
  physicalRequirement?: OneOrMany<string | AnyThing>;
  /** [qualifications](https://schema.org/qualifications). */
  qualifications?: OneOrMany<string | AnyThing>;
  /** [relevantOccupation](https://schema.org/relevantOccupation). */
  relevantOccupation?: OneOrMany<AnyThing>;
  /** [responsibilities](https://schema.org/responsibilities). */
  responsibilities?: OneOrMany<string>;
  /** [salaryCurrency](https://schema.org/salaryCurrency). */
  salaryCurrency?: OneOrMany<string>;
  /** [securityClearanceRequirement](https://schema.org/securityClearanceRequirement). */
  securityClearanceRequirement?: OneOrMany<string>;
  /** [sensoryRequirement](https://schema.org/sensoryRequirement). */
  sensoryRequirement?: OneOrMany<string | AnyThing>;
  /** [skills](https://schema.org/skills). */
  skills?: OneOrMany<string | AnyThing>;
  /** [specialCommitments](https://schema.org/specialCommitments). */
  specialCommitments?: OneOrMany<string>;
  /** [title](https://schema.org/title). */
  title?: OneOrMany<string>;
  /** [totalJobOpenings](https://schema.org/totalJobOpenings). */
  totalJobOpenings?: OneOrMany<number>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
  /** [workHours](https://schema.org/workHours). */
  workHours?: OneOrMany<string>;
}
/** The fields of a job posting. */
export const jobPostingFields = (): Fields => ({
  ...thingFields(),
  applicantLocationRequirements: some(thingOf('AdministrativeArea')),
  applicationContact: some(ContactPoint, PostalAddress),
  baseSalary: some(
    number,
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    MonetaryAmount,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  datePosted: some(date, dateTime),
  directApply: some(yesOrNo),
  educationRequirements: some(text, thingOf('EducationalOccupationalCredential')),
  eligibilityToWorkRequirement: some(text),
  employerOverview: some(text),
  employmentType: some(text),
  employmentUnit: some(thingOf('Organization')),
  estimatedSalary: some(number, MonetaryAmount, MonetaryAmountDistribution),
  experienceInPlaceOfEducation: some(yesOrNo),
  experienceRequirements: some(text, thingOf('OccupationalExperienceRequirements')),
  hiringOrganization: some(thingOf('Organization', 'Person')),
  incentiveCompensation: some(text),
  industry: some(text, thingOf('DefinedTerm')),
  jobBenefits: some(text),
  jobDuration: some(duration, Observation, QuantitativeValue),
  jobImmediateStart: some(yesOrNo),
  jobLocation: some(thingOf('Place')),
  jobLocationType: some(text),
  jobStartDate: some(text),
  occupationalCategory: some(text, thingOf('CategoryCode')),
  physicalRequirement: some(text, thingOf('DefinedTerm')),
  qualifications: some(text, thingOf('Credential')),
  relevantOccupation: some(thingOf('Occupation')),
  responsibilities: some(text),
  salaryCurrency: some(text),
  securityClearanceRequirement: some(text),
  sensoryRequirement: some(text, thingOf('DefinedTerm')),
  skills: some(text, thingOf('DefinedTerm')),
  specialCommitments: some(text),
  title: some(text),
  totalJobOpenings: some(number),
  validThrough: some(date, dateTime),
  workHours: some(text),
});

/** The fields of a join action. */
export interface JoinActionFields extends ActionFields {
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
}
/** The fields of a join action. */
export const joinActionFields = (): Fields => ({
  ...actionFields(),
  event: some(thingOf('Event')),
});

/** The fields of a learning resource. */
export interface LearningResourceFields extends CreativeWorkFields {
  /** [assesses](https://schema.org/assesses). */
  assesses?: OneOrMany<string | AnyThing>;
  /** [competencyRequired](https://schema.org/competencyRequired). */
  competencyRequired?: OneOrMany<string | AnyThing>;
  /** [educationalAlignment](https://schema.org/educationalAlignment). */
  educationalAlignment?: OneOrMany<AnyThing>;
  /** [educationalLevel](https://schema.org/educationalLevel). */
  educationalLevel?: OneOrMany<string | AnyThing>;
  /** [educationalUse](https://schema.org/educationalUse). */
  educationalUse?: OneOrMany<string | AnyThing>;
  /** [learningResourceType](https://schema.org/learningResourceType). */
  learningResourceType?: OneOrMany<string | AnyThing>;
  /** [teaches](https://schema.org/teaches). */
  teaches?: OneOrMany<string | AnyThing>;
}
/** The fields of a learning resource. */
export const learningResourceFields = (): Fields => ({
  ...creativeWorkFields(),
  assesses: some(text, thingOf('DefinedTerm')),
  competencyRequired: some(text, thingOf('DefinedTerm')),
  educationalAlignment: some(thingOf('AlignmentObject')),
  educationalLevel: some(text, thingOf('DefinedTerm')),
  educationalUse: some(text, thingOf('DefinedTerm')),
  learningResourceType: some(text, thingOf('DefinedTerm')),
  teaches: some(text, thingOf('DefinedTerm')),
});

/** The fields of a leave action. */
export interface LeaveActionFields extends ActionFields {
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
}
/** The fields of a leave action. */
export const leaveActionFields = (): Fields => ({
  ...actionFields(),
  event: some(thingOf('Event')),
});

/** The fields of a legislation. */
export interface LegislationFields extends CreativeWorkFields {
  /** [jurisdiction](https://schema.org/jurisdiction). */
  jurisdiction?: OneOrMany<string | AnyThing>;
  /** [legislationAmends](https://schema.org/legislationAmends). */
  legislationAmends?: OneOrMany<AnyThing>;
  /** [legislationApplies](https://schema.org/legislationApplies). */
  legislationApplies?: OneOrMany<AnyThing>;
  /** [legislationChanges](https://schema.org/legislationChanges). */
  legislationChanges?: OneOrMany<AnyThing>;
  /** [legislationCommences](https://schema.org/legislationCommences). */
  legislationCommences?: OneOrMany<AnyThing>;
  /** [legislationConsolidates](https://schema.org/legislationConsolidates). */
  legislationConsolidates?: OneOrMany<AnyThing>;
  /** [legislationCorrects](https://schema.org/legislationCorrects). */
  legislationCorrects?: OneOrMany<AnyThing>;
  /** [legislationCountersignedBy](https://schema.org/legislationCountersignedBy). */
  legislationCountersignedBy?: OneOrMany<AnyThing>;
  /** [legislationDate](https://schema.org/legislationDate). */
  legislationDate?: OneOrMany<string>;
  /** [legislationDateOfApplicability](https://schema.org/legislationDateOfApplicability). */
  legislationDateOfApplicability?: OneOrMany<string>;
  /** [legislationDateVersion](https://schema.org/legislationDateVersion). */
  legislationDateVersion?: OneOrMany<string>;
  /** [legislationEnsuresImplementationOf](https://schema.org/legislationEnsuresImplementationOf). */
  legislationEnsuresImplementationOf?: OneOrMany<AnyThing>;
  /** [legislationIdentifier](https://schema.org/legislationIdentifier). */
  legislationIdentifier?: OneOrMany<string>;
  /** [legislationJurisdiction](https://schema.org/legislationJurisdiction). */
  legislationJurisdiction?: OneOrMany<string | AnyThing>;
  /** [legislationLegalForce](https://schema.org/legislationLegalForce). */
  legislationLegalForce?: OneOrMany<LegalForceStatus>;
  /** [legislationPassedBy](https://schema.org/legislationPassedBy). */
  legislationPassedBy?: OneOrMany<AnyThing>;
  /** [legislationRepeals](https://schema.org/legislationRepeals). */
  legislationRepeals?: OneOrMany<AnyThing>;
  /** [legislationResponsible](https://schema.org/legislationResponsible). */
  legislationResponsible?: OneOrMany<AnyThing>;
  /** [legislationTransposes](https://schema.org/legislationTransposes). */
  legislationTransposes?: OneOrMany<AnyThing>;
  /** [legislationType](https://schema.org/legislationType). */
  legislationType?: OneOrMany<string | AnyThing>;
}
/** The fields of a legislation. */
export const legislationFields = (): Fields => ({
  ...creativeWorkFields(),
  jurisdiction: some(text, thingOf('AdministrativeArea')),
  legislationAmends: some(thingOf('Legislation')),
  legislationApplies: some(thingOf('Legislation')),
  legislationChanges: some(thingOf('Legislation')),
  legislationCommences: some(thingOf('Legislation')),
  legislationConsolidates: some(thingOf('Legislation')),
  legislationCorrects: some(thingOf('Legislation')),
  legislationCountersignedBy: some(thingOf('Organization', 'Person')),
  legislationDate: some(date),
  legislationDateOfApplicability: some(date),
  legislationDateVersion: some(date),
  legislationEnsuresImplementationOf: some(thingOf('Legislation')),
  legislationIdentifier: some(text),
  legislationJurisdiction: some(text, thingOf('AdministrativeArea')),
  legislationLegalForce: some(LegalForceStatus),
  legislationPassedBy: some(thingOf('Organization', 'Person')),
  legislationRepeals: some(thingOf('Legislation')),
  legislationResponsible: some(thingOf('Organization', 'Person')),
  legislationTransposes: some(thingOf('Legislation')),
  legislationType: some(text, thingOf('CategoryCode')),
});

/** The fields of a legislation object. */
export interface LegislationObjectFields extends LegislationFields, MediaObjectFields {
  /** [legislationLegalValue](https://schema.org/legislationLegalValue). */
  legislationLegalValue?: OneOrMany<LegalValueLevel>;
}
/** The fields of a legislation object. */
export const legislationObjectFields = (): Fields => ({
  ...legislationFields(),
  ...mediaObjectFields(),
  legislationLegalValue: some(LegalValueLevel),
});

/** The fields of a lend action. */
export interface LendActionFields extends TransferActionFields {
  /** [borrower](https://schema.org/borrower). */
  borrower?: OneOrMany<AnyThing>;
}
/** The fields of a lend action. */
export const lendActionFields = (): Fields => ({
  ...transferActionFields(),
  borrower: some(thingOf('Person')),
});

/** The fields of a link role. */
export interface LinkRoleFields extends RoleFields {
  /** [inLanguage](https://schema.org/inLanguage). */
  inLanguage?: OneOrMany<string | AnyThing>;
  /** [linkRelationship](https://schema.org/linkRelationship). */
  linkRelationship?: OneOrMany<string>;
}
/** The fields of a link role. */
export const linkRoleFields = (): Fields => ({
  ...roleFields(),
  inLanguage: some(text, thingOf('Language')),
  linkRelationship: some(text),
});

/** The fields of a list item. */
export interface ListItemFields extends ThingFields {
  /** [item](https://schema.org/item). */
  item?: OneOrMany<AnyThing>;
  /** [nextItem](https://schema.org/nextItem). */
  nextItem?: OneOrMany<AnyThing>;
  /** [position](https://schema.org/position). */
  position?: OneOrMany<number | string>;
  /** [previousItem](https://schema.org/previousItem). */
  previousItem?: OneOrMany<AnyThing>;
}
/** The fields of a list item. */
export const listItemFields = (): Fields => ({
  ...thingFields(),
  item: some(thingOf('Thing')),
  nextItem: some(thingOf('ListItem')),
  position: some(number, text),
  previousItem: some(thingOf('ListItem')),
});

/** The fields of a live blog posting. */
export interface LiveBlogPostingFields extends SocialMediaPostingFields {
  /** [coverageEndTime](https://schema.org/coverageEndTime). */
  coverageEndTime?: OneOrMany<string>;
  /** [coverageStartTime](https://schema.org/coverageStartTime). */
  coverageStartTime?: OneOrMany<string>;
  /** [liveBlogUpdate](https://schema.org/liveBlogUpdate). */
  liveBlogUpdate?: OneOrMany<AnyThing>;
}
/** The fields of a live blog posting. */
export const liveBlogPostingFields = (): Fields => ({
  ...socialMediaPostingFields(),
  coverageEndTime: some(dateTime),
  coverageStartTime: some(dateTime),
  liveBlogUpdate: some(thingOf('BlogPosting')),
});

/** The fields of a loan or credit. */
export interface LoanOrCreditFields extends FinancialProductFields {
  /** [amount](https://schema.org/amount). */
  amount?: OneOrMany<number | MonetaryAmount>;
  /** [currency](https://schema.org/currency). */
  currency?: OneOrMany<string>;
  /** [gracePeriod](https://schema.org/gracePeriod). */
  gracePeriod?: OneOrMany<string>;
  /** [loanRepaymentForm](https://schema.org/loanRepaymentForm). */
  loanRepaymentForm?: OneOrMany<RepaymentSpecification>;
  /** [loanTerm](https://schema.org/loanTerm). */
  loanTerm?: OneOrMany<Observation | QuantitativeValue>;
  /** [loanType](https://schema.org/loanType). */
  loanType?: OneOrMany<string>;
  /** [recourseLoan](https://schema.org/recourseLoan). */
  recourseLoan?: OneOrMany<boolean>;
  /** [renegotiableLoan](https://schema.org/renegotiableLoan). */
  renegotiableLoan?: OneOrMany<boolean>;
  /** [requiredCollateral](https://schema.org/requiredCollateral). */
  requiredCollateral?: OneOrMany<string | AnyThing>;
}
/** The fields of a loan or credit. */
export const loanOrCreditFields = (): Fields => ({
  ...financialProductFields(),
  amount: some(number, MonetaryAmount),
  currency: some(text),
  gracePeriod: some(duration),
  loanRepaymentForm: some(RepaymentSpecification),
  loanTerm: some(Observation, QuantitativeValue),
  loanType: some(text),
  recourseLoan: some(yesOrNo),
  renegotiableLoan: some(yesOrNo),
  requiredCollateral: some(text, thingOf('Thing')),
});

/** The fields of a local business. */
export interface LocalBusinessFields extends OrganizationFields, PlaceFields {
  /** [currenciesAccepted](https://schema.org/currenciesAccepted). */
  currenciesAccepted?: OneOrMany<string>;
  /** [floorLevel](https://schema.org/floorLevel). */
  floorLevel?: OneOrMany<string>;
  /** [openingHours](https://schema.org/openingHours). */
  openingHours?: OneOrMany<string>;
  /** [paymentAccepted](https://schema.org/paymentAccepted). */
  paymentAccepted?: OneOrMany<string>;
  /** [priceRange](https://schema.org/priceRange). */
  priceRange?: OneOrMany<string>;
}
/** The fields of a local business. */
export const localBusinessFields = (): Fields => ({
  ...organizationFields(),
  ...placeFields(),
  currenciesAccepted: some(text),
  floorLevel: some(text),
  openingHours: some(text),
  paymentAccepted: some(text),
  priceRange: some(text),
});

/** The fields of a lodging business. */
export interface LodgingBusinessFields extends LocalBusinessFields {
  /** [amenityFeature](https://schema.org/amenityFeature). */
  amenityFeature?: OneOrMany<LocationFeatureSpecification>;
  /** [audience](https://schema.org/audience). */
  audience?: OneOrMany<AnyThing>;
  /** [availableLanguage](https://schema.org/availableLanguage). */
  availableLanguage?: OneOrMany<string | AnyThing>;
  /** [checkinTime](https://schema.org/checkinTime). */
  checkinTime?: OneOrMany<string>;
  /** [checkoutTime](https://schema.org/checkoutTime). */
  checkoutTime?: OneOrMany<string>;
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [petsAllowed](https://schema.org/petsAllowed). */
  petsAllowed?: OneOrMany<boolean | string>;
  /** [starRating](https://schema.org/starRating). */
  starRating?: OneOrMany<AggregateRating | EmployerAggregateRating | EndorsementRating | Rating>;
}
/** The fields of a lodging business. */
export const lodgingBusinessFields = (): Fields => ({
  ...localBusinessFields(),
  amenityFeature: some(LocationFeatureSpecification),
  audience: some(thingOf('Audience')),
  availableLanguage: some(text, thingOf('Language')),
  checkinTime: some(dateTime, time),
  checkoutTime: some(dateTime, time),
  numberOfRooms: some(number, Observation, QuantitativeValue),
  petsAllowed: some(yesOrNo, text),
  starRating: some(AggregateRating, EmployerAggregateRating, EndorsementRating, Rating),
});

/** The fields of a lodging reservation. */
export interface LodgingReservationFields extends ReservationFields {
  /** [checkinTime](https://schema.org/checkinTime). */
  checkinTime?: OneOrMany<string>;
  /** [checkoutTime](https://schema.org/checkoutTime). */
  checkoutTime?: OneOrMany<string>;
  /** [lodgingUnitDescription](https://schema.org/lodgingUnitDescription). */
  lodgingUnitDescription?: OneOrMany<string>;
  /** [lodgingUnitType](https://schema.org/lodgingUnitType). */
  lodgingUnitType?: OneOrMany<string | AnyThing>;
  /** [numAdults](https://schema.org/numAdults). */
  numAdults?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [numChildren](https://schema.org/numChildren). */
  numChildren?: OneOrMany<number | Observation | QuantitativeValue>;
}
/** The fields of a lodging reservation. */
export const lodgingReservationFields = (): Fields => ({
  ...reservationFields(),
  checkinTime: some(dateTime, time),
  checkoutTime: some(dateTime, time),
  lodgingUnitDescription: some(text),
  lodgingUnitType: some(text, thingOf('QualitativeValue')),
  numAdults: some(number, Observation, QuantitativeValue),
  numChildren: some(number, Observation, QuantitativeValue),
});

/** The fields of a lose action. */
export interface LoseActionFields extends ActionFields {
  /** [winner](https://schema.org/winner). */
  winner?: OneOrMany<AnyThing>;
}
/** The fields of a lose action. */
export const loseActionFields = (): Fields => ({
  ...actionFields(),
  winner: some(thingOf('Person')),
});

/** The fields of a map. */
export interface MapFields extends CreativeWorkFields {
  /** [mapType](https://schema.org/mapType). */
  mapType?: OneOrMany<MapCategoryType>;
}
/** The fields of a map. */
export const mapFields = (): Fields => ({
  ...creativeWorkFields(),
  mapType: some(MapCategoryType),
});

/** The fields of a math solver. */
export interface MathSolverFields extends CreativeWorkFields {
  /** [mathExpression](https://schema.org/mathExpression). */
  mathExpression?: OneOrMany<string | AnyThing>;
}
/** The fields of a math solver. */
export const mathSolverFields = (): Fields => ({
  ...creativeWorkFields(),
  mathExpression: some(text, thingOf('SolveMathAction')),
});

/** The fields of a media object. */
export interface MediaObjectFields extends CreativeWorkFields {
  /** [associatedArticle](https://schema.org/associatedArticle). */
  associatedArticle?: OneOrMany<AnyThing>;
  /** [bitrate](https://schema.org/bitrate). */
  bitrate?: OneOrMany<string>;
  /** [contentSize](https://schema.org/contentSize). */
  contentSize?: OneOrMany<string>;
  /** [contentUrl](https://schema.org/contentUrl). */
  contentUrl?: OneOrMany<string>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [embedUrl](https://schema.org/embedUrl). */
  embedUrl?: OneOrMany<string>;
  /** [encodesCreativeWork](https://schema.org/encodesCreativeWork). */
  encodesCreativeWork?: OneOrMany<AnyThing>;
  /** [encodingFormat](https://schema.org/encodingFormat). */
  encodingFormat?: OneOrMany<string>;
  /** [endTime](https://schema.org/endTime). */
  endTime?: OneOrMany<string>;
  /** [height](https://schema.org/height). */
  height?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [ineligibleRegion](https://schema.org/ineligibleRegion). */
  ineligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [interpretedAsClaim](https://schema.org/interpretedAsClaim). */
  interpretedAsClaim?: OneOrMany<AnyThing>;
  /** [playerType](https://schema.org/playerType). */
  playerType?: OneOrMany<string>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [regionsAllowed](https://schema.org/regionsAllowed). */
  regionsAllowed?: OneOrMany<AnyThing>;
  /** [requiresSubscription](https://schema.org/requiresSubscription). */
  requiresSubscription?: OneOrMany<boolean | AnyThing>;
  /** [sha256](https://schema.org/sha256). */
  sha256?: OneOrMany<string>;
  /** [startTime](https://schema.org/startTime). */
  startTime?: OneOrMany<string>;
  /** [uploadDate](https://schema.org/uploadDate). */
  uploadDate?: OneOrMany<string>;
  /** [width](https://schema.org/width). */
  width?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a media object. */
export const mediaObjectFields = (): Fields => ({
  ...creativeWorkFields(),
  associatedArticle: some(thingOf('NewsArticle')),
  bitrate: some(text),
  contentSize: some(text),
  contentUrl: some(text),
  duration: some(duration, Observation, QuantitativeValue),
  embedUrl: some(text),
  encodesCreativeWork: some(thingOf('CreativeWork')),
  encodingFormat: some(text),
  endTime: some(dateTime, time),
  height: some(text, Observation, QuantitativeValue),
  ineligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  interpretedAsClaim: some(thingOf('Claim')),
  playerType: some(text),
  productionCompany: some(thingOf('Organization')),
  regionsAllowed: some(thingOf('Place')),
  requiresSubscription: some(yesOrNo, thingOf('MediaSubscription')),
  sha256: some(text),
  startTime: some(dateTime, time),
  uploadDate: some(date, dateTime),
  width: some(text, Observation, QuantitativeValue),
});

/** The fields of a media review. */
export interface MediaReviewFields extends ReviewFields {
  /** [mediaAuthenticityCategory](https://schema.org/mediaAuthenticityCategory). */
  mediaAuthenticityCategory?: OneOrMany<MediaManipulationRatingEnumeration>;
  /** [originalMediaContextDescription](https://schema.org/originalMediaContextDescription). */
  originalMediaContextDescription?: OneOrMany<string>;
  /** [originalMediaLink](https://schema.org/originalMediaLink). */
  originalMediaLink?: OneOrMany<string | AnyThing>;
}
/** The fields of a media review. */
export const mediaReviewFields = (): Fields => ({
  ...reviewFields(),
  mediaAuthenticityCategory: some(MediaManipulationRatingEnumeration),
  originalMediaContextDescription: some(text),
  originalMediaLink: some(text, thingOf('MediaObject', 'WebPage')),
});

/** The fields of a media review item. */
export interface MediaReviewItemFields extends CreativeWorkFields {
  /** [mediaItemAppearance](https://schema.org/mediaItemAppearance). */
  mediaItemAppearance?: OneOrMany<AnyThing>;
}
/** The fields of a media review item. */
export const mediaReviewItemFields = (): Fields => ({
  ...creativeWorkFields(),
  mediaItemAppearance: some(thingOf('MediaObject')),
});

/** The fields of a media subscription. */
export interface MediaSubscriptionFields extends ThingFields {
  /** [authenticator](https://schema.org/authenticator). */
  authenticator?: OneOrMany<AnyThing>;
  /** [expectsAcceptanceOf](https://schema.org/expectsAcceptanceOf). */
  expectsAcceptanceOf?: OneOrMany<AnyThing>;
}
/** The fields of a media subscription. */
export const mediaSubscriptionFields = (): Fields => ({
  ...thingFields(),
  authenticator: some(thingOf('Organization')),
  expectsAcceptanceOf: some(thingOf('Offer')),
});

/** The fields of a medical clinic. */
export interface MedicalClinicFields extends LocalBusinessFields, MedicalOrganizationFields {
  /** [availableService](https://schema.org/availableService). */
  availableService?: OneOrMany<AnyThing>;
  /** [medicalSpecialty](https://schema.org/medicalSpecialty). */
  medicalSpecialty?: OneOrMany<MedicalSpecialty>;
}
/** The fields of a medical clinic. */
export const medicalClinicFields = (): Fields => ({
  ...localBusinessFields(),
  ...medicalOrganizationFields(),
  availableService: some(thingOf('MedicalProcedure', 'MedicalTest', 'MedicalTherapy')),
  medicalSpecialty: some(MedicalSpecialty),
});

/** The fields of a medical organization. */
export interface MedicalOrganizationFields extends OrganizationFields {
  /** [healthPlanNetworkId](https://schema.org/healthPlanNetworkId). */
  healthPlanNetworkId?: OneOrMany<string>;
  /** [isAcceptingNewPatients](https://schema.org/isAcceptingNewPatients). */
  isAcceptingNewPatients?: OneOrMany<boolean>;
  /** [medicalSpecialty](https://schema.org/medicalSpecialty). */
  medicalSpecialty?: OneOrMany<MedicalSpecialty>;
}
/** The fields of a medical organization. */
export const medicalOrganizationFields = (): Fields => ({
  ...organizationFields(),
  healthPlanNetworkId: some(text),
  isAcceptingNewPatients: some(yesOrNo),
  medicalSpecialty: some(MedicalSpecialty),
});

/** The fields of a member program. */
export interface MemberProgramFields extends ThingFields {
  /** [hasTiers](https://schema.org/hasTiers). */
  hasTiers?: OneOrMany<AnyThing>;
  /** [hostingOrganization](https://schema.org/hostingOrganization). */
  hostingOrganization?: OneOrMany<AnyThing>;
}
/** The fields of a member program. */
export const memberProgramFields = (): Fields => ({
  ...thingFields(),
  hasTiers: some(thingOf('MemberProgramTier')),
  hostingOrganization: some(thingOf('Organization')),
});

/** The fields of a member program tier. */
export interface MemberProgramTierFields extends ThingFields {
  /** [hasTierBenefit](https://schema.org/hasTierBenefit). */
  hasTierBenefit?: OneOrMany<TierBenefitEnumeration>;
  /** [hasTierRequirement](https://schema.org/hasTierRequirement). */
  hasTierRequirement?: OneOrMany<string | MonetaryAmount | UnitPriceSpecification | AnyThing>;
  /** [isTierOf](https://schema.org/isTierOf). */
  isTierOf?: OneOrMany<AnyThing>;
  /** [membershipPointsEarned](https://schema.org/membershipPointsEarned). */
  membershipPointsEarned?: OneOrMany<number | Observation | QuantitativeValue>;
}
/** The fields of a member program tier. */
export const memberProgramTierFields = (): Fields => ({
  ...thingFields(),
  hasTierBenefit: some(TierBenefitEnumeration),
  hasTierRequirement: some(text, MonetaryAmount, UnitPriceSpecification, thingOf('CreditCard')),
  isTierOf: some(thingOf('MemberProgram')),
  membershipPointsEarned: some(number, Observation, QuantitativeValue),
});

/** The fields of a menu. */
export interface MenuFields extends CreativeWorkFields {
  /** [hasMenuItem](https://schema.org/hasMenuItem). */
  hasMenuItem?: OneOrMany<AnyThing>;
  /** [hasMenuSection](https://schema.org/hasMenuSection). */
  hasMenuSection?: OneOrMany<AnyThing>;
}
/** The fields of a menu. */
export const menuFields = (): Fields => ({
  ...creativeWorkFields(),
  hasMenuItem: some(thingOf('MenuItem')),
  hasMenuSection: some(thingOf('MenuSection')),
});

/** The fields of a menu item. */
export interface MenuItemFields extends ThingFields {
  /** [menuAddOn](https://schema.org/menuAddOn). */
  menuAddOn?: OneOrMany<AnyThing>;
  /** [nutrition](https://schema.org/nutrition). */
  nutrition?: OneOrMany<NutritionInformation>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [suitableForDiet](https://schema.org/suitableForDiet). */
  suitableForDiet?: OneOrMany<RestrictedDiet | AnyThing>;
}
/** The fields of a menu item. */
export const menuItemFields = (): Fields => ({
  ...thingFields(),
  menuAddOn: some(thingOf('MenuItem', 'MenuSection')),
  nutrition: some(NutritionInformation),
  offers: some(thingOf('Demand', 'Offer')),
  suitableForDiet: some(RestrictedDiet, thingOf('Diet')),
});

/** The fields of a menu section. */
export interface MenuSectionFields extends CreativeWorkFields {
  /** [hasMenuItem](https://schema.org/hasMenuItem). */
  hasMenuItem?: OneOrMany<AnyThing>;
  /** [hasMenuSection](https://schema.org/hasMenuSection). */
  hasMenuSection?: OneOrMany<AnyThing>;
}
/** The fields of a menu section. */
export const menuSectionFields = (): Fields => ({
  ...creativeWorkFields(),
  hasMenuItem: some(thingOf('MenuItem')),
  hasMenuSection: some(thingOf('MenuSection')),
});

/** The fields of a merchant return policy. */
export interface MerchantReturnPolicyFields extends ThingFields {
  /** [additionalProperty](https://schema.org/additionalProperty). */
  additionalProperty?: OneOrMany<LocationFeatureSpecification | PropertyValue>;
  /** [applicableCountry](https://schema.org/applicableCountry). */
  applicableCountry?: OneOrMany<string | AnyThing>;
  /** [customerRemorseReturnFees](https://schema.org/customerRemorseReturnFees). */
  customerRemorseReturnFees?: OneOrMany<ReturnFeesEnumeration>;
  /** [customerRemorseReturnLabelSource](https://schema.org/customerRemorseReturnLabelSource). */
  customerRemorseReturnLabelSource?: OneOrMany<ReturnLabelSourceEnumeration>;
  /** [customerRemorseReturnShippingFeesAmount](https://schema.org/customerRemorseReturnShippingFeesAmount). */
  customerRemorseReturnShippingFeesAmount?: OneOrMany<MonetaryAmount>;
  /** [inStoreReturnsOffered](https://schema.org/inStoreReturnsOffered). */
  inStoreReturnsOffered?: OneOrMany<boolean>;
  /** [itemCondition](https://schema.org/itemCondition). */
  itemCondition?: OneOrMany<OfferItemCondition>;
  /** [itemDefectReturnFees](https://schema.org/itemDefectReturnFees). */
  itemDefectReturnFees?: OneOrMany<ReturnFeesEnumeration>;
  /** [itemDefectReturnLabelSource](https://schema.org/itemDefectReturnLabelSource). */
  itemDefectReturnLabelSource?: OneOrMany<ReturnLabelSourceEnumeration>;
  /** [itemDefectReturnShippingFeesAmount](https://schema.org/itemDefectReturnShippingFeesAmount). */
  itemDefectReturnShippingFeesAmount?: OneOrMany<MonetaryAmount>;
  /** [merchantReturnDays](https://schema.org/merchantReturnDays). */
  merchantReturnDays?: OneOrMany<string | number>;
  /** [merchantReturnLink](https://schema.org/merchantReturnLink). */
  merchantReturnLink?: OneOrMany<string>;
  /** [refundType](https://schema.org/refundType). */
  refundType?: OneOrMany<RefundTypeEnumeration>;
  /** [restockingFee](https://schema.org/restockingFee). */
  restockingFee?: OneOrMany<number | MonetaryAmount>;
  /** [returnFees](https://schema.org/returnFees). */
  returnFees?: OneOrMany<ReturnFeesEnumeration>;
  /** [returnLabelSource](https://schema.org/returnLabelSource). */
  returnLabelSource?: OneOrMany<ReturnLabelSourceEnumeration>;
  /** [returnMethod](https://schema.org/returnMethod). */
  returnMethod?: OneOrMany<ReturnMethodEnumeration>;
  /** [returnPolicyCategory](https://schema.org/returnPolicyCategory). */
  returnPolicyCategory?: OneOrMany<MerchantReturnEnumeration>;
  /** [returnPolicyCountry](https://schema.org/returnPolicyCountry). */
  returnPolicyCountry?: OneOrMany<string | AnyThing>;
  /** [returnPolicySeasonalOverride](https://schema.org/returnPolicySeasonalOverride). */
  returnPolicySeasonalOverride?: OneOrMany<AnyThing>;
  /** [returnShippingFeesAmount](https://schema.org/returnShippingFeesAmount). */
  returnShippingFeesAmount?: OneOrMany<MonetaryAmount>;
  /** [validForMemberTier](https://schema.org/validForMemberTier). */
  validForMemberTier?: OneOrMany<AnyThing>;
}
/** The fields of a merchant return policy. */
export const merchantReturnPolicyFields = (): Fields => ({
  ...thingFields(),
  additionalProperty: some(LocationFeatureSpecification, PropertyValue),
  applicableCountry: some(text, thingOf('Country')),
  customerRemorseReturnFees: some(ReturnFeesEnumeration),
  customerRemorseReturnLabelSource: some(ReturnLabelSourceEnumeration),
  customerRemorseReturnShippingFeesAmount: some(MonetaryAmount),
  inStoreReturnsOffered: some(yesOrNo),
  itemCondition: some(OfferItemCondition),
  itemDefectReturnFees: some(ReturnFeesEnumeration),
  itemDefectReturnLabelSource: some(ReturnLabelSourceEnumeration),
  itemDefectReturnShippingFeesAmount: some(MonetaryAmount),
  merchantReturnDays: some(date, dateTime, number),
  merchantReturnLink: some(text),
  refundType: some(RefundTypeEnumeration),
  restockingFee: some(number, MonetaryAmount),
  returnFees: some(ReturnFeesEnumeration),
  returnLabelSource: some(ReturnLabelSourceEnumeration),
  returnMethod: some(ReturnMethodEnumeration),
  returnPolicyCategory: some(MerchantReturnEnumeration),
  returnPolicyCountry: some(text, thingOf('Country')),
  returnPolicySeasonalOverride: some(thingOf('MerchantReturnPolicySeasonalOverride')),
  returnShippingFeesAmount: some(MonetaryAmount),
  validForMemberTier: some(thingOf('MemberProgramTier')),
});

/** The fields of a merchant return policy seasonal override. */
export interface MerchantReturnPolicySeasonalOverrideFields extends ThingFields {
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [merchantReturnDays](https://schema.org/merchantReturnDays). */
  merchantReturnDays?: OneOrMany<string | number>;
  /** [refundType](https://schema.org/refundType). */
  refundType?: OneOrMany<RefundTypeEnumeration>;
  /** [restockingFee](https://schema.org/restockingFee). */
  restockingFee?: OneOrMany<number | MonetaryAmount>;
  /** [returnFees](https://schema.org/returnFees). */
  returnFees?: OneOrMany<ReturnFeesEnumeration>;
  /** [returnMethod](https://schema.org/returnMethod). */
  returnMethod?: OneOrMany<ReturnMethodEnumeration>;
  /** [returnPolicyCategory](https://schema.org/returnPolicyCategory). */
  returnPolicyCategory?: OneOrMany<MerchantReturnEnumeration>;
  /** [returnShippingFeesAmount](https://schema.org/returnShippingFeesAmount). */
  returnShippingFeesAmount?: OneOrMany<MonetaryAmount>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
}
/** The fields of a merchant return policy seasonal override. */
export const merchantReturnPolicySeasonalOverrideFields = (): Fields => ({
  ...thingFields(),
  endDate: some(date, dateTime),
  merchantReturnDays: some(date, dateTime, number),
  refundType: some(RefundTypeEnumeration),
  restockingFee: some(number, MonetaryAmount),
  returnFees: some(ReturnFeesEnumeration),
  returnMethod: some(ReturnMethodEnumeration),
  returnPolicyCategory: some(MerchantReturnEnumeration),
  returnShippingFeesAmount: some(MonetaryAmount),
  startDate: some(date, dateTime),
});

/** The fields of a message. */
export interface MessageFields extends CreativeWorkFields {
  /** [bccRecipient](https://schema.org/bccRecipient). */
  bccRecipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
  /** [ccRecipient](https://schema.org/ccRecipient). */
  ccRecipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
  /** [dateRead](https://schema.org/dateRead). */
  dateRead?: OneOrMany<string>;
  /** [dateReceived](https://schema.org/dateReceived). */
  dateReceived?: OneOrMany<string>;
  /** [dateSent](https://schema.org/dateSent). */
  dateSent?: OneOrMany<string>;
  /** [messageAttachment](https://schema.org/messageAttachment). */
  messageAttachment?: OneOrMany<AnyThing>;
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
  /** [sender](https://schema.org/sender). */
  sender?: OneOrMany<AnyThing>;
  /** [toRecipient](https://schema.org/toRecipient). */
  toRecipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a message. */
export const messageFields = (): Fields => ({
  ...creativeWorkFields(),
  bccRecipient: some(ContactPoint, PostalAddress, thingOf('Organization', 'Person')),
  ccRecipient: some(ContactPoint, PostalAddress, thingOf('Organization', 'Person')),
  dateRead: some(date, dateTime),
  dateReceived: some(dateTime),
  dateSent: some(dateTime),
  messageAttachment: some(thingOf('CreativeWork')),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
  sender: some(thingOf('Audience', 'Organization', 'Person')),
  toRecipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a mobile application. */
export interface MobileApplicationFields extends SoftwareApplicationFields {
  /** [carrierRequirements](https://schema.org/carrierRequirements). */
  carrierRequirements?: OneOrMany<string>;
}
/** The fields of a mobile application. */
export const mobileApplicationFields = (): Fields => ({
  ...softwareApplicationFields(),
  carrierRequirements: some(text),
});

/** The fields of a molecular entity. */
export interface MolecularEntityFields extends BioChemEntityFields {
  /** [chemicalRole](https://schema.org/chemicalRole). */
  chemicalRole?: OneOrMany<AnyThing>;
  /** [inChI](https://schema.org/inChI). */
  inChI?: OneOrMany<string>;
  /** [inChIKey](https://schema.org/inChIKey). */
  inChIKey?: OneOrMany<string>;
  /** [iupacName](https://schema.org/iupacName). */
  iupacName?: OneOrMany<string>;
  /** [molecularFormula](https://schema.org/molecularFormula). */
  molecularFormula?: OneOrMany<string>;
  /** [molecularWeight](https://schema.org/molecularWeight). */
  molecularWeight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [monoisotopicMolecularWeight](https://schema.org/monoisotopicMolecularWeight). */
  monoisotopicMolecularWeight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [potentialUse](https://schema.org/potentialUse). */
  potentialUse?: OneOrMany<AnyThing>;
  /** [smiles](https://schema.org/smiles). */
  smiles?: OneOrMany<string>;
}
/** The fields of a molecular entity. */
export const molecularEntityFields = (): Fields => ({
  ...bioChemEntityFields(),
  chemicalRole: some(thingOf('DefinedTerm')),
  inChI: some(text),
  inChIKey: some(text),
  iupacName: some(text),
  molecularFormula: some(text),
  molecularWeight: some(text, Observation, QuantitativeValue),
  monoisotopicMolecularWeight: some(text, Observation, QuantitativeValue),
  potentialUse: some(thingOf('DefinedTerm')),
  smiles: some(text),
});

/** The fields of a monetary grant. */
export interface MonetaryGrantFields extends GrantFields {
  /** [amount](https://schema.org/amount). */
  amount?: OneOrMany<number | MonetaryAmount>;
  /** [funder](https://schema.org/funder). */
  funder?: OneOrMany<AnyThing>;
}
/** The fields of a monetary grant. */
export const monetaryGrantFields = (): Fields => ({
  ...grantFields(),
  amount: some(number, MonetaryAmount),
  funder: some(thingOf('Organization', 'Person')),
});

/** The fields of a money transfer. */
export interface MoneyTransferFields extends TransferActionFields {
  /** [amount](https://schema.org/amount). */
  amount?: OneOrMany<number | MonetaryAmount>;
  /** [beneficiaryBank](https://schema.org/beneficiaryBank). */
  beneficiaryBank?: OneOrMany<string | AnyThing>;
}
/** The fields of a money transfer. */
export const moneyTransferFields = (): Fields => ({
  ...transferActionFields(),
  amount: some(number, MonetaryAmount),
  beneficiaryBank: some(text, thingOf('BankOrCreditUnion')),
});

/** The fields of a mortgage loan. */
export interface MortgageLoanFields extends LoanOrCreditFields {
  /** [domiciledMortgage](https://schema.org/domiciledMortgage). */
  domiciledMortgage?: OneOrMany<boolean>;
  /** [loanMortgageMandateAmount](https://schema.org/loanMortgageMandateAmount). */
  loanMortgageMandateAmount?: OneOrMany<MonetaryAmount>;
}
/** The fields of a mortgage loan. */
export const mortgageLoanFields = (): Fields => ({
  ...loanOrCreditFields(),
  domiciledMortgage: some(yesOrNo),
  loanMortgageMandateAmount: some(MonetaryAmount),
});

/** The fields of a move action. */
export interface MoveActionFields extends ActionFields {
  /** [fromLocation](https://schema.org/fromLocation). */
  fromLocation?: OneOrMany<AnyThing>;
  /** [toLocation](https://schema.org/toLocation). */
  toLocation?: OneOrMany<AnyThing>;
}
/** The fields of a move action. */
export const moveActionFields = (): Fields => ({
  ...actionFields(),
  fromLocation: some(thingOf('Place')),
  toLocation: some(thingOf('Place')),
});

/** The fields of a movie. */
export interface MovieFields extends CreativeWorkFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [countryOfOrigin](https://schema.org/countryOfOrigin). */
  countryOfOrigin?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [subtitleLanguage](https://schema.org/subtitleLanguage). */
  subtitleLanguage?: OneOrMany<string | AnyThing>;
  /** [titleEIDR](https://schema.org/titleEIDR). */
  titleEIDR?: OneOrMany<string>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a movie. */
export const movieFields = (): Fields => ({
  ...creativeWorkFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  countryOfOrigin: some(thingOf('Country')),
  director: some(thingOf('Person')),
  duration: some(duration, Observation, QuantitativeValue),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  productionCompany: some(thingOf('Organization')),
  subtitleLanguage: some(text, thingOf('Language')),
  titleEIDR: some(text),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a movie series. */
export interface MovieSeriesFields extends CreativeWorkSeriesFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a movie series. */
export const movieSeriesFields = (): Fields => ({
  ...creativeWorkSeriesFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  director: some(thingOf('Person')),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  productionCompany: some(thingOf('Organization')),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a movie theater. */
export interface MovieTheaterFields extends CivicStructureFields, LocalBusinessFields {
  /** [screenCount](https://schema.org/screenCount). */
  screenCount?: OneOrMany<number>;
}
/** The fields of a movie theater. */
export const movieTheaterFields = (): Fields => ({
  ...civicStructureFields(),
  ...localBusinessFields(),
  screenCount: some(number),
});

/** The fields of a music album. */
export interface MusicAlbumFields extends MusicPlaylistFields {
  /** [albumProductionType](https://schema.org/albumProductionType). */
  albumProductionType?: OneOrMany<MusicAlbumProductionType>;
  /** [albumRelease](https://schema.org/albumRelease). */
  albumRelease?: OneOrMany<AnyThing>;
  /** [albumReleaseType](https://schema.org/albumReleaseType). */
  albumReleaseType?: OneOrMany<MusicAlbumReleaseType>;
  /** [byArtist](https://schema.org/byArtist). */
  byArtist?: OneOrMany<AnyThing>;
}
/** The fields of a music album. */
export const musicAlbumFields = (): Fields => ({
  ...musicPlaylistFields(),
  albumProductionType: some(MusicAlbumProductionType),
  albumRelease: some(thingOf('MusicRelease')),
  albumReleaseType: some(MusicAlbumReleaseType),
  byArtist: some(thingOf('MusicGroup', 'Person')),
});

/** The fields of a music composition. */
export interface MusicCompositionFields extends CreativeWorkFields {
  /** [composer](https://schema.org/composer). */
  composer?: OneOrMany<AnyThing>;
  /** [firstPerformance](https://schema.org/firstPerformance). */
  firstPerformance?: OneOrMany<AnyThing>;
  /** [includedComposition](https://schema.org/includedComposition). */
  includedComposition?: OneOrMany<AnyThing>;
  /** [iswcCode](https://schema.org/iswcCode). */
  iswcCode?: OneOrMany<string>;
  /** [lyricist](https://schema.org/lyricist). */
  lyricist?: OneOrMany<AnyThing>;
  /** [lyrics](https://schema.org/lyrics). */
  lyrics?: OneOrMany<AnyThing>;
  /** [musicArrangement](https://schema.org/musicArrangement). */
  musicArrangement?: OneOrMany<AnyThing>;
  /** [musicCompositionForm](https://schema.org/musicCompositionForm). */
  musicCompositionForm?: OneOrMany<string>;
  /** [musicalKey](https://schema.org/musicalKey). */
  musicalKey?: OneOrMany<string>;
  /** [recordedAs](https://schema.org/recordedAs). */
  recordedAs?: OneOrMany<AnyThing>;
}
/** The fields of a music composition. */
export const musicCompositionFields = (): Fields => ({
  ...creativeWorkFields(),
  composer: some(thingOf('Organization', 'Person')),
  firstPerformance: some(thingOf('Event')),
  includedComposition: some(thingOf('MusicComposition')),
  iswcCode: some(text),
  lyricist: some(thingOf('Person')),
  lyrics: some(thingOf('CreativeWork')),
  musicArrangement: some(thingOf('MusicComposition')),
  musicCompositionForm: some(text),
  musicalKey: some(text),
  recordedAs: some(thingOf('MusicRecording')),
});

/** The fields of a music group. */
export interface MusicGroupFields extends OrganizationFields {
  /** [album](https://schema.org/album). */
  album?: OneOrMany<AnyThing>;
  /** [genre](https://schema.org/genre). */
  genre?: OneOrMany<string | AnyThing>;
  /** [track](https://schema.org/track). */
  track?: OneOrMany<AnyThing>;
}
/** The fields of a music group. */
export const musicGroupFields = (): Fields => ({
  ...organizationFields(),
  album: some(thingOf('MusicAlbum')),
  genre: some(text, thingOf('DefinedTerm')),
  track: some(thingOf('ItemList', 'MusicRecording')),
});

/** The fields of a music playlist. */
export interface MusicPlaylistFields extends CreativeWorkFields {
  /** [numTracks](https://schema.org/numTracks). */
  numTracks?: OneOrMany<number>;
  /** [track](https://schema.org/track). */
  track?: OneOrMany<AnyThing>;
}
/** The fields of a music playlist. */
export const musicPlaylistFields = (): Fields => ({
  ...creativeWorkFields(),
  numTracks: some(number),
  track: some(thingOf('ItemList', 'MusicRecording')),
});

/** The fields of a music recording. */
export interface MusicRecordingFields extends CreativeWorkFields {
  /** [byArtist](https://schema.org/byArtist). */
  byArtist?: OneOrMany<AnyThing>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [inAlbum](https://schema.org/inAlbum). */
  inAlbum?: OneOrMany<AnyThing>;
  /** [inPlaylist](https://schema.org/inPlaylist). */
  inPlaylist?: OneOrMany<AnyThing>;
  /** [isrcCode](https://schema.org/isrcCode). */
  isrcCode?: OneOrMany<string>;
  /** [recordingOf](https://schema.org/recordingOf). */
  recordingOf?: OneOrMany<AnyThing>;
}
/** The fields of a music recording. */
export const musicRecordingFields = (): Fields => ({
  ...creativeWorkFields(),
  byArtist: some(thingOf('MusicGroup', 'Person')),
  duration: some(duration, Observation, QuantitativeValue),
  inAlbum: some(thingOf('MusicAlbum')),
  inPlaylist: some(thingOf('MusicPlaylist')),
  isrcCode: some(text),
  recordingOf: some(thingOf('MusicComposition')),
});

/** The fields of a music release. */
export interface MusicReleaseFields extends MusicPlaylistFields {
  /** [catalogNumber](https://schema.org/catalogNumber). */
  catalogNumber?: OneOrMany<string>;
  /** [creditedTo](https://schema.org/creditedTo). */
  creditedTo?: OneOrMany<AnyThing>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [musicReleaseFormat](https://schema.org/musicReleaseFormat). */
  musicReleaseFormat?: OneOrMany<MusicReleaseFormatType>;
  /** [recordLabel](https://schema.org/recordLabel). */
  recordLabel?: OneOrMany<AnyThing>;
  /** [releaseOf](https://schema.org/releaseOf). */
  releaseOf?: OneOrMany<AnyThing>;
}
/** The fields of a music release. */
export const musicReleaseFields = (): Fields => ({
  ...musicPlaylistFields(),
  catalogNumber: some(text),
  creditedTo: some(thingOf('Organization', 'Person')),
  duration: some(duration, Observation, QuantitativeValue),
  musicReleaseFormat: some(MusicReleaseFormatType),
  recordLabel: some(thingOf('Organization')),
  releaseOf: some(thingOf('MusicAlbum')),
});

/** The fields of a news article. */
export interface NewsArticleFields extends ArticleFields {
  /** [dateline](https://schema.org/dateline). */
  dateline?: OneOrMany<string>;
  /** [printColumn](https://schema.org/printColumn). */
  printColumn?: OneOrMany<string>;
  /** [printEdition](https://schema.org/printEdition). */
  printEdition?: OneOrMany<string>;
  /** [printPage](https://schema.org/printPage). */
  printPage?: OneOrMany<string>;
  /** [printSection](https://schema.org/printSection). */
  printSection?: OneOrMany<string>;
}
/** The fields of a news article. */
export const newsArticleFields = (): Fields => ({
  ...articleFields(),
  dateline: some(text),
  printColumn: some(text),
  printEdition: some(text),
  printPage: some(text),
  printSection: some(text),
});

/** The fields of a news media organization. */
export interface NewsMediaOrganizationFields extends OrganizationFields {
  /** [actionableFeedbackPolicy](https://schema.org/actionableFeedbackPolicy). */
  actionableFeedbackPolicy?: OneOrMany<string | AnyThing>;
  /** [correctionsPolicy](https://schema.org/correctionsPolicy). */
  correctionsPolicy?: OneOrMany<string | AnyThing>;
  /** [diversityPolicy](https://schema.org/diversityPolicy). */
  diversityPolicy?: OneOrMany<string | AnyThing>;
  /** [diversityStaffingReport](https://schema.org/diversityStaffingReport). */
  diversityStaffingReport?: OneOrMany<string | AnyThing>;
  /** [ethicsPolicy](https://schema.org/ethicsPolicy). */
  ethicsPolicy?: OneOrMany<string | AnyThing>;
  /** [masthead](https://schema.org/masthead). */
  masthead?: OneOrMany<string | AnyThing>;
  /** [missionCoveragePrioritiesPolicy](https://schema.org/missionCoveragePrioritiesPolicy). */
  missionCoveragePrioritiesPolicy?: OneOrMany<string | AnyThing>;
  /** [noBylinesPolicy](https://schema.org/noBylinesPolicy). */
  noBylinesPolicy?: OneOrMany<string | AnyThing>;
  /** [ownershipFundingInfo](https://schema.org/ownershipFundingInfo). */
  ownershipFundingInfo?: OneOrMany<string | AnyThing>;
  /** [unnamedSourcesPolicy](https://schema.org/unnamedSourcesPolicy). */
  unnamedSourcesPolicy?: OneOrMany<string | AnyThing>;
  /** [verificationFactCheckingPolicy](https://schema.org/verificationFactCheckingPolicy). */
  verificationFactCheckingPolicy?: OneOrMany<string | AnyThing>;
}
/** The fields of a news media organization. */
export const newsMediaOrganizationFields = (): Fields => ({
  ...organizationFields(),
  actionableFeedbackPolicy: some(text, thingOf('CreativeWork')),
  correctionsPolicy: some(text, thingOf('CreativeWork')),
  diversityPolicy: some(text, thingOf('CreativeWork')),
  diversityStaffingReport: some(text, thingOf('Article')),
  ethicsPolicy: some(text, thingOf('CreativeWork')),
  masthead: some(text, thingOf('CreativeWork')),
  missionCoveragePrioritiesPolicy: some(text, thingOf('CreativeWork')),
  noBylinesPolicy: some(text, thingOf('CreativeWork')),
  ownershipFundingInfo: some(text, thingOf('AboutPage', 'CreativeWork')),
  unnamedSourcesPolicy: some(text, thingOf('CreativeWork')),
  verificationFactCheckingPolicy: some(text, thingOf('CreativeWork')),
});

/** The fields of an occupation. */
export interface OccupationFields extends ThingFields {
  /** [educationRequirements](https://schema.org/educationRequirements). */
  educationRequirements?: OneOrMany<string | AnyThing>;
  /** [estimatedSalary](https://schema.org/estimatedSalary). */
  estimatedSalary?: OneOrMany<number | MonetaryAmount | MonetaryAmountDistribution>;
  /** [experienceRequirements](https://schema.org/experienceRequirements). */
  experienceRequirements?: OneOrMany<string | AnyThing>;
  /** [occupationLocation](https://schema.org/occupationLocation). */
  occupationLocation?: OneOrMany<AnyThing>;
  /** [occupationalCategory](https://schema.org/occupationalCategory). */
  occupationalCategory?: OneOrMany<string | AnyThing>;
  /** [qualifications](https://schema.org/qualifications). */
  qualifications?: OneOrMany<string | AnyThing>;
  /** [responsibilities](https://schema.org/responsibilities). */
  responsibilities?: OneOrMany<string>;
  /** [skills](https://schema.org/skills). */
  skills?: OneOrMany<string | AnyThing>;
}
/** The fields of an occupation. */
export const occupationFields = (): Fields => ({
  ...thingFields(),
  educationRequirements: some(text, thingOf('EducationalOccupationalCredential')),
  estimatedSalary: some(number, MonetaryAmount, MonetaryAmountDistribution),
  experienceRequirements: some(text, thingOf('OccupationalExperienceRequirements')),
  occupationLocation: some(thingOf('AdministrativeArea')),
  occupationalCategory: some(text, thingOf('CategoryCode')),
  qualifications: some(text, thingOf('Credential')),
  responsibilities: some(text),
  skills: some(text, thingOf('DefinedTerm')),
});

/** The fields of an occupational experience requirements. */
export interface OccupationalExperienceRequirementsFields extends ThingFields {
  /** [monthsOfExperience](https://schema.org/monthsOfExperience). */
  monthsOfExperience?: OneOrMany<number>;
}
/** The fields of an occupational experience requirements. */
export const occupationalExperienceRequirementsFields = (): Fields => ({
  ...thingFields(),
  monthsOfExperience: some(number),
});

/** The fields of an offer. */
export interface OfferFields extends ThingFields {
  /** [acceptedPaymentMethod](https://schema.org/acceptedPaymentMethod). */
  acceptedPaymentMethod?: OneOrMany<string | AnyThing>;
  /** [addOn](https://schema.org/addOn). */
  addOn?: OneOrMany<AnyThing>;
  /** [additionalProperty](https://schema.org/additionalProperty). */
  additionalProperty?: OneOrMany<LocationFeatureSpecification | PropertyValue>;
  /** [advanceBookingRequirement](https://schema.org/advanceBookingRequirement). */
  advanceBookingRequirement?: OneOrMany<Observation | QuantitativeValue>;
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [asin](https://schema.org/asin). */
  asin?: OneOrMany<string>;
  /** [availability](https://schema.org/availability). */
  availability?: OneOrMany<ItemAvailability>;
  /** [availabilityEnds](https://schema.org/availabilityEnds). */
  availabilityEnds?: OneOrMany<string>;
  /** [availabilityStarts](https://schema.org/availabilityStarts). */
  availabilityStarts?: OneOrMany<string>;
  /** [availableAtOrFrom](https://schema.org/availableAtOrFrom). */
  availableAtOrFrom?: OneOrMany<AnyThing>;
  /** [availableDeliveryMethod](https://schema.org/availableDeliveryMethod). */
  availableDeliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [businessFunction](https://schema.org/businessFunction). */
  businessFunction?: OneOrMany<AnyThing>;
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [checkoutPageURLTemplate](https://schema.org/checkoutPageURLTemplate). */
  checkoutPageURLTemplate?: OneOrMany<string>;
  /** [deliveryLeadTime](https://schema.org/deliveryLeadTime). */
  deliveryLeadTime?: OneOrMany<Observation | QuantitativeValue>;
  /** [eligibleCustomerType](https://schema.org/eligibleCustomerType). */
  eligibleCustomerType?: OneOrMany<AnyThing>;
  /** [eligibleDuration](https://schema.org/eligibleDuration). */
  eligibleDuration?: OneOrMany<Observation | QuantitativeValue>;
  /** [eligibleQuantity](https://schema.org/eligibleQuantity). */
  eligibleQuantity?: OneOrMany<Observation | QuantitativeValue>;
  /** [eligibleRegion](https://schema.org/eligibleRegion). */
  eligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [eligibleTransactionVolume](https://schema.org/eligibleTransactionVolume). */
  eligibleTransactionVolume?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [gtin](https://schema.org/gtin). */
  gtin?: OneOrMany<string>;
  /** [gtin12](https://schema.org/gtin12). */
  gtin12?: OneOrMany<string>;
  /** [gtin13](https://schema.org/gtin13). */
  gtin13?: OneOrMany<string>;
  /** [gtin14](https://schema.org/gtin14). */
  gtin14?: OneOrMany<string>;
  /** [gtin8](https://schema.org/gtin8). */
  gtin8?: OneOrMany<string>;
  /** [hasAdultConsideration](https://schema.org/hasAdultConsideration). */
  hasAdultConsideration?: OneOrMany<AdultOrientedEnumeration>;
  /** [hasDigitalProductPassport](https://schema.org/hasDigitalProductPassport). */
  hasDigitalProductPassport?: OneOrMany<string | AnyThing>;
  /** [hasGS1DigitalLink](https://schema.org/hasGS1DigitalLink). */
  hasGS1DigitalLink?: OneOrMany<string>;
  /** [hasMeasurement](https://schema.org/hasMeasurement). */
  hasMeasurement?: OneOrMany<Observation | QuantitativeValue>;
  /** [hasMerchantReturnPolicy](https://schema.org/hasMerchantReturnPolicy). */
  hasMerchantReturnPolicy?: OneOrMany<AnyThing>;
  /** [includesObject](https://schema.org/includesObject). */
  includesObject?: OneOrMany<TypeAndQuantityNode>;
  /** [ineligibleRegion](https://schema.org/ineligibleRegion). */
  ineligibleRegion?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [inventoryLevel](https://schema.org/inventoryLevel). */
  inventoryLevel?: OneOrMany<Observation | QuantitativeValue>;
  /** [isFamilyFriendly](https://schema.org/isFamilyFriendly). */
  isFamilyFriendly?: OneOrMany<boolean>;
  /** [itemCondition](https://schema.org/itemCondition). */
  itemCondition?: OneOrMany<OfferItemCondition>;
  /** [itemOffered](https://schema.org/itemOffered). */
  itemOffered?: OneOrMany<AnyThing>;
  /** [itemPopularity](https://schema.org/itemPopularity). */
  itemPopularity?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [leaseLength](https://schema.org/leaseLength). */
  leaseLength?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [mobileUrl](https://schema.org/mobileUrl). */
  mobileUrl?: OneOrMany<string>;
  /** [mpn](https://schema.org/mpn). */
  mpn?: OneOrMany<string>;
  /** [offeredBy](https://schema.org/offeredBy). */
  offeredBy?: OneOrMany<AnyThing>;
  /** [price](https://schema.org/price). */
  price?: OneOrMany<number | string>;
  /** [priceCurrency](https://schema.org/priceCurrency). */
  priceCurrency?: OneOrMany<string>;
  /** [priceSpecification](https://schema.org/priceSpecification). */
  priceSpecification?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [priceValidUntil](https://schema.org/priceValidUntil). */
  priceValidUntil?: OneOrMany<string>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [seller](https://schema.org/seller). */
  seller?: OneOrMany<AnyThing>;
  /** [serialNumber](https://schema.org/serialNumber). */
  serialNumber?: OneOrMany<string>;
  /** [shippingDetails](https://schema.org/shippingDetails). */
  shippingDetails?: OneOrMany<OfferShippingDetails>;
  /** [sku](https://schema.org/sku). */
  sku?: OneOrMany<string>;
  /** [validForMemberTier](https://schema.org/validForMemberTier). */
  validForMemberTier?: OneOrMany<AnyThing>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
  /** [warranty](https://schema.org/warranty). */
  warranty?: OneOrMany<WarrantyPromise>;
}
/** The fields of an offer. */
export const offerFields = (): Fields => ({
  ...thingFields(),
  acceptedPaymentMethod: some(text, thingOf('LoanOrCredit', 'PaymentMethod')),
  addOn: some(thingOf('Offer')),
  additionalProperty: some(LocationFeatureSpecification, PropertyValue),
  advanceBookingRequirement: some(Observation, QuantitativeValue),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  areaServed: some(text, GeoCircle, GeoShape, thingOf('AdministrativeArea', 'Place')),
  asin: some(text),
  availability: some(ItemAvailability),
  availabilityEnds: some(date, dateTime, time),
  availabilityStarts: some(date, dateTime, time),
  availableAtOrFrom: some(thingOf('Place')),
  availableDeliveryMethod: some(DeliveryMethod),
  businessFunction: some(thingOf('BusinessFunction')),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  checkoutPageURLTemplate: some(text),
  deliveryLeadTime: some(Observation, QuantitativeValue),
  eligibleCustomerType: some(thingOf('BusinessEntityType')),
  eligibleDuration: some(Observation, QuantitativeValue),
  eligibleQuantity: some(Observation, QuantitativeValue),
  eligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  eligibleTransactionVolume: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  gtin: some(text),
  gtin12: some(text),
  gtin13: some(text),
  gtin14: some(text),
  gtin8: some(text),
  hasAdultConsideration: some(AdultOrientedEnumeration),
  hasDigitalProductPassport: some(text, thingOf('DigitalProductPassport')),
  hasGS1DigitalLink: some(text),
  hasMeasurement: some(Observation, QuantitativeValue),
  hasMerchantReturnPolicy: some(thingOf('MerchantReturnPolicy')),
  includesObject: some(TypeAndQuantityNode),
  ineligibleRegion: some(text, GeoCircle, GeoShape, thingOf('Place')),
  inventoryLevel: some(Observation, QuantitativeValue),
  isFamilyFriendly: some(yesOrNo),
  itemCondition: some(OfferItemCondition),
  itemOffered: some(
    thingOf('AggregateOffer', 'CreativeWork', 'Event', 'MenuItem', 'Product', 'Service', 'Trip')
  ),
  itemPopularity: some(number, Observation, QuantitativeValue),
  leaseLength: some(duration, Observation, QuantitativeValue),
  mobileUrl: some(text),
  mpn: some(text),
  offeredBy: some(thingOf('Organization', 'Person')),
  price: some(number, text),
  priceCurrency: some(text),
  priceSpecification: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  priceValidUntil: some(date),
  review: some(thingOf('Review')),
  seller: some(thingOf('Organization', 'Person')),
  serialNumber: some(text),
  shippingDetails: some(OfferShippingDetails),
  sku: some(text),
  validForMemberTier: some(thingOf('MemberProgramTier')),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
  warranty: some(WarrantyPromise),
});

/** The fields of an online marketplace. */
export interface OnlineMarketplaceFields extends OnlineStoreFields {
  /** [hasStore](https://schema.org/hasStore). */
  hasStore?: OneOrMany<AnyThing>;
}
/** The fields of an online marketplace. */
export const onlineMarketplaceFields = (): Fields => ({
  ...onlineStoreFields(),
  hasStore: some(thingOf('OnlineStore')),
});

/** The fields of an online store. */
export interface OnlineStoreFields extends OrganizationFields {
  /** [isStoreOn](https://schema.org/isStoreOn). */
  isStoreOn?: OneOrMany<AnyThing>;
}
/** The fields of an online store. */
export const onlineStoreFields = (): Fields => ({
  ...organizationFields(),
  isStoreOn: some(thingOf('OnlineMarketplace')),
});

/** The fields of an order. */
export interface OrderFields extends ThingFields {
  /** [acceptedOffer](https://schema.org/acceptedOffer). */
  acceptedOffer?: OneOrMany<AnyThing>;
  /** [billingAddress](https://schema.org/billingAddress). */
  billingAddress?: OneOrMany<PostalAddress>;
  /** [broker](https://schema.org/broker). */
  broker?: OneOrMany<AnyThing>;
  /** [confirmationNumber](https://schema.org/confirmationNumber). */
  confirmationNumber?: OneOrMany<string>;
  /** [customer](https://schema.org/customer). */
  customer?: OneOrMany<AnyThing>;
  /** [discount](https://schema.org/discount). */
  discount?: OneOrMany<number | string>;
  /** [discountCode](https://schema.org/discountCode). */
  discountCode?: OneOrMany<string>;
  /** [discountCurrency](https://schema.org/discountCurrency). */
  discountCurrency?: OneOrMany<string>;
  /** [isGift](https://schema.org/isGift). */
  isGift?: OneOrMany<boolean>;
  /** [orderDate](https://schema.org/orderDate). */
  orderDate?: OneOrMany<string>;
  /** [orderDelivery](https://schema.org/orderDelivery). */
  orderDelivery?: OneOrMany<AnyThing>;
  /** [orderNumber](https://schema.org/orderNumber). */
  orderNumber?: OneOrMany<string>;
  /** [orderStatus](https://schema.org/orderStatus). */
  orderStatus?: OneOrMany<OrderStatus>;
  /** [orderedItem](https://schema.org/orderedItem). */
  orderedItem?: OneOrMany<OrderItem | AnyThing>;
  /** [partOfInvoice](https://schema.org/partOfInvoice). */
  partOfInvoice?: OneOrMany<AnyThing>;
  /** [paymentDueDate](https://schema.org/paymentDueDate). */
  paymentDueDate?: OneOrMany<string>;
  /** [paymentMethod](https://schema.org/paymentMethod). */
  paymentMethod?: OneOrMany<string | AnyThing>;
  /** [paymentMethodId](https://schema.org/paymentMethodId). */
  paymentMethodId?: OneOrMany<string>;
  /** [paymentUrl](https://schema.org/paymentUrl). */
  paymentUrl?: OneOrMany<string>;
  /** [seller](https://schema.org/seller). */
  seller?: OneOrMany<AnyThing>;
}
/** The fields of an order. */
export const orderFields = (): Fields => ({
  ...thingFields(),
  acceptedOffer: some(thingOf('Offer')),
  billingAddress: some(PostalAddress),
  broker: some(thingOf('Organization', 'Person')),
  confirmationNumber: some(text),
  customer: some(thingOf('Organization', 'Person')),
  discount: some(number, text),
  discountCode: some(text),
  discountCurrency: some(text),
  isGift: some(yesOrNo),
  orderDate: some(date, dateTime),
  orderDelivery: some(thingOf('ParcelDelivery')),
  orderNumber: some(text),
  orderStatus: some(OrderStatus),
  orderedItem: some(OrderItem, thingOf('Product', 'Service')),
  partOfInvoice: some(thingOf('Invoice')),
  paymentDueDate: some(date, dateTime),
  paymentMethod: some(text, thingOf('PaymentMethod')),
  paymentMethodId: some(text),
  paymentUrl: some(text),
  seller: some(thingOf('Organization', 'Person')),
});

/** The fields of an order action. */
export interface OrderActionFields extends TradeActionFields {
  /** [deliveryMethod](https://schema.org/deliveryMethod). */
  deliveryMethod?: OneOrMany<DeliveryMethod>;
}
/** The fields of an order action. */
export const orderActionFields = (): Fields => ({
  ...tradeActionFields(),
  deliveryMethod: some(DeliveryMethod),
});

/** The fields of an organization. */
export interface OrganizationFields extends ThingFields {
  /** [acceptedPaymentMethod](https://schema.org/acceptedPaymentMethod). */
  acceptedPaymentMethod?: OneOrMany<string | AnyThing>;
  /** [actionableFeedbackPolicy](https://schema.org/actionableFeedbackPolicy). */
  actionableFeedbackPolicy?: OneOrMany<string | AnyThing>;
  /** [address](https://schema.org/address). */
  address?: OneOrMany<string | PostalAddress>;
  /** [agentInteractionStatistic](https://schema.org/agentInteractionStatistic). */
  agentInteractionStatistic?: OneOrMany<InteractionCounter>;
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [alumni](https://schema.org/alumni). */
  alumni?: OneOrMany<AnyThing>;
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [authorizedRepresentative](https://schema.org/authorizedRepresentative). */
  authorizedRepresentative?: OneOrMany<AnyThing>;
  /** [award](https://schema.org/award). */
  award?: OneOrMany<string>;
  /** [brand](https://schema.org/brand). */
  brand?: OneOrMany<AnyThing>;
  /** [companyRegistration](https://schema.org/companyRegistration). */
  companyRegistration?: OneOrMany<AnyThing>;
  /** [contactPoint](https://schema.org/contactPoint). */
  contactPoint?: OneOrMany<ContactPoint | PostalAddress>;
  /** [correctionsPolicy](https://schema.org/correctionsPolicy). */
  correctionsPolicy?: OneOrMany<string | AnyThing>;
  /** [department](https://schema.org/department). */
  department?: OneOrMany<AnyThing>;
  /** [dissolutionDate](https://schema.org/dissolutionDate). */
  dissolutionDate?: OneOrMany<string>;
  /** [diversityPolicy](https://schema.org/diversityPolicy). */
  diversityPolicy?: OneOrMany<string | AnyThing>;
  /** [diversityStaffingReport](https://schema.org/diversityStaffingReport). */
  diversityStaffingReport?: OneOrMany<string | AnyThing>;
  /** [duns](https://schema.org/duns). */
  duns?: OneOrMany<string>;
  /** [email](https://schema.org/email). */
  email?: OneOrMany<string>;
  /** [employee](https://schema.org/employee). */
  employee?: OneOrMany<AnyThing>;
  /** [ethicsPolicy](https://schema.org/ethicsPolicy). */
  ethicsPolicy?: OneOrMany<string | AnyThing>;
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
  /** [faxNumber](https://schema.org/faxNumber). */
  faxNumber?: OneOrMany<string>;
  /** [founder](https://schema.org/founder). */
  founder?: OneOrMany<AnyThing>;
  /** [foundingDate](https://schema.org/foundingDate). */
  foundingDate?: OneOrMany<string>;
  /** [foundingLocation](https://schema.org/foundingLocation). */
  foundingLocation?: OneOrMany<AnyThing>;
  /** [funder](https://schema.org/funder). */
  funder?: OneOrMany<AnyThing>;
  /** [funding](https://schema.org/funding). */
  funding?: OneOrMany<AnyThing>;
  /** [globalLocationNumber](https://schema.org/globalLocationNumber). */
  globalLocationNumber?: OneOrMany<string>;
  /** [hasCertification](https://schema.org/hasCertification). */
  hasCertification?: OneOrMany<AnyThing>;
  /** [hasCredential](https://schema.org/hasCredential). */
  hasCredential?: OneOrMany<AnyThing>;
  /** [hasGS1DigitalLink](https://schema.org/hasGS1DigitalLink). */
  hasGS1DigitalLink?: OneOrMany<string>;
  /** [hasMemberProgram](https://schema.org/hasMemberProgram). */
  hasMemberProgram?: OneOrMany<AnyThing>;
  /** [hasMerchantReturnPolicy](https://schema.org/hasMerchantReturnPolicy). */
  hasMerchantReturnPolicy?: OneOrMany<AnyThing>;
  /** [hasOfferCatalog](https://schema.org/hasOfferCatalog). */
  hasOfferCatalog?: OneOrMany<AnyThing>;
  /** [hasPOS](https://schema.org/hasPOS). */
  hasPOS?: OneOrMany<AnyThing>;
  /** [hasShippingService](https://schema.org/hasShippingService). */
  hasShippingService?: OneOrMany<ShippingService>;
  /** [interactionStatistic](https://schema.org/interactionStatistic). */
  interactionStatistic?: OneOrMany<InteractionCounter>;
  /** [isicV4](https://schema.org/isicV4). */
  isicV4?: OneOrMany<string>;
  /** [iso6523Code](https://schema.org/iso6523Code). */
  iso6523Code?: OneOrMany<string>;
  /** [keywords](https://schema.org/keywords). */
  keywords?: OneOrMany<string | AnyThing>;
  /** [knowsAbout](https://schema.org/knowsAbout). */
  knowsAbout?: OneOrMany<string | AnyThing>;
  /** [knowsLanguage](https://schema.org/knowsLanguage). */
  knowsLanguage?: OneOrMany<string | AnyThing>;
  /** [legalAddress](https://schema.org/legalAddress). */
  legalAddress?: OneOrMany<PostalAddress>;
  /** [legalName](https://schema.org/legalName). */
  legalName?: OneOrMany<string>;
  /** [legalRepresentative](https://schema.org/legalRepresentative). */
  legalRepresentative?: OneOrMany<AnyThing>;
  /** [leiCode](https://schema.org/leiCode). */
  leiCode?: OneOrMany<string>;
  /** [location](https://schema.org/location). */
  location?: OneOrMany<string | PostalAddress | AnyThing>;
  /** [logo](https://schema.org/logo). */
  logo?: OneOrMany<string | AnyThing>;
  /** [makesOffer](https://schema.org/makesOffer). */
  makesOffer?: OneOrMany<AnyThing>;
  /** [member](https://schema.org/member). */
  member?: OneOrMany<AnyThing>;
  /** [memberOf](https://schema.org/memberOf). */
  memberOf?: OneOrMany<AnyThing>;
  /** [naics](https://schema.org/naics). */
  naics?: OneOrMany<string>;
  /** [nonprofitStatus](https://schema.org/nonprofitStatus). */
  nonprofitStatus?: OneOrMany<AnyThing>;
  /** [numberOfEmployees](https://schema.org/numberOfEmployees). */
  numberOfEmployees?: OneOrMany<Observation | QuantitativeValue>;
  /** [ownershipFundingInfo](https://schema.org/ownershipFundingInfo). */
  ownershipFundingInfo?: OneOrMany<string | AnyThing>;
  /** [owns](https://schema.org/owns). */
  owns?: OneOrMany<AnyThing>;
  /** [parentOrganization](https://schema.org/parentOrganization). */
  parentOrganization?: OneOrMany<AnyThing>;
  /** [publishingPrinciples](https://schema.org/publishingPrinciples). */
  publishingPrinciples?: OneOrMany<string | AnyThing>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [seeks](https://schema.org/seeks). */
  seeks?: OneOrMany<AnyThing>;
  /** [skills](https://schema.org/skills). */
  skills?: OneOrMany<string | AnyThing>;
  /** [slogan](https://schema.org/slogan). */
  slogan?: OneOrMany<string>;
  /** [sponsor](https://schema.org/sponsor). */
  sponsor?: OneOrMany<AnyThing>;
  /** [subOrganization](https://schema.org/subOrganization). */
  subOrganization?: OneOrMany<AnyThing>;
  /** [taxID](https://schema.org/taxID). */
  taxID?: OneOrMany<string>;
  /** [telephone](https://schema.org/telephone). */
  telephone?: OneOrMany<string>;
  /** [unnamedSourcesPolicy](https://schema.org/unnamedSourcesPolicy). */
  unnamedSourcesPolicy?: OneOrMany<string | AnyThing>;
  /** [vatID](https://schema.org/vatID). */
  vatID?: OneOrMany<string>;
}
/** The fields of an organization. */
export const organizationFields = (): Fields => ({
  ...thingFields(),
  acceptedPaymentMethod: some(text, thingOf('LoanOrCredit', 'PaymentMethod')),
  actionableFeedbackPolicy: some(text, thingOf('CreativeWork')),
  address: some(text, PostalAddress),
  agentInteractionStatistic: some(InteractionCounter),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  alumni: some(thingOf('Person')),
  areaServed: some(text, GeoCircle, GeoShape, thingOf('AdministrativeArea', 'Place')),
  authorizedRepresentative: some(thingOf('Organization', 'Person')),
  award: some(text),
  brand: some(thingOf('Brand', 'Organization')),
  companyRegistration: some(thingOf('Certification')),
  contactPoint: some(ContactPoint, PostalAddress),
  correctionsPolicy: some(text, thingOf('CreativeWork')),
  department: some(thingOf('Organization')),
  dissolutionDate: some(date),
  diversityPolicy: some(text, thingOf('CreativeWork')),
  diversityStaffingReport: some(text, thingOf('Article')),
  duns: some(text),
  email: some(text),
  employee: some(thingOf('Person')),
  ethicsPolicy: some(text, thingOf('CreativeWork')),
  event: some(thingOf('Event')),
  faxNumber: some(text),
  founder: some(thingOf('Organization', 'Person')),
  foundingDate: some(date),
  foundingLocation: some(thingOf('Place')),
  funder: some(thingOf('Organization', 'Person')),
  funding: some(thingOf('Grant')),
  globalLocationNumber: some(text),
  hasCertification: some(thingOf('Certification')),
  hasCredential: some(thingOf('Credential')),
  hasGS1DigitalLink: some(text),
  hasMemberProgram: some(thingOf('MemberProgram')),
  hasMerchantReturnPolicy: some(thingOf('MerchantReturnPolicy')),
  hasOfferCatalog: some(thingOf('OfferCatalog')),
  hasPOS: some(thingOf('Place')),
  hasShippingService: some(ShippingService),
  interactionStatistic: some(InteractionCounter),
  isicV4: some(text),
  iso6523Code: some(text),
  keywords: some(text, thingOf('DefinedTerm')),
  knowsAbout: some(text, thingOf('Thing')),
  knowsLanguage: some(text, thingOf('Language')),
  legalAddress: some(PostalAddress),
  legalName: some(text),
  legalRepresentative: some(thingOf('Person')),
  leiCode: some(text),
  location: some(text, PostalAddress, thingOf('Place', 'VirtualLocation')),
  logo: some(text, thingOf('ImageObject')),
  makesOffer: some(thingOf('Offer')),
  member: some(thingOf('Organization', 'Person')),
  memberOf: some(thingOf('MemberProgramTier', 'Organization', 'ProgramMembership')),
  naics: some(text),
  nonprofitStatus: some(thingOf('NonprofitType')),
  numberOfEmployees: some(Observation, QuantitativeValue),
  ownershipFundingInfo: some(text, thingOf('AboutPage', 'CreativeWork')),
  owns: some(thingOf('Thing')),
  parentOrganization: some(thingOf('Organization')),
  publishingPrinciples: some(text, thingOf('CreativeWork')),
  review: some(thingOf('Review')),
  seeks: some(thingOf('Demand')),
  skills: some(text, thingOf('DefinedTerm')),
  slogan: some(text),
  sponsor: some(thingOf('Organization', 'Person')),
  subOrganization: some(thingOf('Organization')),
  taxID: some(text),
  telephone: some(text),
  unnamedSourcesPolicy: some(text, thingOf('CreativeWork')),
  vatID: some(text),
});

/** The fields of an organization role. */
export interface OrganizationRoleFields extends RoleFields {
  /** [numberedPosition](https://schema.org/numberedPosition). */
  numberedPosition?: OneOrMany<number>;
}
/** The fields of an organization role. */
export const organizationRoleFields = (): Fields => ({
  ...roleFields(),
  numberedPosition: some(number),
});

/** The fields of a parcel delivery. */
export interface ParcelDeliveryFields extends ThingFields {
  /** [deliveryAddress](https://schema.org/deliveryAddress). */
  deliveryAddress?: OneOrMany<PostalAddress>;
  /** [deliveryStatus](https://schema.org/deliveryStatus). */
  deliveryStatus?: OneOrMany<AnyThing>;
  /** [expectedArrivalFrom](https://schema.org/expectedArrivalFrom). */
  expectedArrivalFrom?: OneOrMany<string>;
  /** [expectedArrivalUntil](https://schema.org/expectedArrivalUntil). */
  expectedArrivalUntil?: OneOrMany<string>;
  /** [hasDeliveryMethod](https://schema.org/hasDeliveryMethod). */
  hasDeliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [itemShipped](https://schema.org/itemShipped). */
  itemShipped?: OneOrMany<AnyThing>;
  /** [originAddress](https://schema.org/originAddress). */
  originAddress?: OneOrMany<PostalAddress>;
  /** [partOfOrder](https://schema.org/partOfOrder). */
  partOfOrder?: OneOrMany<AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [trackingNumber](https://schema.org/trackingNumber). */
  trackingNumber?: OneOrMany<string>;
  /** [trackingUrl](https://schema.org/trackingUrl). */
  trackingUrl?: OneOrMany<string>;
}
/** The fields of a parcel delivery. */
export const parcelDeliveryFields = (): Fields => ({
  ...thingFields(),
  deliveryAddress: some(PostalAddress),
  deliveryStatus: some(thingOf('DeliveryEvent')),
  expectedArrivalFrom: some(date, dateTime),
  expectedArrivalUntil: some(date, dateTime),
  hasDeliveryMethod: some(DeliveryMethod),
  itemShipped: some(thingOf('Product')),
  originAddress: some(PostalAddress),
  partOfOrder: some(thingOf('Order')),
  provider: some(thingOf('Organization', 'Person')),
  trackingNumber: some(text),
  trackingUrl: some(text),
});

/** The fields of a parent audience. */
export interface ParentAudienceFields extends PeopleAudienceFields {
  /** [childMaxAge](https://schema.org/childMaxAge). */
  childMaxAge?: OneOrMany<number>;
  /** [childMinAge](https://schema.org/childMinAge). */
  childMinAge?: OneOrMany<number>;
}
/** The fields of a parent audience. */
export const parentAudienceFields = (): Fields => ({
  ...peopleAudienceFields(),
  childMaxAge: some(number),
  childMinAge: some(number),
});

/** The fields of a pay action. */
export interface PayActionFields extends TradeActionFields {
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a pay action. */
export const payActionFields = (): Fields => ({
  ...tradeActionFields(),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a payment card. */
export interface PaymentCardFields extends FinancialProductFields, PaymentMethodFields {
  /** [cashBack](https://schema.org/cashBack). */
  cashBack?: OneOrMany<boolean | number>;
  /** [contactlessPayment](https://schema.org/contactlessPayment). */
  contactlessPayment?: OneOrMany<boolean>;
  /** [floorLimit](https://schema.org/floorLimit). */
  floorLimit?: OneOrMany<MonetaryAmount>;
  /** [monthlyMinimumRepaymentAmount](https://schema.org/monthlyMinimumRepaymentAmount). */
  monthlyMinimumRepaymentAmount?: OneOrMany<number | MonetaryAmount>;
}
/** The fields of a payment card. */
export const paymentCardFields = (): Fields => ({
  ...financialProductFields(),
  ...paymentMethodFields(),
  cashBack: some(yesOrNo, number),
  contactlessPayment: some(yesOrNo),
  floorLimit: some(MonetaryAmount),
  monthlyMinimumRepaymentAmount: some(number, MonetaryAmount),
});

/** The fields of a payment method. */
export interface PaymentMethodFields extends ThingFields {
  /** [paymentMethodType](https://schema.org/paymentMethodType). */
  paymentMethodType?: OneOrMany<PaymentMethodType>;
}
/** The fields of a payment method. */
export const paymentMethodFields = (): Fields => ({
  ...thingFields(),
  paymentMethodType: some(PaymentMethodType),
});

/** The fields of a people audience. */
export interface PeopleAudienceFields extends AudienceFields {
  /** [healthCondition](https://schema.org/healthCondition). */
  healthCondition?: OneOrMany<AnyThing>;
  /** [requiredGender](https://schema.org/requiredGender). */
  requiredGender?: OneOrMany<string>;
  /** [requiredMaxAge](https://schema.org/requiredMaxAge). */
  requiredMaxAge?: OneOrMany<number>;
  /** [requiredMinAge](https://schema.org/requiredMinAge). */
  requiredMinAge?: OneOrMany<number>;
  /** [suggestedAge](https://schema.org/suggestedAge). */
  suggestedAge?: OneOrMany<Observation | QuantitativeValue>;
  /** [suggestedGender](https://schema.org/suggestedGender). */
  suggestedGender?: OneOrMany<string>;
  /** [suggestedMaxAge](https://schema.org/suggestedMaxAge). */
  suggestedMaxAge?: OneOrMany<number>;
  /** [suggestedMeasurement](https://schema.org/suggestedMeasurement). */
  suggestedMeasurement?: OneOrMany<Observation | QuantitativeValue>;
  /** [suggestedMinAge](https://schema.org/suggestedMinAge). */
  suggestedMinAge?: OneOrMany<number>;
}
/** The fields of a people audience. */
export const peopleAudienceFields = (): Fields => ({
  ...audienceFields(),
  healthCondition: some(thingOf('MedicalCondition')),
  requiredGender: some(text),
  requiredMaxAge: some(number),
  requiredMinAge: some(number),
  suggestedAge: some(Observation, QuantitativeValue),
  suggestedGender: some(text),
  suggestedMaxAge: some(number),
  suggestedMeasurement: some(Observation, QuantitativeValue),
  suggestedMinAge: some(number),
});

/** The fields of a perform action. */
export interface PerformActionFields extends PlayActionFields {
  /** [entertainmentBusiness](https://schema.org/entertainmentBusiness). */
  entertainmentBusiness?: OneOrMany<AnyThing>;
}
/** The fields of a perform action. */
export const performActionFields = (): Fields => ({
  ...playActionFields(),
  entertainmentBusiness: some(thingOf('EntertainmentBusiness')),
});

/** The fields of a performance role. */
export interface PerformanceRoleFields extends RoleFields {
  /** [characterName](https://schema.org/characterName). */
  characterName?: OneOrMany<string>;
}
/** The fields of a performance role. */
export const performanceRoleFields = (): Fields => ({
  ...roleFields(),
  characterName: some(text),
});

/** The fields of a permit. */
export interface PermitFields extends ThingFields {
  /** [issuedBy](https://schema.org/issuedBy). */
  issuedBy?: OneOrMany<AnyThing>;
  /** [issuedThrough](https://schema.org/issuedThrough). */
  issuedThrough?: OneOrMany<AnyThing>;
  /** [permitAudience](https://schema.org/permitAudience). */
  permitAudience?: OneOrMany<AnyThing>;
  /** [validFor](https://schema.org/validFor). */
  validFor?: OneOrMany<string>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validIn](https://schema.org/validIn). */
  validIn?: OneOrMany<AnyThing>;
  /** [validUntil](https://schema.org/validUntil). */
  validUntil?: OneOrMany<string>;
}
/** The fields of a permit. */
export const permitFields = (): Fields => ({
  ...thingFields(),
  issuedBy: some(thingOf('Organization')),
  issuedThrough: some(thingOf('Service')),
  permitAudience: some(thingOf('Audience')),
  validFor: some(duration),
  validFrom: some(date, dateTime),
  validIn: some(thingOf('AdministrativeArea')),
  validUntil: some(date),
});

/** The fields of a person. */
export interface PersonFields extends ThingFields {
  /** [additionalName](https://schema.org/additionalName). */
  additionalName?: OneOrMany<string>;
  /** [address](https://schema.org/address). */
  address?: OneOrMany<string | PostalAddress>;
  /** [affiliation](https://schema.org/affiliation). */
  affiliation?: OneOrMany<AnyThing>;
  /** [agentInteractionStatistic](https://schema.org/agentInteractionStatistic). */
  agentInteractionStatistic?: OneOrMany<InteractionCounter>;
  /** [alumniOf](https://schema.org/alumniOf). */
  alumniOf?: OneOrMany<AnyThing>;
  /** [award](https://schema.org/award). */
  award?: OneOrMany<string>;
  /** [birthDate](https://schema.org/birthDate). */
  birthDate?: OneOrMany<string>;
  /** [birthPlace](https://schema.org/birthPlace). */
  birthPlace?: OneOrMany<AnyThing>;
  /** [brand](https://schema.org/brand). */
  brand?: OneOrMany<AnyThing>;
  /** [callSign](https://schema.org/callSign). */
  callSign?: OneOrMany<string>;
  /** [children](https://schema.org/children). */
  children?: OneOrMany<AnyThing>;
  /** [colleague](https://schema.org/colleague). */
  colleague?: OneOrMany<string | AnyThing>;
  /** [contactPoint](https://schema.org/contactPoint). */
  contactPoint?: OneOrMany<ContactPoint | PostalAddress>;
  /** [deathDate](https://schema.org/deathDate). */
  deathDate?: OneOrMany<string>;
  /** [deathPlace](https://schema.org/deathPlace). */
  deathPlace?: OneOrMany<AnyThing>;
  /** [duns](https://schema.org/duns). */
  duns?: OneOrMany<string>;
  /** [email](https://schema.org/email). */
  email?: OneOrMany<string>;
  /** [familyName](https://schema.org/familyName). */
  familyName?: OneOrMany<string>;
  /** [faxNumber](https://schema.org/faxNumber). */
  faxNumber?: OneOrMany<string>;
  /** [follows](https://schema.org/follows). */
  follows?: OneOrMany<AnyThing>;
  /** [funder](https://schema.org/funder). */
  funder?: OneOrMany<AnyThing>;
  /** [funding](https://schema.org/funding). */
  funding?: OneOrMany<AnyThing>;
  /** [gender](https://schema.org/gender). */
  gender?: OneOrMany<string>;
  /** [givenName](https://schema.org/givenName). */
  givenName?: OneOrMany<string>;
  /** [globalLocationNumber](https://schema.org/globalLocationNumber). */
  globalLocationNumber?: OneOrMany<string>;
  /** [hasCertification](https://schema.org/hasCertification). */
  hasCertification?: OneOrMany<AnyThing>;
  /** [hasCredential](https://schema.org/hasCredential). */
  hasCredential?: OneOrMany<AnyThing>;
  /** [hasOccupation](https://schema.org/hasOccupation). */
  hasOccupation?: OneOrMany<AnyThing>;
  /** [hasOfferCatalog](https://schema.org/hasOfferCatalog). */
  hasOfferCatalog?: OneOrMany<AnyThing>;
  /** [hasPOS](https://schema.org/hasPOS). */
  hasPOS?: OneOrMany<AnyThing>;
  /** [height](https://schema.org/height). */
  height?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [homeLocation](https://schema.org/homeLocation). */
  homeLocation?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
  /** [honorificPrefix](https://schema.org/honorificPrefix). */
  honorificPrefix?: OneOrMany<string>;
  /** [honorificSuffix](https://schema.org/honorificSuffix). */
  honorificSuffix?: OneOrMany<string>;
  /** [interactionStatistic](https://schema.org/interactionStatistic). */
  interactionStatistic?: OneOrMany<InteractionCounter>;
  /** [isicV4](https://schema.org/isicV4). */
  isicV4?: OneOrMany<string>;
  /** [jobTitle](https://schema.org/jobTitle). */
  jobTitle?: OneOrMany<string | AnyThing>;
  /** [knows](https://schema.org/knows). */
  knows?: OneOrMany<AnyThing>;
  /** [knowsAbout](https://schema.org/knowsAbout). */
  knowsAbout?: OneOrMany<string | AnyThing>;
  /** [knowsLanguage](https://schema.org/knowsLanguage). */
  knowsLanguage?: OneOrMany<string | AnyThing>;
  /** [lifeEvent](https://schema.org/lifeEvent). */
  lifeEvent?: OneOrMany<AnyThing>;
  /** [makesOffer](https://schema.org/makesOffer). */
  makesOffer?: OneOrMany<AnyThing>;
  /** [memberOf](https://schema.org/memberOf). */
  memberOf?: OneOrMany<AnyThing>;
  /** [naics](https://schema.org/naics). */
  naics?: OneOrMany<string>;
  /** [nationality](https://schema.org/nationality). */
  nationality?: OneOrMany<AnyThing>;
  /** [netWorth](https://schema.org/netWorth). */
  netWorth?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | MonetaryAmount
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [owns](https://schema.org/owns). */
  owns?: OneOrMany<AnyThing>;
  /** [parent](https://schema.org/parent). */
  parent?: OneOrMany<AnyThing>;
  /** [performerIn](https://schema.org/performerIn). */
  performerIn?: OneOrMany<AnyThing>;
  /** [pronouns](https://schema.org/pronouns). */
  pronouns?: OneOrMany<string | AnyThing>;
  /** [publishingPrinciples](https://schema.org/publishingPrinciples). */
  publishingPrinciples?: OneOrMany<string | AnyThing>;
  /** [relatedTo](https://schema.org/relatedTo). */
  relatedTo?: OneOrMany<AnyThing>;
  /** [seeks](https://schema.org/seeks). */
  seeks?: OneOrMany<AnyThing>;
  /** [sibling](https://schema.org/sibling). */
  sibling?: OneOrMany<AnyThing>;
  /** [skills](https://schema.org/skills). */
  skills?: OneOrMany<string | AnyThing>;
  /** [sponsor](https://schema.org/sponsor). */
  sponsor?: OneOrMany<AnyThing>;
  /** [spouse](https://schema.org/spouse). */
  spouse?: OneOrMany<AnyThing>;
  /** [taxID](https://schema.org/taxID). */
  taxID?: OneOrMany<string>;
  /** [telephone](https://schema.org/telephone). */
  telephone?: OneOrMany<string>;
  /** [vatID](https://schema.org/vatID). */
  vatID?: OneOrMany<string>;
  /** [weight](https://schema.org/weight). */
  weight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [workLocation](https://schema.org/workLocation). */
  workLocation?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
  /** [worksFor](https://schema.org/worksFor). */
  worksFor?: OneOrMany<AnyThing>;
}
/** The fields of a person. */
export const personFields = (): Fields => ({
  ...thingFields(),
  additionalName: some(text),
  address: some(text, PostalAddress),
  affiliation: some(thingOf('Organization')),
  agentInteractionStatistic: some(InteractionCounter),
  alumniOf: some(thingOf('EducationalOrganization', 'Organization')),
  award: some(text),
  birthDate: some(date),
  birthPlace: some(thingOf('Place')),
  brand: some(thingOf('Brand', 'Organization')),
  callSign: some(text),
  children: some(thingOf('Person')),
  colleague: some(text, thingOf('Person')),
  contactPoint: some(ContactPoint, PostalAddress),
  deathDate: some(date),
  deathPlace: some(thingOf('Place')),
  duns: some(text),
  email: some(text),
  familyName: some(text),
  faxNumber: some(text),
  follows: some(thingOf('Person')),
  funder: some(thingOf('Organization', 'Person')),
  funding: some(thingOf('Grant')),
  gender: some(text),
  givenName: some(text),
  globalLocationNumber: some(text),
  hasCertification: some(thingOf('Certification')),
  hasCredential: some(thingOf('Credential')),
  hasOccupation: some(thingOf('Occupation')),
  hasOfferCatalog: some(thingOf('OfferCatalog')),
  hasPOS: some(thingOf('Place')),
  height: some(text, Observation, QuantitativeValue),
  homeLocation: some(ContactPoint, PostalAddress, thingOf('Place')),
  honorificPrefix: some(text),
  honorificSuffix: some(text),
  interactionStatistic: some(InteractionCounter),
  isicV4: some(text),
  jobTitle: some(text, thingOf('DefinedTerm')),
  knows: some(thingOf('Person')),
  knowsAbout: some(text, thingOf('Thing')),
  knowsLanguage: some(text, thingOf('Language')),
  lifeEvent: some(thingOf('Event')),
  makesOffer: some(thingOf('Offer')),
  memberOf: some(thingOf('MemberProgramTier', 'Organization', 'ProgramMembership')),
  naics: some(text),
  nationality: some(thingOf('Country')),
  netWorth: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    MonetaryAmount,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  owns: some(thingOf('Thing')),
  parent: some(thingOf('Person')),
  performerIn: some(thingOf('Event')),
  pronouns: some(text, thingOf('DefinedTerm', 'StructuredValue')),
  publishingPrinciples: some(text, thingOf('CreativeWork')),
  relatedTo: some(thingOf('Person')),
  seeks: some(thingOf('Demand')),
  sibling: some(thingOf('Person')),
  skills: some(text, thingOf('DefinedTerm')),
  sponsor: some(thingOf('Organization', 'Person')),
  spouse: some(thingOf('Person')),
  taxID: some(text),
  telephone: some(text),
  vatID: some(text),
  weight: some(text, Observation, QuantitativeValue),
  workLocation: some(ContactPoint, PostalAddress, thingOf('Place')),
  worksFor: some(thingOf('Organization')),
});

/** The fields of a physician. */
export interface PhysicianFields extends LocalBusinessFields, MedicalOrganizationFields {
  /** [availableService](https://schema.org/availableService). */
  availableService?: OneOrMany<AnyThing>;
  /** [hospitalAffiliation](https://schema.org/hospitalAffiliation). */
  hospitalAffiliation?: OneOrMany<AnyThing>;
  /** [medicalSpecialty](https://schema.org/medicalSpecialty). */
  medicalSpecialty?: OneOrMany<MedicalSpecialty>;
  /** [occupationalCategory](https://schema.org/occupationalCategory). */
  occupationalCategory?: OneOrMany<string | AnyThing>;
  /** [usNPI](https://schema.org/usNPI). */
  usNPI?: OneOrMany<string>;
}
/** The fields of a physician. */
export const physicianFields = (): Fields => ({
  ...localBusinessFields(),
  ...medicalOrganizationFields(),
  availableService: some(thingOf('MedicalProcedure', 'MedicalTest', 'MedicalTherapy')),
  hospitalAffiliation: some(thingOf('Hospital')),
  medicalSpecialty: some(MedicalSpecialty),
  occupationalCategory: some(text, thingOf('CategoryCode')),
  usNPI: some(text),
});

/** The fields of a plan action. */
export interface PlanActionFields extends ActionFields {
  /** [scheduledTime](https://schema.org/scheduledTime). */
  scheduledTime?: OneOrMany<string>;
}
/** The fields of a plan action. */
export const planActionFields = (): Fields => ({
  ...actionFields(),
  scheduledTime: some(date, dateTime),
});

/** The fields of a play action. */
export interface PlayActionFields extends ActionFields {
  /** [audience](https://schema.org/audience). */
  audience?: OneOrMany<AnyThing>;
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
}
/** The fields of a play action. */
export const playActionFields = (): Fields => ({
  ...actionFields(),
  audience: some(thingOf('Audience')),
  event: some(thingOf('Event')),
});

/** The fields of a play game action. */
export interface PlayGameActionFields extends ConsumeActionFields {
  /** [gameAvailabilityType](https://schema.org/gameAvailabilityType). */
  gameAvailabilityType?: OneOrMany<string>;
}
/** The fields of a play game action. */
export const playGameActionFields = (): Fields => ({
  ...consumeActionFields(),
  gameAvailabilityType: some(text),
});

/** The fields of a podcast series. */
export interface PodcastSeriesFields extends CreativeWorkSeriesFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [webFeed](https://schema.org/webFeed). */
  webFeed?: OneOrMany<string | AnyThing>;
}
/** The fields of a podcast series. */
export const podcastSeriesFields = (): Fields => ({
  ...creativeWorkSeriesFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  webFeed: some(text, thingOf('DataFeed')),
});

/** The fields of a product. */
export interface ProductFields extends ThingFields {
  /** [additionalProperty](https://schema.org/additionalProperty). */
  additionalProperty?: OneOrMany<LocationFeatureSpecification | PropertyValue>;
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [asin](https://schema.org/asin). */
  asin?: OneOrMany<string>;
  /** [audience](https://schema.org/audience). */
  audience?: OneOrMany<AnyThing>;
  /** [authorizedRepresentative](https://schema.org/authorizedRepresentative). */
  authorizedRepresentative?: OneOrMany<AnyThing>;
  /** [award](https://schema.org/award). */
  award?: OneOrMany<string>;
  /** [brand](https://schema.org/brand). */
  brand?: OneOrMany<AnyThing>;
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [color](https://schema.org/color). */
  color?: OneOrMany<string>;
  /** [colorSwatch](https://schema.org/colorSwatch). */
  colorSwatch?: OneOrMany<string | AnyThing>;
  /** [consumerNotice](https://schema.org/consumerNotice). */
  consumerNotice?: OneOrMany<string | AnyThing>;
  /** [countryOfAssembly](https://schema.org/countryOfAssembly). */
  countryOfAssembly?: OneOrMany<string>;
  /** [countryOfLastProcessing](https://schema.org/countryOfLastProcessing). */
  countryOfLastProcessing?: OneOrMany<string>;
  /** [countryOfOrigin](https://schema.org/countryOfOrigin). */
  countryOfOrigin?: OneOrMany<AnyThing>;
  /** [depth](https://schema.org/depth). */
  depth?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [displayLocation](https://schema.org/displayLocation). */
  displayLocation?: OneOrMany<AnyThing>;
  /** [funding](https://schema.org/funding). */
  funding?: OneOrMany<AnyThing>;
  /** [gtin](https://schema.org/gtin). */
  gtin?: OneOrMany<string>;
  /** [gtin12](https://schema.org/gtin12). */
  gtin12?: OneOrMany<string>;
  /** [gtin13](https://schema.org/gtin13). */
  gtin13?: OneOrMany<string>;
  /** [gtin14](https://schema.org/gtin14). */
  gtin14?: OneOrMany<string>;
  /** [gtin8](https://schema.org/gtin8). */
  gtin8?: OneOrMany<string>;
  /** [hasAdultConsideration](https://schema.org/hasAdultConsideration). */
  hasAdultConsideration?: OneOrMany<AdultOrientedEnumeration>;
  /** [hasCertification](https://schema.org/hasCertification). */
  hasCertification?: OneOrMany<AnyThing>;
  /** [hasDigitalProductPassport](https://schema.org/hasDigitalProductPassport). */
  hasDigitalProductPassport?: OneOrMany<string | AnyThing>;
  /** [hasEnergyConsumptionDetails](https://schema.org/hasEnergyConsumptionDetails). */
  hasEnergyConsumptionDetails?: OneOrMany<AnyThing>;
  /** [hasGS1DigitalLink](https://schema.org/hasGS1DigitalLink). */
  hasGS1DigitalLink?: OneOrMany<string>;
  /** [hasMeasurement](https://schema.org/hasMeasurement). */
  hasMeasurement?: OneOrMany<Observation | QuantitativeValue>;
  /** [hasMerchantReturnPolicy](https://schema.org/hasMerchantReturnPolicy). */
  hasMerchantReturnPolicy?: OneOrMany<AnyThing>;
  /** [height](https://schema.org/height). */
  height?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [importer](https://schema.org/importer). */
  importer?: OneOrMany<AnyThing>;
  /** [inProductGroupWithID](https://schema.org/inProductGroupWithID). */
  inProductGroupWithID?: OneOrMany<string>;
  /** [isAccessoryOrSparePartFor](https://schema.org/isAccessoryOrSparePartFor). */
  isAccessoryOrSparePartFor?: OneOrMany<AnyThing>;
  /** [isConsumableFor](https://schema.org/isConsumableFor). */
  isConsumableFor?: OneOrMany<AnyThing>;
  /** [isFamilyFriendly](https://schema.org/isFamilyFriendly). */
  isFamilyFriendly?: OneOrMany<boolean>;
  /** [isOftenBoughtWith](https://schema.org/isOftenBoughtWith). */
  isOftenBoughtWith?: OneOrMany<AnyThing>;
  /** [isRelatedTo](https://schema.org/isRelatedTo). */
  isRelatedTo?: OneOrMany<AnyThing>;
  /** [isSimilarTo](https://schema.org/isSimilarTo). */
  isSimilarTo?: OneOrMany<AnyThing>;
  /** [isVariantOf](https://schema.org/isVariantOf). */
  isVariantOf?: OneOrMany<AnyThing>;
  /** [itemCondition](https://schema.org/itemCondition). */
  itemCondition?: OneOrMany<OfferItemCondition>;
  /** [keywords](https://schema.org/keywords). */
  keywords?: OneOrMany<string | AnyThing>;
  /** [logo](https://schema.org/logo). */
  logo?: OneOrMany<string | AnyThing>;
  /** [manufacturer](https://schema.org/manufacturer). */
  manufacturer?: OneOrMany<AnyThing>;
  /** [material](https://schema.org/material). */
  material?: OneOrMany<string | AnyThing>;
  /** [mobileUrl](https://schema.org/mobileUrl). */
  mobileUrl?: OneOrMany<string>;
  /** [model](https://schema.org/model). */
  model?: OneOrMany<string | AnyThing>;
  /** [mpn](https://schema.org/mpn). */
  mpn?: OneOrMany<string>;
  /** [negativeNotes](https://schema.org/negativeNotes). */
  negativeNotes?: OneOrMany<string | AnyThing>;
  /** [nsn](https://schema.org/nsn). */
  nsn?: OneOrMany<string>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [pattern](https://schema.org/pattern). */
  pattern?: OneOrMany<string | AnyThing>;
  /** [positiveNotes](https://schema.org/positiveNotes). */
  positiveNotes?: OneOrMany<string | AnyThing>;
  /** [productID](https://schema.org/productID). */
  productID?: OneOrMany<string>;
  /** [productionDate](https://schema.org/productionDate). */
  productionDate?: OneOrMany<string>;
  /** [purchaseDate](https://schema.org/purchaseDate). */
  purchaseDate?: OneOrMany<string>;
  /** [recycledContentPercentage](https://schema.org/recycledContentPercentage). */
  recycledContentPercentage?: OneOrMany<number>;
  /** [releaseDate](https://schema.org/releaseDate). */
  releaseDate?: OneOrMany<string>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [size](https://schema.org/size). */
  size?: OneOrMany<string | Observation | QuantitativeValue | AnyThing>;
  /** [sku](https://schema.org/sku). */
  sku?: OneOrMany<string>;
  /** [slogan](https://schema.org/slogan). */
  slogan?: OneOrMany<string>;
  /** [specification](https://schema.org/specification). */
  specification?: OneOrMany<LocationFeatureSpecification | PropertyValue>;
  /** [substanceOfConcern](https://schema.org/substanceOfConcern). */
  substanceOfConcern?: OneOrMany<string | AnyThing>;
  /** [weight](https://schema.org/weight). */
  weight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [width](https://schema.org/width). */
  width?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a product. */
export const productFields = (): Fields => ({
  ...thingFields(),
  additionalProperty: some(LocationFeatureSpecification, PropertyValue),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  asin: some(text),
  audience: some(thingOf('Audience')),
  authorizedRepresentative: some(thingOf('Organization', 'Person')),
  award: some(text),
  brand: some(thingOf('Brand', 'Organization')),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  color: some(text),
  colorSwatch: some(text, thingOf('ImageObject')),
  consumerNotice: some(text, thingOf('TextObject', 'WebContent')),
  countryOfAssembly: some(text),
  countryOfLastProcessing: some(text),
  countryOfOrigin: some(thingOf('Country')),
  depth: some(text, Observation, QuantitativeValue),
  displayLocation: some(thingOf('Place')),
  funding: some(thingOf('Grant')),
  gtin: some(text),
  gtin12: some(text),
  gtin13: some(text),
  gtin14: some(text),
  gtin8: some(text),
  hasAdultConsideration: some(AdultOrientedEnumeration),
  hasCertification: some(thingOf('Certification')),
  hasDigitalProductPassport: some(text, thingOf('DigitalProductPassport')),
  hasEnergyConsumptionDetails: some(thingOf('EnergyConsumptionDetails')),
  hasGS1DigitalLink: some(text),
  hasMeasurement: some(Observation, QuantitativeValue),
  hasMerchantReturnPolicy: some(thingOf('MerchantReturnPolicy')),
  height: some(text, Observation, QuantitativeValue),
  importer: some(thingOf('Organization', 'Person')),
  inProductGroupWithID: some(text),
  isAccessoryOrSparePartFor: some(thingOf('Product')),
  isConsumableFor: some(thingOf('Product')),
  isFamilyFriendly: some(yesOrNo),
  isOftenBoughtWith: some(thingOf('Product')),
  isRelatedTo: some(thingOf('Product', 'Service')),
  isSimilarTo: some(thingOf('Product', 'Service')),
  isVariantOf: some(thingOf('ProductGroup', 'ProductModel')),
  itemCondition: some(OfferItemCondition),
  keywords: some(text, thingOf('DefinedTerm')),
  logo: some(text, thingOf('ImageObject')),
  manufacturer: some(thingOf('Organization')),
  material: some(text, thingOf('Product')),
  mobileUrl: some(text),
  model: some(text, thingOf('ProductModel')),
  mpn: some(text),
  negativeNotes: some(text, thingOf('ItemList', 'ListItem', 'WebContent')),
  nsn: some(text),
  offers: some(thingOf('Demand', 'Offer')),
  pattern: some(text, thingOf('DefinedTerm')),
  positiveNotes: some(text, thingOf('ItemList', 'ListItem', 'WebContent')),
  productID: some(text),
  productionDate: some(date),
  purchaseDate: some(date),
  recycledContentPercentage: some(number),
  releaseDate: some(date),
  review: some(thingOf('Review')),
  size: some(text, Observation, QuantitativeValue, thingOf('DefinedTerm', 'SizeSpecification')),
  sku: some(text),
  slogan: some(text),
  specification: some(LocationFeatureSpecification, PropertyValue),
  substanceOfConcern: some(text, thingOf('ChemicalSubstance', 'DefinedTerm')),
  weight: some(text, Observation, QuantitativeValue),
  width: some(text, Observation, QuantitativeValue),
});

/** The fields of a product collection. */
export interface ProductCollectionFields extends CollectionFields, ProductFields {
  /** [includesObject](https://schema.org/includesObject). */
  includesObject?: OneOrMany<TypeAndQuantityNode>;
}
/** The fields of a product collection. */
export const productCollectionFields = (): Fields => ({
  ...collectionFields(),
  ...productFields(),
  includesObject: some(TypeAndQuantityNode),
});

/** The fields of a product group. */
export interface ProductGroupFields extends ProductFields {
  /** [hasVariant](https://schema.org/hasVariant). */
  hasVariant?: OneOrMany<AnyThing>;
  /** [productGroupID](https://schema.org/productGroupID). */
  productGroupID?: OneOrMany<string>;
  /** [variesBy](https://schema.org/variesBy). */
  variesBy?: OneOrMany<string | LocationFeatureSpecification | PropertyValue | AnyThing>;
}
/** The fields of a product group. */
export const productGroupFields = (): Fields => ({
  ...productFields(),
  hasVariant: some(thingOf('Product')),
  productGroupID: some(text),
  variesBy: some(text, LocationFeatureSpecification, PropertyValue, thingOf('DefinedTerm')),
});

/** The fields of a product model. */
export interface ProductModelFields extends ProductFields {
  /** [isVariantOf](https://schema.org/isVariantOf). */
  isVariantOf?: OneOrMany<AnyThing>;
  /** [predecessorOf](https://schema.org/predecessorOf). */
  predecessorOf?: OneOrMany<AnyThing>;
  /** [successorOf](https://schema.org/successorOf). */
  successorOf?: OneOrMany<AnyThing>;
}
/** The fields of a product model. */
export const productModelFields = (): Fields => ({
  ...productFields(),
  isVariantOf: some(thingOf('ProductGroup', 'ProductModel')),
  predecessorOf: some(thingOf('ProductModel')),
  successorOf: some(thingOf('ProductModel')),
});

/** The fields of a program membership. */
export interface ProgramMembershipFields extends ThingFields {
  /** [hostingOrganization](https://schema.org/hostingOrganization). */
  hostingOrganization?: OneOrMany<AnyThing>;
  /** [member](https://schema.org/member). */
  member?: OneOrMany<AnyThing>;
  /** [membershipNumber](https://schema.org/membershipNumber). */
  membershipNumber?: OneOrMany<string>;
  /** [membershipPointsEarned](https://schema.org/membershipPointsEarned). */
  membershipPointsEarned?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [program](https://schema.org/program). */
  program?: OneOrMany<AnyThing>;
  /** [programName](https://schema.org/programName). */
  programName?: OneOrMany<string>;
}
/** The fields of a program membership. */
export const programMembershipFields = (): Fields => ({
  ...thingFields(),
  hostingOrganization: some(thingOf('Organization')),
  member: some(thingOf('Organization', 'Person')),
  membershipNumber: some(text),
  membershipPointsEarned: some(number, Observation, QuantitativeValue),
  program: some(thingOf('MemberProgram')),
  programName: some(text),
});

/** The fields of a property value specification. */
export interface PropertyValueSpecificationFields extends ThingFields {
  /** [defaultValue](https://schema.org/defaultValue). */
  defaultValue?: OneOrMany<string | AnyThing>;
  /** [maxValue](https://schema.org/maxValue). */
  maxValue?: OneOrMany<number>;
  /** [minValue](https://schema.org/minValue). */
  minValue?: OneOrMany<number>;
  /** [multipleValues](https://schema.org/multipleValues). */
  multipleValues?: OneOrMany<boolean>;
  /** [readonlyValue](https://schema.org/readonlyValue). */
  readonlyValue?: OneOrMany<boolean>;
  /** [stepValue](https://schema.org/stepValue). */
  stepValue?: OneOrMany<number>;
  /** [valueMaxLength](https://schema.org/valueMaxLength). */
  valueMaxLength?: OneOrMany<number>;
  /** [valueMinLength](https://schema.org/valueMinLength). */
  valueMinLength?: OneOrMany<number>;
  /** [valueName](https://schema.org/valueName). */
  valueName?: OneOrMany<string>;
  /** [valuePattern](https://schema.org/valuePattern). */
  valuePattern?: OneOrMany<string>;
  /** [valueRequired](https://schema.org/valueRequired). */
  valueRequired?: OneOrMany<boolean>;
}
/** The fields of a property value specification. */
export const propertyValueSpecificationFields = (): Fields => ({
  ...thingFields(),
  defaultValue: some(text, thingOf('Thing')),
  maxValue: some(number),
  minValue: some(number),
  multipleValues: some(yesOrNo),
  readonlyValue: some(yesOrNo),
  stepValue: some(number),
  valueMaxLength: some(number),
  valueMinLength: some(number),
  valueName: some(text),
  valuePattern: some(text),
  valueRequired: some(yesOrNo),
});

/** The fields of a protein. */
export interface ProteinFields extends BioChemEntityFields {
  /** [hasBioPolymerSequence](https://schema.org/hasBioPolymerSequence). */
  hasBioPolymerSequence?: OneOrMany<string>;
}
/** The fields of a protein. */
export const proteinFields = (): Fields => ({
  ...bioChemEntityFields(),
  hasBioPolymerSequence: some(text),
});

/** The fields of a publication event. */
export interface PublicationEventFields extends EventFields {
  /** [publishedBy](https://schema.org/publishedBy). */
  publishedBy?: OneOrMany<AnyThing>;
  /** [publishedOn](https://schema.org/publishedOn). */
  publishedOn?: OneOrMany<AnyThing>;
}
/** The fields of a publication event. */
export const publicationEventFields = (): Fields => ({
  ...eventFields(),
  publishedBy: some(thingOf('Organization', 'Person')),
  publishedOn: some(thingOf('BroadcastService')),
});

/** The fields of a publication issue. */
export interface PublicationIssueFields extends CreativeWorkFields {
  /** [issueNumber](https://schema.org/issueNumber). */
  issueNumber?: OneOrMany<number | string>;
  /** [pageEnd](https://schema.org/pageEnd). */
  pageEnd?: OneOrMany<number | string>;
  /** [pageStart](https://schema.org/pageStart). */
  pageStart?: OneOrMany<number | string>;
  /** [pagination](https://schema.org/pagination). */
  pagination?: OneOrMany<string>;
}
/** The fields of a publication issue. */
export const publicationIssueFields = (): Fields => ({
  ...creativeWorkFields(),
  issueNumber: some(number, text),
  pageEnd: some(number, text),
  pageStart: some(number, text),
  pagination: some(text),
});

/** The fields of a publication volume. */
export interface PublicationVolumeFields extends CreativeWorkFields {
  /** [pageEnd](https://schema.org/pageEnd). */
  pageEnd?: OneOrMany<number | string>;
  /** [pageStart](https://schema.org/pageStart). */
  pageStart?: OneOrMany<number | string>;
  /** [pagination](https://schema.org/pagination). */
  pagination?: OneOrMany<string>;
  /** [volumeNumber](https://schema.org/volumeNumber). */
  volumeNumber?: OneOrMany<number | string>;
}
/** The fields of a publication volume. */
export const publicationVolumeFields = (): Fields => ({
  ...creativeWorkFields(),
  pageEnd: some(number, text),
  pageStart: some(number, text),
  pagination: some(text),
  volumeNumber: some(number, text),
});

/** The fields of a question. */
export interface QuestionFields extends CommentFields {
  /** [acceptedAnswer](https://schema.org/acceptedAnswer). */
  acceptedAnswer?: OneOrMany<AnyThing>;
  /** [answerCount](https://schema.org/answerCount). */
  answerCount?: OneOrMany<number>;
  /** [eduQuestionType](https://schema.org/eduQuestionType). */
  eduQuestionType?: OneOrMany<string>;
  /** [parentItem](https://schema.org/parentItem). */
  parentItem?: OneOrMany<AnyThing>;
  /** [suggestedAnswer](https://schema.org/suggestedAnswer). */
  suggestedAnswer?: OneOrMany<AnyThing>;
}
/** The fields of a question. */
export const questionFields = (): Fields => ({
  ...commentFields(),
  acceptedAnswer: some(thingOf('Answer', 'ItemList')),
  answerCount: some(number),
  eduQuestionType: some(text),
  parentItem: some(thingOf('Comment', 'CreativeWork')),
  suggestedAnswer: some(thingOf('Answer', 'ItemList')),
});

/** The fields of a quotation. */
export interface QuotationFields extends CreativeWorkFields {
  /** [spokenByCharacter](https://schema.org/spokenByCharacter). */
  spokenByCharacter?: OneOrMany<AnyThing>;
}
/** The fields of a quotation. */
export const quotationFields = (): Fields => ({
  ...creativeWorkFields(),
  spokenByCharacter: some(thingOf('Organization', 'Person')),
});

/** The fields of a radio series. */
export interface RadioSeriesFields extends CreativeWorkSeriesFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [containsSeason](https://schema.org/containsSeason). */
  containsSeason?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [episode](https://schema.org/episode). */
  episode?: OneOrMany<AnyThing>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [numberOfEpisodes](https://schema.org/numberOfEpisodes). */
  numberOfEpisodes?: OneOrMany<number>;
  /** [numberOfSeasons](https://schema.org/numberOfSeasons). */
  numberOfSeasons?: OneOrMany<number>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a radio series. */
export const radioSeriesFields = (): Fields => ({
  ...creativeWorkSeriesFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  containsSeason: some(thingOf('CreativeWorkSeason')),
  director: some(thingOf('Person')),
  episode: some(thingOf('Episode')),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  numberOfEpisodes: some(number),
  numberOfSeasons: some(number),
  productionCompany: some(thingOf('Organization')),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a real estate listing. */
export interface RealEstateListingFields extends WebPageFields {
  /** [datePosted](https://schema.org/datePosted). */
  datePosted?: OneOrMany<string>;
  /** [leaseLength](https://schema.org/leaseLength). */
  leaseLength?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a real estate listing. */
export const realEstateListingFields = (): Fields => ({
  ...webPageFields(),
  datePosted: some(date, dateTime),
  leaseLength: some(duration, Observation, QuantitativeValue),
});

/** The fields of a receive action. */
export interface ReceiveActionFields extends TransferActionFields {
  /** [deliveryMethod](https://schema.org/deliveryMethod). */
  deliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [sender](https://schema.org/sender). */
  sender?: OneOrMany<AnyThing>;
}
/** The fields of a receive action. */
export const receiveActionFields = (): Fields => ({
  ...transferActionFields(),
  deliveryMethod: some(DeliveryMethod),
  sender: some(thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a recipe. */
export interface RecipeFields extends HowToFields {
  /** [cookTime](https://schema.org/cookTime). */
  cookTime?: OneOrMany<string>;
  /** [cookingMethod](https://schema.org/cookingMethod). */
  cookingMethod?: OneOrMany<string>;
  /** [nutrition](https://schema.org/nutrition). */
  nutrition?: OneOrMany<NutritionInformation>;
  /** [recipeCategory](https://schema.org/recipeCategory). */
  recipeCategory?: OneOrMany<string>;
  /** [recipeCuisine](https://schema.org/recipeCuisine). */
  recipeCuisine?: OneOrMany<string>;
  /** [recipeIngredient](https://schema.org/recipeIngredient). */
  recipeIngredient?: OneOrMany<string | LocationFeatureSpecification | PropertyValue | AnyThing>;
  /** [recipeInstructions](https://schema.org/recipeInstructions). */
  recipeInstructions?: OneOrMany<string | AnyThing>;
  /** [recipeYield](https://schema.org/recipeYield). */
  recipeYield?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [suitableForDiet](https://schema.org/suitableForDiet). */
  suitableForDiet?: OneOrMany<RestrictedDiet | AnyThing>;
}
/** The fields of a recipe. */
export const recipeFields = (): Fields => ({
  ...howToFields(),
  cookTime: some(duration),
  cookingMethod: some(text),
  nutrition: some(NutritionInformation),
  recipeCategory: some(text),
  recipeCuisine: some(text),
  recipeIngredient: some(text, LocationFeatureSpecification, PropertyValue, thingOf('ItemList')),
  recipeInstructions: some(text, thingOf('CreativeWork', 'ItemList')),
  recipeYield: some(text, Observation, QuantitativeValue),
  suitableForDiet: some(RestrictedDiet, thingOf('Diet')),
});

/** The fields of a recommendation. */
export interface RecommendationFields extends ReviewFields {
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
}
/** The fields of a recommendation. */
export const recommendationFields = (): Fields => ({
  ...reviewFields(),
  category: some(text, thingOf('CategoryCode', 'Thing')),
});

/** The fields of a rent action. */
export interface RentActionFields extends TradeActionFields {
  /** [landlord](https://schema.org/landlord). */
  landlord?: OneOrMany<AnyThing>;
  /** [realEstateAgent](https://schema.org/realEstateAgent). */
  realEstateAgent?: OneOrMany<AnyThing>;
}
/** The fields of a rent action. */
export const rentActionFields = (): Fields => ({
  ...tradeActionFields(),
  landlord: some(thingOf('Organization', 'Person')),
  realEstateAgent: some(thingOf('RealEstateAgent')),
});

/** The fields of a rental car reservation. */
export interface RentalCarReservationFields extends ReservationFields {
  /** [dropoffLocation](https://schema.org/dropoffLocation). */
  dropoffLocation?: OneOrMany<AnyThing>;
  /** [dropoffTime](https://schema.org/dropoffTime). */
  dropoffTime?: OneOrMany<string>;
  /** [pickupLocation](https://schema.org/pickupLocation). */
  pickupLocation?: OneOrMany<AnyThing>;
  /** [pickupTime](https://schema.org/pickupTime). */
  pickupTime?: OneOrMany<string>;
}
/** The fields of a rental car reservation. */
export const rentalCarReservationFields = (): Fields => ({
  ...reservationFields(),
  dropoffLocation: some(thingOf('Place')),
  dropoffTime: some(dateTime),
  pickupLocation: some(thingOf('Place')),
  pickupTime: some(dateTime),
});

/** The fields of a replace action. */
export interface ReplaceActionFields extends UpdateActionFields {
  /** [replacee](https://schema.org/replacee). */
  replacee?: OneOrMany<AnyThing>;
  /** [replacer](https://schema.org/replacer). */
  replacer?: OneOrMany<AnyThing>;
}
/** The fields of a replace action. */
export const replaceActionFields = (): Fields => ({
  ...updateActionFields(),
  replacee: some(thingOf('Thing')),
  replacer: some(thingOf('Thing')),
});

/** The fields of a reply action. */
export interface ReplyActionFields extends CommunicateActionFields {
  /** [resultComment](https://schema.org/resultComment). */
  resultComment?: OneOrMany<AnyThing>;
}
/** The fields of a reply action. */
export const replyActionFields = (): Fields => ({
  ...communicateActionFields(),
  resultComment: some(thingOf('Comment')),
});

/** The fields of a report. */
export interface ReportFields extends ArticleFields {
  /** [reportNumber](https://schema.org/reportNumber). */
  reportNumber?: OneOrMany<string>;
}
/** The fields of a report. */
export const reportFields = (): Fields => ({
  ...articleFields(),
  reportNumber: some(text),
});

/** The fields of a reservation. */
export interface ReservationFields extends ThingFields {
  /** [bookingTime](https://schema.org/bookingTime). */
  bookingTime?: OneOrMany<string>;
  /** [broker](https://schema.org/broker). */
  broker?: OneOrMany<AnyThing>;
  /** [modifiedTime](https://schema.org/modifiedTime). */
  modifiedTime?: OneOrMany<string>;
  /** [priceCurrency](https://schema.org/priceCurrency). */
  priceCurrency?: OneOrMany<string>;
  /** [programMembershipUsed](https://schema.org/programMembershipUsed). */
  programMembershipUsed?: OneOrMany<AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [reservationFor](https://schema.org/reservationFor). */
  reservationFor?: OneOrMany<AnyThing>;
  /** [reservationId](https://schema.org/reservationId). */
  reservationId?: OneOrMany<string>;
  /** [reservationStatus](https://schema.org/reservationStatus). */
  reservationStatus?: OneOrMany<ReservationStatusType>;
  /** [reservedTicket](https://schema.org/reservedTicket). */
  reservedTicket?: OneOrMany<AnyThing>;
  /** [totalPrice](https://schema.org/totalPrice). */
  totalPrice?: OneOrMany<
    | number
    | string
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [underName](https://schema.org/underName). */
  underName?: OneOrMany<AnyThing>;
}
/** The fields of a reservation. */
export const reservationFields = (): Fields => ({
  ...thingFields(),
  bookingTime: some(dateTime),
  broker: some(thingOf('Organization', 'Person')),
  modifiedTime: some(dateTime),
  priceCurrency: some(text),
  programMembershipUsed: some(thingOf('ProgramMembership')),
  provider: some(thingOf('Organization', 'Person')),
  reservationFor: some(thingOf('Thing')),
  reservationId: some(text),
  reservationStatus: some(ReservationStatusType),
  reservedTicket: some(thingOf('Ticket')),
  totalPrice: some(
    number,
    text,
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  underName: some(thingOf('Organization', 'Person')),
});

/** The fields of a reservation package. */
export interface ReservationPackageFields extends ReservationFields {
  /** [subReservation](https://schema.org/subReservation). */
  subReservation?: OneOrMany<AnyThing>;
}
/** The fields of a reservation package. */
export const reservationPackageFields = (): Fields => ({
  ...reservationFields(),
  subReservation: some(thingOf('Reservation')),
});

/** The fields of a residence. */
export interface ResidenceFields extends PlaceFields {
  /** [accommodationFloorPlan](https://schema.org/accommodationFloorPlan). */
  accommodationFloorPlan?: OneOrMany<AnyThing>;
  /** [floorLevel](https://schema.org/floorLevel). */
  floorLevel?: OneOrMany<string>;
}
/** The fields of a residence. */
export const residenceFields = (): Fields => ({
  ...placeFields(),
  accommodationFloorPlan: some(thingOf('FloorPlan')),
  floorLevel: some(text),
});

/** The fields of a return action. */
export interface ReturnActionFields extends TransferActionFields {
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a return action. */
export const returnActionFields = (): Fields => ({
  ...transferActionFields(),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a review. */
export interface ReviewFields extends CreativeWorkFields {
  /** [associatedClaimReview](https://schema.org/associatedClaimReview). */
  associatedClaimReview?: OneOrMany<AnyThing>;
  /** [associatedMediaReview](https://schema.org/associatedMediaReview). */
  associatedMediaReview?: OneOrMany<AnyThing>;
  /** [associatedReview](https://schema.org/associatedReview). */
  associatedReview?: OneOrMany<AnyThing>;
  /** [itemReviewed](https://schema.org/itemReviewed). */
  itemReviewed?: OneOrMany<AnyThing>;
  /** [negativeNotes](https://schema.org/negativeNotes). */
  negativeNotes?: OneOrMany<string | AnyThing>;
  /** [positiveNotes](https://schema.org/positiveNotes). */
  positiveNotes?: OneOrMany<string | AnyThing>;
  /** [reviewAspect](https://schema.org/reviewAspect). */
  reviewAspect?: OneOrMany<string | AnyThing>;
  /** [reviewBody](https://schema.org/reviewBody). */
  reviewBody?: OneOrMany<string>;
  /** [reviewRating](https://schema.org/reviewRating). */
  reviewRating?: OneOrMany<AggregateRating | EmployerAggregateRating | EndorsementRating | Rating>;
}
/** The fields of a review. */
export const reviewFields = (): Fields => ({
  ...creativeWorkFields(),
  associatedClaimReview: some(thingOf('Review')),
  associatedMediaReview: some(thingOf('Review')),
  associatedReview: some(thingOf('Review')),
  itemReviewed: some(thingOf('Thing')),
  negativeNotes: some(text, thingOf('ItemList', 'ListItem', 'WebContent')),
  positiveNotes: some(text, thingOf('ItemList', 'ListItem', 'WebContent')),
  reviewAspect: some(text, thingOf('StructuredValue')),
  reviewBody: some(text),
  reviewRating: some(AggregateRating, EmployerAggregateRating, EndorsementRating, Rating),
});

/** The fields of a review action. */
export interface ReviewActionFields extends ActionFields {
  /** [resultReview](https://schema.org/resultReview). */
  resultReview?: OneOrMany<AnyThing>;
}
/** The fields of a review action. */
export const reviewActionFields = (): Fields => ({
  ...actionFields(),
  resultReview: some(thingOf('Review')),
});

/** The fields of a role. */
export interface RoleFields extends ThingFields {
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [roleName](https://schema.org/roleName). */
  roleName?: OneOrMany<string>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
}
/** The fields of a role. */
export const roleFields = (): Fields => ({
  ...thingFields(),
  endDate: some(date, dateTime),
  roleName: some(text),
  startDate: some(date, dateTime),
});

/** The fields of a rsvp action. */
export interface RsvpActionFields extends InformActionFields {
  /** [additionalNumberOfGuests](https://schema.org/additionalNumberOfGuests). */
  additionalNumberOfGuests?: OneOrMany<number>;
  /** [comment](https://schema.org/comment). */
  comment?: OneOrMany<AnyThing>;
  /** [rsvpResponse](https://schema.org/rsvpResponse). */
  rsvpResponse?: OneOrMany<RsvpResponseType>;
}
/** The fields of a rsvp action. */
export const rsvpActionFields = (): Fields => ({
  ...informActionFields(),
  additionalNumberOfGuests: some(number),
  comment: some(thingOf('Comment')),
  rsvpResponse: some(RsvpResponseType),
});

/** The fields of a screening event. */
export interface ScreeningEventFields extends EventFields {
  /** [subtitleLanguage](https://schema.org/subtitleLanguage). */
  subtitleLanguage?: OneOrMany<string | AnyThing>;
  /** [videoFormat](https://schema.org/videoFormat). */
  videoFormat?: OneOrMany<string>;
  /** [workPresented](https://schema.org/workPresented). */
  workPresented?: OneOrMany<AnyThing>;
}
/** The fields of a screening event. */
export const screeningEventFields = (): Fields => ({
  ...eventFields(),
  subtitleLanguage: some(text, thingOf('Language')),
  videoFormat: some(text),
  workPresented: some(thingOf('Movie')),
});

/** The fields of a search action. */
export interface SearchActionFields extends ActionFields {
  /** [query](https://schema.org/query). */
  query?: OneOrMany<string>;
}
/** The fields of a search action. */
export const searchActionFields = (): Fields => ({
  ...actionFields(),
  query: some(text),
});

/** The fields of a seat. */
export interface SeatFields extends ThingFields {
  /** [seatNumber](https://schema.org/seatNumber). */
  seatNumber?: OneOrMany<string>;
  /** [seatRow](https://schema.org/seatRow). */
  seatRow?: OneOrMany<string>;
  /** [seatSection](https://schema.org/seatSection). */
  seatSection?: OneOrMany<string>;
  /** [seatingType](https://schema.org/seatingType). */
  seatingType?: OneOrMany<string | AnyThing>;
}
/** The fields of a seat. */
export const seatFields = (): Fields => ({
  ...thingFields(),
  seatNumber: some(text),
  seatRow: some(text),
  seatSection: some(text),
  seatingType: some(text, thingOf('QualitativeValue')),
});

/** The fields of a seek to action. */
export interface SeekToActionFields extends ActionFields {
  /** [startOffset](https://schema.org/startOffset). */
  startOffset?: OneOrMany<number | AnyThing>;
}
/** The fields of a seek to action. */
export const seekToActionFields = (): Fields => ({
  ...actionFields(),
  startOffset: some(number, thingOf('HyperTocEntry')),
});

/** The fields of a sell action. */
export interface SellActionFields extends TradeActionFields {
  /** [buyer](https://schema.org/buyer). */
  buyer?: OneOrMany<AnyThing>;
}
/** The fields of a sell action. */
export const sellActionFields = (): Fields => ({
  ...tradeActionFields(),
  buyer: some(thingOf('Organization', 'Person')),
});

/** The fields of a send action. */
export interface SendActionFields extends TransferActionFields {
  /** [deliveryMethod](https://schema.org/deliveryMethod). */
  deliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a send action. */
export const sendActionFields = (): Fields => ({
  ...transferActionFields(),
  deliveryMethod: some(DeliveryMethod),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a service. */
export interface ServiceFields extends ThingFields {
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | GeoCircle | GeoShape | AnyThing>;
  /** [audience](https://schema.org/audience). */
  audience?: OneOrMany<AnyThing>;
  /** [availableChannel](https://schema.org/availableChannel). */
  availableChannel?: OneOrMany<AnyThing>;
  /** [award](https://schema.org/award). */
  award?: OneOrMany<string>;
  /** [brand](https://schema.org/brand). */
  brand?: OneOrMany<AnyThing>;
  /** [broker](https://schema.org/broker). */
  broker?: OneOrMany<AnyThing>;
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [hasCertification](https://schema.org/hasCertification). */
  hasCertification?: OneOrMany<AnyThing>;
  /** [hasOfferCatalog](https://schema.org/hasOfferCatalog). */
  hasOfferCatalog?: OneOrMany<AnyThing>;
  /** [hoursAvailable](https://schema.org/hoursAvailable). */
  hoursAvailable?: OneOrMany<OpeningHoursSpecification>;
  /** [isRelatedTo](https://schema.org/isRelatedTo). */
  isRelatedTo?: OneOrMany<AnyThing>;
  /** [isSimilarTo](https://schema.org/isSimilarTo). */
  isSimilarTo?: OneOrMany<AnyThing>;
  /** [logo](https://schema.org/logo). */
  logo?: OneOrMany<string | AnyThing>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [providerMobility](https://schema.org/providerMobility). */
  providerMobility?: OneOrMany<string>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [serviceOutput](https://schema.org/serviceOutput). */
  serviceOutput?: OneOrMany<AnyThing>;
  /** [serviceType](https://schema.org/serviceType). */
  serviceType?: OneOrMany<string>;
  /** [slogan](https://schema.org/slogan). */
  slogan?: OneOrMany<string>;
  /** [termsOfService](https://schema.org/termsOfService). */
  termsOfService?: OneOrMany<string>;
}
/** The fields of a service. */
export const serviceFields = (): Fields => ({
  ...thingFields(),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  areaServed: some(text, GeoCircle, GeoShape, thingOf('AdministrativeArea', 'Place')),
  audience: some(thingOf('Audience')),
  availableChannel: some(thingOf('ServiceChannel')),
  award: some(text),
  brand: some(thingOf('Brand', 'Organization')),
  broker: some(thingOf('Organization', 'Person')),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  hasCertification: some(thingOf('Certification')),
  hasOfferCatalog: some(thingOf('OfferCatalog')),
  hoursAvailable: some(OpeningHoursSpecification),
  isRelatedTo: some(thingOf('Product', 'Service')),
  isSimilarTo: some(thingOf('Product', 'Service')),
  logo: some(text, thingOf('ImageObject')),
  offers: some(thingOf('Demand', 'Offer')),
  provider: some(thingOf('Organization', 'Person')),
  providerMobility: some(text),
  review: some(thingOf('Review')),
  serviceOutput: some(thingOf('Thing')),
  serviceType: some(text),
  slogan: some(text),
  termsOfService: some(text),
});

/** The fields of a service channel. */
export interface ServiceChannelFields extends ThingFields {
  /** [availableLanguage](https://schema.org/availableLanguage). */
  availableLanguage?: OneOrMany<string | AnyThing>;
  /** [processingTime](https://schema.org/processingTime). */
  processingTime?: OneOrMany<string>;
  /** [providesService](https://schema.org/providesService). */
  providesService?: OneOrMany<AnyThing>;
  /** [serviceLocation](https://schema.org/serviceLocation). */
  serviceLocation?: OneOrMany<AnyThing>;
  /** [servicePhone](https://schema.org/servicePhone). */
  servicePhone?: OneOrMany<ContactPoint | PostalAddress>;
  /** [servicePostalAddress](https://schema.org/servicePostalAddress). */
  servicePostalAddress?: OneOrMany<PostalAddress>;
  /** [serviceSmsNumber](https://schema.org/serviceSmsNumber). */
  serviceSmsNumber?: OneOrMany<ContactPoint | PostalAddress>;
  /** [serviceUrl](https://schema.org/serviceUrl). */
  serviceUrl?: OneOrMany<string>;
}
/** The fields of a service channel. */
export const serviceChannelFields = (): Fields => ({
  ...thingFields(),
  availableLanguage: some(text, thingOf('Language')),
  processingTime: some(duration),
  providesService: some(thingOf('Service')),
  serviceLocation: some(thingOf('Place')),
  servicePhone: some(ContactPoint, PostalAddress),
  servicePostalAddress: some(PostalAddress),
  serviceSmsNumber: some(ContactPoint, PostalAddress),
  serviceUrl: some(text),
});

/** The fields of a single family residence. */
export interface SingleFamilyResidenceFields extends HouseFields {
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [occupancy](https://schema.org/occupancy). */
  occupancy?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a single family residence. */
export const singleFamilyResidenceFields = (): Fields => ({
  ...houseFields(),
  numberOfRooms: some(number, Observation, QuantitativeValue),
  occupancy: some(Observation, QuantitativeValue),
});

/** The fields of a social media posting. */
export interface SocialMediaPostingFields extends ArticleFields {
  /** [sharedContent](https://schema.org/sharedContent). */
  sharedContent?: OneOrMany<AnyThing>;
}
/** The fields of a social media posting. */
export const socialMediaPostingFields = (): Fields => ({
  ...articleFields(),
  sharedContent: some(thingOf('CreativeWork')),
});

/** The fields of a software application. */
export interface SoftwareApplicationFields extends CreativeWorkFields {
  /** [applicationCategory](https://schema.org/applicationCategory). */
  applicationCategory?: OneOrMany<string>;
  /** [applicationSubCategory](https://schema.org/applicationSubCategory). */
  applicationSubCategory?: OneOrMany<string>;
  /** [applicationSuite](https://schema.org/applicationSuite). */
  applicationSuite?: OneOrMany<string>;
  /** [availableOnDevice](https://schema.org/availableOnDevice). */
  availableOnDevice?: OneOrMany<string>;
  /** [countriesNotSupported](https://schema.org/countriesNotSupported). */
  countriesNotSupported?: OneOrMany<string>;
  /** [countriesSupported](https://schema.org/countriesSupported). */
  countriesSupported?: OneOrMany<string>;
  /** [downloadUrl](https://schema.org/downloadUrl). */
  downloadUrl?: OneOrMany<string>;
  /** [featureList](https://schema.org/featureList). */
  featureList?: OneOrMany<string>;
  /** [fileSize](https://schema.org/fileSize). */
  fileSize?: OneOrMany<string>;
  /** [installUrl](https://schema.org/installUrl). */
  installUrl?: OneOrMany<string>;
  /** [memoryRequirements](https://schema.org/memoryRequirements). */
  memoryRequirements?: OneOrMany<string>;
  /** [operatingSystem](https://schema.org/operatingSystem). */
  operatingSystem?: OneOrMany<string | AnyThing>;
  /** [permissions](https://schema.org/permissions). */
  permissions?: OneOrMany<string>;
  /** [processorRequirements](https://schema.org/processorRequirements). */
  processorRequirements?: OneOrMany<string>;
  /** [releaseNotes](https://schema.org/releaseNotes). */
  releaseNotes?: OneOrMany<string>;
  /** [runtimePlatform](https://schema.org/runtimePlatform). */
  runtimePlatform?: OneOrMany<string | AnyThing>;
  /** [screenshot](https://schema.org/screenshot). */
  screenshot?: OneOrMany<string | AnyThing>;
  /** [softwareAddOn](https://schema.org/softwareAddOn). */
  softwareAddOn?: OneOrMany<AnyThing>;
  /** [softwareHelp](https://schema.org/softwareHelp). */
  softwareHelp?: OneOrMany<AnyThing>;
  /** [softwareRequirements](https://schema.org/softwareRequirements). */
  softwareRequirements?: OneOrMany<string | AnyThing>;
  /** [softwareVersion](https://schema.org/softwareVersion). */
  softwareVersion?: OneOrMany<string>;
  /** [storageRequirements](https://schema.org/storageRequirements). */
  storageRequirements?: OneOrMany<string>;
  /** [supportingData](https://schema.org/supportingData). */
  supportingData?: OneOrMany<AnyThing>;
}
/** The fields of a software application. */
export const softwareApplicationFields = (): Fields => ({
  ...creativeWorkFields(),
  applicationCategory: some(text),
  applicationSubCategory: some(text),
  applicationSuite: some(text),
  availableOnDevice: some(text),
  countriesNotSupported: some(text),
  countriesSupported: some(text),
  downloadUrl: some(text),
  featureList: some(text),
  fileSize: some(text),
  installUrl: some(text),
  memoryRequirements: some(text),
  operatingSystem: some(text, thingOf('OperatingSystem')),
  permissions: some(text),
  processorRequirements: some(text),
  releaseNotes: some(text),
  runtimePlatform: some(text, thingOf('RuntimePlatform')),
  screenshot: some(text, thingOf('ImageObject')),
  softwareAddOn: some(thingOf('SoftwareApplication')),
  softwareHelp: some(thingOf('CreativeWork')),
  softwareRequirements: some(text, thingOf('SoftwareApplication')),
  softwareVersion: some(text),
  storageRequirements: some(text),
  supportingData: some(thingOf('DataFeed')),
});

/** The fields of a software source code. */
export interface SoftwareSourceCodeFields extends CreativeWorkFields {
  /** [codeRepository](https://schema.org/codeRepository). */
  codeRepository?: OneOrMany<string>;
  /** [codeSampleType](https://schema.org/codeSampleType). */
  codeSampleType?: OneOrMany<string>;
  /** [programmingLanguage](https://schema.org/programmingLanguage). */
  programmingLanguage?: OneOrMany<string | AnyThing>;
  /** [runtimePlatform](https://schema.org/runtimePlatform). */
  runtimePlatform?: OneOrMany<string | AnyThing>;
  /** [targetProduct](https://schema.org/targetProduct). */
  targetProduct?: OneOrMany<AnyThing>;
}
/** The fields of a software source code. */
export const softwareSourceCodeFields = (): Fields => ({
  ...creativeWorkFields(),
  codeRepository: some(text),
  codeSampleType: some(text),
  programmingLanguage: some(text, thingOf('ComputerLanguage')),
  runtimePlatform: some(text, thingOf('RuntimePlatform')),
  targetProduct: some(thingOf('SoftwareApplication')),
});

/** The fields of a solve math action. */
export interface SolveMathActionFields extends ActionFields {
  /** [eduQuestionType](https://schema.org/eduQuestionType). */
  eduQuestionType?: OneOrMany<string>;
}
/** The fields of a solve math action. */
export const solveMathActionFields = (): Fields => ({
  ...actionFields(),
  eduQuestionType: some(text),
});

/** The fields of a some products. */
export interface SomeProductsFields extends ProductFields {
  /** [inventoryLevel](https://schema.org/inventoryLevel). */
  inventoryLevel?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a some products. */
export const someProductsFields = (): Fields => ({
  ...productFields(),
  inventoryLevel: some(Observation, QuantitativeValue),
});

/** The fields of a speakable specification. */
export interface SpeakableSpecificationFields extends ThingFields {
  /** [cssSelector](https://schema.org/cssSelector). */
  cssSelector?: OneOrMany<string>;
  /** [xpath](https://schema.org/xpath). */
  xpath?: OneOrMany<string>;
}
/** The fields of a speakable specification. */
export const speakableSpecificationFields = (): Fields => ({
  ...thingFields(),
  cssSelector: some(text),
  xpath: some(text),
});

/** The fields of a special announcement. */
export interface SpecialAnnouncementFields extends CreativeWorkFields {
  /** [announcementLocation](https://schema.org/announcementLocation). */
  announcementLocation?: OneOrMany<AnyThing>;
  /** [category](https://schema.org/category). */
  category?: OneOrMany<string | AnyThing>;
  /** [datePosted](https://schema.org/datePosted). */
  datePosted?: OneOrMany<string>;
  /** [diseasePreventionInfo](https://schema.org/diseasePreventionInfo). */
  diseasePreventionInfo?: OneOrMany<string | AnyThing>;
  /** [diseaseSpreadStatistics](https://schema.org/diseaseSpreadStatistics). */
  diseaseSpreadStatistics?: OneOrMany<string | Observation | AnyThing>;
  /** [gettingTestedInfo](https://schema.org/gettingTestedInfo). */
  gettingTestedInfo?: OneOrMany<string | AnyThing>;
  /** [governmentBenefitsInfo](https://schema.org/governmentBenefitsInfo). */
  governmentBenefitsInfo?: OneOrMany<AnyThing>;
  /** [newsUpdatesAndGuidelines](https://schema.org/newsUpdatesAndGuidelines). */
  newsUpdatesAndGuidelines?: OneOrMany<string | AnyThing>;
  /** [publicTransportClosuresInfo](https://schema.org/publicTransportClosuresInfo). */
  publicTransportClosuresInfo?: OneOrMany<string | AnyThing>;
  /** [quarantineGuidelines](https://schema.org/quarantineGuidelines). */
  quarantineGuidelines?: OneOrMany<string | AnyThing>;
  /** [schoolClosuresInfo](https://schema.org/schoolClosuresInfo). */
  schoolClosuresInfo?: OneOrMany<string | AnyThing>;
  /** [travelBans](https://schema.org/travelBans). */
  travelBans?: OneOrMany<string | AnyThing>;
  /** [webFeed](https://schema.org/webFeed). */
  webFeed?: OneOrMany<string | AnyThing>;
}
/** The fields of a special announcement. */
export const specialAnnouncementFields = (): Fields => ({
  ...creativeWorkFields(),
  announcementLocation: some(thingOf('CivicStructure', 'LocalBusiness')),
  category: some(text, thingOf('CategoryCode', 'Thing')),
  datePosted: some(date, dateTime),
  diseasePreventionInfo: some(text, thingOf('WebContent')),
  diseaseSpreadStatistics: some(text, Observation, thingOf('Dataset', 'WebContent')),
  gettingTestedInfo: some(text, thingOf('WebContent')),
  governmentBenefitsInfo: some(thingOf('GovernmentService')),
  newsUpdatesAndGuidelines: some(text, thingOf('WebContent')),
  publicTransportClosuresInfo: some(text, thingOf('WebContent')),
  quarantineGuidelines: some(text, thingOf('WebContent')),
  schoolClosuresInfo: some(text, thingOf('WebContent')),
  travelBans: some(text, thingOf('WebContent')),
  webFeed: some(text, thingOf('DataFeed')),
});

/** The fields of a sports event. */
export interface SportsEventFields extends EventFields {
  /** [awayTeam](https://schema.org/awayTeam). */
  awayTeam?: OneOrMany<AnyThing>;
  /** [competitor](https://schema.org/competitor). */
  competitor?: OneOrMany<AnyThing>;
  /** [homeTeam](https://schema.org/homeTeam). */
  homeTeam?: OneOrMany<AnyThing>;
  /** [referee](https://schema.org/referee). */
  referee?: OneOrMany<AnyThing>;
  /** [sport](https://schema.org/sport). */
  sport?: OneOrMany<string>;
}
/** The fields of a sports event. */
export const sportsEventFields = (): Fields => ({
  ...eventFields(),
  awayTeam: some(thingOf('Person', 'SportsTeam')),
  competitor: some(thingOf('Person', 'SportsTeam')),
  homeTeam: some(thingOf('Person', 'SportsTeam')),
  referee: some(thingOf('Person')),
  sport: some(text),
});

/** The fields of a sports organization. */
export interface SportsOrganizationFields extends OrganizationFields {
  /** [sport](https://schema.org/sport). */
  sport?: OneOrMany<string>;
}
/** The fields of a sports organization. */
export const sportsOrganizationFields = (): Fields => ({
  ...organizationFields(),
  sport: some(text),
});

/** The fields of a sports team. */
export interface SportsTeamFields extends SportsOrganizationFields {
  /** [athlete](https://schema.org/athlete). */
  athlete?: OneOrMany<AnyThing>;
  /** [coach](https://schema.org/coach). */
  coach?: OneOrMany<AnyThing>;
  /** [gender](https://schema.org/gender). */
  gender?: OneOrMany<string>;
}
/** The fields of a sports team. */
export const sportsTeamFields = (): Fields => ({
  ...sportsOrganizationFields(),
  athlete: some(thingOf('Person')),
  coach: some(thingOf('Person')),
  gender: some(text),
});

/** The fields of a statistical population. */
export interface StatisticalPopulationFields extends ThingFields {
  /** [populationType](https://schema.org/populationType). */
  populationType?: OneOrMany<AnyThing>;
}
/** The fields of a statistical population. */
export const statisticalPopulationFields = (): Fields => ({
  ...thingFields(),
  populationType: some(thingOf('Class')),
});

/** The fields of a statistical variable. */
export interface StatisticalVariableFields extends ConstraintNodeFields {
  /** [measuredProperty](https://schema.org/measuredProperty). */
  measuredProperty?: OneOrMany<AnyThing>;
  /** [measurementDenominator](https://schema.org/measurementDenominator). */
  measurementDenominator?: OneOrMany<AnyThing>;
  /** [measurementMethod](https://schema.org/measurementMethod). */
  measurementMethod?: OneOrMany<string | AnyThing>;
  /** [measurementQualifier](https://schema.org/measurementQualifier). */
  measurementQualifier?: OneOrMany<AnyThing>;
  /** [measurementTechnique](https://schema.org/measurementTechnique). */
  measurementTechnique?: OneOrMany<string | AnyThing>;
  /** [populationType](https://schema.org/populationType). */
  populationType?: OneOrMany<AnyThing>;
  /** [statType](https://schema.org/statType). */
  statType?: OneOrMany<string | AnyThing>;
}
/** The fields of a statistical variable. */
export const statisticalVariableFields = (): Fields => ({
  ...constraintNodeFields(),
  measuredProperty: some(thingOf('Property')),
  measurementDenominator: some(thingOf('StatisticalVariable')),
  measurementMethod: some(text, thingOf('DefinedTerm')),
  measurementQualifier: some(thingOf('Enumeration')),
  measurementTechnique: some(text, thingOf('DefinedTerm')),
  populationType: some(thingOf('Class')),
  statType: some(text, thingOf('Property')),
});

/** The fields of a suite. */
export interface SuiteFields extends AccommodationFields {
  /** [bed](https://schema.org/bed). */
  bed?: OneOrMany<string | AnyThing>;
  /** [numberOfRooms](https://schema.org/numberOfRooms). */
  numberOfRooms?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [occupancy](https://schema.org/occupancy). */
  occupancy?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a suite. */
export const suiteFields = (): Fields => ({
  ...accommodationFields(),
  bed: some(text, thingOf('BedDetails', 'BedType')),
  numberOfRooms: some(number, Observation, QuantitativeValue),
  occupancy: some(Observation, QuantitativeValue),
});

/** The fields of a TV episode. */
export interface TVEpisodeFields extends EpisodeFields {
  /** [countryOfOrigin](https://schema.org/countryOfOrigin). */
  countryOfOrigin?: OneOrMany<AnyThing>;
  /** [subtitleLanguage](https://schema.org/subtitleLanguage). */
  subtitleLanguage?: OneOrMany<string | AnyThing>;
  /** [titleEIDR](https://schema.org/titleEIDR). */
  titleEIDR?: OneOrMany<string>;
}
/** The fields of a TV episode. */
export const tVEpisodeFields = (): Fields => ({
  ...episodeFields(),
  countryOfOrigin: some(thingOf('Country')),
  subtitleLanguage: some(text, thingOf('Language')),
  titleEIDR: some(text),
});

/** The fields of a TV season. */
export interface TVSeasonFields extends CreativeWorkFields, CreativeWorkSeasonFields {
  /** [countryOfOrigin](https://schema.org/countryOfOrigin). */
  countryOfOrigin?: OneOrMany<AnyThing>;
  /** [titleEIDR](https://schema.org/titleEIDR). */
  titleEIDR?: OneOrMany<string>;
}
/** The fields of a TV season. */
export const tVSeasonFields = (): Fields => ({
  ...creativeWorkFields(),
  ...creativeWorkSeasonFields(),
  countryOfOrigin: some(thingOf('Country')),
  titleEIDR: some(text),
});

/** The fields of a TV series. */
export interface TVSeriesFields extends CreativeWorkFields, CreativeWorkSeriesFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [containsSeason](https://schema.org/containsSeason). */
  containsSeason?: OneOrMany<AnyThing>;
  /** [countryOfOrigin](https://schema.org/countryOfOrigin). */
  countryOfOrigin?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [episode](https://schema.org/episode). */
  episode?: OneOrMany<AnyThing>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [numberOfEpisodes](https://schema.org/numberOfEpisodes). */
  numberOfEpisodes?: OneOrMany<number>;
  /** [numberOfSeasons](https://schema.org/numberOfSeasons). */
  numberOfSeasons?: OneOrMany<number>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [titleEIDR](https://schema.org/titleEIDR). */
  titleEIDR?: OneOrMany<string>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a TV series. */
export const tVSeriesFields = (): Fields => ({
  ...creativeWorkFields(),
  ...creativeWorkSeriesFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  containsSeason: some(thingOf('CreativeWorkSeason')),
  countryOfOrigin: some(thingOf('Country')),
  director: some(thingOf('Person')),
  episode: some(thingOf('Episode')),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  numberOfEpisodes: some(number),
  numberOfSeasons: some(number),
  productionCompany: some(thingOf('Organization')),
  titleEIDR: some(text),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a taxi reservation. */
export interface TaxiReservationFields extends ReservationFields {
  /** [partySize](https://schema.org/partySize). */
  partySize?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [pickupLocation](https://schema.org/pickupLocation). */
  pickupLocation?: OneOrMany<AnyThing>;
  /** [pickupTime](https://schema.org/pickupTime). */
  pickupTime?: OneOrMany<string>;
}
/** The fields of a taxi reservation. */
export const taxiReservationFields = (): Fields => ({
  ...reservationFields(),
  partySize: some(number, Observation, QuantitativeValue),
  pickupLocation: some(thingOf('Place')),
  pickupTime: some(dateTime),
});

/** The fields of a taxon. */
export interface TaxonFields extends ThingFields {
  /** [childTaxon](https://schema.org/childTaxon). */
  childTaxon?: OneOrMany<string | AnyThing>;
  /** [hasDefinedTerm](https://schema.org/hasDefinedTerm). */
  hasDefinedTerm?: OneOrMany<AnyThing>;
  /** [parentTaxon](https://schema.org/parentTaxon). */
  parentTaxon?: OneOrMany<string | AnyThing>;
  /** [taxonRank](https://schema.org/taxonRank). */
  taxonRank?: OneOrMany<string | LocationFeatureSpecification | PropertyValue>;
}
/** The fields of a taxon. */
export const taxonFields = (): Fields => ({
  ...thingFields(),
  childTaxon: some(text, thingOf('Taxon')),
  hasDefinedTerm: some(thingOf('DefinedTerm')),
  parentTaxon: some(text, thingOf('Taxon')),
  taxonRank: some(text, LocationFeatureSpecification, PropertyValue),
});

/** The fields of a tech article. */
export interface TechArticleFields extends ArticleFields {
  /** [dependencies](https://schema.org/dependencies). */
  dependencies?: OneOrMany<string>;
  /** [proficiencyLevel](https://schema.org/proficiencyLevel). */
  proficiencyLevel?: OneOrMany<string>;
}
/** The fields of a tech article. */
export const techArticleFields = (): Fields => ({
  ...articleFields(),
  dependencies: some(text),
  proficiencyLevel: some(text),
});

/** The fields of a thesis. */
export interface ThesisFields extends CreativeWorkFields {
  /** [inSupportOf](https://schema.org/inSupportOf). */
  inSupportOf?: OneOrMany<string>;
}
/** The fields of a thesis. */
export const thesisFields = (): Fields => ({
  ...creativeWorkFields(),
  inSupportOf: some(text),
});

/** The fields of a ticket. */
export interface TicketFields extends ThingFields {
  /** [dateIssued](https://schema.org/dateIssued). */
  dateIssued?: OneOrMany<string>;
  /** [issuedBy](https://schema.org/issuedBy). */
  issuedBy?: OneOrMany<AnyThing>;
  /** [priceCurrency](https://schema.org/priceCurrency). */
  priceCurrency?: OneOrMany<string>;
  /** [ticketNumber](https://schema.org/ticketNumber). */
  ticketNumber?: OneOrMany<string>;
  /** [ticketToken](https://schema.org/ticketToken). */
  ticketToken?: OneOrMany<string>;
  /** [ticketedSeat](https://schema.org/ticketedSeat). */
  ticketedSeat?: OneOrMany<AnyThing>;
  /** [totalPrice](https://schema.org/totalPrice). */
  totalPrice?: OneOrMany<
    | number
    | string
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
  /** [underName](https://schema.org/underName). */
  underName?: OneOrMany<AnyThing>;
}
/** The fields of a ticket. */
export const ticketFields = (): Fields => ({
  ...thingFields(),
  dateIssued: some(date, dateTime),
  issuedBy: some(thingOf('Organization')),
  priceCurrency: some(text),
  ticketNumber: some(text),
  ticketToken: some(text),
  ticketedSeat: some(thingOf('Seat')),
  totalPrice: some(
    number,
    text,
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
  underName: some(thingOf('Organization', 'Person')),
});

/** The fields of a tip action. */
export interface TipActionFields extends TradeActionFields {
  /** [recipient](https://schema.org/recipient). */
  recipient?: OneOrMany<ContactPoint | PostalAddress | AnyThing>;
}
/** The fields of a tip action. */
export const tipActionFields = (): Fields => ({
  ...tradeActionFields(),
  recipient: some(ContactPoint, PostalAddress, thingOf('Audience', 'Organization', 'Person')),
});

/** The fields of a tourist attraction. */
export interface TouristAttractionFields extends PlaceFields {
  /** [availableLanguage](https://schema.org/availableLanguage). */
  availableLanguage?: OneOrMany<string | AnyThing>;
  /** [touristType](https://schema.org/touristType). */
  touristType?: OneOrMany<string | AnyThing>;
}
/** The fields of a tourist attraction. */
export const touristAttractionFields = (): Fields => ({
  ...placeFields(),
  availableLanguage: some(text, thingOf('Language')),
  touristType: some(text, thingOf('Audience')),
});

/** The fields of a tourist destination. */
export interface TouristDestinationFields extends PlaceFields {
  /** [includesAttraction](https://schema.org/includesAttraction). */
  includesAttraction?: OneOrMany<AnyThing>;
  /** [touristType](https://schema.org/touristType). */
  touristType?: OneOrMany<string | AnyThing>;
}
/** The fields of a tourist destination. */
export const touristDestinationFields = (): Fields => ({
  ...placeFields(),
  includesAttraction: some(thingOf('TouristAttraction')),
  touristType: some(text, thingOf('Audience')),
});

/** The fields of a tourist trip. */
export interface TouristTripFields extends TripFields {
  /** [touristType](https://schema.org/touristType). */
  touristType?: OneOrMany<string | AnyThing>;
}
/** The fields of a tourist trip. */
export const touristTripFields = (): Fields => ({
  ...tripFields(),
  touristType: some(text, thingOf('Audience')),
});

/** The fields of a track action. */
export interface TrackActionFields extends ActionFields {
  /** [deliveryMethod](https://schema.org/deliveryMethod). */
  deliveryMethod?: OneOrMany<DeliveryMethod>;
}
/** The fields of a track action. */
export const trackActionFields = (): Fields => ({
  ...actionFields(),
  deliveryMethod: some(DeliveryMethod),
});

/** The fields of a trade action. */
export interface TradeActionFields extends ActionFields {
  /** [price](https://schema.org/price). */
  price?: OneOrMany<number | string>;
  /** [priceCurrency](https://schema.org/priceCurrency). */
  priceCurrency?: OneOrMany<string>;
  /** [priceSpecification](https://schema.org/priceSpecification). */
  priceSpecification?: OneOrMany<
    | CompoundPriceSpecification
    | DeliveryChargeSpecification
    | PaymentChargeSpecification
    | PriceSpecification
    | UnitPriceSpecification
  >;
}
/** The fields of a trade action. */
export const tradeActionFields = (): Fields => ({
  ...actionFields(),
  price: some(number, text),
  priceCurrency: some(text),
  priceSpecification: some(
    CompoundPriceSpecification,
    DeliveryChargeSpecification,
    PaymentChargeSpecification,
    PriceSpecification,
    UnitPriceSpecification
  ),
});

/** The fields of a train trip. */
export interface TrainTripFields extends TripFields {
  /** [arrivalPlatform](https://schema.org/arrivalPlatform). */
  arrivalPlatform?: OneOrMany<string>;
  /** [arrivalStation](https://schema.org/arrivalStation). */
  arrivalStation?: OneOrMany<AnyThing>;
  /** [departurePlatform](https://schema.org/departurePlatform). */
  departurePlatform?: OneOrMany<string>;
  /** [departureStation](https://schema.org/departureStation). */
  departureStation?: OneOrMany<AnyThing>;
  /** [trainName](https://schema.org/trainName). */
  trainName?: OneOrMany<string>;
  /** [trainNumber](https://schema.org/trainNumber). */
  trainNumber?: OneOrMany<string>;
}
/** The fields of a train trip. */
export const trainTripFields = (): Fields => ({
  ...tripFields(),
  arrivalPlatform: some(text),
  arrivalStation: some(thingOf('TrainStation')),
  departurePlatform: some(text),
  departureStation: some(thingOf('TrainStation')),
  trainName: some(text),
  trainNumber: some(text),
});

/** The fields of a transfer action. */
export interface TransferActionFields extends ActionFields {
  /** [fromLocation](https://schema.org/fromLocation). */
  fromLocation?: OneOrMany<AnyThing>;
  /** [toLocation](https://schema.org/toLocation). */
  toLocation?: OneOrMany<AnyThing>;
}
/** The fields of a transfer action. */
export const transferActionFields = (): Fields => ({
  ...actionFields(),
  fromLocation: some(thingOf('Place')),
  toLocation: some(thingOf('Place')),
});

/** The fields of a travel action. */
export interface TravelActionFields extends MoveActionFields {
  /** [distance](https://schema.org/distance). */
  distance?: OneOrMany<string>;
}
/** The fields of a travel action. */
export const travelActionFields = (): Fields => ({
  ...moveActionFields(),
  distance: some(text),
});

/** The fields of a trip. */
export interface TripFields extends ThingFields {
  /** [arrivalTime](https://schema.org/arrivalTime). */
  arrivalTime?: OneOrMany<string>;
  /** [departureTime](https://schema.org/departureTime). */
  departureTime?: OneOrMany<string>;
  /** [itinerary](https://schema.org/itinerary). */
  itinerary?: OneOrMany<AnyThing>;
  /** [offers](https://schema.org/offers). */
  offers?: OneOrMany<AnyThing>;
  /** [partOfTrip](https://schema.org/partOfTrip). */
  partOfTrip?: OneOrMany<AnyThing>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [subTrip](https://schema.org/subTrip). */
  subTrip?: OneOrMany<AnyThing>;
  /** [tripOrigin](https://schema.org/tripOrigin). */
  tripOrigin?: OneOrMany<AnyThing>;
}
/** The fields of a trip. */
export const tripFields = (): Fields => ({
  ...thingFields(),
  arrivalTime: some(dateTime, time),
  departureTime: some(dateTime, time),
  itinerary: some(thingOf('ItemList', 'Place')),
  offers: some(thingOf('Demand', 'Offer')),
  partOfTrip: some(thingOf('Trip')),
  provider: some(thingOf('Organization', 'Person')),
  subTrip: some(thingOf('Trip')),
  tripOrigin: some(thingOf('Place')),
});

/** The fields of an update action. */
export interface UpdateActionFields extends ActionFields {
  /** [targetCollection](https://schema.org/targetCollection). */
  targetCollection?: OneOrMany<AnyThing>;
}
/** The fields of an update action. */
export const updateActionFields = (): Fields => ({
  ...actionFields(),
  targetCollection: some(thingOf('Thing')),
});

/** The fields of a vehicle. */
export interface VehicleFields extends ProductFields {
  /** [accelerationTime](https://schema.org/accelerationTime). */
  accelerationTime?: OneOrMany<Observation | QuantitativeValue>;
  /** [bodyType](https://schema.org/bodyType). */
  bodyType?: OneOrMany<string | AnyThing>;
  /** [callSign](https://schema.org/callSign). */
  callSign?: OneOrMany<string>;
  /** [cargoVolume](https://schema.org/cargoVolume). */
  cargoVolume?: OneOrMany<Observation | QuantitativeValue>;
  /** [dateVehicleFirstRegistered](https://schema.org/dateVehicleFirstRegistered). */
  dateVehicleFirstRegistered?: OneOrMany<string>;
  /** [driveWheelConfiguration](https://schema.org/driveWheelConfiguration). */
  driveWheelConfiguration?: OneOrMany<string>;
  /** [emissionsCO2](https://schema.org/emissionsCO2). */
  emissionsCO2?: OneOrMany<number>;
  /** [fuelCapacity](https://schema.org/fuelCapacity). */
  fuelCapacity?: OneOrMany<Observation | QuantitativeValue>;
  /** [fuelConsumption](https://schema.org/fuelConsumption). */
  fuelConsumption?: OneOrMany<Observation | QuantitativeValue>;
  /** [fuelEfficiency](https://schema.org/fuelEfficiency). */
  fuelEfficiency?: OneOrMany<Observation | QuantitativeValue>;
  /** [fuelType](https://schema.org/fuelType). */
  fuelType?: OneOrMany<string | AnyThing>;
  /** [knownVehicleDamages](https://schema.org/knownVehicleDamages). */
  knownVehicleDamages?: OneOrMany<string>;
  /** [meetsEmissionStandard](https://schema.org/meetsEmissionStandard). */
  meetsEmissionStandard?: OneOrMany<string | AnyThing>;
  /** [mileageFromOdometer](https://schema.org/mileageFromOdometer). */
  mileageFromOdometer?: OneOrMany<Observation | QuantitativeValue>;
  /** [modelDate](https://schema.org/modelDate). */
  modelDate?: OneOrMany<string>;
  /** [numberOfAirbags](https://schema.org/numberOfAirbags). */
  numberOfAirbags?: OneOrMany<number | string>;
  /** [numberOfAxles](https://schema.org/numberOfAxles). */
  numberOfAxles?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [numberOfDoors](https://schema.org/numberOfDoors). */
  numberOfDoors?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [numberOfForwardGears](https://schema.org/numberOfForwardGears). */
  numberOfForwardGears?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [numberOfPreviousOwners](https://schema.org/numberOfPreviousOwners). */
  numberOfPreviousOwners?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [payload](https://schema.org/payload). */
  payload?: OneOrMany<Observation | QuantitativeValue>;
  /** [productionDate](https://schema.org/productionDate). */
  productionDate?: OneOrMany<string>;
  /** [purchaseDate](https://schema.org/purchaseDate). */
  purchaseDate?: OneOrMany<string>;
  /** [seatingCapacity](https://schema.org/seatingCapacity). */
  seatingCapacity?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [speed](https://schema.org/speed). */
  speed?: OneOrMany<Observation | QuantitativeValue>;
  /** [steeringPosition](https://schema.org/steeringPosition). */
  steeringPosition?: OneOrMany<SteeringPositionValue>;
  /** [tongueWeight](https://schema.org/tongueWeight). */
  tongueWeight?: OneOrMany<Observation | QuantitativeValue>;
  /** [trailerWeight](https://schema.org/trailerWeight). */
  trailerWeight?: OneOrMany<Observation | QuantitativeValue>;
  /** [vehicleConfiguration](https://schema.org/vehicleConfiguration). */
  vehicleConfiguration?: OneOrMany<string>;
  /** [vehicleEngine](https://schema.org/vehicleEngine). */
  vehicleEngine?: OneOrMany<EngineSpecification>;
  /** [vehicleIdentificationNumber](https://schema.org/vehicleIdentificationNumber). */
  vehicleIdentificationNumber?: OneOrMany<string>;
  /** [vehicleInteriorColor](https://schema.org/vehicleInteriorColor). */
  vehicleInteriorColor?: OneOrMany<string>;
  /** [vehicleInteriorType](https://schema.org/vehicleInteriorType). */
  vehicleInteriorType?: OneOrMany<string>;
  /** [vehicleModelDate](https://schema.org/vehicleModelDate). */
  vehicleModelDate?: OneOrMany<string>;
  /** [vehicleSeatingCapacity](https://schema.org/vehicleSeatingCapacity). */
  vehicleSeatingCapacity?: OneOrMany<number | Observation | QuantitativeValue>;
  /** [vehicleSpecialUsage](https://schema.org/vehicleSpecialUsage). */
  vehicleSpecialUsage?: OneOrMany<string>;
  /** [vehicleTransmission](https://schema.org/vehicleTransmission). */
  vehicleTransmission?: OneOrMany<string | AnyThing>;
  /** [weightTotal](https://schema.org/weightTotal). */
  weightTotal?: OneOrMany<Observation | QuantitativeValue>;
  /** [wheelbase](https://schema.org/wheelbase). */
  wheelbase?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of a vehicle. */
export const vehicleFields = (): Fields => ({
  ...productFields(),
  accelerationTime: some(Observation, QuantitativeValue),
  bodyType: some(text, thingOf('QualitativeValue')),
  callSign: some(text),
  cargoVolume: some(Observation, QuantitativeValue),
  dateVehicleFirstRegistered: some(date),
  driveWheelConfiguration: some(text),
  emissionsCO2: some(number),
  fuelCapacity: some(Observation, QuantitativeValue),
  fuelConsumption: some(Observation, QuantitativeValue),
  fuelEfficiency: some(Observation, QuantitativeValue),
  fuelType: some(text, thingOf('QualitativeValue')),
  knownVehicleDamages: some(text),
  meetsEmissionStandard: some(text, thingOf('QualitativeValue')),
  mileageFromOdometer: some(Observation, QuantitativeValue),
  modelDate: some(date),
  numberOfAirbags: some(number, text),
  numberOfAxles: some(number, Observation, QuantitativeValue),
  numberOfDoors: some(number, Observation, QuantitativeValue),
  numberOfForwardGears: some(number, Observation, QuantitativeValue),
  numberOfPreviousOwners: some(number, Observation, QuantitativeValue),
  payload: some(Observation, QuantitativeValue),
  productionDate: some(date),
  purchaseDate: some(date),
  seatingCapacity: some(number, Observation, QuantitativeValue),
  speed: some(Observation, QuantitativeValue),
  steeringPosition: some(SteeringPositionValue),
  tongueWeight: some(Observation, QuantitativeValue),
  trailerWeight: some(Observation, QuantitativeValue),
  vehicleConfiguration: some(text),
  vehicleEngine: some(EngineSpecification),
  vehicleIdentificationNumber: some(text),
  vehicleInteriorColor: some(text),
  vehicleInteriorType: some(text),
  vehicleModelDate: some(date),
  vehicleSeatingCapacity: some(number, Observation, QuantitativeValue),
  vehicleSpecialUsage: some(text),
  vehicleTransmission: some(text, thingOf('QualitativeValue')),
  weightTotal: some(Observation, QuantitativeValue),
  wheelbase: some(Observation, QuantitativeValue),
});

/** The fields of a video game. */
export interface VideoGameFields extends GameFields, SoftwareApplicationFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [cheatCode](https://schema.org/cheatCode). */
  cheatCode?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [gameEdition](https://schema.org/gameEdition). */
  gameEdition?: OneOrMany<string>;
  /** [gamePlatform](https://schema.org/gamePlatform). */
  gamePlatform?: OneOrMany<string | AnyThing>;
  /** [gameServer](https://schema.org/gameServer). */
  gameServer?: OneOrMany<AnyThing>;
  /** [gameTip](https://schema.org/gameTip). */
  gameTip?: OneOrMany<AnyThing>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [playMode](https://schema.org/playMode). */
  playMode?: OneOrMany<GamePlayMode>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a video game. */
export const videoGameFields = (): Fields => ({
  ...gameFields(),
  ...softwareApplicationFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  cheatCode: some(thingOf('CreativeWork')),
  director: some(thingOf('Person')),
  gameEdition: some(text),
  gamePlatform: some(text, thingOf('Thing')),
  gameServer: some(thingOf('GameServer')),
  gameTip: some(thingOf('CreativeWork')),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  playMode: some(GamePlayMode),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a video game series. */
export interface VideoGameSeriesFields extends CreativeWorkSeriesFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [characterAttribute](https://schema.org/characterAttribute). */
  characterAttribute?: OneOrMany<AnyThing>;
  /** [cheatCode](https://schema.org/cheatCode). */
  cheatCode?: OneOrMany<AnyThing>;
  /** [containsSeason](https://schema.org/containsSeason). */
  containsSeason?: OneOrMany<AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [episode](https://schema.org/episode). */
  episode?: OneOrMany<AnyThing>;
  /** [gameItem](https://schema.org/gameItem). */
  gameItem?: OneOrMany<AnyThing>;
  /** [gameLocation](https://schema.org/gameLocation). */
  gameLocation?: OneOrMany<string | PostalAddress | AnyThing>;
  /** [gamePlatform](https://schema.org/gamePlatform). */
  gamePlatform?: OneOrMany<string | AnyThing>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [numberOfEpisodes](https://schema.org/numberOfEpisodes). */
  numberOfEpisodes?: OneOrMany<number>;
  /** [numberOfPlayers](https://schema.org/numberOfPlayers). */
  numberOfPlayers?: OneOrMany<Observation | QuantitativeValue>;
  /** [numberOfSeasons](https://schema.org/numberOfSeasons). */
  numberOfSeasons?: OneOrMany<number>;
  /** [playMode](https://schema.org/playMode). */
  playMode?: OneOrMany<GamePlayMode>;
  /** [productionCompany](https://schema.org/productionCompany). */
  productionCompany?: OneOrMany<AnyThing>;
  /** [quest](https://schema.org/quest). */
  quest?: OneOrMany<AnyThing>;
  /** [trailer](https://schema.org/trailer). */
  trailer?: OneOrMany<AnyThing>;
}
/** The fields of a video game series. */
export const videoGameSeriesFields = (): Fields => ({
  ...creativeWorkSeriesFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  characterAttribute: some(thingOf('Thing')),
  cheatCode: some(thingOf('CreativeWork')),
  containsSeason: some(thingOf('CreativeWorkSeason')),
  director: some(thingOf('Person')),
  episode: some(thingOf('Episode')),
  gameItem: some(thingOf('Thing')),
  gameLocation: some(text, PostalAddress, thingOf('Place')),
  gamePlatform: some(text, thingOf('Thing')),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  numberOfEpisodes: some(number),
  numberOfPlayers: some(Observation, QuantitativeValue),
  numberOfSeasons: some(number),
  playMode: some(GamePlayMode),
  productionCompany: some(thingOf('Organization')),
  quest: some(thingOf('Thing')),
  trailer: some(thingOf('VideoObject')),
});

/** The fields of a video object. */
export interface VideoObjectFields extends MediaObjectFields {
  /** [actor](https://schema.org/actor). */
  actor?: OneOrMany<AnyThing>;
  /** [caption](https://schema.org/caption). */
  caption?: OneOrMany<string | AnyThing>;
  /** [director](https://schema.org/director). */
  director?: OneOrMany<AnyThing>;
  /** [embeddedTextCaption](https://schema.org/embeddedTextCaption). */
  embeddedTextCaption?: OneOrMany<string>;
  /** [musicBy](https://schema.org/musicBy). */
  musicBy?: OneOrMany<AnyThing>;
  /** [transcript](https://schema.org/transcript). */
  transcript?: OneOrMany<string>;
  /** [videoFrameSize](https://schema.org/videoFrameSize). */
  videoFrameSize?: OneOrMany<string>;
  /** [videoQuality](https://schema.org/videoQuality). */
  videoQuality?: OneOrMany<string>;
}
/** The fields of a video object. */
export const videoObjectFields = (): Fields => ({
  ...mediaObjectFields(),
  actor: some(thingOf('PerformingGroup', 'Person')),
  caption: some(text, thingOf('MediaObject')),
  director: some(thingOf('Person')),
  embeddedTextCaption: some(text),
  musicBy: some(thingOf('MusicGroup', 'Person')),
  transcript: some(text),
  videoFrameSize: some(text),
  videoQuality: some(text),
});

/** The fields of a visual artwork. */
export interface VisualArtworkFields extends CreativeWorkFields {
  /** [artEdition](https://schema.org/artEdition). */
  artEdition?: OneOrMany<number | string>;
  /** [artMedium](https://schema.org/artMedium). */
  artMedium?: OneOrMany<string>;
  /** [artform](https://schema.org/artform). */
  artform?: OneOrMany<string>;
  /** [artist](https://schema.org/artist). */
  artist?: OneOrMany<AnyThing>;
  /** [artworkSurface](https://schema.org/artworkSurface). */
  artworkSurface?: OneOrMany<string>;
  /** [colorist](https://schema.org/colorist). */
  colorist?: OneOrMany<AnyThing>;
  /** [depth](https://schema.org/depth). */
  depth?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [height](https://schema.org/height). */
  height?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [inker](https://schema.org/inker). */
  inker?: OneOrMany<AnyThing>;
  /** [letterer](https://schema.org/letterer). */
  letterer?: OneOrMany<AnyThing>;
  /** [penciler](https://schema.org/penciler). */
  penciler?: OneOrMany<AnyThing>;
  /** [weight](https://schema.org/weight). */
  weight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [width](https://schema.org/width). */
  width?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a visual artwork. */
export const visualArtworkFields = (): Fields => ({
  ...creativeWorkFields(),
  artEdition: some(number, text),
  artMedium: some(text),
  artform: some(text),
  artist: some(thingOf('Person')),
  artworkSurface: some(text),
  colorist: some(thingOf('Person')),
  depth: some(text, Observation, QuantitativeValue),
  height: some(text, Observation, QuantitativeValue),
  inker: some(thingOf('Person')),
  letterer: some(thingOf('Person')),
  penciler: some(thingOf('Person')),
  weight: some(text, Observation, QuantitativeValue),
  width: some(text, Observation, QuantitativeValue),
});

/** The fields of a vote action. */
export interface VoteActionFields extends ChooseActionFields {
  /** [candidate](https://schema.org/candidate). */
  candidate?: OneOrMany<AnyThing>;
}
/** The fields of a vote action. */
export const voteActionFields = (): Fields => ({
  ...chooseActionFields(),
  candidate: some(thingOf('Person')),
});

/** The fields of a web API. */
export interface WebAPIFields extends ServiceFields {
  /** [documentation](https://schema.org/documentation). */
  documentation?: OneOrMany<string | AnyThing>;
}
/** The fields of a web API. */
export const webAPIFields = (): Fields => ({
  ...serviceFields(),
  documentation: some(text, thingOf('CreativeWork')),
});

/** The fields of a web application. */
export interface WebApplicationFields extends SoftwareApplicationFields {
  /** [browserRequirements](https://schema.org/browserRequirements). */
  browserRequirements?: OneOrMany<string>;
}
/** The fields of a web application. */
export const webApplicationFields = (): Fields => ({
  ...softwareApplicationFields(),
  browserRequirements: some(text),
});

/** The fields of a web page. */
export interface WebPageFields extends CreativeWorkFields {
  /** [breadcrumb](https://schema.org/breadcrumb). */
  breadcrumb?: OneOrMany<string | AnyThing>;
  /** [lastReviewed](https://schema.org/lastReviewed). */
  lastReviewed?: OneOrMany<string>;
  /** [mainContentOfPage](https://schema.org/mainContentOfPage). */
  mainContentOfPage?: OneOrMany<AnyThing>;
  /** [primaryImageOfPage](https://schema.org/primaryImageOfPage). */
  primaryImageOfPage?: OneOrMany<AnyThing>;
  /** [relatedLink](https://schema.org/relatedLink). */
  relatedLink?: OneOrMany<string>;
  /** [reviewedBy](https://schema.org/reviewedBy). */
  reviewedBy?: OneOrMany<AnyThing>;
  /** [significantLink](https://schema.org/significantLink). */
  significantLink?: OneOrMany<string>;
  /** [speakable](https://schema.org/speakable). */
  speakable?: OneOrMany<string | AnyThing>;
  /** [specialty](https://schema.org/specialty). */
  specialty?: OneOrMany<AnyThing>;
}
/** The fields of a web page. */
export const webPageFields = (): Fields => ({
  ...creativeWorkFields(),
  breadcrumb: some(text, thingOf('BreadcrumbList')),
  lastReviewed: some(date),
  mainContentOfPage: some(thingOf('WebPageElement')),
  primaryImageOfPage: some(thingOf('ImageObject')),
  relatedLink: some(text),
  reviewedBy: some(thingOf('Organization', 'Person')),
  significantLink: some(text),
  speakable: some(text, thingOf('SpeakableSpecification')),
  specialty: some(thingOf('Specialty')),
});

/** The fields of a web page element. */
export interface WebPageElementFields extends CreativeWorkFields {
  /** [cssSelector](https://schema.org/cssSelector). */
  cssSelector?: OneOrMany<string>;
  /** [xpath](https://schema.org/xpath). */
  xpath?: OneOrMany<string>;
}
/** The fields of a web page element. */
export const webPageElementFields = (): Fields => ({
  ...creativeWorkFields(),
  cssSelector: some(text),
  xpath: some(text),
});

/** The fields of a web site. */
export interface WebSiteFields extends CreativeWorkFields {
  /** [issn](https://schema.org/issn). */
  issn?: OneOrMany<string>;
}
/** The fields of a web site. */
export const webSiteFields = (): Fields => ({
  ...creativeWorkFields(),
  issn: some(text),
});

/** The fields of a win action. */
export interface WinActionFields extends ActionFields {
  /** [loser](https://schema.org/loser). */
  loser?: OneOrMany<AnyThing>;
}
/** The fields of a win action. */
export const winActionFields = (): Fields => ({
  ...actionFields(),
  loser: some(thingOf('Person')),
});

/** The fields of a work based program. */
export interface WorkBasedProgramFields extends EducationalOccupationalProgramFields {
  /** [occupationalCategory](https://schema.org/occupationalCategory). */
  occupationalCategory?: OneOrMany<string | AnyThing>;
  /** [trainingSalary](https://schema.org/trainingSalary). */
  trainingSalary?: OneOrMany<MonetaryAmountDistribution>;
}
/** The fields of a work based program. */
export const workBasedProgramFields = (): Fields => ({
  ...educationalOccupationalProgramFields(),
  occupationalCategory: some(text, thingOf('CategoryCode')),
  trainingSalary: some(MonetaryAmountDistribution),
});

/** The fields of a write action. */
export interface WriteActionFields extends ActionFields {
  /** [inLanguage](https://schema.org/inLanguage). */
  inLanguage?: OneOrMany<string | AnyThing>;
}
/** The fields of a write action. */
export const writeActionFields = (): Fields => ({
  ...actionFields(),
  inLanguage: some(text, thingOf('Language')),
});
