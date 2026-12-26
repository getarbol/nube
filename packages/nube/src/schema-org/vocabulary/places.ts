// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  accommodationFields,
  airportFields,
  apartmentFields,
  apartmentComplexFields,
  archiveOrganizationFields,
  civicStructureFields,
  educationalOrganizationFields,
  financialServiceFields,
  foodEstablishmentFields,
  hospitalFields,
  hotelRoomFields,
  houseFields,
  individualPhysicianFields,
  localBusinessFields,
  lodgingBusinessFields,
  medicalClinicFields,
  medicalOrganizationFields,
  movieTheaterFields,
  physicianFields,
  residenceFields,
  singleFamilyResidenceFields,
  suiteFields,
  touristAttractionFields,
  touristDestinationFields,
} from './fields';
import type {
  AccommodationFields,
  AirportFields,
  ApartmentFields,
  ApartmentComplexFields,
  ArchiveOrganizationFields,
  CivicStructureFields,
  EducationalOrganizationFields,
  FinancialServiceFields,
  FoodEstablishmentFields,
  HospitalFields,
  HotelRoomFields,
  HouseFields,
  IndividualPhysicianFields,
  LocalBusinessFields,
  LodgingBusinessFields,
  MedicalClinicFields,
  MedicalOrganizationFields,
  MovieTheaterFields,
  PhysicianFields,
  ResidenceFields,
  SingleFamilyResidenceFields,
  SuiteFields,
  TouristAttractionFields,
  TouristDestinationFields,
} from './fields';
import { placeFields } from './parts';
import type { PlaceFields } from './parts';

/** An accommodation, as [schema.org](https://schema.org/Accommodation) has it. */
export type Accommodation = Typed<'Accommodation'> & AccommodationFields;
/** An accommodation, as [schema.org](https://schema.org/Accommodation) has it. */
export const Accommodation: EntitySchema<Accommodation> = entity('Accommodation', accommodationFields);

/** An accounting service, as [schema.org](https://schema.org/AccountingService) has it. */
export type AccountingService = Typed<'AccountingService'> & FinancialServiceFields;
/** An accounting service, as [schema.org](https://schema.org/AccountingService) has it. */
export const AccountingService: EntitySchema<AccountingService> = entity(
  'AccountingService',
  financialServiceFields
);

/** An administrative area, as [schema.org](https://schema.org/AdministrativeArea) has it. */
export type AdministrativeArea = Typed<'AdministrativeArea'> & PlaceFields;
/** An administrative area, as [schema.org](https://schema.org/AdministrativeArea) has it. */
export const AdministrativeArea: EntitySchema<AdministrativeArea> = entity('AdministrativeArea', placeFields);

/** An adult entertainment, as [schema.org](https://schema.org/AdultEntertainment) has it. */
export type AdultEntertainment = Typed<'AdultEntertainment'> & LocalBusinessFields;
/** An adult entertainment, as [schema.org](https://schema.org/AdultEntertainment) has it. */
export const AdultEntertainment: EntitySchema<AdultEntertainment> = entity(
  'AdultEntertainment',
  localBusinessFields
);

/** An airport, as [schema.org](https://schema.org/Airport) has it. */
export type Airport = Typed<'Airport'> & AirportFields;
/** An airport, as [schema.org](https://schema.org/Airport) has it. */
export const Airport: EntitySchema<Airport> = entity('Airport', airportFields);

/** An amusement park, as [schema.org](https://schema.org/AmusementPark) has it. */
export type AmusementPark = Typed<'AmusementPark'> & LocalBusinessFields;
/** An amusement park, as [schema.org](https://schema.org/AmusementPark) has it. */
export const AmusementPark: EntitySchema<AmusementPark> = entity('AmusementPark', localBusinessFields);

/** An animal shelter, as [schema.org](https://schema.org/AnimalShelter) has it. */
export type AnimalShelter = Typed<'AnimalShelter'> & LocalBusinessFields;
/** An animal shelter, as [schema.org](https://schema.org/AnimalShelter) has it. */
export const AnimalShelter: EntitySchema<AnimalShelter> = entity('AnimalShelter', localBusinessFields);

/** An apartment, as [schema.org](https://schema.org/Apartment) has it. */
export type Apartment = Typed<'Apartment'> & ApartmentFields;
/** An apartment, as [schema.org](https://schema.org/Apartment) has it. */
export const Apartment: EntitySchema<Apartment> = entity('Apartment', apartmentFields);

/** An apartment complex, as [schema.org](https://schema.org/ApartmentComplex) has it. */
export type ApartmentComplex = Typed<'ApartmentComplex'> & ApartmentComplexFields;
/** An apartment complex, as [schema.org](https://schema.org/ApartmentComplex) has it. */
export const ApartmentComplex: EntitySchema<ApartmentComplex> = entity(
  'ApartmentComplex',
  apartmentComplexFields
);

/** An aquarium, as [schema.org](https://schema.org/Aquarium) has it. */
export type Aquarium = Typed<'Aquarium'> & CivicStructureFields;
/** An aquarium, as [schema.org](https://schema.org/Aquarium) has it. */
export const Aquarium: EntitySchema<Aquarium> = entity('Aquarium', civicStructureFields);

/** An archive organization, as [schema.org](https://schema.org/ArchiveOrganization) has it. */
export type ArchiveOrganization = Typed<'ArchiveOrganization'> & ArchiveOrganizationFields;
/** An archive organization, as [schema.org](https://schema.org/ArchiveOrganization) has it. */
export const ArchiveOrganization: EntitySchema<ArchiveOrganization> = entity(
  'ArchiveOrganization',
  archiveOrganizationFields
);

/** An art gallery, as [schema.org](https://schema.org/ArtGallery) has it. */
export type ArtGallery = Typed<'ArtGallery'> & LocalBusinessFields;
/** An art gallery, as [schema.org](https://schema.org/ArtGallery) has it. */
export const ArtGallery: EntitySchema<ArtGallery> = entity('ArtGallery', localBusinessFields);

/** An attorney, as [schema.org](https://schema.org/Attorney) has it. */
export type Attorney = Typed<'Attorney'> & LocalBusinessFields;
/** An attorney, as [schema.org](https://schema.org/Attorney) has it. */
export const Attorney: EntitySchema<Attorney> = entity('Attorney', localBusinessFields);

/** An auto body shop, as [schema.org](https://schema.org/AutoBodyShop) has it. */
export type AutoBodyShop = Typed<'AutoBodyShop'> & LocalBusinessFields;
/** An auto body shop, as [schema.org](https://schema.org/AutoBodyShop) has it. */
export const AutoBodyShop: EntitySchema<AutoBodyShop> = entity('AutoBodyShop', localBusinessFields);

/** An auto dealer, as [schema.org](https://schema.org/AutoDealer) has it. */
export type AutoDealer = Typed<'AutoDealer'> & LocalBusinessFields;
/** An auto dealer, as [schema.org](https://schema.org/AutoDealer) has it. */
export const AutoDealer: EntitySchema<AutoDealer> = entity('AutoDealer', localBusinessFields);

/** An auto parts store, as [schema.org](https://schema.org/AutoPartsStore) has it. */
export type AutoPartsStore = Typed<'AutoPartsStore'> & LocalBusinessFields;
/** An auto parts store, as [schema.org](https://schema.org/AutoPartsStore) has it. */
export const AutoPartsStore: EntitySchema<AutoPartsStore> = entity('AutoPartsStore', localBusinessFields);

/** An auto rental, as [schema.org](https://schema.org/AutoRental) has it. */
export type AutoRental = Typed<'AutoRental'> & LocalBusinessFields;
/** An auto rental, as [schema.org](https://schema.org/AutoRental) has it. */
export const AutoRental: EntitySchema<AutoRental> = entity('AutoRental', localBusinessFields);

/** An auto repair, as [schema.org](https://schema.org/AutoRepair) has it. */
export type AutoRepair = Typed<'AutoRepair'> & LocalBusinessFields;
/** An auto repair, as [schema.org](https://schema.org/AutoRepair) has it. */
export const AutoRepair: EntitySchema<AutoRepair> = entity('AutoRepair', localBusinessFields);

/** An auto wash, as [schema.org](https://schema.org/AutoWash) has it. */
export type AutoWash = Typed<'AutoWash'> & LocalBusinessFields;
/** An auto wash, as [schema.org](https://schema.org/AutoWash) has it. */
export const AutoWash: EntitySchema<AutoWash> = entity('AutoWash', localBusinessFields);

/** An automated teller, as [schema.org](https://schema.org/AutomatedTeller) has it. */
export type AutomatedTeller = Typed<'AutomatedTeller'> & FinancialServiceFields;
/** An automated teller, as [schema.org](https://schema.org/AutomatedTeller) has it. */
export const AutomatedTeller: EntitySchema<AutomatedTeller> = entity(
  'AutomatedTeller',
  financialServiceFields
);

/** An automotive business, as [schema.org](https://schema.org/AutomotiveBusiness) has it. */
export type AutomotiveBusiness = Typed<'AutomotiveBusiness'> & LocalBusinessFields;
/** An automotive business, as [schema.org](https://schema.org/AutomotiveBusiness) has it. */
export const AutomotiveBusiness: EntitySchema<AutomotiveBusiness> = entity(
  'AutomotiveBusiness',
  localBusinessFields
);

/** A bakery, as [schema.org](https://schema.org/Bakery) has it. */
export type Bakery = Typed<'Bakery'> & FoodEstablishmentFields;
/** A bakery, as [schema.org](https://schema.org/Bakery) has it. */
export const Bakery: EntitySchema<Bakery> = entity('Bakery', foodEstablishmentFields);

