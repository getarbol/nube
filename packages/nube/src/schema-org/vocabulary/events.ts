// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  broadcastEventFields,
  courseInstanceFields,
  deliveryEventFields,
  educationEventFields,
  eventFields,
  publicationEventFields,
  screeningEventFields,
  sportsEventFields,
} from './fields';
import type {
  BroadcastEventFields,
  CourseInstanceFields,
  DeliveryEventFields,
  EducationEventFields,
  EventFields,
  PublicationEventFields,
  ScreeningEventFields,
  SportsEventFields,
} from './fields';
import { thingFields } from './parts';
import type { ThingFields } from './parts';

/** A broadcast event, as [schema.org](https://schema.org/BroadcastEvent) has it. */
export type BroadcastEvent = Typed<'BroadcastEvent'> & BroadcastEventFields;
/** A broadcast event, as [schema.org](https://schema.org/BroadcastEvent) has it. */
export const BroadcastEvent: EntitySchema<BroadcastEvent> = entity('BroadcastEvent', broadcastEventFields);

/** A business event, as [schema.org](https://schema.org/BusinessEvent) has it. */
export type BusinessEvent = Typed<'BusinessEvent'> & EventFields;
/** A business event, as [schema.org](https://schema.org/BusinessEvent) has it. */
export const BusinessEvent: EntitySchema<BusinessEvent> = entity('BusinessEvent', eventFields);

/** A childrens event, as [schema.org](https://schema.org/ChildrensEvent) has it. */
export type ChildrensEvent = Typed<'ChildrensEvent'> & EventFields;
/** A childrens event, as [schema.org](https://schema.org/ChildrensEvent) has it. */
export const ChildrensEvent: EntitySchema<ChildrensEvent> = entity('ChildrensEvent', eventFields);

/** A comedy event, as [schema.org](https://schema.org/ComedyEvent) has it. */
export type ComedyEvent = Typed<'ComedyEvent'> & EventFields;
/** A comedy event, as [schema.org](https://schema.org/ComedyEvent) has it. */
export const ComedyEvent: EntitySchema<ComedyEvent> = entity('ComedyEvent', eventFields);

/** A conference event, as [schema.org](https://schema.org/ConferenceEvent) has it. */
export type ConferenceEvent = Typed<'ConferenceEvent'> & EventFields;
/** A conference event, as [schema.org](https://schema.org/ConferenceEvent) has it. */
export const ConferenceEvent: EntitySchema<ConferenceEvent> = entity('ConferenceEvent', eventFields);

/** A course instance, as [schema.org](https://schema.org/CourseInstance) has it. */
export type CourseInstance = Typed<'CourseInstance'> & CourseInstanceFields;
/** A course instance, as [schema.org](https://schema.org/CourseInstance) has it. */
export const CourseInstance: EntitySchema<CourseInstance> = entity('CourseInstance', courseInstanceFields);

/** A dance event, as [schema.org](https://schema.org/DanceEvent) has it. */
export type DanceEvent = Typed<'DanceEvent'> & EventFields;
/** A dance event, as [schema.org](https://schema.org/DanceEvent) has it. */
export const DanceEvent: EntitySchema<DanceEvent> = entity('DanceEvent', eventFields);

/** A delivery event, as [schema.org](https://schema.org/DeliveryEvent) has it. */
export type DeliveryEvent = Typed<'DeliveryEvent'> & DeliveryEventFields;
/** A delivery event, as [schema.org](https://schema.org/DeliveryEvent) has it. */
export const DeliveryEvent: EntitySchema<DeliveryEvent> = entity('DeliveryEvent', deliveryEventFields);

/** An education event, as [schema.org](https://schema.org/EducationEvent) has it. */
export type EducationEvent = Typed<'EducationEvent'> & EducationEventFields;
/** An education event, as [schema.org](https://schema.org/EducationEvent) has it. */
export const EducationEvent: EntitySchema<EducationEvent> = entity('EducationEvent', educationEventFields);

/** An event, as [schema.org](https://schema.org/Event) has it. */
export type Event = Typed<'Event'> & EventFields;
/** An event, as [schema.org](https://schema.org/Event) has it. */
export const Event: EntitySchema<Event> = entity('Event', eventFields);

/** An event series, as [schema.org](https://schema.org/EventSeries) has it. */
export type EventSeries = Typed<'EventSeries'> & EventFields & ThingFields;
/** An event series, as [schema.org](https://schema.org/EventSeries) has it. */
export const EventSeries: EntitySchema<EventSeries> = entity('EventSeries', () => ({
  ...eventFields(),
  ...thingFields(),
}));

/** An exhibition event, as [schema.org](https://schema.org/ExhibitionEvent) has it. */
export type ExhibitionEvent = Typed<'ExhibitionEvent'> & EventFields;
/** An exhibition event, as [schema.org](https://schema.org/ExhibitionEvent) has it. */
export const ExhibitionEvent: EntitySchema<ExhibitionEvent> = entity('ExhibitionEvent', eventFields);

