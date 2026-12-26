// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  actionAccessSpecificationFields,
  aggregateOfferFields,
  alignmentObjectFields,
  audienceFields,
  bankAccountFields,
  bedDetailsFields,
  boatTripFields,
  brandFields,
  broadcastChannelFields,
  broadcastFrequencySpecificationFields,
  broadcastServiceFields,
  busTripFields,
  businessAudienceFields,
  categoryCodeFields,
  constraintNodeFields,
  dataFeedItemFields,
  definedTermFields,
  demandFields,
  digitalDocumentPermissionFields,
  educationalAudienceFields,
  educationalOccupationalProgramFields,
  employeeRoleFields,
  energyConsumptionDetailsFields,
  entryPointFields,
  financialIncentiveFields,
  financialProductFields,
  flightFields,
  flightReservationFields,
  floorPlanFields,
  foodEstablishmentReservationFields,
  gameServerFields,
  geospatialGeometryFields,
  governmentServiceFields,
  grantFields,
  healthInsurancePlanFields,
  healthPlanCostSharingSpecificationFields,
  healthPlanFormularyFields,
  healthPlanNetworkFields,
  howToItemFields,
  howToSupplyFields,
  investmentOrDepositFields,
  invoiceFields,
  itemListFields,
  jobPostingFields,
  linkRoleFields,
  listItemFields,
  loanOrCreditFields,
  lodgingReservationFields,
  mediaSubscriptionFields,
  memberProgramFields,
  memberProgramTierFields,
  menuItemFields,
  merchantReturnPolicyFields,
  merchantReturnPolicySeasonalOverrideFields,
  monetaryGrantFields,
  mortgageLoanFields,
  occupationFields,
  occupationalExperienceRequirementsFields,
  offerFields,
  orderFields,
  organizationRoleFields,
  parcelDeliveryFields,
  parentAudienceFields,
  paymentCardFields,
  paymentMethodFields,
  peopleAudienceFields,
  performanceRoleFields,
  permitFields,
  programMembershipFields,
  propertyValueSpecificationFields,
  rentalCarReservationFields,
  reservationFields,
  reservationPackageFields,
  roleFields,
  seatFields,
  serviceFields,
  serviceChannelFields,
  speakableSpecificationFields,
  statisticalPopulationFields,
  statisticalVariableFields,
  taxiReservationFields,
  ticketFields,
  touristTripFields,
  trainTripFields,
  tripFields,
  webAPIFields,
  workBasedProgramFields,
} from './fields';
import type {
  ActionAccessSpecificationFields,
  AggregateOfferFields,
  AlignmentObjectFields,
  AudienceFields,
  BankAccountFields,
  BedDetailsFields,
  BoatTripFields,
  BrandFields,
  BroadcastChannelFields,
  BroadcastFrequencySpecificationFields,
  BroadcastServiceFields,
  BusTripFields,
  BusinessAudienceFields,
  CategoryCodeFields,
  ConstraintNodeFields,
  DataFeedItemFields,
  DefinedTermFields,
  DemandFields,
  DigitalDocumentPermissionFields,
  EducationalAudienceFields,
  EducationalOccupationalProgramFields,
  EmployeeRoleFields,
  EnergyConsumptionDetailsFields,
  EntryPointFields,
  FinancialIncentiveFields,
  FinancialProductFields,
  FlightFields,
  FlightReservationFields,
  FloorPlanFields,
  FoodEstablishmentReservationFields,
  GameServerFields,
  GeospatialGeometryFields,
  GovernmentServiceFields,
  GrantFields,
  HealthInsurancePlanFields,
  HealthPlanCostSharingSpecificationFields,
  HealthPlanFormularyFields,
  HealthPlanNetworkFields,
  HowToItemFields,
  HowToSupplyFields,
  InvestmentOrDepositFields,
  InvoiceFields,
  ItemListFields,
  JobPostingFields,
  LinkRoleFields,
  ListItemFields,
  LoanOrCreditFields,
  LodgingReservationFields,
  MediaSubscriptionFields,
  MemberProgramFields,
  MemberProgramTierFields,
  MenuItemFields,
  MerchantReturnPolicyFields,
  MerchantReturnPolicySeasonalOverrideFields,
  MonetaryGrantFields,
  MortgageLoanFields,
  OccupationFields,
  OccupationalExperienceRequirementsFields,
  OfferFields,
  OrderFields,
  OrganizationRoleFields,
  ParcelDeliveryFields,
  ParentAudienceFields,
  PaymentCardFields,
  PaymentMethodFields,
  PeopleAudienceFields,
  PerformanceRoleFields,
  PermitFields,
  ProgramMembershipFields,
  PropertyValueSpecificationFields,
  RentalCarReservationFields,
  ReservationFields,
  ReservationPackageFields,
  RoleFields,
  SeatFields,
  ServiceFields,
  ServiceChannelFields,
  SpeakableSpecificationFields,
  StatisticalPopulationFields,
  StatisticalVariableFields,
  TaxiReservationFields,
  TicketFields,
  TouristTripFields,
  TrainTripFields,
  TripFields,
  WebAPIFields,
  WorkBasedProgramFields,
} from './fields';
import { thingFields } from './parts';
import type { ThingFields } from './parts';

/** An AM radio channel, as [schema.org](https://schema.org/AMRadioChannel) has it. */
export type AMRadioChannel = Typed<'AMRadioChannel'> & BroadcastChannelFields;
/** An AM radio channel, as [schema.org](https://schema.org/AMRadioChannel) has it. */
export const AMRadioChannel: EntitySchema<AMRadioChannel> = entity('AMRadioChannel', broadcastChannelFields);

/** An action access specification, as [schema.org](https://schema.org/ActionAccessSpecification) has it. */
export type ActionAccessSpecification = Typed<'ActionAccessSpecification'> & ActionAccessSpecificationFields;
/** An action access specification, as [schema.org](https://schema.org/ActionAccessSpecification) has it. */
export const ActionAccessSpecification: EntitySchema<ActionAccessSpecification> = entity(
  'ActionAccessSpecification',
  actionAccessSpecificationFields
);

/** An aggregate offer, as [schema.org](https://schema.org/AggregateOffer) has it. */
export type AggregateOffer = Typed<'AggregateOffer'> & AggregateOfferFields;
/** An aggregate offer, as [schema.org](https://schema.org/AggregateOffer) has it. */
export const AggregateOffer: EntitySchema<AggregateOffer> = entity('AggregateOffer', aggregateOfferFields);