/** A bank or credit union, as [schema.org](https://schema.org/BankOrCreditUnion) has it. */
export type BankOrCreditUnion = Typed<'BankOrCreditUnion'> & FinancialServiceFields;
/** A bank or credit union, as [schema.org](https://schema.org/BankOrCreditUnion) has it. */
export const BankOrCreditUnion: EntitySchema<BankOrCreditUnion> = entity(
  'BankOrCreditUnion',
  financialServiceFields
);

/** A bar or pub, as [schema.org](https://schema.org/BarOrPub) has it. */
export type BarOrPub = Typed<'BarOrPub'> & FoodEstablishmentFields;
/** A bar or pub, as [schema.org](https://schema.org/BarOrPub) has it. */
export const BarOrPub: EntitySchema<BarOrPub> = entity('BarOrPub', foodEstablishmentFields);

/** A beach, as [schema.org](https://schema.org/Beach) has it. */
export type Beach = Typed<'Beach'> & CivicStructureFields;
/** A beach, as [schema.org](https://schema.org/Beach) has it. */
export const Beach: EntitySchema<Beach> = entity('Beach', civicStructureFields);

/** A beauty salon, as [schema.org](https://schema.org/BeautySalon) has it. */
export type BeautySalon = Typed<'BeautySalon'> & LocalBusinessFields;
/** A beauty salon, as [schema.org](https://schema.org/BeautySalon) has it. */
export const BeautySalon: EntitySchema<BeautySalon> = entity('BeautySalon', localBusinessFields);

/** A bed and breakfast, as [schema.org](https://schema.org/BedAndBreakfast) has it. */
export type BedAndBreakfast = Typed<'BedAndBreakfast'> & LodgingBusinessFields;
/** A bed and breakfast, as [schema.org](https://schema.org/BedAndBreakfast) has it. */
export const BedAndBreakfast: EntitySchema<BedAndBreakfast> = entity(
  'BedAndBreakfast',
  lodgingBusinessFields
);

/** A bike store, as [schema.org](https://schema.org/BikeStore) has it. */
export type BikeStore = Typed<'BikeStore'> & LocalBusinessFields;
/** A bike store, as [schema.org](https://schema.org/BikeStore) has it. */
export const BikeStore: EntitySchema<BikeStore> = entity('BikeStore', localBusinessFields);

/** A boat terminal, as [schema.org](https://schema.org/BoatTerminal) has it. */
export type BoatTerminal = Typed<'BoatTerminal'> & CivicStructureFields;
/** A boat terminal, as [schema.org](https://schema.org/BoatTerminal) has it. */
export const BoatTerminal: EntitySchema<BoatTerminal> = entity('BoatTerminal', civicStructureFields);

/** A body of water, as [schema.org](https://schema.org/BodyOfWater) has it. */
export type BodyOfWater = Typed<'BodyOfWater'> & PlaceFields;
/** A body of water, as [schema.org](https://schema.org/BodyOfWater) has it. */
export const BodyOfWater: EntitySchema<BodyOfWater> = entity('BodyOfWater', placeFields);

/** A book store, as [schema.org](https://schema.org/BookStore) has it. */
export type BookStore = Typed<'BookStore'> & LocalBusinessFields;
/** A book store, as [schema.org](https://schema.org/BookStore) has it. */
export const BookStore: EntitySchema<BookStore> = entity('BookStore', localBusinessFields);

/** A bowling alley, as [schema.org](https://schema.org/BowlingAlley) has it. */
export type BowlingAlley = Typed<'BowlingAlley'> & LocalBusinessFields;
/** A bowling alley, as [schema.org](https://schema.org/BowlingAlley) has it. */
export const BowlingAlley: EntitySchema<BowlingAlley> = entity('BowlingAlley', localBusinessFields);

/** A brewery, as [schema.org](https://schema.org/Brewery) has it. */
export type Brewery = Typed<'Brewery'> & FoodEstablishmentFields;
/** A brewery, as [schema.org](https://schema.org/Brewery) has it. */
export const Brewery: EntitySchema<Brewery> = entity('Brewery', foodEstablishmentFields);

/** A bridge, as [schema.org](https://schema.org/Bridge) has it. */
export type Bridge = Typed<'Bridge'> & CivicStructureFields;
/** A bridge, as [schema.org](https://schema.org/Bridge) has it. */
export const Bridge: EntitySchema<Bridge> = entity('Bridge', civicStructureFields);

/** A buddhist temple, as [schema.org](https://schema.org/BuddhistTemple) has it. */
export type BuddhistTemple = Typed<'BuddhistTemple'> & CivicStructureFields;
/** A buddhist temple, as [schema.org](https://schema.org/BuddhistTemple) has it. */
export const BuddhistTemple: EntitySchema<BuddhistTemple> = entity('BuddhistTemple', civicStructureFields);

/** A bus station, as [schema.org](https://schema.org/BusStation) has it. */
export type BusStation = Typed<'BusStation'> & CivicStructureFields;
/** A bus station, as [schema.org](https://schema.org/BusStation) has it. */
export const BusStation: EntitySchema<BusStation> = entity('BusStation', civicStructureFields);

/** A bus stop, as [schema.org](https://schema.org/BusStop) has it. */
export type BusStop = Typed<'BusStop'> & CivicStructureFields;
/** A bus stop, as [schema.org](https://schema.org/BusStop) has it. */
export const BusStop: EntitySchema<BusStop> = entity('BusStop', civicStructureFields);

/** A cafe or coffee shop, as [schema.org](https://schema.org/CafeOrCoffeeShop) has it. */
export type CafeOrCoffeeShop = Typed<'CafeOrCoffeeShop'> & FoodEstablishmentFields;
/** A cafe or coffee shop, as [schema.org](https://schema.org/CafeOrCoffeeShop) has it. */
export const CafeOrCoffeeShop: EntitySchema<CafeOrCoffeeShop> = entity(
  'CafeOrCoffeeShop',
  foodEstablishmentFields
);

/** A campground, as [schema.org](https://schema.org/Campground) has it. */
export type Campground = Typed<'Campground'> & CivicStructureFields & LodgingBusinessFields;
/** A campground, as [schema.org](https://schema.org/Campground) has it. */
export const Campground: EntitySchema<Campground> = entity('Campground', () => ({
  ...civicStructureFields(),
  ...lodgingBusinessFields(),
}));

/** A camping pitch, as [schema.org](https://schema.org/CampingPitch) has it. */
export type CampingPitch = Typed<'CampingPitch'> & AccommodationFields;
/** A camping pitch, as [schema.org](https://schema.org/CampingPitch) has it. */
export const CampingPitch: EntitySchema<CampingPitch> = entity('CampingPitch', accommodationFields);

/** A canal, as [schema.org](https://schema.org/Canal) has it. */
export type Canal = Typed<'Canal'> & PlaceFields;
/** A canal, as [schema.org](https://schema.org/Canal) has it. */
export const Canal: EntitySchema<Canal> = entity('Canal', placeFields);

/** A casino, as [schema.org](https://schema.org/Casino) has it. */
export type Casino = Typed<'Casino'> & LocalBusinessFields;
/** A casino, as [schema.org](https://schema.org/Casino) has it. */
export const Casino: EntitySchema<Casino> = entity('Casino', localBusinessFields);

/** A catholic church, as [schema.org](https://schema.org/CatholicChurch) has it. */
export type CatholicChurch = Typed<'CatholicChurch'> & CivicStructureFields;
/** A catholic church, as [schema.org](https://schema.org/CatholicChurch) has it. */
export const CatholicChurch: EntitySchema<CatholicChurch> = entity('CatholicChurch', civicStructureFields);

/** A cemetery, as [schema.org](https://schema.org/Cemetery) has it. */
export type Cemetery = Typed<'Cemetery'> & CivicStructureFields;
/** A cemetery, as [schema.org](https://schema.org/Cemetery) has it. */
export const Cemetery: EntitySchema<Cemetery> = entity('Cemetery', civicStructureFields);

/** A child care, as [schema.org](https://schema.org/ChildCare) has it. */
export type ChildCare = Typed<'ChildCare'> & LocalBusinessFields;
/** A child care, as [schema.org](https://schema.org/ChildCare) has it. */
export const ChildCare: EntitySchema<ChildCare> = entity('ChildCare', localBusinessFields);

/** A church, as [schema.org](https://schema.org/Church) has it. */
export type Church = Typed<'Church'> & CivicStructureFields;
/** A church, as [schema.org](https://schema.org/Church) has it. */
export const Church: EntitySchema<Church> = entity('Church', civicStructureFields);

/** A city, as [schema.org](https://schema.org/City) has it. */
export type City = Typed<'City'> & PlaceFields;
/** A city, as [schema.org](https://schema.org/City) has it. */
export const City: EntitySchema<City> = entity('City', placeFields);

/** A city hall, as [schema.org](https://schema.org/CityHall) has it. */
export type CityHall = Typed<'CityHall'> & CivicStructureFields;
/** A city hall, as [schema.org](https://schema.org/CityHall) has it. */
export const CityHall: EntitySchema<CityHall> = entity('CityHall', civicStructureFields);

/** A civic structure, as [schema.org](https://schema.org/CivicStructure) has it. */
export type CivicStructure = Typed<'CivicStructure'> & CivicStructureFields;
/** A civic structure, as [schema.org](https://schema.org/CivicStructure) has it. */
export const CivicStructure: EntitySchema<CivicStructure> = entity('CivicStructure', civicStructureFields);

/** A clothing store, as [schema.org](https://schema.org/ClothingStore) has it. */
export type ClothingStore = Typed<'ClothingStore'> & LocalBusinessFields;
/** A clothing store, as [schema.org](https://schema.org/ClothingStore) has it. */
export const ClothingStore: EntitySchema<ClothingStore> = entity('ClothingStore', localBusinessFields);

