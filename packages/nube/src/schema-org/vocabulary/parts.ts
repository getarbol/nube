// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity, some, text, thingOf, number, yesOrNo, date, dateTime, time, duration } from '../entity';
import type { EntitySchema, Fields, OneOrMany, AnyThing, Typed } from '../entity';
import {
  ContactPointOption,
  DayOfWeek,
  DeliveryMethod,
  FulfillmentTypeEnumeration,
  OrderStatus,
  PriceComponentTypeEnumeration,
} from './enumerations';

/** The fields of an aggregate rating. */
export interface AggregateRatingFields extends RatingFields {
  /** [itemReviewed](https://schema.org/itemReviewed). */
  itemReviewed?: OneOrMany<AnyThing>;
  /** [ratingCount](https://schema.org/ratingCount). */
  ratingCount?: OneOrMany<number>;
  /** [reviewCount](https://schema.org/reviewCount). */
  reviewCount?: OneOrMany<number>;
}
/** The fields of an aggregate rating. */
export const aggregateRatingFields = (): Fields => ({
  ...ratingFields(),
  itemReviewed: some(thingOf('Thing')),
  ratingCount: some(number),
  reviewCount: some(number),
});

/** The fields of a CDCPMD record. */
export interface CDCPMDRecordFields extends ThingFields {
  /** [cvdCollectionDate](https://schema.org/cvdCollectionDate). */
  cvdCollectionDate?: OneOrMany<string>;
  /** [cvdFacilityCounty](https://schema.org/cvdFacilityCounty). */
  cvdFacilityCounty?: OneOrMany<string>;
  /** [cvdFacilityId](https://schema.org/cvdFacilityId). */
  cvdFacilityId?: OneOrMany<string>;
  /** [cvdNumBeds](https://schema.org/cvdNumBeds). */
  cvdNumBeds?: OneOrMany<number>;
  /** [cvdNumBedsOcc](https://schema.org/cvdNumBedsOcc). */
  cvdNumBedsOcc?: OneOrMany<number>;
  /** [cvdNumC19Died](https://schema.org/cvdNumC19Died). */
  cvdNumC19Died?: OneOrMany<number>;
  /** [cvdNumC19HOPats](https://schema.org/cvdNumC19HOPats). */
  cvdNumC19HOPats?: OneOrMany<number>;
  /** [cvdNumC19HospPats](https://schema.org/cvdNumC19HospPats). */
  cvdNumC19HospPats?: OneOrMany<number>;
  /** [cvdNumC19MechVentPats](https://schema.org/cvdNumC19MechVentPats). */
  cvdNumC19MechVentPats?: OneOrMany<number>;
  /** [cvdNumC19OFMechVentPats](https://schema.org/cvdNumC19OFMechVentPats). */
  cvdNumC19OFMechVentPats?: OneOrMany<number>;
  /** [cvdNumC19OverflowPats](https://schema.org/cvdNumC19OverflowPats). */
  cvdNumC19OverflowPats?: OneOrMany<number>;
  /** [cvdNumICUBeds](https://schema.org/cvdNumICUBeds). */
  cvdNumICUBeds?: OneOrMany<number>;
  /** [cvdNumICUBedsOcc](https://schema.org/cvdNumICUBedsOcc). */
  cvdNumICUBedsOcc?: OneOrMany<number>;
  /** [cvdNumTotBeds](https://schema.org/cvdNumTotBeds). */
  cvdNumTotBeds?: OneOrMany<number>;
  /** [cvdNumVent](https://schema.org/cvdNumVent). */
  cvdNumVent?: OneOrMany<number>;
  /** [cvdNumVentUse](https://schema.org/cvdNumVentUse). */
  cvdNumVentUse?: OneOrMany<number>;
  /** [datePosted](https://schema.org/datePosted). */
  datePosted?: OneOrMany<string>;
}
/** The fields of a CDCPMD record. */
export const cDCPMDRecordFields = (): Fields => ({
  ...thingFields(),
  cvdCollectionDate: some(text),
  cvdFacilityCounty: some(text),
  cvdFacilityId: some(text),
  cvdNumBeds: some(number),
  cvdNumBedsOcc: some(number),
  cvdNumC19Died: some(number),
  cvdNumC19HOPats: some(number),
  cvdNumC19HospPats: some(number),
  cvdNumC19MechVentPats: some(number),
  cvdNumC19OFMechVentPats: some(number),
  cvdNumC19OverflowPats: some(number),
  cvdNumICUBeds: some(number),
  cvdNumICUBedsOcc: some(number),
  cvdNumTotBeds: some(number),
  cvdNumVent: some(number),
  cvdNumVentUse: some(number),
  datePosted: some(date, dateTime),
});

/** The fields of a compound price specification. */
export interface CompoundPriceSpecificationFields extends PriceSpecificationFields {
  /** [priceComponent](https://schema.org/priceComponent). */
  priceComponent?: OneOrMany<AnyThing>;
  /** [priceType](https://schema.org/priceType). */
  priceType?: OneOrMany<string>;
}
/** The fields of a compound price specification. */
export const compoundPriceSpecificationFields = (): Fields => ({
  ...priceSpecificationFields(),
  priceComponent: some(thingOf('PriceSpecification')),
  priceType: some(text),
});

/** The fields of a contact point. */
export interface ContactPointFields extends ThingFields {
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | AnyThing>;
  /** [availableLanguage](https://schema.org/availableLanguage). */
  availableLanguage?: OneOrMany<string | AnyThing>;
  /** [contactOption](https://schema.org/contactOption). */
  contactOption?: OneOrMany<ContactPointOption>;
  /** [contactType](https://schema.org/contactType). */
  contactType?: OneOrMany<string>;
  /** [email](https://schema.org/email). */
  email?: OneOrMany<string>;
  /** [faxNumber](https://schema.org/faxNumber). */
  faxNumber?: OneOrMany<string>;
  /** [hoursAvailable](https://schema.org/hoursAvailable). */
  hoursAvailable?: OneOrMany<AnyThing>;
  /** [productSupported](https://schema.org/productSupported). */
  productSupported?: OneOrMany<string | AnyThing>;
  /** [telephone](https://schema.org/telephone). */
  telephone?: OneOrMany<string>;
}
/** The fields of a contact point. */
export const contactPointFields = (): Fields => ({
  ...thingFields(),
  areaServed: some(text, thingOf('AdministrativeArea', 'GeoShape', 'Place')),
  availableLanguage: some(text, thingOf('Language')),
  contactOption: some(ContactPointOption),
  contactType: some(text),
  email: some(text),
  faxNumber: some(text),
  hoursAvailable: some(thingOf('OpeningHoursSpecification')),
  productSupported: some(text, thingOf('Product')),
  telephone: some(text),
});

/** The fields of a defined region. */
export interface DefinedRegionFields extends PlaceFields, ThingFields {
  /** [addressCountry](https://schema.org/addressCountry). */
  addressCountry?: OneOrMany<string | AnyThing>;
  /** [addressRegion](https://schema.org/addressRegion). */
  addressRegion?: OneOrMany<string | AnyThing>;
  /** [postalCode](https://schema.org/postalCode). */
  postalCode?: OneOrMany<string>;
  /** [postalCodePrefix](https://schema.org/postalCodePrefix). */
  postalCodePrefix?: OneOrMany<string>;
  /** [postalCodeRange](https://schema.org/postalCodeRange). */
  postalCodeRange?: OneOrMany<PostalCodeRangeSpecification>;
}
/** The fields of a defined region. */
export const definedRegionFields = (): Fields => ({
  ...placeFields(),
  ...thingFields(),
  addressCountry: some(text, thingOf('Country')),
  addressRegion: some(text, thingOf('AdministrativeArea')),
  postalCode: some(text),
  postalCodePrefix: some(text),
  postalCodeRange: some(PostalCodeRangeSpecification),
});