/** An alignment object, as [schema.org](https://schema.org/AlignmentObject) has it. */
export type AlignmentObject = Typed<'AlignmentObject'> & AlignmentObjectFields;
/** An alignment object, as [schema.org](https://schema.org/AlignmentObject) has it. */
export const AlignmentObject: EntitySchema<AlignmentObject> = entity(
  'AlignmentObject',
  alignmentObjectFields
);

/** An audience, as [schema.org](https://schema.org/Audience) has it. */
export type Audience = Typed<'Audience'> & AudienceFields;
/** An audience, as [schema.org](https://schema.org/Audience) has it. */
export const Audience: EntitySchema<Audience> = entity('Audience', audienceFields);

/** A bank account, as [schema.org](https://schema.org/BankAccount) has it. */
export type BankAccount = Typed<'BankAccount'> & BankAccountFields;
/** A bank account, as [schema.org](https://schema.org/BankAccount) has it. */
export const BankAccount: EntitySchema<BankAccount> = entity('BankAccount', bankAccountFields);

/** A bed details, as [schema.org](https://schema.org/BedDetails) has it. */
export type BedDetails = Typed<'BedDetails'> & BedDetailsFields;
/** A bed details, as [schema.org](https://schema.org/BedDetails) has it. */
export const BedDetails: EntitySchema<BedDetails> = entity('BedDetails', bedDetailsFields);

/** A boat reservation, as [schema.org](https://schema.org/BoatReservation) has it. */
export type BoatReservation = Typed<'BoatReservation'> & ReservationFields;
/** A boat reservation, as [schema.org](https://schema.org/BoatReservation) has it. */
export const BoatReservation: EntitySchema<BoatReservation> = entity('BoatReservation', reservationFields);

/** A boat trip, as [schema.org](https://schema.org/BoatTrip) has it. */
export type BoatTrip = Typed<'BoatTrip'> & BoatTripFields;
/** A boat trip, as [schema.org](https://schema.org/BoatTrip) has it. */
export const BoatTrip: EntitySchema<BoatTrip> = entity('BoatTrip', boatTripFields);

/** A brand, as [schema.org](https://schema.org/Brand) has it. */
export type Brand = Typed<'Brand'> & BrandFields;
/** A brand, as [schema.org](https://schema.org/Brand) has it. */
export const Brand: EntitySchema<Brand> = entity('Brand', brandFields);

/** A breadcrumb list, as [schema.org](https://schema.org/BreadcrumbList) has it. */
export type BreadcrumbList = Typed<'BreadcrumbList'> & ItemListFields;
/** A breadcrumb list, as [schema.org](https://schema.org/BreadcrumbList) has it. */
export const BreadcrumbList: EntitySchema<BreadcrumbList> = entity('BreadcrumbList', itemListFields);

/** A broadcast channel, as [schema.org](https://schema.org/BroadcastChannel) has it. */
export type BroadcastChannel = Typed<'BroadcastChannel'> & BroadcastChannelFields;
/** A broadcast channel, as [schema.org](https://schema.org/BroadcastChannel) has it. */
export const BroadcastChannel: EntitySchema<BroadcastChannel> = entity(
  'BroadcastChannel',
  broadcastChannelFields
);

/** A broadcast frequency specification, as [schema.org](https://schema.org/BroadcastFrequencySpecification) has it. */
export type BroadcastFrequencySpecification = Typed<'BroadcastFrequencySpecification'> &
  BroadcastFrequencySpecificationFields;
/** A broadcast frequency specification, as [schema.org](https://schema.org/BroadcastFrequencySpecification) has it. */
export const BroadcastFrequencySpecification: EntitySchema<BroadcastFrequencySpecification> = entity(
  'BroadcastFrequencySpecification',
  broadcastFrequencySpecificationFields
);

/** A broadcast service, as [schema.org](https://schema.org/BroadcastService) has it. */
export type BroadcastService = Typed<'BroadcastService'> & BroadcastServiceFields;
/** A broadcast service, as [schema.org](https://schema.org/BroadcastService) has it. */
export const BroadcastService: EntitySchema<BroadcastService> = entity(
  'BroadcastService',
  broadcastServiceFields
);

/** A brokerage account, as [schema.org](https://schema.org/BrokerageAccount) has it. */
export type BrokerageAccount = Typed<'BrokerageAccount'> & InvestmentOrDepositFields;
/** A brokerage account, as [schema.org](https://schema.org/BrokerageAccount) has it. */
export const BrokerageAccount: EntitySchema<BrokerageAccount> = entity(
  'BrokerageAccount',
  investmentOrDepositFields
);

/** A bus reservation, as [schema.org](https://schema.org/BusReservation) has it. */
export type BusReservation = Typed<'BusReservation'> & ReservationFields;
/** A bus reservation, as [schema.org](https://schema.org/BusReservation) has it. */
export const BusReservation: EntitySchema<BusReservation> = entity('BusReservation', reservationFields);

/** A bus trip, as [schema.org](https://schema.org/BusTrip) has it. */
export type BusTrip = Typed<'BusTrip'> & BusTripFields;
/** A bus trip, as [schema.org](https://schema.org/BusTrip) has it. */
export const BusTrip: EntitySchema<BusTrip> = entity('BusTrip', busTripFields);

/** A business audience, as [schema.org](https://schema.org/BusinessAudience) has it. */
export type BusinessAudience = Typed<'BusinessAudience'> & BusinessAudienceFields;
/** A business audience, as [schema.org](https://schema.org/BusinessAudience) has it. */
export const BusinessAudience: EntitySchema<BusinessAudience> = entity(
  'BusinessAudience',
  businessAudienceFields
);

/** A cable or satellite service, as [schema.org](https://schema.org/CableOrSatelliteService) has it. */
export type CableOrSatelliteService = Typed<'CableOrSatelliteService'> & ServiceFields;
/** A cable or satellite service, as [schema.org](https://schema.org/CableOrSatelliteService) has it. */
export const CableOrSatelliteService: EntitySchema<CableOrSatelliteService> = entity(
  'CableOrSatelliteService',
  serviceFields
);