/** A college or university, as [schema.org](https://schema.org/CollegeOrUniversity) has it. */
export type CollegeOrUniversity = Typed<'CollegeOrUniversity'> & EducationalOrganizationFields;
/** A college or university, as [schema.org](https://schema.org/CollegeOrUniversity) has it. */
export const CollegeOrUniversity: EntitySchema<CollegeOrUniversity> = entity(
  'CollegeOrUniversity',
  educationalOrganizationFields
);

/** A comedy club, as [schema.org](https://schema.org/ComedyClub) has it. */
export type ComedyClub = Typed<'ComedyClub'> & LocalBusinessFields;
/** A comedy club, as [schema.org](https://schema.org/ComedyClub) has it. */
export const ComedyClub: EntitySchema<ComedyClub> = entity('ComedyClub', localBusinessFields);

/** A computer store, as [schema.org](https://schema.org/ComputerStore) has it. */
export type ComputerStore = Typed<'ComputerStore'> & LocalBusinessFields;
/** A computer store, as [schema.org](https://schema.org/ComputerStore) has it. */
export const ComputerStore: EntitySchema<ComputerStore> = entity('ComputerStore', localBusinessFields);

/** A continent, as [schema.org](https://schema.org/Continent) has it. */
export type Continent = Typed<'Continent'> & PlaceFields;
/** A continent, as [schema.org](https://schema.org/Continent) has it. */
export const Continent: EntitySchema<Continent> = entity('Continent', placeFields);

/** A convenience store, as [schema.org](https://schema.org/ConvenienceStore) has it. */
export type ConvenienceStore = Typed<'ConvenienceStore'> & LocalBusinessFields;
/** A convenience store, as [schema.org](https://schema.org/ConvenienceStore) has it. */
export const ConvenienceStore: EntitySchema<ConvenienceStore> = entity(
  'ConvenienceStore',
  localBusinessFields
);

/** A country, as [schema.org](https://schema.org/Country) has it. */
export type Country = Typed<'Country'> & PlaceFields;
/** A country, as [schema.org](https://schema.org/Country) has it. */
export const Country: EntitySchema<Country> = entity('Country', placeFields);

/** A courthouse, as [schema.org](https://schema.org/Courthouse) has it. */
export type Courthouse = Typed<'Courthouse'> & CivicStructureFields;
/** A courthouse, as [schema.org](https://schema.org/Courthouse) has it. */
export const Courthouse: EntitySchema<Courthouse> = entity('Courthouse', civicStructureFields);

/** A covid testing facility, as [schema.org](https://schema.org/CovidTestingFacility) has it. */
export type CovidTestingFacility = Typed<'CovidTestingFacility'> & MedicalClinicFields;
/** A covid testing facility, as [schema.org](https://schema.org/CovidTestingFacility) has it. */
export const CovidTestingFacility: EntitySchema<CovidTestingFacility> = entity(
  'CovidTestingFacility',
  medicalClinicFields
);

/** A crematorium, as [schema.org](https://schema.org/Crematorium) has it. */
export type Crematorium = Typed<'Crematorium'> & CivicStructureFields;
/** A crematorium, as [schema.org](https://schema.org/Crematorium) has it. */
export const Crematorium: EntitySchema<Crematorium> = entity('Crematorium', civicStructureFields);

/** A day spa, as [schema.org](https://schema.org/DaySpa) has it. */
export type DaySpa = Typed<'DaySpa'> & LocalBusinessFields;
/** A day spa, as [schema.org](https://schema.org/DaySpa) has it. */
export const DaySpa: EntitySchema<DaySpa> = entity('DaySpa', localBusinessFields);

/** A defence establishment, as [schema.org](https://schema.org/DefenceEstablishment) has it. */
export type DefenceEstablishment = Typed<'DefenceEstablishment'> & CivicStructureFields;
/** A defence establishment, as [schema.org](https://schema.org/DefenceEstablishment) has it. */
export const DefenceEstablishment: EntitySchema<DefenceEstablishment> = entity(
  'DefenceEstablishment',
  civicStructureFields
);

/** A dentist, as [schema.org](https://schema.org/Dentist) has it. */
export type Dentist = Typed<'Dentist'> & LocalBusinessFields & MedicalOrganizationFields;
/** A dentist, as [schema.org](https://schema.org/Dentist) has it. */
export const Dentist: EntitySchema<Dentist> = entity('Dentist', () => ({
  ...localBusinessFields(),
  ...medicalOrganizationFields(),
}));

/** A department store, as [schema.org](https://schema.org/DepartmentStore) has it. */
export type DepartmentStore = Typed<'DepartmentStore'> & LocalBusinessFields;
/** A department store, as [schema.org](https://schema.org/DepartmentStore) has it. */
export const DepartmentStore: EntitySchema<DepartmentStore> = entity('DepartmentStore', localBusinessFields);

/** A distillery, as [schema.org](https://schema.org/Distillery) has it. */
export type Distillery = Typed<'Distillery'> & FoodEstablishmentFields;
/** A distillery, as [schema.org](https://schema.org/Distillery) has it. */
export const Distillery: EntitySchema<Distillery> = entity('Distillery', foodEstablishmentFields);

/** A dry cleaning or laundry, as [schema.org](https://schema.org/DryCleaningOrLaundry) has it. */
export type DryCleaningOrLaundry = Typed<'DryCleaningOrLaundry'> & LocalBusinessFields;
/** A dry cleaning or laundry, as [schema.org](https://schema.org/DryCleaningOrLaundry) has it. */
export const DryCleaningOrLaundry: EntitySchema<DryCleaningOrLaundry> = entity(
  'DryCleaningOrLaundry',
  localBusinessFields
);

/** An educational organization, as [schema.org](https://schema.org/EducationalOrganization) has it. */
export type EducationalOrganization = Typed<'EducationalOrganization'> & EducationalOrganizationFields;
/** An educational organization, as [schema.org](https://schema.org/EducationalOrganization) has it. */
export const EducationalOrganization: EntitySchema<EducationalOrganization> = entity(
  'EducationalOrganization',
  educationalOrganizationFields
);

/** An electrician, as [schema.org](https://schema.org/Electrician) has it. */
export type Electrician = Typed<'Electrician'> & LocalBusinessFields;
/** An electrician, as [schema.org](https://schema.org/Electrician) has it. */
export const Electrician: EntitySchema<Electrician> = entity('Electrician', localBusinessFields);

/** An electronics store, as [schema.org](https://schema.org/ElectronicsStore) has it. */
export type ElectronicsStore = Typed<'ElectronicsStore'> & LocalBusinessFields;
/** An electronics store, as [schema.org](https://schema.org/ElectronicsStore) has it. */
export const ElectronicsStore: EntitySchema<ElectronicsStore> = entity(
  'ElectronicsStore',
  localBusinessFields
);

/** An elementary school, as [schema.org](https://schema.org/ElementarySchool) has it. */
export type ElementarySchool = Typed<'ElementarySchool'> & EducationalOrganizationFields;
/** An elementary school, as [schema.org](https://schema.org/ElementarySchool) has it. */
export const ElementarySchool: EntitySchema<ElementarySchool> = entity(
  'ElementarySchool',
  educationalOrganizationFields
);

/** An embassy, as [schema.org](https://schema.org/Embassy) has it. */
export type Embassy = Typed<'Embassy'> & CivicStructureFields;
/** An embassy, as [schema.org](https://schema.org/Embassy) has it. */
export const Embassy: EntitySchema<Embassy> = entity('Embassy', civicStructureFields);

/** An emergency service, as [schema.org](https://schema.org/EmergencyService) has it. */
export type EmergencyService = Typed<'EmergencyService'> & LocalBusinessFields;
/** An emergency service, as [schema.org](https://schema.org/EmergencyService) has it. */
export const EmergencyService: EntitySchema<EmergencyService> = entity(
  'EmergencyService',
  localBusinessFields
);

/** An employment agency, as [schema.org](https://schema.org/EmploymentAgency) has it. */
export type EmploymentAgency = Typed<'EmploymentAgency'> & LocalBusinessFields;
/** An employment agency, as [schema.org](https://schema.org/EmploymentAgency) has it. */
export const EmploymentAgency: EntitySchema<EmploymentAgency> = entity(
  'EmploymentAgency',
  localBusinessFields
);

/** An entertainment business, as [schema.org](https://schema.org/EntertainmentBusiness) has it. */
export type EntertainmentBusiness = Typed<'EntertainmentBusiness'> & LocalBusinessFields;
/** An entertainment business, as [schema.org](https://schema.org/EntertainmentBusiness) has it. */
export const EntertainmentBusiness: EntitySchema<EntertainmentBusiness> = entity(
  'EntertainmentBusiness',
  localBusinessFields
);

/** An event venue, as [schema.org](https://schema.org/EventVenue) has it. */
export type EventVenue = Typed<'EventVenue'> & CivicStructureFields;
/** An event venue, as [schema.org](https://schema.org/EventVenue) has it. */
export const EventVenue: EntitySchema<EventVenue> = entity('EventVenue', civicStructureFields);

/** An exercise gym, as [schema.org](https://schema.org/ExerciseGym) has it. */
export type ExerciseGym = Typed<'ExerciseGym'> & LocalBusinessFields;
/** An exercise gym, as [schema.org](https://schema.org/ExerciseGym) has it. */
export const ExerciseGym: EntitySchema<ExerciseGym> = entity('ExerciseGym', localBusinessFields);