/** A festival, as [schema.org](https://schema.org/Festival) has it. */
export type Festival = Typed<'Festival'> & EventFields;
/** A festival, as [schema.org](https://schema.org/Festival) has it. */
export const Festival: EntitySchema<Festival> = entity('Festival', eventFields);

/** A food event, as [schema.org](https://schema.org/FoodEvent) has it. */
export type FoodEvent = Typed<'FoodEvent'> & EventFields;
/** A food event, as [schema.org](https://schema.org/FoodEvent) has it. */
export const FoodEvent: EntitySchema<FoodEvent> = entity('FoodEvent', eventFields);

/** A hackathon, as [schema.org](https://schema.org/Hackathon) has it. */
export type Hackathon = Typed<'Hackathon'> & EventFields;
/** A hackathon, as [schema.org](https://schema.org/Hackathon) has it. */
export const Hackathon: EntitySchema<Hackathon> = entity('Hackathon', eventFields);

/** A literary event, as [schema.org](https://schema.org/LiteraryEvent) has it. */
export type LiteraryEvent = Typed<'LiteraryEvent'> & EventFields;
/** A literary event, as [schema.org](https://schema.org/LiteraryEvent) has it. */
export const LiteraryEvent: EntitySchema<LiteraryEvent> = entity('LiteraryEvent', eventFields);

/** A music event, as [schema.org](https://schema.org/MusicEvent) has it. */
export type MusicEvent = Typed<'MusicEvent'> & EventFields;
/** A music event, as [schema.org](https://schema.org/MusicEvent) has it. */
export const MusicEvent: EntitySchema<MusicEvent> = entity('MusicEvent', eventFields);

/** An on demand event, as [schema.org](https://schema.org/OnDemandEvent) has it. */
export type OnDemandEvent = Typed<'OnDemandEvent'> & PublicationEventFields;
/** An on demand event, as [schema.org](https://schema.org/OnDemandEvent) has it. */
export const OnDemandEvent: EntitySchema<OnDemandEvent> = entity('OnDemandEvent', publicationEventFields);

/** A performing arts event, as [schema.org](https://schema.org/PerformingArtsEvent) has it. */
export type PerformingArtsEvent = Typed<'PerformingArtsEvent'> & EventFields;
/** A performing arts event, as [schema.org](https://schema.org/PerformingArtsEvent) has it. */
export const PerformingArtsEvent: EntitySchema<PerformingArtsEvent> = entity(
  'PerformingArtsEvent',
  eventFields
);

/** A publication event, as [schema.org](https://schema.org/PublicationEvent) has it. */
export type PublicationEvent = Typed<'PublicationEvent'> & PublicationEventFields;
/** A publication event, as [schema.org](https://schema.org/PublicationEvent) has it. */
export const PublicationEvent: EntitySchema<PublicationEvent> = entity(
  'PublicationEvent',
  publicationEventFields
);

/** A sale event, as [schema.org](https://schema.org/SaleEvent) has it. */
export type SaleEvent = Typed<'SaleEvent'> & EventFields;
/** A sale event, as [schema.org](https://schema.org/SaleEvent) has it. */
export const SaleEvent: EntitySchema<SaleEvent> = entity('SaleEvent', eventFields);

/** A screening event, as [schema.org](https://schema.org/ScreeningEvent) has it. */
export type ScreeningEvent = Typed<'ScreeningEvent'> & ScreeningEventFields;
/** A screening event, as [schema.org](https://schema.org/ScreeningEvent) has it. */
export const ScreeningEvent: EntitySchema<ScreeningEvent> = entity('ScreeningEvent', screeningEventFields);

/** A social event, as [schema.org](https://schema.org/SocialEvent) has it. */
export type SocialEvent = Typed<'SocialEvent'> & EventFields;
/** A social event, as [schema.org](https://schema.org/SocialEvent) has it. */
export const SocialEvent: EntitySchema<SocialEvent> = entity('SocialEvent', eventFields);

/** A sports event, as [schema.org](https://schema.org/SportsEvent) has it. */
export type SportsEvent = Typed<'SportsEvent'> & SportsEventFields;
/** A sports event, as [schema.org](https://schema.org/SportsEvent) has it. */
export const SportsEvent: EntitySchema<SportsEvent> = entity('SportsEvent', sportsEventFields);

/** A theater event, as [schema.org](https://schema.org/TheaterEvent) has it. */
export type TheaterEvent = Typed<'TheaterEvent'> & EventFields;
/** A theater event, as [schema.org](https://schema.org/TheaterEvent) has it. */
export const TheaterEvent: EntitySchema<TheaterEvent> = entity('TheaterEvent', eventFields);

/** A visual arts event, as [schema.org](https://schema.org/VisualArtsEvent) has it. */
export type VisualArtsEvent = Typed<'VisualArtsEvent'> & EventFields;
/** A visual arts event, as [schema.org](https://schema.org/VisualArtsEvent) has it. */
export const VisualArtsEvent: EntitySchema<VisualArtsEvent> = entity('VisualArtsEvent', eventFields);