/** A category code, as [schema.org](https://schema.org/CategoryCode) has it. */
export type CategoryCode = Typed<'CategoryCode'> & CategoryCodeFields;
/** A category code, as [schema.org](https://schema.org/CategoryCode) has it. */
export const CategoryCode: EntitySchema<CategoryCode> = entity('CategoryCode', categoryCodeFields);

/** A computer language, as [schema.org](https://schema.org/ComputerLanguage) has it. */
export type ComputerLanguage = Typed<'ComputerLanguage'> & ThingFields;
/** A computer language, as [schema.org](https://schema.org/ComputerLanguage) has it. */
export const ComputerLanguage: EntitySchema<ComputerLanguage> = entity('ComputerLanguage', thingFields);

/** A constraint node, as [schema.org](https://schema.org/ConstraintNode) has it. */
export type ConstraintNode = Typed<'ConstraintNode'> & ConstraintNodeFields;
/** A constraint node, as [schema.org](https://schema.org/ConstraintNode) has it. */
export const ConstraintNode: EntitySchema<ConstraintNode> = entity('ConstraintNode', constraintNodeFields);

/** A credit card, as [schema.org](https://schema.org/CreditCard) has it. */
export type CreditCard = Typed<'CreditCard'> & LoanOrCreditFields & PaymentCardFields;
/** A credit card, as [schema.org](https://schema.org/CreditCard) has it. */
export const CreditCard: EntitySchema<CreditCard> = entity('CreditCard', () => ({
  ...loanOrCreditFields(),
  ...paymentCardFields(),
}));

/** A currency conversion service, as [schema.org](https://schema.org/CurrencyConversionService) has it. */
export type CurrencyConversionService = Typed<'CurrencyConversionService'> & FinancialProductFields;
/** A currency conversion service, as [schema.org](https://schema.org/CurrencyConversionService) has it. */
export const CurrencyConversionService: EntitySchema<CurrencyConversionService> = entity(
  'CurrencyConversionService',
  financialProductFields
);

/** A data feed item, as [schema.org](https://schema.org/DataFeedItem) has it. */
export type DataFeedItem = Typed<'DataFeedItem'> & DataFeedItemFields;
/** A data feed item, as [schema.org](https://schema.org/DataFeedItem) has it. */
export const DataFeedItem: EntitySchema<DataFeedItem> = entity('DataFeedItem', dataFeedItemFields);

/** A defined term, as [schema.org](https://schema.org/DefinedTerm) has it. */
export type DefinedTerm = Typed<'DefinedTerm'> & DefinedTermFields;
/** A defined term, as [schema.org](https://schema.org/DefinedTerm) has it. */
export const DefinedTerm: EntitySchema<DefinedTerm> = entity('DefinedTerm', definedTermFields);

/** A demand, as [schema.org](https://schema.org/Demand) has it. */
export type Demand = Typed<'Demand'> & DemandFields;
/** A demand, as [schema.org](https://schema.org/Demand) has it. */
export const Demand: EntitySchema<Demand> = entity('Demand', demandFields);

/** A deposit account, as [schema.org](https://schema.org/DepositAccount) has it. */
export type DepositAccount = Typed<'DepositAccount'> & BankAccountFields & InvestmentOrDepositFields;
/** A deposit account, as [schema.org](https://schema.org/DepositAccount) has it. */
export const DepositAccount: EntitySchema<DepositAccount> = entity('DepositAccount', () => ({
  ...bankAccountFields(),
  ...investmentOrDepositFields(),
}));

/** A digital document permission, as [schema.org](https://schema.org/DigitalDocumentPermission) has it. */
export type DigitalDocumentPermission = Typed<'DigitalDocumentPermission'> & DigitalDocumentPermissionFields;
/** A digital document permission, as [schema.org](https://schema.org/DigitalDocumentPermission) has it. */
export const DigitalDocumentPermission: EntitySchema<DigitalDocumentPermission> = entity(
  'DigitalDocumentPermission',
  digitalDocumentPermissionFields
);

/** An educational audience, as [schema.org](https://schema.org/EducationalAudience) has it. */
export type EducationalAudience = Typed<'EducationalAudience'> & EducationalAudienceFields;
/** An educational audience, as [schema.org](https://schema.org/EducationalAudience) has it. */
export const EducationalAudience: EntitySchema<EducationalAudience> = entity(
  'EducationalAudience',
  educationalAudienceFields
);

/** An educational occupational program, as [schema.org](https://schema.org/EducationalOccupationalProgram) has it. */
export type EducationalOccupationalProgram = Typed<'EducationalOccupationalProgram'> &
  EducationalOccupationalProgramFields;
/** An educational occupational program, as [schema.org](https://schema.org/EducationalOccupationalProgram) has it. */
export const EducationalOccupationalProgram: EntitySchema<EducationalOccupationalProgram> = entity(
  'EducationalOccupationalProgram',
  educationalOccupationalProgramFields
);

/** An employee role, as [schema.org](https://schema.org/EmployeeRole) has it. */
export type EmployeeRole = Typed<'EmployeeRole'> & EmployeeRoleFields;
/** An employee role, as [schema.org](https://schema.org/EmployeeRole) has it. */
export const EmployeeRole: EntitySchema<EmployeeRole> = entity('EmployeeRole', employeeRoleFields);

/** An energy consumption details, as [schema.org](https://schema.org/EnergyConsumptionDetails) has it. */
export type EnergyConsumptionDetails = Typed<'EnergyConsumptionDetails'> & EnergyConsumptionDetailsFields;
/** An energy consumption details, as [schema.org](https://schema.org/EnergyConsumptionDetails) has it. */
export const EnergyConsumptionDetails: EntitySchema<EnergyConsumptionDetails> = entity(
  'EnergyConsumptionDetails',
  energyConsumptionDetailsFields
);

/** An entry point, as [schema.org](https://schema.org/EntryPoint) has it. */
export type EntryPoint = Typed<'EntryPoint'> & EntryPointFields;
/** An entry point, as [schema.org](https://schema.org/EntryPoint) has it. */
export const EntryPoint: EntitySchema<EntryPoint> = entity('EntryPoint', entryPointFields);

/** An event reservation, as [schema.org](https://schema.org/EventReservation) has it. */
export type EventReservation = Typed<'EventReservation'> & ReservationFields;
/** An event reservation, as [schema.org](https://schema.org/EventReservation) has it. */
export const EventReservation: EntitySchema<EventReservation> = entity('EventReservation', reservationFields);