/** A fast food restaurant, as [schema.org](https://schema.org/FastFoodRestaurant) has it. */
export type FastFoodRestaurant = Typed<'FastFoodRestaurant'> & FoodEstablishmentFields;
/** A fast food restaurant, as [schema.org](https://schema.org/FastFoodRestaurant) has it. */
export const FastFoodRestaurant: EntitySchema<FastFoodRestaurant> = entity(
  'FastFoodRestaurant',
  foodEstablishmentFields
);

/** A financial service, as [schema.org](https://schema.org/FinancialService) has it. */
export type FinancialService = Typed<'FinancialService'> & FinancialServiceFields;
/** A financial service, as [schema.org](https://schema.org/FinancialService) has it. */
export const FinancialService: EntitySchema<FinancialService> = entity(
  'FinancialService',
  financialServiceFields
);

/** A fire station, as [schema.org](https://schema.org/FireStation) has it. */
export type FireStation = Typed<'FireStation'> & CivicStructureFields & LocalBusinessFields;
/** A fire station, as [schema.org](https://schema.org/FireStation) has it. */
export const FireStation: EntitySchema<FireStation> = entity('FireStation', () => ({
  ...civicStructureFields(),
  ...localBusinessFields(),
}));

/** A florist, as [schema.org](https://schema.org/Florist) has it. */
export type Florist = Typed<'Florist'> & LocalBusinessFields;
/** A florist, as [schema.org](https://schema.org/Florist) has it. */
export const Florist: EntitySchema<Florist> = entity('Florist', localBusinessFields);

/** A food establishment, as [schema.org](https://schema.org/FoodEstablishment) has it. */
export type FoodEstablishment = Typed<'FoodEstablishment'> & FoodEstablishmentFields;
/** A food establishment, as [schema.org](https://schema.org/FoodEstablishment) has it. */
export const FoodEstablishment: EntitySchema<FoodEstablishment> = entity(
  'FoodEstablishment',
  foodEstablishmentFields
);

/** A furniture store, as [schema.org](https://schema.org/FurnitureStore) has it. */
export type FurnitureStore = Typed<'FurnitureStore'> & LocalBusinessFields;
/** A furniture store, as [schema.org](https://schema.org/FurnitureStore) has it. */
export const FurnitureStore: EntitySchema<FurnitureStore> = entity('FurnitureStore', localBusinessFields);

/** A garden store, as [schema.org](https://schema.org/GardenStore) has it. */
export type GardenStore = Typed<'GardenStore'> & LocalBusinessFields;
/** A garden store, as [schema.org](https://schema.org/GardenStore) has it. */
export const GardenStore: EntitySchema<GardenStore> = entity('GardenStore', localBusinessFields);

/** A gas station, as [schema.org](https://schema.org/GasStation) has it. */
export type GasStation = Typed<'GasStation'> & LocalBusinessFields;
/** A gas station, as [schema.org](https://schema.org/GasStation) has it. */
export const GasStation: EntitySchema<GasStation> = entity('GasStation', localBusinessFields);

/** A gated residence community, as [schema.org](https://schema.org/GatedResidenceCommunity) has it. */
export type GatedResidenceCommunity = Typed<'GatedResidenceCommunity'> & ResidenceFields;
/** A gated residence community, as [schema.org](https://schema.org/GatedResidenceCommunity) has it. */
export const GatedResidenceCommunity: EntitySchema<GatedResidenceCommunity> = entity(
  'GatedResidenceCommunity',
  residenceFields
);

/** A general contractor, as [schema.org](https://schema.org/GeneralContractor) has it. */
export type GeneralContractor = Typed<'GeneralContractor'> & LocalBusinessFields;
/** A general contractor, as [schema.org](https://schema.org/GeneralContractor) has it. */
export const GeneralContractor: EntitySchema<GeneralContractor> = entity(
  'GeneralContractor',
  localBusinessFields
);

/** A golf course, as [schema.org](https://schema.org/GolfCourse) has it. */
export type GolfCourse = Typed<'GolfCourse'> & LocalBusinessFields;
/** A golf course, as [schema.org](https://schema.org/GolfCourse) has it. */
export const GolfCourse: EntitySchema<GolfCourse> = entity('GolfCourse', localBusinessFields);

/** A government building, as [schema.org](https://schema.org/GovernmentBuilding) has it. */
export type GovernmentBuilding = Typed<'GovernmentBuilding'> & CivicStructureFields;
/** A government building, as [schema.org](https://schema.org/GovernmentBuilding) has it. */
export const GovernmentBuilding: EntitySchema<GovernmentBuilding> = entity(
  'GovernmentBuilding',
  civicStructureFields
);

/** A government office, as [schema.org](https://schema.org/GovernmentOffice) has it. */
export type GovernmentOffice = Typed<'GovernmentOffice'> & LocalBusinessFields;
/** A government office, as [schema.org](https://schema.org/GovernmentOffice) has it. */
export const GovernmentOffice: EntitySchema<GovernmentOffice> = entity(
  'GovernmentOffice',
  localBusinessFields
);

/** A grocery store, as [schema.org](https://schema.org/GroceryStore) has it. */
export type GroceryStore = Typed<'GroceryStore'> & LocalBusinessFields;
/** A grocery store, as [schema.org](https://schema.org/GroceryStore) has it. */
export const GroceryStore: EntitySchema<GroceryStore> = entity('GroceryStore', localBusinessFields);

/** A HVAC business, as [schema.org](https://schema.org/HVACBusiness) has it. */
export type HVACBusiness = Typed<'HVACBusiness'> & LocalBusinessFields;
/** A HVAC business, as [schema.org](https://schema.org/HVACBusiness) has it. */
export const HVACBusiness: EntitySchema<HVACBusiness> = entity('HVACBusiness', localBusinessFields);

/** A hair salon, as [schema.org](https://schema.org/HairSalon) has it. */
export type HairSalon = Typed<'HairSalon'> & LocalBusinessFields;
/** A hair salon, as [schema.org](https://schema.org/HairSalon) has it. */
export const HairSalon: EntitySchema<HairSalon> = entity('HairSalon', localBusinessFields);

/** A hardware store, as [schema.org](https://schema.org/HardwareStore) has it. */
export type HardwareStore = Typed<'HardwareStore'> & LocalBusinessFields;
/** A hardware store, as [schema.org](https://schema.org/HardwareStore) has it. */
export const HardwareStore: EntitySchema<HardwareStore> = entity('HardwareStore', localBusinessFields);

/** A health and beauty business, as [schema.org](https://schema.org/HealthAndBeautyBusiness) has it. */
export type HealthAndBeautyBusiness = Typed<'HealthAndBeautyBusiness'> & LocalBusinessFields;
/** A health and beauty business, as [schema.org](https://schema.org/HealthAndBeautyBusiness) has it. */
export const HealthAndBeautyBusiness: EntitySchema<HealthAndBeautyBusiness> = entity(
  'HealthAndBeautyBusiness',
  localBusinessFields
);

/** A health club, as [schema.org](https://schema.org/HealthClub) has it. */
export type HealthClub = Typed<'HealthClub'> & LocalBusinessFields;
/** A health club, as [schema.org](https://schema.org/HealthClub) has it. */
export const HealthClub: EntitySchema<HealthClub> = entity('HealthClub', localBusinessFields);

/** A high school, as [schema.org](https://schema.org/HighSchool) has it. */
export type HighSchool = Typed<'HighSchool'> & EducationalOrganizationFields;
/** A high school, as [schema.org](https://schema.org/HighSchool) has it. */
export const HighSchool: EntitySchema<HighSchool> = entity('HighSchool', educationalOrganizationFields);

/** A hindu temple, as [schema.org](https://schema.org/HinduTemple) has it. */
export type HinduTemple = Typed<'HinduTemple'> & CivicStructureFields;
/** A hindu temple, as [schema.org](https://schema.org/HinduTemple) has it. */
export const HinduTemple: EntitySchema<HinduTemple> = entity('HinduTemple', civicStructureFields);

/** A hobby shop, as [schema.org](https://schema.org/HobbyShop) has it. */
export type HobbyShop = Typed<'HobbyShop'> & LocalBusinessFields;
/** A hobby shop, as [schema.org](https://schema.org/HobbyShop) has it. */
export const HobbyShop: EntitySchema<HobbyShop> = entity('HobbyShop', localBusinessFields);

/** A home and construction business, as [schema.org](https://schema.org/HomeAndConstructionBusiness) has it. */
export type HomeAndConstructionBusiness = Typed<'HomeAndConstructionBusiness'> & LocalBusinessFields;
/** A home and construction business, as [schema.org](https://schema.org/HomeAndConstructionBusiness) has it. */
export const HomeAndConstructionBusiness: EntitySchema<HomeAndConstructionBusiness> = entity(
  'HomeAndConstructionBusiness',
  localBusinessFields
);

/** A home goods store, as [schema.org](https://schema.org/HomeGoodsStore) has it. */
export type HomeGoodsStore = Typed<'HomeGoodsStore'> & LocalBusinessFields;
/** A home goods store, as [schema.org](https://schema.org/HomeGoodsStore) has it. */
export const HomeGoodsStore: EntitySchema<HomeGoodsStore> = entity('HomeGoodsStore', localBusinessFields);

/** A hospital, as [schema.org](https://schema.org/Hospital) has it. */
export type Hospital = Typed<'Hospital'> & HospitalFields;
/** A hospital, as [schema.org](https://schema.org/Hospital) has it. */
export const Hospital: EntitySchema<Hospital> = entity('Hospital', hospitalFields);

/** A hostel, as [schema.org](https://schema.org/Hostel) has it. */
export type Hostel = Typed<'Hostel'> & LodgingBusinessFields;
/** A hostel, as [schema.org](https://schema.org/Hostel) has it. */
export const Hostel: EntitySchema<Hostel> = entity('Hostel', lodgingBusinessFields);