/** The fields of a delivery charge specification. */
export interface DeliveryChargeSpecificationFields extends PriceSpecificationFields {
  /** [appliesToDeliveryMethod](https://schema.org/appliesToDeliveryMethod). */
  appliesToDeliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [areaServed](https://schema.org/areaServed). */
  areaServed?: OneOrMany<string | AnyThing>;
  /** [eligibleRegion](https://schema.org/eligibleRegion). */
  eligibleRegion?: OneOrMany<string | AnyThing>;
  /** [ineligibleRegion](https://schema.org/ineligibleRegion). */
  ineligibleRegion?: OneOrMany<string | AnyThing>;
}
/** The fields of a delivery charge specification. */
export const deliveryChargeSpecificationFields = (): Fields => ({
  ...priceSpecificationFields(),
  appliesToDeliveryMethod: some(DeliveryMethod),
  areaServed: some(text, thingOf('AdministrativeArea', 'GeoShape', 'Place')),
  eligibleRegion: some(text, thingOf('GeoShape', 'Place')),
  ineligibleRegion: some(text, thingOf('GeoShape', 'Place')),
});

/** The fields of an engine specification. */
export interface EngineSpecificationFields extends ThingFields {
  /** [engineDisplacement](https://schema.org/engineDisplacement). */
  engineDisplacement?: OneOrMany<Observation | QuantitativeValue>;
  /** [enginePower](https://schema.org/enginePower). */
  enginePower?: OneOrMany<Observation | QuantitativeValue>;
  /** [engineType](https://schema.org/engineType). */
  engineType?: OneOrMany<string | AnyThing>;
  /** [fuelType](https://schema.org/fuelType). */
  fuelType?: OneOrMany<string | AnyThing>;
  /** [torque](https://schema.org/torque). */
  torque?: OneOrMany<Observation | QuantitativeValue>;
}
/** The fields of an engine specification. */
export const engineSpecificationFields = (): Fields => ({
  ...thingFields(),
  engineDisplacement: some(Observation, QuantitativeValue),
  enginePower: some(Observation, QuantitativeValue),
  engineType: some(text, thingOf('QualitativeValue')),
  fuelType: some(text, thingOf('QualitativeValue')),
  torque: some(Observation, QuantitativeValue),
});

/** The fields of an error. */
export interface ErrorFields extends InstantaneousEventFields {
  /** [errorCode](https://schema.org/errorCode). */
  errorCode?: OneOrMany<number | string | AnyThing>;
}
/** The fields of an error. */
export const errorFields = (): Fields => ({
  ...instantaneousEventFields(),
  errorCode: some(number, text, thingOf('DefinedTerm', 'StatusEnumeration')),
});

/** The fields of an exchange rate specification. */
export interface ExchangeRateSpecificationFields extends ThingFields {
  /** [currency](https://schema.org/currency). */
  currency?: OneOrMany<string>;
  /** [currentExchangeRate](https://schema.org/currentExchangeRate). */
  currentExchangeRate?: OneOrMany<UnitPriceSpecification>;
  /** [exchangeRateSpread](https://schema.org/exchangeRateSpread). */
  exchangeRateSpread?: OneOrMany<number | MonetaryAmount>;
}
/** The fields of an exchange rate specification. */
export const exchangeRateSpecificationFields = (): Fields => ({
  ...thingFields(),
  currency: some(text),
  currentExchangeRate: some(UnitPriceSpecification),
  exchangeRateSpread: some(number, MonetaryAmount),
});

/** The fields of a geo circle. */
export interface GeoCircleFields extends GeoShapeFields {
  /** [geoMidpoint](https://schema.org/geoMidpoint). */
  geoMidpoint?: OneOrMany<AnyThing>;
  /** [geoRadius](https://schema.org/geoRadius). */
  geoRadius?: OneOrMany<string | number>;
}
/** The fields of a geo circle. */
export const geoCircleFields = (): Fields => ({
  ...geoShapeFields(),
  geoMidpoint: some(thingOf('GeoCoordinates')),
  geoRadius: some(text, number),
});

/** The fields of a geo coordinates. */
export interface GeoCoordinatesFields extends ThingFields {
  /** [address](https://schema.org/address). */
  address?: OneOrMany<string | AnyThing>;
  /** [addressCountry](https://schema.org/addressCountry). */
  addressCountry?: OneOrMany<string | AnyThing>;
  /** [elevation](https://schema.org/elevation). */
  elevation?: OneOrMany<number | string>;
  /** [latitude](https://schema.org/latitude). */
  latitude?: OneOrMany<number | string>;
  /** [longitude](https://schema.org/longitude). */
  longitude?: OneOrMany<number | string>;
  /** [postalCode](https://schema.org/postalCode). */
  postalCode?: OneOrMany<string>;
}
/** The fields of a geo coordinates. */
export const geoCoordinatesFields = (): Fields => ({
  ...thingFields(),
  address: some(text, thingOf('PostalAddress')),
  addressCountry: some(text, thingOf('Country')),
  elevation: some(number, text),
  latitude: some(number, text),
  longitude: some(number, text),
  postalCode: some(text),
});

/** The fields of a geo shape. */
export interface GeoShapeFields extends ThingFields {
  /** [address](https://schema.org/address). */
  address?: OneOrMany<string | AnyThing>;
  /** [addressCountry](https://schema.org/addressCountry). */
  addressCountry?: OneOrMany<string | AnyThing>;
  /** [box](https://schema.org/box). */
  box?: OneOrMany<string>;
  /** [circle](https://schema.org/circle). */
  circle?: OneOrMany<string>;
  /** [elevation](https://schema.org/elevation). */
  elevation?: OneOrMany<number | string>;
  /** [line](https://schema.org/line). */
  line?: OneOrMany<string>;
  /** [polygon](https://schema.org/polygon). */
  polygon?: OneOrMany<string>;
  /** [postalCode](https://schema.org/postalCode). */
  postalCode?: OneOrMany<string>;
}
/** The fields of a geo shape. */
export const geoShapeFields = (): Fields => ({
  ...thingFields(),
  address: some(text, thingOf('PostalAddress')),
  addressCountry: some(text, thingOf('Country')),
  box: some(text),
  circle: some(text),
  elevation: some(number, text),
  line: some(text),
  polygon: some(text),
  postalCode: some(text),
});

/** The fields of an instantaneous event. */
export interface InstantaneousEventFields extends ThingFields {
  /** [data](https://schema.org/data). */
  data?: OneOrMany<AnyThing>;
  /** [source](https://schema.org/source). */
  source?: OneOrMany<AnyThing>;
  /** [timestamp](https://schema.org/timestamp). */
  timestamp?: OneOrMany<string>;
}
/** The fields of an instantaneous event. */
export const instantaneousEventFields = (): Fields => ({
  ...thingFields(),
  data: some(thingOf('Thing')),
  source: some(thingOf('Thing')),
  timestamp: some(dateTime),
});

/** The fields of an interaction counter. */
export interface InteractionCounterFields extends ThingFields {
  /** [endTime](https://schema.org/endTime). */
  endTime?: OneOrMany<string>;
  /** [interactionService](https://schema.org/interactionService). */
  interactionService?: OneOrMany<AnyThing>;
  /** [interactionType](https://schema.org/interactionType). */
  interactionType?: OneOrMany<AnyThing>;
  /** [location](https://schema.org/location). */
  location?: OneOrMany<string | PostalAddress | AnyThing>;
  /** [startTime](https://schema.org/startTime). */
  startTime?: OneOrMany<string>;
  /** [userInteractionCount](https://schema.org/userInteractionCount). */
  userInteractionCount?: OneOrMany<number>;
}
/** The fields of an interaction counter. */
export const interactionCounterFields = (): Fields => ({
  ...thingFields(),
  endTime: some(dateTime, time),
  interactionService: some(thingOf('SoftwareApplication', 'WebSite')),
  interactionType: some(thingOf('Action')),
  location: some(text, PostalAddress, thingOf('Place', 'VirtualLocation')),
  startTime: some(dateTime, time),
  userInteractionCount: some(number),
});

/** The fields of a location feature specification. */
export interface LocationFeatureSpecificationFields extends PropertyValueFields {
  /** [hoursAvailable](https://schema.org/hoursAvailable). */
  hoursAvailable?: OneOrMany<AnyThing>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
}
/** The fields of a location feature specification. */
export const locationFeatureSpecificationFields = (): Fields => ({
  ...propertyValueFields(),
  hoursAvailable: some(thingOf('OpeningHoursSpecification')),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
});

/** The fields of a monetary amount. */
export interface MonetaryAmountFields extends ThingFields {
  /** [currency](https://schema.org/currency). */
  currency?: OneOrMany<string>;
  /** [maxValue](https://schema.org/maxValue). */
  maxValue?: OneOrMany<number>;
  /** [minValue](https://schema.org/minValue). */
  minValue?: OneOrMany<number>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
  /** [value](https://schema.org/value). */
  value?: OneOrMany<boolean | number | string | AnyThing>;
}
/** The fields of a monetary amount. */
export const monetaryAmountFields = (): Fields => ({
  ...thingFields(),
  currency: some(text),
  maxValue: some(number),
  minValue: some(number),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
  value: some(yesOrNo, number, text, thingOf('QualitativeValue', 'StructuredValue')),
});

/** The fields of a monetary amount distribution. */
export interface MonetaryAmountDistributionFields extends QuantitativeValueDistributionFields {
  /** [currency](https://schema.org/currency). */
  currency?: OneOrMany<string>;
}
/** The fields of a monetary amount distribution. */
export const monetaryAmountDistributionFields = (): Fields => ({
  ...quantitativeValueDistributionFields(),
  currency: some(text),
});

/** The fields of a nutrition information. */
export interface NutritionInformationFields extends ThingFields {
  /** [calories](https://schema.org/calories). */
  calories?: OneOrMany<string>;
  /** [carbohydrateContent](https://schema.org/carbohydrateContent). */
  carbohydrateContent?: OneOrMany<string>;
  /** [cholesterolContent](https://schema.org/cholesterolContent). */
  cholesterolContent?: OneOrMany<string>;
  /** [fatContent](https://schema.org/fatContent). */
  fatContent?: OneOrMany<string>;
  /** [fiberContent](https://schema.org/fiberContent). */
  fiberContent?: OneOrMany<string>;
  /** [proteinContent](https://schema.org/proteinContent). */
  proteinContent?: OneOrMany<string>;
  /** [saturatedFatContent](https://schema.org/saturatedFatContent). */
  saturatedFatContent?: OneOrMany<string>;
  /** [servingSize](https://schema.org/servingSize). */
  servingSize?: OneOrMany<string>;
  /** [sodiumContent](https://schema.org/sodiumContent). */
  sodiumContent?: OneOrMany<string>;
  /** [sugarContent](https://schema.org/sugarContent). */
  sugarContent?: OneOrMany<string>;
  /** [transFatContent](https://schema.org/transFatContent). */
  transFatContent?: OneOrMany<string>;
  /** [unsaturatedFatContent](https://schema.org/unsaturatedFatContent). */
  unsaturatedFatContent?: OneOrMany<string>;
}
/** The fields of a nutrition information. */
export const nutritionInformationFields = (): Fields => ({
  ...thingFields(),
  calories: some(text),
  carbohydrateContent: some(text),
  cholesterolContent: some(text),
  fatContent: some(text),
  fiberContent: some(text),
  proteinContent: some(text),
  saturatedFatContent: some(text),
  servingSize: some(text),
  sodiumContent: some(text),
  sugarContent: some(text),
  transFatContent: some(text),
  unsaturatedFatContent: some(text),
});

/** The fields of an observation. */
export interface ObservationFields extends ThingFields, QuantitativeValueFields {
  /** [marginOfError](https://schema.org/marginOfError). */
  marginOfError?: OneOrMany<AnyThing>;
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
  /** [observationAbout](https://schema.org/observationAbout). */
  observationAbout?: OneOrMany<AnyThing>;
  /** [observationDate](https://schema.org/observationDate). */
  observationDate?: OneOrMany<string>;
  /** [observationPeriod](https://schema.org/observationPeriod). */
  observationPeriod?: OneOrMany<string>;
  /** [variableMeasured](https://schema.org/variableMeasured). */
  variableMeasured?: OneOrMany<string | AnyThing>;
}
/** The fields of an observation. */
export const observationFields = (): Fields => ({
  ...thingFields(),
  ...quantitativeValueFields(),
  marginOfError: some(thingOf('QuantitativeValue')),
  measuredProperty: some(thingOf('Property')),
  measurementDenominator: some(thingOf('StatisticalVariable')),
  measurementMethod: some(text, thingOf('DefinedTerm')),
  measurementQualifier: some(thingOf('Enumeration')),
  measurementTechnique: some(text, thingOf('DefinedTerm')),
  observationAbout: some(thingOf('Place', 'Thing')),
  observationDate: some(date, dateTime),
  observationPeriod: some(text),
  variableMeasured: some(text, thingOf('Property', 'PropertyValue', 'StatisticalVariable')),
});

/** The fields of an offer shipping details. */
export interface OfferShippingDetailsFields extends ThingFields {
  /** [deliveryTime](https://schema.org/deliveryTime). */
  deliveryTime?: OneOrMany<ShippingDeliveryTime>;
  /** [depth](https://schema.org/depth). */
  depth?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [doesNotShip](https://schema.org/doesNotShip). */
  doesNotShip?: OneOrMany<boolean>;
  /** [hasShippingService](https://schema.org/hasShippingService). */
  hasShippingService?: OneOrMany<ShippingService>;
  /** [height](https://schema.org/height). */
  height?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [provider](https://schema.org/provider). */
  provider?: OneOrMany<AnyThing>;
  /** [shippingDestination](https://schema.org/shippingDestination). */
  shippingDestination?: OneOrMany<DefinedRegion>;
  /** [shippingLabel](https://schema.org/shippingLabel). */
  shippingLabel?: OneOrMany<string>;
  /** [shippingOrigin](https://schema.org/shippingOrigin). */
  shippingOrigin?: OneOrMany<DefinedRegion>;
  /** [shippingRate](https://schema.org/shippingRate). */
  shippingRate?: OneOrMany<MonetaryAmount | ShippingRateSettings>;
  /** [shippingSettingsLink](https://schema.org/shippingSettingsLink). */
  shippingSettingsLink?: OneOrMany<string>;
  /** [transitTimeLabel](https://schema.org/transitTimeLabel). */
  transitTimeLabel?: OneOrMany<string>;
  /** [validForMemberTier](https://schema.org/validForMemberTier). */
  validForMemberTier?: OneOrMany<AnyThing>;
  /** [weight](https://schema.org/weight). */
  weight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [width](https://schema.org/width). */
  width?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of an offer shipping details. */
export const offerShippingDetailsFields = (): Fields => ({
  ...thingFields(),
  deliveryTime: some(ShippingDeliveryTime),
  depth: some(text, Observation, QuantitativeValue),
  doesNotShip: some(yesOrNo),
  hasShippingService: some(ShippingService),
  height: some(text, Observation, QuantitativeValue),
  provider: some(thingOf('Organization', 'Person')),
  shippingDestination: some(DefinedRegion),
  shippingLabel: some(text),
  shippingOrigin: some(DefinedRegion),
  shippingRate: some(MonetaryAmount, ShippingRateSettings),
  shippingSettingsLink: some(text),
  transitTimeLabel: some(text),
  validForMemberTier: some(thingOf('MemberProgramTier')),
  weight: some(text, Observation, QuantitativeValue),
  width: some(text, Observation, QuantitativeValue),
});

/** The fields of an opening hours specification. */
export interface OpeningHoursSpecificationFields extends ThingFields {
  /** [closes](https://schema.org/closes). */
  closes?: OneOrMany<string>;
  /** [dayOfWeek](https://schema.org/dayOfWeek). */
  dayOfWeek?: OneOrMany<DayOfWeek>;
  /** [opens](https://schema.org/opens). */
  opens?: OneOrMany<string>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
}
/** The fields of an opening hours specification. */
export const openingHoursSpecificationFields = (): Fields => ({
  ...thingFields(),
  closes: some(time),
  dayOfWeek: some(DayOfWeek),
  opens: some(time),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
});

/** The fields of an order item. */
export interface OrderItemFields extends ThingFields {
  /** [orderDelivery](https://schema.org/orderDelivery). */
  orderDelivery?: OneOrMany<AnyThing>;
  /** [orderItemNumber](https://schema.org/orderItemNumber). */
  orderItemNumber?: OneOrMany<string>;
  /** [orderItemStatus](https://schema.org/orderItemStatus). */
  orderItemStatus?: OneOrMany<OrderStatus>;
  /** [orderQuantity](https://schema.org/orderQuantity). */
  orderQuantity?: OneOrMany<number | AnyThing>;
  /** [orderedItem](https://schema.org/orderedItem). */
  orderedItem?: OneOrMany<AnyThing>;
}
/** The fields of an order item. */
export const orderItemFields = (): Fields => ({
  ...thingFields(),
  orderDelivery: some(thingOf('ParcelDelivery')),
  orderItemNumber: some(text),
  orderItemStatus: some(OrderStatus),
  orderQuantity: some(number, thingOf('QuantitativeValue')),
  orderedItem: some(thingOf('OrderItem', 'Product', 'Service')),
});

/** The fields of an ownership info. */
export interface OwnershipInfoFields extends ThingFields {
  /** [acquiredFrom](https://schema.org/acquiredFrom). */
  acquiredFrom?: OneOrMany<AnyThing>;
  /** [ownedFrom](https://schema.org/ownedFrom). */
  ownedFrom?: OneOrMany<string>;
  /** [ownedThrough](https://schema.org/ownedThrough). */
  ownedThrough?: OneOrMany<string>;
  /** [typeOfGood](https://schema.org/typeOfGood). */
  typeOfGood?: OneOrMany<AnyThing>;
}
/** The fields of an ownership info. */
export const ownershipInfoFields = (): Fields => ({
  ...thingFields(),
  acquiredFrom: some(thingOf('Organization', 'Person')),
  ownedFrom: some(dateTime),
  ownedThrough: some(dateTime),
  typeOfGood: some(thingOf('Product', 'Service')),
});

/** The fields of a payment charge specification. */
export interface PaymentChargeSpecificationFields extends PriceSpecificationFields {
  /** [appliesToDeliveryMethod](https://schema.org/appliesToDeliveryMethod). */
  appliesToDeliveryMethod?: OneOrMany<DeliveryMethod>;
  /** [appliesToPaymentMethod](https://schema.org/appliesToPaymentMethod). */
  appliesToPaymentMethod?: OneOrMany<AnyThing>;
}
/** The fields of a payment charge specification. */
export const paymentChargeSpecificationFields = (): Fields => ({
  ...priceSpecificationFields(),
  appliesToDeliveryMethod: some(DeliveryMethod),
  appliesToPaymentMethod: some(thingOf('PaymentMethod')),
});

/** The fields of a place. */
export interface PlaceFields extends ThingFields {
  /** [additionalProperty](https://schema.org/additionalProperty). */
  additionalProperty?: OneOrMany<LocationFeatureSpecification | PropertyValue>;
  /** [address](https://schema.org/address). */
  address?: OneOrMany<string | PostalAddress>;
  /** [aggregateRating](https://schema.org/aggregateRating). */
  aggregateRating?: OneOrMany<AggregateRating | EmployerAggregateRating>;
  /** [amenityFeature](https://schema.org/amenityFeature). */
  amenityFeature?: OneOrMany<LocationFeatureSpecification>;
  /** [branchCode](https://schema.org/branchCode). */
  branchCode?: OneOrMany<string>;
  /** [containedInPlace](https://schema.org/containedInPlace). */
  containedInPlace?: OneOrMany<AnyThing>;
  /** [containsPlace](https://schema.org/containsPlace). */
  containsPlace?: OneOrMany<AnyThing>;
  /** [event](https://schema.org/event). */
  event?: OneOrMany<AnyThing>;
  /** [faxNumber](https://schema.org/faxNumber). */
  faxNumber?: OneOrMany<string>;
  /** [geo](https://schema.org/geo). */
  geo?: OneOrMany<GeoCircle | GeoCoordinates | GeoShape>;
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
  /** [globalLocationNumber](https://schema.org/globalLocationNumber). */
  globalLocationNumber?: OneOrMany<string>;
  /** [hasCertification](https://schema.org/hasCertification). */
  hasCertification?: OneOrMany<AnyThing>;
  /** [hasDriveThroughService](https://schema.org/hasDriveThroughService). */
  hasDriveThroughService?: OneOrMany<boolean>;
  /** [hasGS1DigitalLink](https://schema.org/hasGS1DigitalLink). */
  hasGS1DigitalLink?: OneOrMany<string>;
  /** [hasMap](https://schema.org/hasMap). */
  hasMap?: OneOrMany<string | AnyThing>;
  /** [isAccessibleForFree](https://schema.org/isAccessibleForFree). */
  isAccessibleForFree?: OneOrMany<boolean>;
  /** [isicV4](https://schema.org/isicV4). */
  isicV4?: OneOrMany<string>;
  /** [keywords](https://schema.org/keywords). */
  keywords?: OneOrMany<string | AnyThing>;
  /** [latitude](https://schema.org/latitude). */
  latitude?: OneOrMany<number | string>;
  /** [logo](https://schema.org/logo). */
  logo?: OneOrMany<string | AnyThing>;
  /** [longitude](https://schema.org/longitude). */
  longitude?: OneOrMany<number | string>;
  /** [maximumAttendeeCapacity](https://schema.org/maximumAttendeeCapacity). */
  maximumAttendeeCapacity?: OneOrMany<number>;
  /** [openingHoursSpecification](https://schema.org/openingHoursSpecification). */
  openingHoursSpecification?: OneOrMany<OpeningHoursSpecification>;
  /** [photo](https://schema.org/photo). */
  photo?: OneOrMany<AnyThing>;
  /** [publicAccess](https://schema.org/publicAccess). */
  publicAccess?: OneOrMany<boolean>;
  /** [review](https://schema.org/review). */
  review?: OneOrMany<AnyThing>;
  /** [slogan](https://schema.org/slogan). */
  slogan?: OneOrMany<string>;
  /** [smokingAllowed](https://schema.org/smokingAllowed). */
  smokingAllowed?: OneOrMany<boolean>;
  /** [specialOpeningHoursSpecification](https://schema.org/specialOpeningHoursSpecification). */
  specialOpeningHoursSpecification?: OneOrMany<OpeningHoursSpecification>;
  /** [telephone](https://schema.org/telephone). */
  telephone?: OneOrMany<string>;
  /** [tourBookingPage](https://schema.org/tourBookingPage). */
  tourBookingPage?: OneOrMany<string>;
}
/** The fields of a place. */
export const placeFields = (): Fields => ({
  ...thingFields(),
  additionalProperty: some(LocationFeatureSpecification, PropertyValue),
  address: some(text, PostalAddress),
  aggregateRating: some(AggregateRating, EmployerAggregateRating),
  amenityFeature: some(LocationFeatureSpecification),
  branchCode: some(text),
  containedInPlace: some(thingOf('Place')),
  containsPlace: some(thingOf('Place')),
  event: some(thingOf('Event')),
  faxNumber: some(text),
  geo: some(GeoCircle, GeoCoordinates, GeoShape),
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
  globalLocationNumber: some(text),
  hasCertification: some(thingOf('Certification')),
  hasDriveThroughService: some(yesOrNo),
  hasGS1DigitalLink: some(text),
  hasMap: some(text, thingOf('Map')),
  isAccessibleForFree: some(yesOrNo),
  isicV4: some(text),
  keywords: some(text, thingOf('DefinedTerm')),
  latitude: some(number, text),
  logo: some(text, thingOf('ImageObject')),
  longitude: some(number, text),
  maximumAttendeeCapacity: some(number),
  openingHoursSpecification: some(OpeningHoursSpecification),
  photo: some(thingOf('ImageObject', 'Photograph')),
  publicAccess: some(yesOrNo),
  review: some(thingOf('Review')),
  slogan: some(text),
  smokingAllowed: some(yesOrNo),
  specialOpeningHoursSpecification: some(OpeningHoursSpecification),
  telephone: some(text),
  tourBookingPage: some(text),
});

/** The fields of a postal address. */
export interface PostalAddressFields extends ContactPointFields {
  /** [addressCountry](https://schema.org/addressCountry). */
  addressCountry?: OneOrMany<string | AnyThing>;
  /** [addressLocality](https://schema.org/addressLocality). */
  addressLocality?: OneOrMany<string>;
  /** [addressRegion](https://schema.org/addressRegion). */
  addressRegion?: OneOrMany<string | AnyThing>;
  /** [extendedAddress](https://schema.org/extendedAddress). */
  extendedAddress?: OneOrMany<string>;
  /** [postOfficeBoxNumber](https://schema.org/postOfficeBoxNumber). */
  postOfficeBoxNumber?: OneOrMany<string>;
  /** [postalCode](https://schema.org/postalCode). */
  postalCode?: OneOrMany<string>;
  /** [streetAddress](https://schema.org/streetAddress). */
  streetAddress?: OneOrMany<string>;
}
/** The fields of a postal address. */
export const postalAddressFields = (): Fields => ({
  ...contactPointFields(),
  addressCountry: some(text, thingOf('Country')),
  addressLocality: some(text),
  addressRegion: some(text, thingOf('AdministrativeArea')),
  extendedAddress: some(text),
  postOfficeBoxNumber: some(text),
  postalCode: some(text),
  streetAddress: some(text),
});

/** The fields of a postal code range specification. */
export interface PostalCodeRangeSpecificationFields extends ThingFields {
  /** [postalCodeBegin](https://schema.org/postalCodeBegin). */
  postalCodeBegin?: OneOrMany<string>;
  /** [postalCodeEnd](https://schema.org/postalCodeEnd). */
  postalCodeEnd?: OneOrMany<string>;
}
/** The fields of a postal code range specification. */
export const postalCodeRangeSpecificationFields = (): Fields => ({
  ...thingFields(),
  postalCodeBegin: some(text),
  postalCodeEnd: some(text),
});

/** The fields of a price specification. */
export interface PriceSpecificationFields extends ThingFields {
  /** [eligibleQuantity](https://schema.org/eligibleQuantity). */
  eligibleQuantity?: OneOrMany<AnyThing>;
  /** [eligibleTransactionVolume](https://schema.org/eligibleTransactionVolume). */
  eligibleTransactionVolume?: OneOrMany<AnyThing>;
  /** [maxPrice](https://schema.org/maxPrice). */
  maxPrice?: OneOrMany<number>;
  /** [membershipPointsEarned](https://schema.org/membershipPointsEarned). */
  membershipPointsEarned?: OneOrMany<number | AnyThing>;
  /** [minPrice](https://schema.org/minPrice). */
  minPrice?: OneOrMany<number>;
  /** [price](https://schema.org/price). */
  price?: OneOrMany<number | string>;
  /** [priceCurrency](https://schema.org/priceCurrency). */
  priceCurrency?: OneOrMany<string>;
  /** [validForMemberTier](https://schema.org/validForMemberTier). */
  validForMemberTier?: OneOrMany<AnyThing>;
  /** [validFrom](https://schema.org/validFrom). */
  validFrom?: OneOrMany<string>;
  /** [validThrough](https://schema.org/validThrough). */
  validThrough?: OneOrMany<string>;
  /** [valueAddedTaxIncluded](https://schema.org/valueAddedTaxIncluded). */
  valueAddedTaxIncluded?: OneOrMany<boolean>;
}
/** The fields of a price specification. */
export const priceSpecificationFields = (): Fields => ({
  ...thingFields(),
  eligibleQuantity: some(thingOf('QuantitativeValue')),
  eligibleTransactionVolume: some(thingOf('PriceSpecification')),
  maxPrice: some(number),
  membershipPointsEarned: some(number, thingOf('QuantitativeValue')),
  minPrice: some(number),
  price: some(number, text),
  priceCurrency: some(text),
  validForMemberTier: some(thingOf('MemberProgramTier')),
  validFrom: some(date, dateTime),
  validThrough: some(date, dateTime),
  valueAddedTaxIncluded: some(yesOrNo),
});

/** The fields of a property value. */
export interface PropertyValueFields extends ThingFields {
  /** [maxValue](https://schema.org/maxValue). */
  maxValue?: OneOrMany<number>;
  /** [measurementMethod](https://schema.org/measurementMethod). */
  measurementMethod?: OneOrMany<string | AnyThing>;
  /** [measurementTechnique](https://schema.org/measurementTechnique). */
  measurementTechnique?: OneOrMany<string | AnyThing>;
  /** [minValue](https://schema.org/minValue). */
  minValue?: OneOrMany<number>;
  /** [propertyID](https://schema.org/propertyID). */
  propertyID?: OneOrMany<string>;
  /** [unitCode](https://schema.org/unitCode). */
  unitCode?: OneOrMany<string>;
  /** [unitText](https://schema.org/unitText). */
  unitText?: OneOrMany<string>;
  /** [value](https://schema.org/value). */
  value?: OneOrMany<boolean | number | string | AnyThing>;
  /** [valueGroup](https://schema.org/valueGroup). */
  valueGroup?: OneOrMany<string>;
  /** [valueReference](https://schema.org/valueReference). */
  valueReference?: OneOrMany<string | AnyThing>;
}
/** The fields of a property value. */
export const propertyValueFields = (): Fields => ({
  ...thingFields(),
  maxValue: some(number),
  measurementMethod: some(text, thingOf('DefinedTerm')),
  measurementTechnique: some(text, thingOf('DefinedTerm')),
  minValue: some(number),
  propertyID: some(text),
  unitCode: some(text),
  unitText: some(text),
  value: some(yesOrNo, number, text, thingOf('QualitativeValue', 'StructuredValue')),
  valueGroup: some(text),
  valueReference: some(
    text,
    thingOf(
      'DefinedTerm',
      'Enumeration',
      'MeasurementTypeEnumeration',
      'PropertyValue',
      'QualitativeValue',
      'QuantitativeValue',
      'StructuredValue'
    )
  ),
});

/** The fields of a quantitative value. */
export interface QuantitativeValueFields extends ThingFields {
  /** [additionalProperty](https://schema.org/additionalProperty). */
  additionalProperty?: OneOrMany<AnyThing>;
  /** [maxValue](https://schema.org/maxValue). */
  maxValue?: OneOrMany<number>;
  /** [minValue](https://schema.org/minValue). */
  minValue?: OneOrMany<number>;
  /** [unitCode](https://schema.org/unitCode). */
  unitCode?: OneOrMany<string>;
  /** [unitText](https://schema.org/unitText). */
  unitText?: OneOrMany<string>;
  /** [value](https://schema.org/value). */
  value?: OneOrMany<boolean | number | string | AnyThing>;
  /** [valueReference](https://schema.org/valueReference). */
  valueReference?: OneOrMany<string | AnyThing>;
}
/** The fields of a quantitative value. */
export const quantitativeValueFields = (): Fields => ({
  ...thingFields(),
  additionalProperty: some(thingOf('PropertyValue')),
  maxValue: some(number),
  minValue: some(number),
  unitCode: some(text),
  unitText: some(text),
  value: some(yesOrNo, number, text, thingOf('QualitativeValue', 'StructuredValue')),
  valueReference: some(
    text,
    thingOf(
      'DefinedTerm',
      'Enumeration',
      'MeasurementTypeEnumeration',
      'PropertyValue',
      'QualitativeValue',
      'QuantitativeValue',
      'StructuredValue'
    )
  ),
});

/** The fields of a quantitative value distribution. */
export interface QuantitativeValueDistributionFields extends ThingFields {
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [median](https://schema.org/median). */
  median?: OneOrMany<number>;
  /** [percentile10](https://schema.org/percentile10). */
  percentile10?: OneOrMany<number>;
  /** [percentile25](https://schema.org/percentile25). */
  percentile25?: OneOrMany<number>;
  /** [percentile75](https://schema.org/percentile75). */
  percentile75?: OneOrMany<number>;
  /** [percentile90](https://schema.org/percentile90). */
  percentile90?: OneOrMany<number>;
}
/** The fields of a quantitative value distribution. */
export const quantitativeValueDistributionFields = (): Fields => ({
  ...thingFields(),
  duration: some(duration, Observation, QuantitativeValue),
  median: some(number),
  percentile10: some(number),
  percentile25: some(number),
  percentile75: some(number),
  percentile90: some(number),
});

/** The fields of a rating. */
export interface RatingFields extends ThingFields {
  /** [author](https://schema.org/author). */
  author?: OneOrMany<AnyThing>;
  /** [bestRating](https://schema.org/bestRating). */
  bestRating?: OneOrMany<number | string>;
  /** [ratingExplanation](https://schema.org/ratingExplanation). */
  ratingExplanation?: OneOrMany<string>;
  /** [ratingValue](https://schema.org/ratingValue). */
  ratingValue?: OneOrMany<number | string>;
  /** [reviewAspect](https://schema.org/reviewAspect). */
  reviewAspect?: OneOrMany<string | AnyThing>;
  /** [worstRating](https://schema.org/worstRating). */
  worstRating?: OneOrMany<number | string>;
}
/** The fields of a rating. */
export const ratingFields = (): Fields => ({
  ...thingFields(),
  author: some(thingOf('Organization', 'Person')),
  bestRating: some(number, text),
  ratingExplanation: some(text),
  ratingValue: some(number, text),
  reviewAspect: some(text, thingOf('StructuredValue')),
  worstRating: some(number, text),
});

/** The fields of a repayment specification. */
export interface RepaymentSpecificationFields extends ThingFields {
  /** [downPayment](https://schema.org/downPayment). */
  downPayment?: OneOrMany<number | MonetaryAmount>;
  /** [earlyPrepaymentPenalty](https://schema.org/earlyPrepaymentPenalty). */
  earlyPrepaymentPenalty?: OneOrMany<MonetaryAmount>;
  /** [loanPaymentAmount](https://schema.org/loanPaymentAmount). */
  loanPaymentAmount?: OneOrMany<MonetaryAmount>;
  /** [loanPaymentFrequency](https://schema.org/loanPaymentFrequency). */
  loanPaymentFrequency?: OneOrMany<number>;
  /** [numberOfLoanPayments](https://schema.org/numberOfLoanPayments). */
  numberOfLoanPayments?: OneOrMany<number>;
}
/** The fields of a repayment specification. */
export const repaymentSpecificationFields = (): Fields => ({
  ...thingFields(),
  downPayment: some(number, MonetaryAmount),
  earlyPrepaymentPenalty: some(MonetaryAmount),
  loanPaymentAmount: some(MonetaryAmount),
  loanPaymentFrequency: some(number),
  numberOfLoanPayments: some(number),
});

/** The fields of a schedule. */
export interface ScheduleFields extends ThingFields {
  /** [byDay](https://schema.org/byDay). */
  byDay?: OneOrMany<string>;
  /** [byMonth](https://schema.org/byMonth). */
  byMonth?: OneOrMany<number>;
  /** [byMonthDay](https://schema.org/byMonthDay). */
  byMonthDay?: OneOrMany<number>;
  /** [byMonthWeek](https://schema.org/byMonthWeek). */
  byMonthWeek?: OneOrMany<number>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [endDate](https://schema.org/endDate). */
  endDate?: OneOrMany<string>;
  /** [endTime](https://schema.org/endTime). */
  endTime?: OneOrMany<string>;
  /** [exceptDate](https://schema.org/exceptDate). */
  exceptDate?: OneOrMany<string>;
  /** [repeatCount](https://schema.org/repeatCount). */
  repeatCount?: OneOrMany<number>;
  /** [repeatFrequency](https://schema.org/repeatFrequency). */
  repeatFrequency?: OneOrMany<string>;
  /** [scheduleTimezone](https://schema.org/scheduleTimezone). */
  scheduleTimezone?: OneOrMany<string>;
  /** [startDate](https://schema.org/startDate). */
  startDate?: OneOrMany<string>;
  /** [startTime](https://schema.org/startTime). */
  startTime?: OneOrMany<string>;
}
/** The fields of a schedule. */
export const scheduleFields = (): Fields => ({
  ...thingFields(),
  byDay: some(text),
  byMonth: some(number),
  byMonthDay: some(number),
  byMonthWeek: some(number),
  duration: some(duration, Observation, QuantitativeValue),
  endDate: some(date, dateTime),
  endTime: some(dateTime, time),
  exceptDate: some(date, dateTime),
  repeatCount: some(number),
  repeatFrequency: some(text),
  scheduleTimezone: some(text),
  startDate: some(date, dateTime),
  startTime: some(dateTime, time),
});

/** The fields of a service period. */
export interface ServicePeriodFields extends ThingFields {
  /** [businessDays](https://schema.org/businessDays). */
  businessDays?: OneOrMany<DayOfWeek | OpeningHoursSpecification>;
  /** [cutoffTime](https://schema.org/cutoffTime). */
  cutoffTime?: OneOrMany<string>;
  /** [duration](https://schema.org/duration). */
  duration?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a service period. */
export const servicePeriodFields = (): Fields => ({
  ...thingFields(),
  businessDays: some(DayOfWeek, OpeningHoursSpecification),
  cutoffTime: some(time),
  duration: some(duration, Observation, QuantitativeValue),
});

/** The fields of a shipping conditions. */
export interface ShippingConditionsFields extends ThingFields {
  /** [depth](https://schema.org/depth). */
  depth?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [doesNotShip](https://schema.org/doesNotShip). */
  doesNotShip?: OneOrMany<boolean>;
  /** [height](https://schema.org/height). */
  height?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [numItems](https://schema.org/numItems). */
  numItems?: OneOrMany<Observation | QuantitativeValue>;
  /** [orderValue](https://schema.org/orderValue). */
  orderValue?: OneOrMany<MonetaryAmount>;
  /** [seasonalOverride](https://schema.org/seasonalOverride). */
  seasonalOverride?: OneOrMany<OpeningHoursSpecification>;
  /** [shippingDestination](https://schema.org/shippingDestination). */
  shippingDestination?: OneOrMany<DefinedRegion>;
  /** [shippingOrigin](https://schema.org/shippingOrigin). */
  shippingOrigin?: OneOrMany<DefinedRegion>;
  /** [shippingRate](https://schema.org/shippingRate). */
  shippingRate?: OneOrMany<MonetaryAmount | ShippingRateSettings>;
  /** [transitTime](https://schema.org/transitTime). */
  transitTime?: OneOrMany<Observation | QuantitativeValue | ServicePeriod>;
  /** [weight](https://schema.org/weight). */
  weight?: OneOrMany<string | Observation | QuantitativeValue>;
  /** [width](https://schema.org/width). */
  width?: OneOrMany<string | Observation | QuantitativeValue>;
}
/** The fields of a shipping conditions. */
export const shippingConditionsFields = (): Fields => ({
  ...thingFields(),
  depth: some(text, Observation, QuantitativeValue),
  doesNotShip: some(yesOrNo),
  height: some(text, Observation, QuantitativeValue),
  numItems: some(Observation, QuantitativeValue),
  orderValue: some(MonetaryAmount),
  seasonalOverride: some(OpeningHoursSpecification),
  shippingDestination: some(DefinedRegion),
  shippingOrigin: some(DefinedRegion),
  shippingRate: some(MonetaryAmount, ShippingRateSettings),
  transitTime: some(Observation, QuantitativeValue, ServicePeriod),
  weight: some(text, Observation, QuantitativeValue),
  width: some(text, Observation, QuantitativeValue),
});

/** The fields of a shipping delivery time. */
export interface ShippingDeliveryTimeFields extends ThingFields {
  /** [businessDays](https://schema.org/businessDays). */
  businessDays?: OneOrMany<DayOfWeek | OpeningHoursSpecification>;
  /** [cutoffTime](https://schema.org/cutoffTime). */
  cutoffTime?: OneOrMany<string>;
  /** [handlingTime](https://schema.org/handlingTime). */
  handlingTime?: OneOrMany<Observation | QuantitativeValue | ServicePeriod>;
  /** [transitTime](https://schema.org/transitTime). */
  transitTime?: OneOrMany<Observation | QuantitativeValue | ServicePeriod>;
}
/** The fields of a shipping delivery time. */
export const shippingDeliveryTimeFields = (): Fields => ({
  ...thingFields(),
  businessDays: some(DayOfWeek, OpeningHoursSpecification),
  cutoffTime: some(time),
  handlingTime: some(Observation, QuantitativeValue, ServicePeriod),
  transitTime: some(Observation, QuantitativeValue, ServicePeriod),
});

/** The fields of a shipping rate settings. */
export interface ShippingRateSettingsFields extends ThingFields {
  /** [doesNotShip](https://schema.org/doesNotShip). */
  doesNotShip?: OneOrMany<boolean>;
  /** [freeShippingThreshold](https://schema.org/freeShippingThreshold). */
  freeShippingThreshold?: OneOrMany<MonetaryAmount | AnyThing>;
  /** [isUnlabelledFallback](https://schema.org/isUnlabelledFallback). */
  isUnlabelledFallback?: OneOrMany<boolean>;
  /** [minimumOrderValue](https://schema.org/minimumOrderValue). */
  minimumOrderValue?: OneOrMany<number | MonetaryAmount | AnyThing>;
  /** [orderPercentage](https://schema.org/orderPercentage). */
  orderPercentage?: OneOrMany<number>;
  /** [shippingDestination](https://schema.org/shippingDestination). */
  shippingDestination?: OneOrMany<DefinedRegion>;
  /** [shippingLabel](https://schema.org/shippingLabel). */
  shippingLabel?: OneOrMany<string>;
  /** [shippingRate](https://schema.org/shippingRate). */
  shippingRate?: OneOrMany<MonetaryAmount | AnyThing>;
  /** [weightPercentage](https://schema.org/weightPercentage). */
  weightPercentage?: OneOrMany<number>;
}
/** The fields of a shipping rate settings. */
export const shippingRateSettingsFields = (): Fields => ({
  ...thingFields(),
  doesNotShip: some(yesOrNo),
  freeShippingThreshold: some(MonetaryAmount, thingOf('DeliveryChargeSpecification')),
  isUnlabelledFallback: some(yesOrNo),
  minimumOrderValue: some(number, MonetaryAmount, thingOf('PriceSpecification')),
  orderPercentage: some(number),
  shippingDestination: some(DefinedRegion),
  shippingLabel: some(text),
  shippingRate: some(MonetaryAmount, thingOf('ShippingRateSettings')),
  weightPercentage: some(number),
});

/** The fields of a shipping service. */
export interface ShippingServiceFields extends ThingFields {
  /** [fulfillmentType](https://schema.org/fulfillmentType). */
  fulfillmentType?: OneOrMany<FulfillmentTypeEnumeration>;
  /** [handlingTime](https://schema.org/handlingTime). */
  handlingTime?: OneOrMany<Observation | QuantitativeValue | ServicePeriod>;
  /** [shippingConditions](https://schema.org/shippingConditions). */
  shippingConditions?: OneOrMany<ShippingConditions>;
  /** [validForMemberTier](https://schema.org/validForMemberTier). */
  validForMemberTier?: OneOrMany<AnyThing>;
}
/** The fields of a shipping service. */
export const shippingServiceFields = (): Fields => ({
  ...thingFields(),
  fulfillmentType: some(FulfillmentTypeEnumeration),
  handlingTime: some(Observation, QuantitativeValue, ServicePeriod),
  shippingConditions: some(ShippingConditions),
  validForMemberTier: some(thingOf('MemberProgramTier')),
});

/** The fields of everything. */
export interface ThingFields {
  /** [additionalType](https://schema.org/additionalType). */
  additionalType?: OneOrMany<string>;
  /** [alternateName](https://schema.org/alternateName). */
  alternateName?: OneOrMany<string>;
  /** [description](https://schema.org/description). */
  description?: OneOrMany<string | AnyThing>;
  /** [disambiguatingDescription](https://schema.org/disambiguatingDescription). */
  disambiguatingDescription?: OneOrMany<string>;
  /** [identifier](https://schema.org/identifier). */
  identifier?: OneOrMany<string | AnyThing>;
  /** [image](https://schema.org/image). */
  image?: OneOrMany<string | AnyThing>;
  /** [mainEntityOfPage](https://schema.org/mainEntityOfPage). */
  mainEntityOfPage?: OneOrMany<string | AnyThing>;
  /** [name](https://schema.org/name). */
  name?: OneOrMany<string>;
  /** [owner](https://schema.org/owner). */
  owner?: OneOrMany<AnyThing>;
  /** [potentialAction](https://schema.org/potentialAction). */
  potentialAction?: OneOrMany<AnyThing>;
  /** [sameAs](https://schema.org/sameAs). */
  sameAs?: OneOrMany<string>;
  /** [subjectOf](https://schema.org/subjectOf). */
  subjectOf?: OneOrMany<AnyThing>;
  /** [url](https://schema.org/url). */
  url?: OneOrMany<string>;
}
/** The fields of everything. */
export const thingFields = (): Fields => ({
  additionalType: some(text),
  alternateName: some(text),
  description: some(text, thingOf('TextObject')),
  disambiguatingDescription: some(text),
  identifier: some(text, thingOf('PropertyValue')),
  image: some(text, thingOf('ImageObject')),
  mainEntityOfPage: some(text, thingOf('CreativeWork')),
  name: some(text),
  owner: some(thingOf('Organization', 'Person')),
  potentialAction: some(thingOf('Action')),
  sameAs: some(text),
  subjectOf: some(thingOf('CreativeWork', 'Event')),
  url: some(text),
});

/** The fields of a type and quantity node. */
export interface TypeAndQuantityNodeFields extends ThingFields {
  /** [amountOfThisGood](https://schema.org/amountOfThisGood). */
  amountOfThisGood?: OneOrMany<number>;
  /** [businessFunction](https://schema.org/businessFunction). */
  businessFunction?: OneOrMany<AnyThing>;
  /** [typeOfGood](https://schema.org/typeOfGood). */
  typeOfGood?: OneOrMany<AnyThing>;
  /** [unitCode](https://schema.org/unitCode). */
  unitCode?: OneOrMany<string>;
  /** [unitText](https://schema.org/unitText). */
  unitText?: OneOrMany<string>;
}
/** The fields of a type and quantity node. */
export const typeAndQuantityNodeFields = (): Fields => ({
  ...thingFields(),
  amountOfThisGood: some(number),
  businessFunction: some(thingOf('BusinessFunction')),
  typeOfGood: some(thingOf('Product', 'Service')),
  unitCode: some(text),
  unitText: some(text),
});

/** The fields of a unit price specification. */
export interface UnitPriceSpecificationFields extends PriceSpecificationFields {
  /** [billingDuration](https://schema.org/billingDuration). */
  billingDuration?: OneOrMany<string | number | AnyThing>;
  /** [billingIncrement](https://schema.org/billingIncrement). */
  billingIncrement?: OneOrMany<number>;
  /** [billingStart](https://schema.org/billingStart). */
  billingStart?: OneOrMany<number>;
  /** [priceComponentType](https://schema.org/priceComponentType). */
  priceComponentType?: OneOrMany<PriceComponentTypeEnumeration>;
  /** [priceType](https://schema.org/priceType). */
  priceType?: OneOrMany<string>;
  /** [referenceQuantity](https://schema.org/referenceQuantity). */
  referenceQuantity?: OneOrMany<AnyThing>;
  /** [unitCode](https://schema.org/unitCode). */
  unitCode?: OneOrMany<string>;
  /** [unitText](https://schema.org/unitText). */
  unitText?: OneOrMany<string>;
}
/** The fields of a unit price specification. */
export const unitPriceSpecificationFields = (): Fields => ({
  ...priceSpecificationFields(),
  billingDuration: some(duration, number, thingOf('QuantitativeValue')),
  billingIncrement: some(number),
  billingStart: some(number),
  priceComponentType: some(PriceComponentTypeEnumeration),
  priceType: some(text),
  referenceQuantity: some(thingOf('QuantitativeValue')),
  unitCode: some(text),
  unitText: some(text),
});

/** The fields of a warranty promise. */
export interface WarrantyPromiseFields extends ThingFields {
  /** [durationOfWarranty](https://schema.org/durationOfWarranty). */
  durationOfWarranty?: OneOrMany<Observation | QuantitativeValue>;
  /** [warrantyScope](https://schema.org/warrantyScope). */
  warrantyScope?: OneOrMany<AnyThing>;
}
/** The fields of a warranty promise. */
export const warrantyPromiseFields = (): Fields => ({
  ...thingFields(),
  durationOfWarranty: some(Observation, QuantitativeValue),
  warrantyScope: some(thingOf('WarrantyScope')),
});

/** A location feature specification, as [schema.org](https://schema.org/LocationFeatureSpecification) has it. */
export type LocationFeatureSpecification = Typed<'LocationFeatureSpecification'> &
  LocationFeatureSpecificationFields;
/** A location feature specification, as [schema.org](https://schema.org/LocationFeatureSpecification) has it. */
export const LocationFeatureSpecification: EntitySchema<LocationFeatureSpecification> = entity(
  'LocationFeatureSpecification',
  locationFeatureSpecificationFields
);

/** A property value, as [schema.org](https://schema.org/PropertyValue) has it. */
export type PropertyValue = Typed<'PropertyValue'> & PropertyValueFields;
/** A property value, as [schema.org](https://schema.org/PropertyValue) has it. */
export const PropertyValue: EntitySchema<PropertyValue> = entity('PropertyValue', propertyValueFields);

/** An aggregate rating, as [schema.org](https://schema.org/AggregateRating) has it. */
export type AggregateRating = Typed<'AggregateRating'> & AggregateRatingFields;
/** An aggregate rating, as [schema.org](https://schema.org/AggregateRating) has it. */
export const AggregateRating: EntitySchema<AggregateRating> = entity(
  'AggregateRating',
  aggregateRatingFields
);

/** A CDCPMD record, as [schema.org](https://schema.org/CDCPMDRecord) has it. */
export type CDCPMDRecord = Typed<'CDCPMDRecord'> & CDCPMDRecordFields;
/** A CDCPMD record, as [schema.org](https://schema.org/CDCPMDRecord) has it. */
export const CDCPMDRecord: EntitySchema<CDCPMDRecord> = entity('CDCPMDRecord', cDCPMDRecordFields);

/** A compound price specification, as [schema.org](https://schema.org/CompoundPriceSpecification) has it. */
export type CompoundPriceSpecification = Typed<'CompoundPriceSpecification'> &
  CompoundPriceSpecificationFields;
/** A compound price specification, as [schema.org](https://schema.org/CompoundPriceSpecification) has it. */
export const CompoundPriceSpecification: EntitySchema<CompoundPriceSpecification> = entity(
  'CompoundPriceSpecification',
  compoundPriceSpecificationFields
);

/** A geo circle, as [schema.org](https://schema.org/GeoCircle) has it. */
export type GeoCircle = Typed<'GeoCircle'> & GeoCircleFields;
/** A geo circle, as [schema.org](https://schema.org/GeoCircle) has it. */
export const GeoCircle: EntitySchema<GeoCircle> = entity('GeoCircle', geoCircleFields);

/** A geo shape, as [schema.org](https://schema.org/GeoShape) has it. */
export type GeoShape = Typed<'GeoShape'> & GeoShapeFields;
/** A geo shape, as [schema.org](https://schema.org/GeoShape) has it. */
export const GeoShape: EntitySchema<GeoShape> = entity('GeoShape', geoShapeFields);

/** An opening hours specification, as [schema.org](https://schema.org/OpeningHoursSpecification) has it. */
export type OpeningHoursSpecification = Typed<'OpeningHoursSpecification'> & OpeningHoursSpecificationFields;
/** An opening hours specification, as [schema.org](https://schema.org/OpeningHoursSpecification) has it. */
export const OpeningHoursSpecification: EntitySchema<OpeningHoursSpecification> = entity(
  'OpeningHoursSpecification',
  openingHoursSpecificationFields
);

/** A contact point, as [schema.org](https://schema.org/ContactPoint) has it. */
export type ContactPoint = Typed<'ContactPoint'> & ContactPointFields;
/** A contact point, as [schema.org](https://schema.org/ContactPoint) has it. */
export const ContactPoint: EntitySchema<ContactPoint> = entity('ContactPoint', contactPointFields);

/** A postal code range specification, as [schema.org](https://schema.org/PostalCodeRangeSpecification) has it. */
export type PostalCodeRangeSpecification = Typed<'PostalCodeRangeSpecification'> &
  PostalCodeRangeSpecificationFields;
/** A postal code range specification, as [schema.org](https://schema.org/PostalCodeRangeSpecification) has it. */
export const PostalCodeRangeSpecification: EntitySchema<PostalCodeRangeSpecification> = entity(
  'PostalCodeRangeSpecification',
  postalCodeRangeSpecificationFields
);

/** A postal address, as [schema.org](https://schema.org/PostalAddress) has it. */
export type PostalAddress = Typed<'PostalAddress'> & PostalAddressFields;
/** A postal address, as [schema.org](https://schema.org/PostalAddress) has it. */
export const PostalAddress: EntitySchema<PostalAddress> = entity('PostalAddress', postalAddressFields);

/** An employer aggregate rating, as [schema.org](https://schema.org/EmployerAggregateRating) has it. */
export type EmployerAggregateRating = Typed<'EmployerAggregateRating'> & AggregateRatingFields;
/** An employer aggregate rating, as [schema.org](https://schema.org/EmployerAggregateRating) has it. */
export const EmployerAggregateRating: EntitySchema<EmployerAggregateRating> = entity(
  'EmployerAggregateRating',
  aggregateRatingFields
);

/** A geo coordinates, as [schema.org](https://schema.org/GeoCoordinates) has it. */
export type GeoCoordinates = Typed<'GeoCoordinates'> & GeoCoordinatesFields;
/** A geo coordinates, as [schema.org](https://schema.org/GeoCoordinates) has it. */
export const GeoCoordinates: EntitySchema<GeoCoordinates> = entity('GeoCoordinates', geoCoordinatesFields);

/** A defined region, as [schema.org](https://schema.org/DefinedRegion) has it. */
export type DefinedRegion = Typed<'DefinedRegion'> & DefinedRegionFields;
/** A defined region, as [schema.org](https://schema.org/DefinedRegion) has it. */
export const DefinedRegion: EntitySchema<DefinedRegion> = entity('DefinedRegion', definedRegionFields);

/** A delivery charge specification, as [schema.org](https://schema.org/DeliveryChargeSpecification) has it. */
export type DeliveryChargeSpecification = Typed<'DeliveryChargeSpecification'> &
  DeliveryChargeSpecificationFields;
/** A delivery charge specification, as [schema.org](https://schema.org/DeliveryChargeSpecification) has it. */
export const DeliveryChargeSpecification: EntitySchema<DeliveryChargeSpecification> = entity(
  'DeliveryChargeSpecification',
  deliveryChargeSpecificationFields
);

/** An endorsement rating, as [schema.org](https://schema.org/EndorsementRating) has it. */
export type EndorsementRating = Typed<'EndorsementRating'> & RatingFields;
/** An endorsement rating, as [schema.org](https://schema.org/EndorsementRating) has it. */
export const EndorsementRating: EntitySchema<EndorsementRating> = entity('EndorsementRating', ratingFields);

/** An observation, as [schema.org](https://schema.org/Observation) has it. */
export type Observation = Typed<'Observation'> & ObservationFields;
/** An observation, as [schema.org](https://schema.org/Observation) has it. */
export const Observation: EntitySchema<Observation> = entity('Observation', observationFields);

/** A quantitative value, as [schema.org](https://schema.org/QuantitativeValue) has it. */
export type QuantitativeValue = Typed<'QuantitativeValue'> & QuantitativeValueFields;
/** A quantitative value, as [schema.org](https://schema.org/QuantitativeValue) has it. */
export const QuantitativeValue: EntitySchema<QuantitativeValue> = entity(
  'QuantitativeValue',
  quantitativeValueFields
);

/** An engine specification, as [schema.org](https://schema.org/EngineSpecification) has it. */
export type EngineSpecification = Typed<'EngineSpecification'> & EngineSpecificationFields;
/** An engine specification, as [schema.org](https://schema.org/EngineSpecification) has it. */
export const EngineSpecification: EntitySchema<EngineSpecification> = entity(
  'EngineSpecification',
  engineSpecificationFields
);

/** An error, as [schema.org](https://schema.org/Error) has it. */
export type Error = Typed<'Error'> & ErrorFields;
/** An error, as [schema.org](https://schema.org/Error) has it. */
export const Error: EntitySchema<Error> = entity('Error', errorFields);

/** A unit price specification, as [schema.org](https://schema.org/UnitPriceSpecification) has it. */
export type UnitPriceSpecification = Typed<'UnitPriceSpecification'> & UnitPriceSpecificationFields;
/** A unit price specification, as [schema.org](https://schema.org/UnitPriceSpecification) has it. */
export const UnitPriceSpecification: EntitySchema<UnitPriceSpecification> = entity(
  'UnitPriceSpecification',
  unitPriceSpecificationFields
);

/** A monetary amount, as [schema.org](https://schema.org/MonetaryAmount) has it. */
export type MonetaryAmount = Typed<'MonetaryAmount'> & MonetaryAmountFields;
/** A monetary amount, as [schema.org](https://schema.org/MonetaryAmount) has it. */
export const MonetaryAmount: EntitySchema<MonetaryAmount> = entity('MonetaryAmount', monetaryAmountFields);

/** An exchange rate specification, as [schema.org](https://schema.org/ExchangeRateSpecification) has it. */
export type ExchangeRateSpecification = Typed<'ExchangeRateSpecification'> & ExchangeRateSpecificationFields;
/** An exchange rate specification, as [schema.org](https://schema.org/ExchangeRateSpecification) has it. */
export const ExchangeRateSpecification: EntitySchema<ExchangeRateSpecification> = entity(
  'ExchangeRateSpecification',
  exchangeRateSpecificationFields
);

/** An instantaneous event, as [schema.org](https://schema.org/InstantaneousEvent) has it. */
export type InstantaneousEvent = Typed<'InstantaneousEvent'> & InstantaneousEventFields;
/** An instantaneous event, as [schema.org](https://schema.org/InstantaneousEvent) has it. */
export const InstantaneousEvent: EntitySchema<InstantaneousEvent> = entity(
  'InstantaneousEvent',
  instantaneousEventFields
);

/** An interaction counter, as [schema.org](https://schema.org/InteractionCounter) has it. */
export type InteractionCounter = Typed<'InteractionCounter'> & InteractionCounterFields;
/** An interaction counter, as [schema.org](https://schema.org/InteractionCounter) has it. */
export const InteractionCounter: EntitySchema<InteractionCounter> = entity(
  'InteractionCounter',
  interactionCounterFields
);

/** A monetary amount distribution, as [schema.org](https://schema.org/MonetaryAmountDistribution) has it. */
export type MonetaryAmountDistribution = Typed<'MonetaryAmountDistribution'> &
  MonetaryAmountDistributionFields;
/** A monetary amount distribution, as [schema.org](https://schema.org/MonetaryAmountDistribution) has it. */
export const MonetaryAmountDistribution: EntitySchema<MonetaryAmountDistribution> = entity(
  'MonetaryAmountDistribution',
  monetaryAmountDistributionFields
);

/** A nutrition information, as [schema.org](https://schema.org/NutritionInformation) has it. */
export type NutritionInformation = Typed<'NutritionInformation'> & NutritionInformationFields;
/** A nutrition information, as [schema.org](https://schema.org/NutritionInformation) has it. */
export const NutritionInformation: EntitySchema<NutritionInformation> = entity(
  'NutritionInformation',
  nutritionInformationFields
);

/** A service period, as [schema.org](https://schema.org/ServicePeriod) has it. */
export type ServicePeriod = Typed<'ServicePeriod'> & ServicePeriodFields;
/** A service period, as [schema.org](https://schema.org/ServicePeriod) has it. */
export const ServicePeriod: EntitySchema<ServicePeriod> = entity('ServicePeriod', servicePeriodFields);

/** A shipping delivery time, as [schema.org](https://schema.org/ShippingDeliveryTime) has it. */
export type ShippingDeliveryTime = Typed<'ShippingDeliveryTime'> & ShippingDeliveryTimeFields;
/** A shipping delivery time, as [schema.org](https://schema.org/ShippingDeliveryTime) has it. */
export const ShippingDeliveryTime: EntitySchema<ShippingDeliveryTime> = entity(
  'ShippingDeliveryTime',
  shippingDeliveryTimeFields
);

/** A shipping rate settings, as [schema.org](https://schema.org/ShippingRateSettings) has it. */
export type ShippingRateSettings = Typed<'ShippingRateSettings'> & ShippingRateSettingsFields;
/** A shipping rate settings, as [schema.org](https://schema.org/ShippingRateSettings) has it. */
export const ShippingRateSettings: EntitySchema<ShippingRateSettings> = entity(
  'ShippingRateSettings',
  shippingRateSettingsFields
);

/** A shipping conditions, as [schema.org](https://schema.org/ShippingConditions) has it. */
export type ShippingConditions = Typed<'ShippingConditions'> & ShippingConditionsFields;
/** A shipping conditions, as [schema.org](https://schema.org/ShippingConditions) has it. */
export const ShippingConditions: EntitySchema<ShippingConditions> = entity(
  'ShippingConditions',
  shippingConditionsFields
);

/** A shipping service, as [schema.org](https://schema.org/ShippingService) has it. */
export type ShippingService = Typed<'ShippingService'> & ShippingServiceFields;
/** A shipping service, as [schema.org](https://schema.org/ShippingService) has it. */
export const ShippingService: EntitySchema<ShippingService> = entity(
  'ShippingService',
  shippingServiceFields
);

/** An offer shipping details, as [schema.org](https://schema.org/OfferShippingDetails) has it. */
export type OfferShippingDetails = Typed<'OfferShippingDetails'> & OfferShippingDetailsFields;
/** An offer shipping details, as [schema.org](https://schema.org/OfferShippingDetails) has it. */
export const OfferShippingDetails: EntitySchema<OfferShippingDetails> = entity(
  'OfferShippingDetails',
  offerShippingDetailsFields
);

/** An order item, as [schema.org](https://schema.org/OrderItem) has it. */
export type OrderItem = Typed<'OrderItem'> & OrderItemFields;
/** An order item, as [schema.org](https://schema.org/OrderItem) has it. */
export const OrderItem: EntitySchema<OrderItem> = entity('OrderItem', orderItemFields);

/** An ownership info, as [schema.org](https://schema.org/OwnershipInfo) has it. */
export type OwnershipInfo = Typed<'OwnershipInfo'> & OwnershipInfoFields;
/** An ownership info, as [schema.org](https://schema.org/OwnershipInfo) has it. */
export const OwnershipInfo: EntitySchema<OwnershipInfo> = entity('OwnershipInfo', ownershipInfoFields);

/** A payment charge specification, as [schema.org](https://schema.org/PaymentChargeSpecification) has it. */
export type PaymentChargeSpecification = Typed<'PaymentChargeSpecification'> &
  PaymentChargeSpecificationFields;
/** A payment charge specification, as [schema.org](https://schema.org/PaymentChargeSpecification) has it. */
export const PaymentChargeSpecification: EntitySchema<PaymentChargeSpecification> = entity(
  'PaymentChargeSpecification',
  paymentChargeSpecificationFields
);

/** A price specification, as [schema.org](https://schema.org/PriceSpecification) has it. */
export type PriceSpecification = Typed<'PriceSpecification'> & PriceSpecificationFields;
/** A price specification, as [schema.org](https://schema.org/PriceSpecification) has it. */
export const PriceSpecification: EntitySchema<PriceSpecification> = entity(
  'PriceSpecification',
  priceSpecificationFields
);

/** A quantitative value distribution, as [schema.org](https://schema.org/QuantitativeValueDistribution) has it. */
export type QuantitativeValueDistribution = Typed<'QuantitativeValueDistribution'> &
  QuantitativeValueDistributionFields;
/** A quantitative value distribution, as [schema.org](https://schema.org/QuantitativeValueDistribution) has it. */
export const QuantitativeValueDistribution: EntitySchema<QuantitativeValueDistribution> = entity(
  'QuantitativeValueDistribution',
  quantitativeValueDistributionFields
);

/** A rating, as [schema.org](https://schema.org/Rating) has it. */
export type Rating = Typed<'Rating'> & RatingFields;
/** A rating, as [schema.org](https://schema.org/Rating) has it. */
export const Rating: EntitySchema<Rating> = entity('Rating', ratingFields);

/** A repayment specification, as [schema.org](https://schema.org/RepaymentSpecification) has it. */
export type RepaymentSpecification = Typed<'RepaymentSpecification'> & RepaymentSpecificationFields;
/** A repayment specification, as [schema.org](https://schema.org/RepaymentSpecification) has it. */
export const RepaymentSpecification: EntitySchema<RepaymentSpecification> = entity(
  'RepaymentSpecification',
  repaymentSpecificationFields
);

/** A schedule, as [schema.org](https://schema.org/Schedule) has it. */
export type Schedule = Typed<'Schedule'> & ScheduleFields;
/** A schedule, as [schema.org](https://schema.org/Schedule) has it. */
export const Schedule: EntitySchema<Schedule> = entity('Schedule', scheduleFields);

/** A type and quantity node, as [schema.org](https://schema.org/TypeAndQuantityNode) has it. */
export type TypeAndQuantityNode = Typed<'TypeAndQuantityNode'> & TypeAndQuantityNodeFields;
/** A type and quantity node, as [schema.org](https://schema.org/TypeAndQuantityNode) has it. */
export const TypeAndQuantityNode: EntitySchema<TypeAndQuantityNode> = entity(
  'TypeAndQuantityNode',
  typeAndQuantityNodeFields
);

/** A warranty promise, as [schema.org](https://schema.org/WarrantyPromise) has it. */
export type WarrantyPromise = Typed<'WarrantyPromise'> & WarrantyPromiseFields;
/** A warranty promise, as [schema.org](https://schema.org/WarrantyPromise) has it. */
export const WarrantyPromise: EntitySchema<WarrantyPromise> = entity(
  'WarrantyPromise',
  warrantyPromiseFields
);