/** A FM radio channel, as [schema.org](https://schema.org/FMRadioChannel) has it. */
export type FMRadioChannel = Typed<'FMRadioChannel'> & BroadcastChannelFields;
/** A FM radio channel, as [schema.org](https://schema.org/FMRadioChannel) has it. */
export const FMRadioChannel: EntitySchema<FMRadioChannel> = entity('FMRadioChannel', broadcastChannelFields);

/** A financial incentive, as [schema.org](https://schema.org/FinancialIncentive) has it. */
export type FinancialIncentive = Typed<'FinancialIncentive'> & FinancialIncentiveFields;
/** A financial incentive, as [schema.org](https://schema.org/FinancialIncentive) has it. */
export const FinancialIncentive: EntitySchema<FinancialIncentive> = entity(
  'FinancialIncentive',
  financialIncentiveFields
);

/** A financial product, as [schema.org](https://schema.org/FinancialProduct) has it. */
export type FinancialProduct = Typed<'FinancialProduct'> & FinancialProductFields;
/** A financial product, as [schema.org](https://schema.org/FinancialProduct) has it. */
export const FinancialProduct: EntitySchema<FinancialProduct> = entity(
  'FinancialProduct',
  financialProductFields
);

/** A flight, as [schema.org](https://schema.org/Flight) has it. */
export type Flight = Typed<'Flight'> & FlightFields;
/** A flight, as [schema.org](https://schema.org/Flight) has it. */
export const Flight: EntitySchema<Flight> = entity('Flight', flightFields);

/** A flight reservation, as [schema.org](https://schema.org/FlightReservation) has it. */
export type FlightReservation = Typed<'FlightReservation'> & FlightReservationFields;
/** A flight reservation, as [schema.org](https://schema.org/FlightReservation) has it. */
export const FlightReservation: EntitySchema<FlightReservation> = entity(
  'FlightReservation',
  flightReservationFields
);

/** A floor plan, as [schema.org](https://schema.org/FloorPlan) has it. */
export type FloorPlan = Typed<'FloorPlan'> & FloorPlanFields;
/** A floor plan, as [schema.org](https://schema.org/FloorPlan) has it. */
export const FloorPlan: EntitySchema<FloorPlan> = entity('FloorPlan', floorPlanFields);

/** A food establishment reservation, as [schema.org](https://schema.org/FoodEstablishmentReservation) has it. */
export type FoodEstablishmentReservation = Typed<'FoodEstablishmentReservation'> &
  FoodEstablishmentReservationFields;
/** A food establishment reservation, as [schema.org](https://schema.org/FoodEstablishmentReservation) has it. */
export const FoodEstablishmentReservation: EntitySchema<FoodEstablishmentReservation> = entity(
  'FoodEstablishmentReservation',
  foodEstablishmentReservationFields
);

/** A food service, as [schema.org](https://schema.org/FoodService) has it. */
export type FoodService = Typed<'FoodService'> & ServiceFields;
/** A food service, as [schema.org](https://schema.org/FoodService) has it. */
export const FoodService: EntitySchema<FoodService> = entity('FoodService', serviceFields);

/** A game server, as [schema.org](https://schema.org/GameServer) has it. */
export type GameServer = Typed<'GameServer'> & GameServerFields;
/** A game server, as [schema.org](https://schema.org/GameServer) has it. */
export const GameServer: EntitySchema<GameServer> = entity('GameServer', gameServerFields);

/** A geospatial geometry, as [schema.org](https://schema.org/GeospatialGeometry) has it. */
export type GeospatialGeometry = Typed<'GeospatialGeometry'> & GeospatialGeometryFields;
/** A geospatial geometry, as [schema.org](https://schema.org/GeospatialGeometry) has it. */
export const GeospatialGeometry: EntitySchema<GeospatialGeometry> = entity(
  'GeospatialGeometry',
  geospatialGeometryFields
);

/** A government permit, as [schema.org](https://schema.org/GovernmentPermit) has it. */
export type GovernmentPermit = Typed<'GovernmentPermit'> & PermitFields;
/** A government permit, as [schema.org](https://schema.org/GovernmentPermit) has it. */
export const GovernmentPermit: EntitySchema<GovernmentPermit> = entity('GovernmentPermit', permitFields);

/** A government service, as [schema.org](https://schema.org/GovernmentService) has it. */
export type GovernmentService = Typed<'GovernmentService'> & GovernmentServiceFields;
/** A government service, as [schema.org](https://schema.org/GovernmentService) has it. */
export const GovernmentService: EntitySchema<GovernmentService> = entity(
  'GovernmentService',
  governmentServiceFields
);

/** A grant, as [schema.org](https://schema.org/Grant) has it. */
export type Grant = Typed<'Grant'> & GrantFields;
/** A grant, as [schema.org](https://schema.org/Grant) has it. */
export const Grant: EntitySchema<Grant> = entity('Grant', grantFields);

/** A health insurance plan, as [schema.org](https://schema.org/HealthInsurancePlan) has it. */
export type HealthInsurancePlan = Typed<'HealthInsurancePlan'> & HealthInsurancePlanFields;
/** A health insurance plan, as [schema.org](https://schema.org/HealthInsurancePlan) has it. */
export const HealthInsurancePlan: EntitySchema<HealthInsurancePlan> = entity(
  'HealthInsurancePlan',
  healthInsurancePlanFields
);

/** A health plan cost sharing specification, as [schema.org](https://schema.org/HealthPlanCostSharingSpecification) has it. */
export type HealthPlanCostSharingSpecification = Typed<'HealthPlanCostSharingSpecification'> &
  HealthPlanCostSharingSpecificationFields;
/** A health plan cost sharing specification, as [schema.org](https://schema.org/HealthPlanCostSharingSpecification) has it. */
export const HealthPlanCostSharingSpecification: EntitySchema<HealthPlanCostSharingSpecification> = entity(
  'HealthPlanCostSharingSpecification',
  healthPlanCostSharingSpecificationFields
);