/** A hotel, as [schema.org](https://schema.org/Hotel) has it. */
export type Hotel = Typed<'Hotel'> & LodgingBusinessFields;
/** A hotel, as [schema.org](https://schema.org/Hotel) has it. */
export const Hotel: EntitySchema<Hotel> = entity('Hotel', lodgingBusinessFields);

/** A hotel room, as [schema.org](https://schema.org/HotelRoom) has it. */
export type HotelRoom = Typed<'HotelRoom'> & HotelRoomFields;
/** A hotel room, as [schema.org](https://schema.org/HotelRoom) has it. */
export const HotelRoom: EntitySchema<HotelRoom> = entity('HotelRoom', hotelRoomFields);

/** A house, as [schema.org](https://schema.org/House) has it. */
export type House = Typed<'House'> & HouseFields;
/** A house, as [schema.org](https://schema.org/House) has it. */
export const House: EntitySchema<House> = entity('House', houseFields);

/** A house painter, as [schema.org](https://schema.org/HousePainter) has it. */
export type HousePainter = Typed<'HousePainter'> & LocalBusinessFields;
/** A house painter, as [schema.org](https://schema.org/HousePainter) has it. */
export const HousePainter: EntitySchema<HousePainter> = entity('HousePainter', localBusinessFields);

/** An ice cream shop, as [schema.org](https://schema.org/IceCreamShop) has it. */
export type IceCreamShop = Typed<'IceCreamShop'> & FoodEstablishmentFields;
/** An ice cream shop, as [schema.org](https://schema.org/IceCreamShop) has it. */
export const IceCreamShop: EntitySchema<IceCreamShop> = entity('IceCreamShop', foodEstablishmentFields);

/** An individual physician, as [schema.org](https://schema.org/IndividualPhysician) has it. */
export type IndividualPhysician = Typed<'IndividualPhysician'> & IndividualPhysicianFields;
/** An individual physician, as [schema.org](https://schema.org/IndividualPhysician) has it. */
export const IndividualPhysician: EntitySchema<IndividualPhysician> = entity(
  'IndividualPhysician',
  individualPhysicianFields
);

/** An insurance agency, as [schema.org](https://schema.org/InsuranceAgency) has it. */
export type InsuranceAgency = Typed<'InsuranceAgency'> & FinancialServiceFields;
/** An insurance agency, as [schema.org](https://schema.org/InsuranceAgency) has it. */
export const InsuranceAgency: EntitySchema<InsuranceAgency> = entity(
  'InsuranceAgency',
  financialServiceFields
);

/** An internet cafe, as [schema.org](https://schema.org/InternetCafe) has it. */
export type InternetCafe = Typed<'InternetCafe'> & LocalBusinessFields;
/** An internet cafe, as [schema.org](https://schema.org/InternetCafe) has it. */
export const InternetCafe: EntitySchema<InternetCafe> = entity('InternetCafe', localBusinessFields);

/** A jewelry store, as [schema.org](https://schema.org/JewelryStore) has it. */
export type JewelryStore = Typed<'JewelryStore'> & LocalBusinessFields;
/** A jewelry store, as [schema.org](https://schema.org/JewelryStore) has it. */
export const JewelryStore: EntitySchema<JewelryStore> = entity('JewelryStore', localBusinessFields);

/** A lake body of water, as [schema.org](https://schema.org/LakeBodyOfWater) has it. */
export type LakeBodyOfWater = Typed<'LakeBodyOfWater'> & PlaceFields;
/** A lake body of water, as [schema.org](https://schema.org/LakeBodyOfWater) has it. */
export const LakeBodyOfWater: EntitySchema<LakeBodyOfWater> = entity('LakeBodyOfWater', placeFields);

/** A landform, as [schema.org](https://schema.org/Landform) has it. */
export type Landform = Typed<'Landform'> & PlaceFields;
/** A landform, as [schema.org](https://schema.org/Landform) has it. */
export const Landform: EntitySchema<Landform> = entity('Landform', placeFields);

/** A landmarks or historical buildings, as [schema.org](https://schema.org/LandmarksOrHistoricalBuildings) has it. */
export type LandmarksOrHistoricalBuildings = Typed<'LandmarksOrHistoricalBuildings'> & PlaceFields;
/** A landmarks or historical buildings, as [schema.org](https://schema.org/LandmarksOrHistoricalBuildings) has it. */
export const LandmarksOrHistoricalBuildings: EntitySchema<LandmarksOrHistoricalBuildings> = entity(
  'LandmarksOrHistoricalBuildings',
  placeFields
);

/** A legal service, as [schema.org](https://schema.org/LegalService) has it. */
export type LegalService = Typed<'LegalService'> & LocalBusinessFields;
/** A legal service, as [schema.org](https://schema.org/LegalService) has it. */
export const LegalService: EntitySchema<LegalService> = entity('LegalService', localBusinessFields);

/** A legislative building, as [schema.org](https://schema.org/LegislativeBuilding) has it. */
export type LegislativeBuilding = Typed<'LegislativeBuilding'> & CivicStructureFields;
/** A legislative building, as [schema.org](https://schema.org/LegislativeBuilding) has it. */
export const LegislativeBuilding: EntitySchema<LegislativeBuilding> = entity(
  'LegislativeBuilding',
  civicStructureFields
);

/** A library, as [schema.org](https://schema.org/Library) has it. */
export type Library = Typed<'Library'> & LocalBusinessFields;
/** A library, as [schema.org](https://schema.org/Library) has it. */
export const Library: EntitySchema<Library> = entity('Library', localBusinessFields);

/** A liquor store, as [schema.org](https://schema.org/LiquorStore) has it. */
export type LiquorStore = Typed<'LiquorStore'> & LocalBusinessFields;
/** A liquor store, as [schema.org](https://schema.org/LiquorStore) has it. */
export const LiquorStore: EntitySchema<LiquorStore> = entity('LiquorStore', localBusinessFields);

/** A local business, as [schema.org](https://schema.org/LocalBusiness) has it. */
export type LocalBusiness = Typed<'LocalBusiness'> & LocalBusinessFields;
/** A local business, as [schema.org](https://schema.org/LocalBusiness) has it. */
export const LocalBusiness: EntitySchema<LocalBusiness> = entity('LocalBusiness', localBusinessFields);

/** A locksmith, as [schema.org](https://schema.org/Locksmith) has it. */
export type Locksmith = Typed<'Locksmith'> & LocalBusinessFields;
/** A locksmith, as [schema.org](https://schema.org/Locksmith) has it. */
export const Locksmith: EntitySchema<Locksmith> = entity('Locksmith', localBusinessFields);

/** A lodging business, as [schema.org](https://schema.org/LodgingBusiness) has it. */
export type LodgingBusiness = Typed<'LodgingBusiness'> & LodgingBusinessFields;
/** A lodging business, as [schema.org](https://schema.org/LodgingBusiness) has it. */
export const LodgingBusiness: EntitySchema<LodgingBusiness> = entity(
  'LodgingBusiness',
  lodgingBusinessFields
);

/** A medical business, as [schema.org](https://schema.org/MedicalBusiness) has it. */
export type MedicalBusiness = Typed<'MedicalBusiness'> & LocalBusinessFields;
/** A medical business, as [schema.org](https://schema.org/MedicalBusiness) has it. */
export const MedicalBusiness: EntitySchema<MedicalBusiness> = entity('MedicalBusiness', localBusinessFields);

/** A medical clinic, as [schema.org](https://schema.org/MedicalClinic) has it. */
export type MedicalClinic = Typed<'MedicalClinic'> & MedicalClinicFields;
/** A medical clinic, as [schema.org](https://schema.org/MedicalClinic) has it. */
export const MedicalClinic: EntitySchema<MedicalClinic> = entity('MedicalClinic', medicalClinicFields);

/** A meeting room, as [schema.org](https://schema.org/MeetingRoom) has it. */
export type MeetingRoom = Typed<'MeetingRoom'> & AccommodationFields;
/** A meeting room, as [schema.org](https://schema.org/MeetingRoom) has it. */
export const MeetingRoom: EntitySchema<MeetingRoom> = entity('MeetingRoom', accommodationFields);

/** A mens clothing store, as [schema.org](https://schema.org/MensClothingStore) has it. */
export type MensClothingStore = Typed<'MensClothingStore'> & LocalBusinessFields;
/** A mens clothing store, as [schema.org](https://schema.org/MensClothingStore) has it. */
export const MensClothingStore: EntitySchema<MensClothingStore> = entity(
  'MensClothingStore',
  localBusinessFields
);

/** A middle school, as [schema.org](https://schema.org/MiddleSchool) has it. */
export type MiddleSchool = Typed<'MiddleSchool'> & EducationalOrganizationFields;
/** A middle school, as [schema.org](https://schema.org/MiddleSchool) has it. */
export const MiddleSchool: EntitySchema<MiddleSchool> = entity('MiddleSchool', educationalOrganizationFields);

/** A mobile phone store, as [schema.org](https://schema.org/MobilePhoneStore) has it. */
export type MobilePhoneStore = Typed<'MobilePhoneStore'> & LocalBusinessFields;
/** A mobile phone store, as [schema.org](https://schema.org/MobilePhoneStore) has it. */
export const MobilePhoneStore: EntitySchema<MobilePhoneStore> = entity(
  'MobilePhoneStore',
  localBusinessFields
);

/** A mosque, as [schema.org](https://schema.org/Mosque) has it. */
export type Mosque = Typed<'Mosque'> & CivicStructureFields;
/** A mosque, as [schema.org](https://schema.org/Mosque) has it. */
export const Mosque: EntitySchema<Mosque> = entity('Mosque', civicStructureFields);

/** A motel, as [schema.org](https://schema.org/Motel) has it. */
export type Motel = Typed<'Motel'> & LodgingBusinessFields;
/** A motel, as [schema.org](https://schema.org/Motel) has it. */
export const Motel: EntitySchema<Motel> = entity('Motel', lodgingBusinessFields);

/** A motorcycle dealer, as [schema.org](https://schema.org/MotorcycleDealer) has it. */
export type MotorcycleDealer = Typed<'MotorcycleDealer'> & LocalBusinessFields;
/** A motorcycle dealer, as [schema.org](https://schema.org/MotorcycleDealer) has it. */
export const MotorcycleDealer: EntitySchema<MotorcycleDealer> = entity(
  'MotorcycleDealer',
  localBusinessFields
);

/** A motorcycle repair, as [schema.org](https://schema.org/MotorcycleRepair) has it. */
export type MotorcycleRepair = Typed<'MotorcycleRepair'> & LocalBusinessFields;
/** A motorcycle repair, as [schema.org](https://schema.org/MotorcycleRepair) has it. */
export const MotorcycleRepair: EntitySchema<MotorcycleRepair> = entity(
  'MotorcycleRepair',
  localBusinessFields
);

/** A mountain, as [schema.org](https://schema.org/Mountain) has it. */
export type Mountain = Typed<'Mountain'> & PlaceFields;
/** A mountain, as [schema.org](https://schema.org/Mountain) has it. */
export const Mountain: EntitySchema<Mountain> = entity('Mountain', placeFields);

/** A movie rental store, as [schema.org](https://schema.org/MovieRentalStore) has it. */
export type MovieRentalStore = Typed<'MovieRentalStore'> & LocalBusinessFields;
/** A movie rental store, as [schema.org](https://schema.org/MovieRentalStore) has it. */
export const MovieRentalStore: EntitySchema<MovieRentalStore> = entity(
  'MovieRentalStore',
  localBusinessFields
);

/** A movie theater, as [schema.org](https://schema.org/MovieTheater) has it. */
export type MovieTheater = Typed<'MovieTheater'> & MovieTheaterFields;
/** A movie theater, as [schema.org](https://schema.org/MovieTheater) has it. */
export const MovieTheater: EntitySchema<MovieTheater> = entity('MovieTheater', movieTheaterFields);

/** A moving company, as [schema.org](https://schema.org/MovingCompany) has it. */
export type MovingCompany = Typed<'MovingCompany'> & LocalBusinessFields;
/** A moving company, as [schema.org](https://schema.org/MovingCompany) has it. */
export const MovingCompany: EntitySchema<MovingCompany> = entity('MovingCompany', localBusinessFields);

/** A museum, as [schema.org](https://schema.org/Museum) has it. */
export type Museum = Typed<'Museum'> & CivicStructureFields;
/** A museum, as [schema.org](https://schema.org/Museum) has it. */
export const Museum: EntitySchema<Museum> = entity('Museum', civicStructureFields);

/** A music store, as [schema.org](https://schema.org/MusicStore) has it. */
export type MusicStore = Typed<'MusicStore'> & LocalBusinessFields;
/** A music store, as [schema.org](https://schema.org/MusicStore) has it. */
export const MusicStore: EntitySchema<MusicStore> = entity('MusicStore', localBusinessFields);

/** A music venue, as [schema.org](https://schema.org/MusicVenue) has it. */
export type MusicVenue = Typed<'MusicVenue'> & CivicStructureFields;
/** A music venue, as [schema.org](https://schema.org/MusicVenue) has it. */
export const MusicVenue: EntitySchema<MusicVenue> = entity('MusicVenue', civicStructureFields);

/** A nail salon, as [schema.org](https://schema.org/NailSalon) has it. */
export type NailSalon = Typed<'NailSalon'> & LocalBusinessFields;
/** A nail salon, as [schema.org](https://schema.org/NailSalon) has it. */
export const NailSalon: EntitySchema<NailSalon> = entity('NailSalon', localBusinessFields);

/** A night club, as [schema.org](https://schema.org/NightClub) has it. */
export type NightClub = Typed<'NightClub'> & LocalBusinessFields;
/** A night club, as [schema.org](https://schema.org/NightClub) has it. */
export const NightClub: EntitySchema<NightClub> = entity('NightClub', localBusinessFields);

/** A notary, as [schema.org](https://schema.org/Notary) has it. */
export type Notary = Typed<'Notary'> & LocalBusinessFields;
/** A notary, as [schema.org](https://schema.org/Notary) has it. */
export const Notary: EntitySchema<Notary> = entity('Notary', localBusinessFields);

/** An ocean body of water, as [schema.org](https://schema.org/OceanBodyOfWater) has it. */
export type OceanBodyOfWater = Typed<'OceanBodyOfWater'> & PlaceFields;
/** An ocean body of water, as [schema.org](https://schema.org/OceanBodyOfWater) has it. */
export const OceanBodyOfWater: EntitySchema<OceanBodyOfWater> = entity('OceanBodyOfWater', placeFields);

/** An office equipment store, as [schema.org](https://schema.org/OfficeEquipmentStore) has it. */
export type OfficeEquipmentStore = Typed<'OfficeEquipmentStore'> & LocalBusinessFields;
/** An office equipment store, as [schema.org](https://schema.org/OfficeEquipmentStore) has it. */
export const OfficeEquipmentStore: EntitySchema<OfficeEquipmentStore> = entity(
  'OfficeEquipmentStore',
  localBusinessFields
);

/** An optician, as [schema.org](https://schema.org/Optician) has it. */
export type Optician = Typed<'Optician'> & LocalBusinessFields;
/** An optician, as [schema.org](https://schema.org/Optician) has it. */
export const Optician: EntitySchema<Optician> = entity('Optician', localBusinessFields);

/** An outlet store, as [schema.org](https://schema.org/OutletStore) has it. */
export type OutletStore = Typed<'OutletStore'> & LocalBusinessFields;
/** An outlet store, as [schema.org](https://schema.org/OutletStore) has it. */
export const OutletStore: EntitySchema<OutletStore> = entity('OutletStore', localBusinessFields);

/** A park, as [schema.org](https://schema.org/Park) has it. */
export type Park = Typed<'Park'> & CivicStructureFields;
/** A park, as [schema.org](https://schema.org/Park) has it. */
export const Park: EntitySchema<Park> = entity('Park', civicStructureFields);

/** A parking facility, as [schema.org](https://schema.org/ParkingFacility) has it. */
export type ParkingFacility = Typed<'ParkingFacility'> & CivicStructureFields;
/** A parking facility, as [schema.org](https://schema.org/ParkingFacility) has it. */
export const ParkingFacility: EntitySchema<ParkingFacility> = entity('ParkingFacility', civicStructureFields);

/** A pawn shop, as [schema.org](https://schema.org/PawnShop) has it. */
export type PawnShop = Typed<'PawnShop'> & LocalBusinessFields;
/** A pawn shop, as [schema.org](https://schema.org/PawnShop) has it. */
export const PawnShop: EntitySchema<PawnShop> = entity('PawnShop', localBusinessFields);

/** A performing arts theater, as [schema.org](https://schema.org/PerformingArtsTheater) has it. */
export type PerformingArtsTheater = Typed<'PerformingArtsTheater'> & CivicStructureFields;
/** A performing arts theater, as [schema.org](https://schema.org/PerformingArtsTheater) has it. */
export const PerformingArtsTheater: EntitySchema<PerformingArtsTheater> = entity(
  'PerformingArtsTheater',
  civicStructureFields
);

/** A pet store, as [schema.org](https://schema.org/PetStore) has it. */
export type PetStore = Typed<'PetStore'> & LocalBusinessFields;
/** A pet store, as [schema.org](https://schema.org/PetStore) has it. */
export const PetStore: EntitySchema<PetStore> = entity('PetStore', localBusinessFields);

/** A pharmacy, as [schema.org](https://schema.org/Pharmacy) has it. */
export type Pharmacy = Typed<'Pharmacy'> & LocalBusinessFields & MedicalOrganizationFields;
/** A pharmacy, as [schema.org](https://schema.org/Pharmacy) has it. */
export const Pharmacy: EntitySchema<Pharmacy> = entity('Pharmacy', () => ({
  ...localBusinessFields(),
  ...medicalOrganizationFields(),
}));

/** A physician, as [schema.org](https://schema.org/Physician) has it. */
export type Physician = Typed<'Physician'> & PhysicianFields;
/** A physician, as [schema.org](https://schema.org/Physician) has it. */
export const Physician: EntitySchema<Physician> = entity('Physician', physicianFields);

/** A physicians office, as [schema.org](https://schema.org/PhysiciansOffice) has it. */
export type PhysiciansOffice = Typed<'PhysiciansOffice'> & PhysicianFields;
/** A physicians office, as [schema.org](https://schema.org/PhysiciansOffice) has it. */
export const PhysiciansOffice: EntitySchema<PhysiciansOffice> = entity('PhysiciansOffice', physicianFields);

/** A place, as [schema.org](https://schema.org/Place) has it. */
export type Place = Typed<'Place'> & PlaceFields;
/** A place, as [schema.org](https://schema.org/Place) has it. */
export const Place: EntitySchema<Place> = entity('Place', placeFields);

/** A place of worship, as [schema.org](https://schema.org/PlaceOfWorship) has it. */
export type PlaceOfWorship = Typed<'PlaceOfWorship'> & CivicStructureFields;
/** A place of worship, as [schema.org](https://schema.org/PlaceOfWorship) has it. */
export const PlaceOfWorship: EntitySchema<PlaceOfWorship> = entity('PlaceOfWorship', civicStructureFields);