/** A health plan formulary, as [schema.org](https://schema.org/HealthPlanFormulary) has it. */
export type HealthPlanFormulary = Typed<'HealthPlanFormulary'> & HealthPlanFormularyFields;
/** A health plan formulary, as [schema.org](https://schema.org/HealthPlanFormulary) has it. */
export const HealthPlanFormulary: EntitySchema<HealthPlanFormulary> = entity(
  'HealthPlanFormulary',
  healthPlanFormularyFields
);

/** A health plan network, as [schema.org](https://schema.org/HealthPlanNetwork) has it. */
export type HealthPlanNetwork = Typed<'HealthPlanNetwork'> & HealthPlanNetworkFields;
/** A health plan network, as [schema.org](https://schema.org/HealthPlanNetwork) has it. */
export const HealthPlanNetwork: EntitySchema<HealthPlanNetwork> = entity(
  'HealthPlanNetwork',
  healthPlanNetworkFields
);

/** A how to item, as [schema.org](https://schema.org/HowToItem) has it. */
export type HowToItem = Typed<'HowToItem'> & HowToItemFields;
/** A how to item, as [schema.org](https://schema.org/HowToItem) has it. */
export const HowToItem: EntitySchema<HowToItem> = entity('HowToItem', howToItemFields);

/** A how to supply, as [schema.org](https://schema.org/HowToSupply) has it. */
export type HowToSupply = Typed<'HowToSupply'> & HowToSupplyFields;
/** A how to supply, as [schema.org](https://schema.org/HowToSupply) has it. */
export const HowToSupply: EntitySchema<HowToSupply> = entity('HowToSupply', howToSupplyFields);

/** A how to tool, as [schema.org](https://schema.org/HowToTool) has it. */
export type HowToTool = Typed<'HowToTool'> & HowToItemFields;
/** A how to tool, as [schema.org](https://schema.org/HowToTool) has it. */
export const HowToTool: EntitySchema<HowToTool> = entity('HowToTool', howToItemFields);

/** An intangible, as [schema.org](https://schema.org/Intangible) has it. */
export type Intangible = Typed<'Intangible'> & ThingFields;
/** An intangible, as [schema.org](https://schema.org/Intangible) has it. */
export const Intangible: EntitySchema<Intangible> = entity('Intangible', thingFields);

/** An investment fund, as [schema.org](https://schema.org/InvestmentFund) has it. */
export type InvestmentFund = Typed<'InvestmentFund'> & InvestmentOrDepositFields;
/** An investment fund, as [schema.org](https://schema.org/InvestmentFund) has it. */
export const InvestmentFund: EntitySchema<InvestmentFund> = entity(
  'InvestmentFund',
  investmentOrDepositFields
);

/** An investment or deposit, as [schema.org](https://schema.org/InvestmentOrDeposit) has it. */
export type InvestmentOrDeposit = Typed<'InvestmentOrDeposit'> & InvestmentOrDepositFields;
/** An investment or deposit, as [schema.org](https://schema.org/InvestmentOrDeposit) has it. */
export const InvestmentOrDeposit: EntitySchema<InvestmentOrDeposit> = entity(
  'InvestmentOrDeposit',
  investmentOrDepositFields
);

/** An invoice, as [schema.org](https://schema.org/Invoice) has it. */
export type Invoice = Typed<'Invoice'> & InvoiceFields;
/** An invoice, as [schema.org](https://schema.org/Invoice) has it. */
export const Invoice: EntitySchema<Invoice> = entity('Invoice', invoiceFields);

/** An item list, as [schema.org](https://schema.org/ItemList) has it. */
export type ItemList = Typed<'ItemList'> & ItemListFields;
/** An item list, as [schema.org](https://schema.org/ItemList) has it. */
export const ItemList: EntitySchema<ItemList> = entity('ItemList', itemListFields);

/** A job posting, as [schema.org](https://schema.org/JobPosting) has it. */
export type JobPosting = Typed<'JobPosting'> & JobPostingFields;
/** A job posting, as [schema.org](https://schema.org/JobPosting) has it. */
export const JobPosting: EntitySchema<JobPosting> = entity('JobPosting', jobPostingFields);

/** A language, as [schema.org](https://schema.org/Language) has it. */
export type Language = Typed<'Language'> & ThingFields;
/** A language, as [schema.org](https://schema.org/Language) has it. */
export const Language: EntitySchema<Language> = entity('Language', thingFields);

/** A link role, as [schema.org](https://schema.org/LinkRole) has it. */
export type LinkRole = Typed<'LinkRole'> & LinkRoleFields;
/** A link role, as [schema.org](https://schema.org/LinkRole) has it. */
export const LinkRole: EntitySchema<LinkRole> = entity('LinkRole', linkRoleFields);

/** A list item, as [schema.org](https://schema.org/ListItem) has it. */
export type ListItem = Typed<'ListItem'> & ListItemFields;
/** A list item, as [schema.org](https://schema.org/ListItem) has it. */
export const ListItem: EntitySchema<ListItem> = entity('ListItem', listItemFields);

/** A loan or credit, as [schema.org](https://schema.org/LoanOrCredit) has it. */
export type LoanOrCredit = Typed<'LoanOrCredit'> & LoanOrCreditFields;
/** A loan or credit, as [schema.org](https://schema.org/LoanOrCredit) has it. */
export const LoanOrCredit: EntitySchema<LoanOrCredit> = entity('LoanOrCredit', loanOrCreditFields);

/** A lodging reservation, as [schema.org](https://schema.org/LodgingReservation) has it. */
export type LodgingReservation = Typed<'LodgingReservation'> & LodgingReservationFields;
/** A lodging reservation, as [schema.org](https://schema.org/LodgingReservation) has it. */
export const LodgingReservation: EntitySchema<LodgingReservation> = entity(
  'LodgingReservation',
  lodgingReservationFields
);

/** A media subscription, as [schema.org](https://schema.org/MediaSubscription) has it. */
export type MediaSubscription = Typed<'MediaSubscription'> & MediaSubscriptionFields;
/** A media subscription, as [schema.org](https://schema.org/MediaSubscription) has it. */
export const MediaSubscription: EntitySchema<MediaSubscription> = entity(
  'MediaSubscription',
  mediaSubscriptionFields
);

/** A member program, as [schema.org](https://schema.org/MemberProgram) has it. */
export type MemberProgram = Typed<'MemberProgram'> & MemberProgramFields;
/** A member program, as [schema.org](https://schema.org/MemberProgram) has it. */
export const MemberProgram: EntitySchema<MemberProgram> = entity('MemberProgram', memberProgramFields);