/** A playground, as [schema.org](https://schema.org/Playground) has it. */
export type Playground = Typed<'Playground'> & CivicStructureFields;
/** A playground, as [schema.org](https://schema.org/Playground) has it. */
export const Playground: EntitySchema<Playground> = entity('Playground', civicStructureFields);

/** A plumber, as [schema.org](https://schema.org/Plumber) has it. */
export type Plumber = Typed<'Plumber'> & LocalBusinessFields;
/** A plumber, as [schema.org](https://schema.org/Plumber) has it. */
export const Plumber: EntitySchema<Plumber> = entity('Plumber', localBusinessFields);

/** A police station, as [schema.org](https://schema.org/PoliceStation) has it. */
export type PoliceStation = Typed<'PoliceStation'> & CivicStructureFields & LocalBusinessFields;
/** A police station, as [schema.org](https://schema.org/PoliceStation) has it. */
export const PoliceStation: EntitySchema<PoliceStation> = entity('PoliceStation', () => ({
  ...civicStructureFields(),
  ...localBusinessFields(),
}));

/** A pond, as [schema.org](https://schema.org/Pond) has it. */
export type Pond = Typed<'Pond'> & PlaceFields;
/** A pond, as [schema.org](https://schema.org/Pond) has it. */
export const Pond: EntitySchema<Pond> = entity('Pond', placeFields);

/** A post office, as [schema.org](https://schema.org/PostOffice) has it. */
export type PostOffice = Typed<'PostOffice'> & LocalBusinessFields;
/** A post office, as [schema.org](https://schema.org/PostOffice) has it. */
export const PostOffice: EntitySchema<PostOffice> = entity('PostOffice', localBusinessFields);

/** A preschool, as [schema.org](https://schema.org/Preschool) has it. */
export type Preschool = Typed<'Preschool'> & EducationalOrganizationFields;
/** A preschool, as [schema.org](https://schema.org/Preschool) has it. */
export const Preschool: EntitySchema<Preschool> = entity('Preschool', educationalOrganizationFields);

/** A professional service, as [schema.org](https://schema.org/ProfessionalService) has it. */
export type ProfessionalService = Typed<'ProfessionalService'> & LocalBusinessFields;
/** A professional service, as [schema.org](https://schema.org/ProfessionalService) has it. */
export const ProfessionalService: EntitySchema<ProfessionalService> = entity(
  'ProfessionalService',
  localBusinessFields
);

/** A public swimming pool, as [schema.org](https://schema.org/PublicSwimmingPool) has it. */
export type PublicSwimmingPool = Typed<'PublicSwimmingPool'> & LocalBusinessFields;
/** A public swimming pool, as [schema.org](https://schema.org/PublicSwimmingPool) has it. */
export const PublicSwimmingPool: EntitySchema<PublicSwimmingPool> = entity(
  'PublicSwimmingPool',
  localBusinessFields
);

/** A public toilet, as [schema.org](https://schema.org/PublicToilet) has it. */
export type PublicToilet = Typed<'PublicToilet'> & CivicStructureFields;
/** A public toilet, as [schema.org](https://schema.org/PublicToilet) has it. */
export const PublicToilet: EntitySchema<PublicToilet> = entity('PublicToilet', civicStructureFields);

/** A RV park, as [schema.org](https://schema.org/RVPark) has it. */
export type RVPark = Typed<'RVPark'> & CivicStructureFields;
/** A RV park, as [schema.org](https://schema.org/RVPark) has it. */
export const RVPark: EntitySchema<RVPark> = entity('RVPark', civicStructureFields);

/** A radio station, as [schema.org](https://schema.org/RadioStation) has it. */
export type RadioStation = Typed<'RadioStation'> & LocalBusinessFields;
/** A radio station, as [schema.org](https://schema.org/RadioStation) has it. */
export const RadioStation: EntitySchema<RadioStation> = entity('RadioStation', localBusinessFields);

/** A real estate agent, as [schema.org](https://schema.org/RealEstateAgent) has it. */
export type RealEstateAgent = Typed<'RealEstateAgent'> & LocalBusinessFields;
/** A real estate agent, as [schema.org](https://schema.org/RealEstateAgent) has it. */
export const RealEstateAgent: EntitySchema<RealEstateAgent> = entity('RealEstateAgent', localBusinessFields);

/** A recycling center, as [schema.org](https://schema.org/RecyclingCenter) has it. */
export type RecyclingCenter = Typed<'RecyclingCenter'> & LocalBusinessFields;
/** A recycling center, as [schema.org](https://schema.org/RecyclingCenter) has it. */
export const RecyclingCenter: EntitySchema<RecyclingCenter> = entity('RecyclingCenter', localBusinessFields);

/** A reservoir, as [schema.org](https://schema.org/Reservoir) has it. */
export type Reservoir = Typed<'Reservoir'> & PlaceFields;
/** A reservoir, as [schema.org](https://schema.org/Reservoir) has it. */
export const Reservoir: EntitySchema<Reservoir> = entity('Reservoir', placeFields);

/** A residence, as [schema.org](https://schema.org/Residence) has it. */
export type Residence = Typed<'Residence'> & ResidenceFields;
/** A residence, as [schema.org](https://schema.org/Residence) has it. */
export const Residence: EntitySchema<Residence> = entity('Residence', residenceFields);

/** A resort, as [schema.org](https://schema.org/Resort) has it. */
export type Resort = Typed<'Resort'> & LodgingBusinessFields;
/** A resort, as [schema.org](https://schema.org/Resort) has it. */
export const Resort: EntitySchema<Resort> = entity('Resort', lodgingBusinessFields);

/** A restaurant, as [schema.org](https://schema.org/Restaurant) has it. */
export type Restaurant = Typed<'Restaurant'> & FoodEstablishmentFields;
/** A restaurant, as [schema.org](https://schema.org/Restaurant) has it. */
export const Restaurant: EntitySchema<Restaurant> = entity('Restaurant', foodEstablishmentFields);

/** A river body of water, as [schema.org](https://schema.org/RiverBodyOfWater) has it. */
export type RiverBodyOfWater = Typed<'RiverBodyOfWater'> & PlaceFields;
/** A river body of water, as [schema.org](https://schema.org/RiverBodyOfWater) has it. */
export const RiverBodyOfWater: EntitySchema<RiverBodyOfWater> = entity('RiverBodyOfWater', placeFields);

/** A roofing contractor, as [schema.org](https://schema.org/RoofingContractor) has it. */
export type RoofingContractor = Typed<'RoofingContractor'> & LocalBusinessFields;
/** A roofing contractor, as [schema.org](https://schema.org/RoofingContractor) has it. */
export const RoofingContractor: EntitySchema<RoofingContractor> = entity(
  'RoofingContractor',
  localBusinessFields
);

/** A room, as [schema.org](https://schema.org/Room) has it. */
export type Room = Typed<'Room'> & AccommodationFields;
/** A room, as [schema.org](https://schema.org/Room) has it. */
export const Room: EntitySchema<Room> = entity('Room', accommodationFields);

/** A school, as [schema.org](https://schema.org/School) has it. */
export type School = Typed<'School'> & EducationalOrganizationFields;
/** A school, as [schema.org](https://schema.org/School) has it. */
export const School: EntitySchema<School> = entity('School', educationalOrganizationFields);

/** A school district, as [schema.org](https://schema.org/SchoolDistrict) has it. */
export type SchoolDistrict = Typed<'SchoolDistrict'> & PlaceFields;
/** A school district, as [schema.org](https://schema.org/SchoolDistrict) has it. */
export const SchoolDistrict: EntitySchema<SchoolDistrict> = entity('SchoolDistrict', placeFields);

/** A sea body of water, as [schema.org](https://schema.org/SeaBodyOfWater) has it. */
export type SeaBodyOfWater = Typed<'SeaBodyOfWater'> & PlaceFields;
/** A sea body of water, as [schema.org](https://schema.org/SeaBodyOfWater) has it. */
export const SeaBodyOfWater: EntitySchema<SeaBodyOfWater> = entity('SeaBodyOfWater', placeFields);

/** A self storage, as [schema.org](https://schema.org/SelfStorage) has it. */
export type SelfStorage = Typed<'SelfStorage'> & LocalBusinessFields;
/** A self storage, as [schema.org](https://schema.org/SelfStorage) has it. */
export const SelfStorage: EntitySchema<SelfStorage> = entity('SelfStorage', localBusinessFields);

/** A shoe store, as [schema.org](https://schema.org/ShoeStore) has it. */
export type ShoeStore = Typed<'ShoeStore'> & LocalBusinessFields;
/** A shoe store, as [schema.org](https://schema.org/ShoeStore) has it. */
export const ShoeStore: EntitySchema<ShoeStore> = entity('ShoeStore', localBusinessFields);

/** A shopping center, as [schema.org](https://schema.org/ShoppingCenter) has it. */
export type ShoppingCenter = Typed<'ShoppingCenter'> & LocalBusinessFields;
/** A shopping center, as [schema.org](https://schema.org/ShoppingCenter) has it. */
export const ShoppingCenter: EntitySchema<ShoppingCenter> = entity('ShoppingCenter', localBusinessFields);

/** A single family residence, as [schema.org](https://schema.org/SingleFamilyResidence) has it. */
export type SingleFamilyResidence = Typed<'SingleFamilyResidence'> & SingleFamilyResidenceFields;
/** A single family residence, as [schema.org](https://schema.org/SingleFamilyResidence) has it. */
export const SingleFamilyResidence: EntitySchema<SingleFamilyResidence> = entity(
  'SingleFamilyResidence',
  singleFamilyResidenceFields
);

/** A ski resort, as [schema.org](https://schema.org/SkiResort) has it. */
export type SkiResort = Typed<'SkiResort'> & LodgingBusinessFields & LocalBusinessFields;
/** A ski resort, as [schema.org](https://schema.org/SkiResort) has it. */
export const SkiResort: EntitySchema<SkiResort> = entity('SkiResort', () => ({
  ...lodgingBusinessFields(),
  ...localBusinessFields(),
}));

/** A sporting goods store, as [schema.org](https://schema.org/SportingGoodsStore) has it. */
export type SportingGoodsStore = Typed<'SportingGoodsStore'> & LocalBusinessFields;
/** A sporting goods store, as [schema.org](https://schema.org/SportingGoodsStore) has it. */
export const SportingGoodsStore: EntitySchema<SportingGoodsStore> = entity(
  'SportingGoodsStore',
  localBusinessFields
);

/** A sports activity location, as [schema.org](https://schema.org/SportsActivityLocation) has it. */
export type SportsActivityLocation = Typed<'SportsActivityLocation'> & LocalBusinessFields;
/** A sports activity location, as [schema.org](https://schema.org/SportsActivityLocation) has it. */
export const SportsActivityLocation: EntitySchema<SportsActivityLocation> = entity(
  'SportsActivityLocation',
  localBusinessFields
);

/** A sports club, as [schema.org](https://schema.org/SportsClub) has it. */
export type SportsClub = Typed<'SportsClub'> & LocalBusinessFields;
/** A sports club, as [schema.org](https://schema.org/SportsClub) has it. */
export const SportsClub: EntitySchema<SportsClub> = entity('SportsClub', localBusinessFields);

/** A stadium or arena, as [schema.org](https://schema.org/StadiumOrArena) has it. */
export type StadiumOrArena = Typed<'StadiumOrArena'> & CivicStructureFields & LocalBusinessFields;
/** A stadium or arena, as [schema.org](https://schema.org/StadiumOrArena) has it. */
export const StadiumOrArena: EntitySchema<StadiumOrArena> = entity('StadiumOrArena', () => ({
  ...civicStructureFields(),
  ...localBusinessFields(),
}));

/** A state, as [schema.org](https://schema.org/State) has it. */
export type State = Typed<'State'> & PlaceFields;
/** A state, as [schema.org](https://schema.org/State) has it. */
export const State: EntitySchema<State> = entity('State', placeFields);

/** A store, as [schema.org](https://schema.org/Store) has it. */
export type Store = Typed<'Store'> & LocalBusinessFields;
/** A store, as [schema.org](https://schema.org/Store) has it. */
export const Store: EntitySchema<Store> = entity('Store', localBusinessFields);

/** A subway station, as [schema.org](https://schema.org/SubwayStation) has it. */
export type SubwayStation = Typed<'SubwayStation'> & CivicStructureFields;
/** A subway station, as [schema.org](https://schema.org/SubwayStation) has it. */
export const SubwayStation: EntitySchema<SubwayStation> = entity('SubwayStation', civicStructureFields);

/** A suite, as [schema.org](https://schema.org/Suite) has it. */
export type Suite = Typed<'Suite'> & SuiteFields;
/** A suite, as [schema.org](https://schema.org/Suite) has it. */
export const Suite: EntitySchema<Suite> = entity('Suite', suiteFields);

/** A synagogue, as [schema.org](https://schema.org/Synagogue) has it. */
export type Synagogue = Typed<'Synagogue'> & CivicStructureFields;
/** A synagogue, as [schema.org](https://schema.org/Synagogue) has it. */
export const Synagogue: EntitySchema<Synagogue> = entity('Synagogue', civicStructureFields);

/** A tattoo parlor, as [schema.org](https://schema.org/TattooParlor) has it. */
export type TattooParlor = Typed<'TattooParlor'> & LocalBusinessFields;
/** A tattoo parlor, as [schema.org](https://schema.org/TattooParlor) has it. */
export const TattooParlor: EntitySchema<TattooParlor> = entity('TattooParlor', localBusinessFields);

/** A taxi stand, as [schema.org](https://schema.org/TaxiStand) has it. */
export type TaxiStand = Typed<'TaxiStand'> & CivicStructureFields;
/** A taxi stand, as [schema.org](https://schema.org/TaxiStand) has it. */
export const TaxiStand: EntitySchema<TaxiStand> = entity('TaxiStand', civicStructureFields);

/** A television station, as [schema.org](https://schema.org/TelevisionStation) has it. */
export type TelevisionStation = Typed<'TelevisionStation'> & LocalBusinessFields;
/** A television station, as [schema.org](https://schema.org/TelevisionStation) has it. */
export const TelevisionStation: EntitySchema<TelevisionStation> = entity(
  'TelevisionStation',
  localBusinessFields
);

/** A tennis complex, as [schema.org](https://schema.org/TennisComplex) has it. */
export type TennisComplex = Typed<'TennisComplex'> & LocalBusinessFields;
/** A tennis complex, as [schema.org](https://schema.org/TennisComplex) has it. */
export const TennisComplex: EntitySchema<TennisComplex> = entity('TennisComplex', localBusinessFields);

/** A tire shop, as [schema.org](https://schema.org/TireShop) has it. */
export type TireShop = Typed<'TireShop'> & LocalBusinessFields;
/** A tire shop, as [schema.org](https://schema.org/TireShop) has it. */
export const TireShop: EntitySchema<TireShop> = entity('TireShop', localBusinessFields);

/** A tourist attraction, as [schema.org](https://schema.org/TouristAttraction) has it. */
export type TouristAttraction = Typed<'TouristAttraction'> & TouristAttractionFields;
/** A tourist attraction, as [schema.org](https://schema.org/TouristAttraction) has it. */
export const TouristAttraction: EntitySchema<TouristAttraction> = entity(
  'TouristAttraction',
  touristAttractionFields
);

/** A tourist destination, as [schema.org](https://schema.org/TouristDestination) has it. */
export type TouristDestination = Typed<'TouristDestination'> & TouristDestinationFields;
/** A tourist destination, as [schema.org](https://schema.org/TouristDestination) has it. */
export const TouristDestination: EntitySchema<TouristDestination> = entity(
  'TouristDestination',
  touristDestinationFields
);

/** A tourist information center, as [schema.org](https://schema.org/TouristInformationCenter) has it. */
export type TouristInformationCenter = Typed<'TouristInformationCenter'> & LocalBusinessFields;
/** A tourist information center, as [schema.org](https://schema.org/TouristInformationCenter) has it. */
export const TouristInformationCenter: EntitySchema<TouristInformationCenter> = entity(
  'TouristInformationCenter',
  localBusinessFields
);

/** A toy store, as [schema.org](https://schema.org/ToyStore) has it. */
export type ToyStore = Typed<'ToyStore'> & LocalBusinessFields;
/** A toy store, as [schema.org](https://schema.org/ToyStore) has it. */
export const ToyStore: EntitySchema<ToyStore> = entity('ToyStore', localBusinessFields);

/** A train station, as [schema.org](https://schema.org/TrainStation) has it. */
export type TrainStation = Typed<'TrainStation'> & CivicStructureFields;
/** A train station, as [schema.org](https://schema.org/TrainStation) has it. */
export const TrainStation: EntitySchema<TrainStation> = entity('TrainStation', civicStructureFields);

/** A travel agency, as [schema.org](https://schema.org/TravelAgency) has it. */
export type TravelAgency = Typed<'TravelAgency'> & LocalBusinessFields;
/** A travel agency, as [schema.org](https://schema.org/TravelAgency) has it. */
export const TravelAgency: EntitySchema<TravelAgency> = entity('TravelAgency', localBusinessFields);

/** A vacation rental, as [schema.org](https://schema.org/VacationRental) has it. */
export type VacationRental = Typed<'VacationRental'> & LodgingBusinessFields;
/** A vacation rental, as [schema.org](https://schema.org/VacationRental) has it. */
export const VacationRental: EntitySchema<VacationRental> = entity('VacationRental', lodgingBusinessFields);

/** A volcano, as [schema.org](https://schema.org/Volcano) has it. */
export type Volcano = Typed<'Volcano'> & PlaceFields;
/** A volcano, as [schema.org](https://schema.org/Volcano) has it. */
export const Volcano: EntitySchema<Volcano> = entity('Volcano', placeFields);

/** A waterfall, as [schema.org](https://schema.org/Waterfall) has it. */
export type Waterfall = Typed<'Waterfall'> & PlaceFields;
/** A waterfall, as [schema.org](https://schema.org/Waterfall) has it. */
export const Waterfall: EntitySchema<Waterfall> = entity('Waterfall', placeFields);

/** A wholesale store, as [schema.org](https://schema.org/WholesaleStore) has it. */
export type WholesaleStore = Typed<'WholesaleStore'> & LocalBusinessFields;
/** A wholesale store, as [schema.org](https://schema.org/WholesaleStore) has it. */
export const WholesaleStore: EntitySchema<WholesaleStore> = entity('WholesaleStore', localBusinessFields);

/** A winery, as [schema.org](https://schema.org/Winery) has it. */
export type Winery = Typed<'Winery'> & FoodEstablishmentFields;
/** A winery, as [schema.org](https://schema.org/Winery) has it. */
export const Winery: EntitySchema<Winery> = entity('Winery', foodEstablishmentFields);

/** A zoo, as [schema.org](https://schema.org/Zoo) has it. */
export type Zoo = Typed<'Zoo'> & CivicStructureFields;
/** A zoo, as [schema.org](https://schema.org/Zoo) has it. */
export const Zoo: EntitySchema<Zoo> = entity('Zoo', civicStructureFields);