/** A member program tier, as [schema.org](https://schema.org/MemberProgramTier) has it. */
export type MemberProgramTier = Typed<'MemberProgramTier'> & MemberProgramTierFields;
/** A member program tier, as [schema.org](https://schema.org/MemberProgramTier) has it. */
export const MemberProgramTier: EntitySchema<MemberProgramTier> = entity(
  'MemberProgramTier',
  memberProgramTierFields
);

/** A menu item, as [schema.org](https://schema.org/MenuItem) has it. */
export type MenuItem = Typed<'MenuItem'> & MenuItemFields;
/** A menu item, as [schema.org](https://schema.org/MenuItem) has it. */
export const MenuItem: EntitySchema<MenuItem> = entity('MenuItem', menuItemFields);

/** A merchant return policy, as [schema.org](https://schema.org/MerchantReturnPolicy) has it. */
export type MerchantReturnPolicy = Typed<'MerchantReturnPolicy'> & MerchantReturnPolicyFields;
/** A merchant return policy, as [schema.org](https://schema.org/MerchantReturnPolicy) has it. */
export const MerchantReturnPolicy: EntitySchema<MerchantReturnPolicy> = entity(
  'MerchantReturnPolicy',
  merchantReturnPolicyFields
);

/** A merchant return policy seasonal override, as [schema.org](https://schema.org/MerchantReturnPolicySeasonalOverride) has it. */
export type MerchantReturnPolicySeasonalOverride = Typed<'MerchantReturnPolicySeasonalOverride'> &
  MerchantReturnPolicySeasonalOverrideFields;
/** A merchant return policy seasonal override, as [schema.org](https://schema.org/MerchantReturnPolicySeasonalOverride) has it. */
export const MerchantReturnPolicySeasonalOverride: EntitySchema<MerchantReturnPolicySeasonalOverride> =
  entity('MerchantReturnPolicySeasonalOverride', merchantReturnPolicySeasonalOverrideFields);

/** A monetary grant, as [schema.org](https://schema.org/MonetaryGrant) has it. */
export type MonetaryGrant = Typed<'MonetaryGrant'> & MonetaryGrantFields;
/** A monetary grant, as [schema.org](https://schema.org/MonetaryGrant) has it. */
export const MonetaryGrant: EntitySchema<MonetaryGrant> = entity('MonetaryGrant', monetaryGrantFields);

/** A mortgage loan, as [schema.org](https://schema.org/MortgageLoan) has it. */
export type MortgageLoan = Typed<'MortgageLoan'> & MortgageLoanFields;
/** A mortgage loan, as [schema.org](https://schema.org/MortgageLoan) has it. */
export const MortgageLoan: EntitySchema<MortgageLoan> = entity('MortgageLoan', mortgageLoanFields);

/** An occupation, as [schema.org](https://schema.org/Occupation) has it. */
export type Occupation = Typed<'Occupation'> & OccupationFields;
/** An occupation, as [schema.org](https://schema.org/Occupation) has it. */
export const Occupation: EntitySchema<Occupation> = entity('Occupation', occupationFields);

/** An occupational experience requirements, as [schema.org](https://schema.org/OccupationalExperienceRequirements) has it. */
export type OccupationalExperienceRequirements = Typed<'OccupationalExperienceRequirements'> &
  OccupationalExperienceRequirementsFields;
/** An occupational experience requirements, as [schema.org](https://schema.org/OccupationalExperienceRequirements) has it. */
export const OccupationalExperienceRequirements: EntitySchema<OccupationalExperienceRequirements> = entity(
  'OccupationalExperienceRequirements',
  occupationalExperienceRequirementsFields
);

/** An offer, as [schema.org](https://schema.org/Offer) has it. */
export type Offer = Typed<'Offer'> & OfferFields;
/** An offer, as [schema.org](https://schema.org/Offer) has it. */
export const Offer: EntitySchema<Offer> = entity('Offer', offerFields);

/** An offer catalog, as [schema.org](https://schema.org/OfferCatalog) has it. */
export type OfferCatalog = Typed<'OfferCatalog'> & ItemListFields;
/** An offer catalog, as [schema.org](https://schema.org/OfferCatalog) has it. */
export const OfferCatalog: EntitySchema<OfferCatalog> = entity('OfferCatalog', itemListFields);

/** An offer for lease, as [schema.org](https://schema.org/OfferForLease) has it. */
export type OfferForLease = Typed<'OfferForLease'> & OfferFields;
/** An offer for lease, as [schema.org](https://schema.org/OfferForLease) has it. */
export const OfferForLease: EntitySchema<OfferForLease> = entity('OfferForLease', offerFields);

/** An offer for purchase, as [schema.org](https://schema.org/OfferForPurchase) has it. */
export type OfferForPurchase = Typed<'OfferForPurchase'> & OfferFields;
/** An offer for purchase, as [schema.org](https://schema.org/OfferForPurchase) has it. */
export const OfferForPurchase: EntitySchema<OfferForPurchase> = entity('OfferForPurchase', offerFields);

/** An order, as [schema.org](https://schema.org/Order) has it. */
export type Order = Typed<'Order'> & OrderFields;
/** An order, as [schema.org](https://schema.org/Order) has it. */
export const Order: EntitySchema<Order> = entity('Order', orderFields);

/** An organization role, as [schema.org](https://schema.org/OrganizationRole) has it. */
export type OrganizationRole = Typed<'OrganizationRole'> & OrganizationRoleFields;
/** An organization role, as [schema.org](https://schema.org/OrganizationRole) has it. */
export const OrganizationRole: EntitySchema<OrganizationRole> = entity(
  'OrganizationRole',
  organizationRoleFields
);

/** A parcel delivery, as [schema.org](https://schema.org/ParcelDelivery) has it. */
export type ParcelDelivery = Typed<'ParcelDelivery'> & ParcelDeliveryFields;
/** A parcel delivery, as [schema.org](https://schema.org/ParcelDelivery) has it. */
export const ParcelDelivery: EntitySchema<ParcelDelivery> = entity('ParcelDelivery', parcelDeliveryFields);

/** A parent audience, as [schema.org](https://schema.org/ParentAudience) has it. */
export type ParentAudience = Typed<'ParentAudience'> & ParentAudienceFields;
/** A parent audience, as [schema.org](https://schema.org/ParentAudience) has it. */
export const ParentAudience: EntitySchema<ParentAudience> = entity('ParentAudience', parentAudienceFields);

/** A payment card, as [schema.org](https://schema.org/PaymentCard) has it. */
export type PaymentCard = Typed<'PaymentCard'> & PaymentCardFields;
/** A payment card, as [schema.org](https://schema.org/PaymentCard) has it. */
export const PaymentCard: EntitySchema<PaymentCard> = entity('PaymentCard', paymentCardFields);

/** A payment method, as [schema.org](https://schema.org/PaymentMethod) has it. */
export type PaymentMethod = Typed<'PaymentMethod'> & PaymentMethodFields;
/** A payment method, as [schema.org](https://schema.org/PaymentMethod) has it. */
export const PaymentMethod: EntitySchema<PaymentMethod> = entity('PaymentMethod', paymentMethodFields);

/** A payment service, as [schema.org](https://schema.org/PaymentService) has it. */
export type PaymentService = Typed<'PaymentService'> & FinancialProductFields & PaymentMethodFields;
/** A payment service, as [schema.org](https://schema.org/PaymentService) has it. */
export const PaymentService: EntitySchema<PaymentService> = entity('PaymentService', () => ({
  ...financialProductFields(),
  ...paymentMethodFields(),
}));

/** A people audience, as [schema.org](https://schema.org/PeopleAudience) has it. */
export type PeopleAudience = Typed<'PeopleAudience'> & PeopleAudienceFields;
/** A people audience, as [schema.org](https://schema.org/PeopleAudience) has it. */
export const PeopleAudience: EntitySchema<PeopleAudience> = entity('PeopleAudience', peopleAudienceFields);

/** A performance role, as [schema.org](https://schema.org/PerformanceRole) has it. */
export type PerformanceRole = Typed<'PerformanceRole'> & PerformanceRoleFields;
/** A performance role, as [schema.org](https://schema.org/PerformanceRole) has it. */
export const PerformanceRole: EntitySchema<PerformanceRole> = entity(
  'PerformanceRole',
  performanceRoleFields
);

/** A permit, as [schema.org](https://schema.org/Permit) has it. */
export type Permit = Typed<'Permit'> & PermitFields;
/** A permit, as [schema.org](https://schema.org/Permit) has it. */
export const Permit: EntitySchema<Permit> = entity('Permit', permitFields);

/** A program membership, as [schema.org](https://schema.org/ProgramMembership) has it. */
export type ProgramMembership = Typed<'ProgramMembership'> & ProgramMembershipFields;
/** A program membership, as [schema.org](https://schema.org/ProgramMembership) has it. */
export const ProgramMembership: EntitySchema<ProgramMembership> = entity(
  'ProgramMembership',
  programMembershipFields
);

/** A property value specification, as [schema.org](https://schema.org/PropertyValueSpecification) has it. */
export type PropertyValueSpecification = Typed<'PropertyValueSpecification'> &
  PropertyValueSpecificationFields;
/** A property value specification, as [schema.org](https://schema.org/PropertyValueSpecification) has it. */
export const PropertyValueSpecification: EntitySchema<PropertyValueSpecification> = entity(
  'PropertyValueSpecification',
  propertyValueSpecificationFields
);

/** A radio broadcast service, as [schema.org](https://schema.org/RadioBroadcastService) has it. */
export type RadioBroadcastService = Typed<'RadioBroadcastService'> & BroadcastServiceFields;
/** A radio broadcast service, as [schema.org](https://schema.org/RadioBroadcastService) has it. */
export const RadioBroadcastService: EntitySchema<RadioBroadcastService> = entity(
  'RadioBroadcastService',
  broadcastServiceFields
);

/** A radio channel, as [schema.org](https://schema.org/RadioChannel) has it. */
export type RadioChannel = Typed<'RadioChannel'> & BroadcastChannelFields;
/** A radio channel, as [schema.org](https://schema.org/RadioChannel) has it. */
export const RadioChannel: EntitySchema<RadioChannel> = entity('RadioChannel', broadcastChannelFields);

/** A rental car reservation, as [schema.org](https://schema.org/RentalCarReservation) has it. */
export type RentalCarReservation = Typed<'RentalCarReservation'> & RentalCarReservationFields;
/** A rental car reservation, as [schema.org](https://schema.org/RentalCarReservation) has it. */
export const RentalCarReservation: EntitySchema<RentalCarReservation> = entity(
  'RentalCarReservation',
  rentalCarReservationFields
);

/** A researcher, as [schema.org](https://schema.org/Researcher) has it. */
export type Researcher = Typed<'Researcher'> & AudienceFields;
/** A researcher, as [schema.org](https://schema.org/Researcher) has it. */
export const Researcher: EntitySchema<Researcher> = entity('Researcher', audienceFields);

/** A reservation, as [schema.org](https://schema.org/Reservation) has it. */
export type Reservation = Typed<'Reservation'> & ReservationFields;
/** A reservation, as [schema.org](https://schema.org/Reservation) has it. */
export const Reservation: EntitySchema<Reservation> = entity('Reservation', reservationFields);

/** A reservation package, as [schema.org](https://schema.org/ReservationPackage) has it. */
export type ReservationPackage = Typed<'ReservationPackage'> & ReservationPackageFields;
/** A reservation package, as [schema.org](https://schema.org/ReservationPackage) has it. */
export const ReservationPackage: EntitySchema<ReservationPackage> = entity(
  'ReservationPackage',
  reservationPackageFields
);

/** A role, as [schema.org](https://schema.org/Role) has it. */
export type Role = Typed<'Role'> & RoleFields;
/** A role, as [schema.org](https://schema.org/Role) has it. */
export const Role: EntitySchema<Role> = entity('Role', roleFields);

/** A seat, as [schema.org](https://schema.org/Seat) has it. */
export type Seat = Typed<'Seat'> & SeatFields;
/** A seat, as [schema.org](https://schema.org/Seat) has it. */
export const Seat: EntitySchema<Seat> = entity('Seat', seatFields);

/** A series, as [schema.org](https://schema.org/Series) has it. */
export type Series = Typed<'Series'> & ThingFields;
/** A series, as [schema.org](https://schema.org/Series) has it. */
export const Series: EntitySchema<Series> = entity('Series', thingFields);

/** A service, as [schema.org](https://schema.org/Service) has it. */
export type Service = Typed<'Service'> & ServiceFields;
/** A service, as [schema.org](https://schema.org/Service) has it. */
export const Service: EntitySchema<Service> = entity('Service', serviceFields);

/** A service channel, as [schema.org](https://schema.org/ServiceChannel) has it. */
export type ServiceChannel = Typed<'ServiceChannel'> & ServiceChannelFields;
/** A service channel, as [schema.org](https://schema.org/ServiceChannel) has it. */
export const ServiceChannel: EntitySchema<ServiceChannel> = entity('ServiceChannel', serviceChannelFields);

/** A speakable specification, as [schema.org](https://schema.org/SpeakableSpecification) has it. */
export type SpeakableSpecification = Typed<'SpeakableSpecification'> & SpeakableSpecificationFields;
/** A speakable specification, as [schema.org](https://schema.org/SpeakableSpecification) has it. */
export const SpeakableSpecification: EntitySchema<SpeakableSpecification> = entity(
  'SpeakableSpecification',
  speakableSpecificationFields
);

/** A statistical population, as [schema.org](https://schema.org/StatisticalPopulation) has it. */
export type StatisticalPopulation = Typed<'StatisticalPopulation'> & StatisticalPopulationFields;
/** A statistical population, as [schema.org](https://schema.org/StatisticalPopulation) has it. */
export const StatisticalPopulation: EntitySchema<StatisticalPopulation> = entity(
  'StatisticalPopulation',
  statisticalPopulationFields
);

/** A statistical variable, as [schema.org](https://schema.org/StatisticalVariable) has it. */
export type StatisticalVariable = Typed<'StatisticalVariable'> & StatisticalVariableFields;
/** A statistical variable, as [schema.org](https://schema.org/StatisticalVariable) has it. */
export const StatisticalVariable: EntitySchema<StatisticalVariable> = entity(
  'StatisticalVariable',
  statisticalVariableFields
);

/** A structured value, as [schema.org](https://schema.org/StructuredValue) has it. */
export type StructuredValue = Typed<'StructuredValue'> & ThingFields;
/** A structured value, as [schema.org](https://schema.org/StructuredValue) has it. */
export const StructuredValue: EntitySchema<StructuredValue> = entity('StructuredValue', thingFields);

/** A taxi reservation, as [schema.org](https://schema.org/TaxiReservation) has it. */
export type TaxiReservation = Typed<'TaxiReservation'> & TaxiReservationFields;
/** A taxi reservation, as [schema.org](https://schema.org/TaxiReservation) has it. */
export const TaxiReservation: EntitySchema<TaxiReservation> = entity(
  'TaxiReservation',
  taxiReservationFields
);

/** A taxi service, as [schema.org](https://schema.org/TaxiService) has it. */
export type TaxiService = Typed<'TaxiService'> & ServiceFields;
/** A taxi service, as [schema.org](https://schema.org/TaxiService) has it. */
export const TaxiService: EntitySchema<TaxiService> = entity('TaxiService', serviceFields);

/** A television channel, as [schema.org](https://schema.org/TelevisionChannel) has it. */
export type TelevisionChannel = Typed<'TelevisionChannel'> & BroadcastChannelFields;
/** A television channel, as [schema.org](https://schema.org/TelevisionChannel) has it. */
export const TelevisionChannel: EntitySchema<TelevisionChannel> = entity(
  'TelevisionChannel',
  broadcastChannelFields
);

/** A ticket, as [schema.org](https://schema.org/Ticket) has it. */
export type Ticket = Typed<'Ticket'> & TicketFields;
/** A ticket, as [schema.org](https://schema.org/Ticket) has it. */
export const Ticket: EntitySchema<Ticket> = entity('Ticket', ticketFields);

/** A tourist trip, as [schema.org](https://schema.org/TouristTrip) has it. */
export type TouristTrip = Typed<'TouristTrip'> & TouristTripFields;
/** A tourist trip, as [schema.org](https://schema.org/TouristTrip) has it. */
export const TouristTrip: EntitySchema<TouristTrip> = entity('TouristTrip', touristTripFields);

/** A train reservation, as [schema.org](https://schema.org/TrainReservation) has it. */
export type TrainReservation = Typed<'TrainReservation'> & ReservationFields;
/** A train reservation, as [schema.org](https://schema.org/TrainReservation) has it. */
export const TrainReservation: EntitySchema<TrainReservation> = entity('TrainReservation', reservationFields);

/** A train trip, as [schema.org](https://schema.org/TrainTrip) has it. */
export type TrainTrip = Typed<'TrainTrip'> & TrainTripFields;
/** A train trip, as [schema.org](https://schema.org/TrainTrip) has it. */
export const TrainTrip: EntitySchema<TrainTrip> = entity('TrainTrip', trainTripFields);

/** A trip, as [schema.org](https://schema.org/Trip) has it. */
export type Trip = Typed<'Trip'> & TripFields;
/** A trip, as [schema.org](https://schema.org/Trip) has it. */
export const Trip: EntitySchema<Trip> = entity('Trip', tripFields);

/** A virtual location, as [schema.org](https://schema.org/VirtualLocation) has it. */
export type VirtualLocation = Typed<'VirtualLocation'> & ThingFields;
/** A virtual location, as [schema.org](https://schema.org/VirtualLocation) has it. */
export const VirtualLocation: EntitySchema<VirtualLocation> = entity('VirtualLocation', thingFields);

/** A web API, as [schema.org](https://schema.org/WebAPI) has it. */
export type WebAPI = Typed<'WebAPI'> & WebAPIFields;
/** A web API, as [schema.org](https://schema.org/WebAPI) has it. */
export const WebAPI: EntitySchema<WebAPI> = entity('WebAPI', webAPIFields);

/** A work based program, as [schema.org](https://schema.org/WorkBasedProgram) has it. */
export type WorkBasedProgram = Typed<'WorkBasedProgram'> & WorkBasedProgramFields;
/** A work based program, as [schema.org](https://schema.org/WorkBasedProgram) has it. */
export const WorkBasedProgram: EntitySchema<WorkBasedProgram> = entity(
  'WorkBasedProgram',
  workBasedProgramFields
);
