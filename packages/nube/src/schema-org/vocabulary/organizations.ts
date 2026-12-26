// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { entity } from '../entity';
import type { EntitySchema, Typed } from '../entity';
import {
  airlineFields,
  corporationFields,
  diagnosticLabFields,
  medicalOrganizationFields,
  musicGroupFields,
  newsMediaOrganizationFields,
  onlineMarketplaceFields,
  onlineStoreFields,
  organizationFields,
  sportsOrganizationFields,
  sportsTeamFields,
} from './fields';
import type {
  AirlineFields,
  CorporationFields,
  DiagnosticLabFields,
  MedicalOrganizationFields,
  MusicGroupFields,
  NewsMediaOrganizationFields,
  OnlineMarketplaceFields,
  OnlineStoreFields,
  OrganizationFields,
  SportsOrganizationFields,
  SportsTeamFields,
} from './fields';

/** An airline, as [schema.org](https://schema.org/Airline) has it. */
export type Airline = Typed<'Airline'> & AirlineFields;
/** An airline, as [schema.org](https://schema.org/Airline) has it. */
export const Airline: EntitySchema<Airline> = entity('Airline', airlineFields);

/** A consortium, as [schema.org](https://schema.org/Consortium) has it. */
export type Consortium = Typed<'Consortium'> & OrganizationFields;
/** A consortium, as [schema.org](https://schema.org/Consortium) has it. */
export const Consortium: EntitySchema<Consortium> = entity('Consortium', organizationFields);

/** A cooperative, as [schema.org](https://schema.org/Cooperative) has it. */
export type Cooperative = Typed<'Cooperative'> & OrganizationFields;
/** A cooperative, as [schema.org](https://schema.org/Cooperative) has it. */
export const Cooperative: EntitySchema<Cooperative> = entity('Cooperative', organizationFields);

/** A corporation, as [schema.org](https://schema.org/Corporation) has it. */
export type Corporation = Typed<'Corporation'> & CorporationFields;
/** A corporation, as [schema.org](https://schema.org/Corporation) has it. */
export const Corporation: EntitySchema<Corporation> = entity('Corporation', corporationFields);

/** A dance group, as [schema.org](https://schema.org/DanceGroup) has it. */
export type DanceGroup = Typed<'DanceGroup'> & OrganizationFields;
/** A dance group, as [schema.org](https://schema.org/DanceGroup) has it. */
export const DanceGroup: EntitySchema<DanceGroup> = entity('DanceGroup', organizationFields);

/** A diagnostic lab, as [schema.org](https://schema.org/DiagnosticLab) has it. */
export type DiagnosticLab = Typed<'DiagnosticLab'> & DiagnosticLabFields;
/** A diagnostic lab, as [schema.org](https://schema.org/DiagnosticLab) has it. */
export const DiagnosticLab: EntitySchema<DiagnosticLab> = entity('DiagnosticLab', diagnosticLabFields);

/** A funding agency, as [schema.org](https://schema.org/FundingAgency) has it. */
export type FundingAgency = Typed<'FundingAgency'> & OrganizationFields;
/** A funding agency, as [schema.org](https://schema.org/FundingAgency) has it. */
export const FundingAgency: EntitySchema<FundingAgency> = entity('FundingAgency', organizationFields);

/** A funding scheme, as [schema.org](https://schema.org/FundingScheme) has it. */
export type FundingScheme = Typed<'FundingScheme'> & OrganizationFields;
/** A funding scheme, as [schema.org](https://schema.org/FundingScheme) has it. */
export const FundingScheme: EntitySchema<FundingScheme> = entity('FundingScheme', organizationFields);

/** A government organization, as [schema.org](https://schema.org/GovernmentOrganization) has it. */
export type GovernmentOrganization = Typed<'GovernmentOrganization'> & OrganizationFields;
/** A government organization, as [schema.org](https://schema.org/GovernmentOrganization) has it. */
export const GovernmentOrganization: EntitySchema<GovernmentOrganization> = entity(
  'GovernmentOrganization',
  organizationFields
);

/** A library system, as [schema.org](https://schema.org/LibrarySystem) has it. */
export type LibrarySystem = Typed<'LibrarySystem'> & OrganizationFields;
/** A library system, as [schema.org](https://schema.org/LibrarySystem) has it. */
export const LibrarySystem: EntitySchema<LibrarySystem> = entity('LibrarySystem', organizationFields);

/** A medical organization, as [schema.org](https://schema.org/MedicalOrganization) has it. */
export type MedicalOrganization = Typed<'MedicalOrganization'> & MedicalOrganizationFields;
/** A medical organization, as [schema.org](https://schema.org/MedicalOrganization) has it. */
export const MedicalOrganization: EntitySchema<MedicalOrganization> = entity(
  'MedicalOrganization',
  medicalOrganizationFields
);

/** A music group, as [schema.org](https://schema.org/MusicGroup) has it. */
export type MusicGroup = Typed<'MusicGroup'> & MusicGroupFields;
/** A music group, as [schema.org](https://schema.org/MusicGroup) has it. */
export const MusicGroup: EntitySchema<MusicGroup> = entity('MusicGroup', musicGroupFields);

/** A NGO, as [schema.org](https://schema.org/NGO) has it. */
export type NGO = Typed<'NGO'> & OrganizationFields;
/** A NGO, as [schema.org](https://schema.org/NGO) has it. */
export const NGO: EntitySchema<NGO> = entity('NGO', organizationFields);

/** A news media organization, as [schema.org](https://schema.org/NewsMediaOrganization) has it. */
export type NewsMediaOrganization = Typed<'NewsMediaOrganization'> & NewsMediaOrganizationFields;
/** A news media organization, as [schema.org](https://schema.org/NewsMediaOrganization) has it. */
export const NewsMediaOrganization: EntitySchema<NewsMediaOrganization> = entity(
  'NewsMediaOrganization',
  newsMediaOrganizationFields
);

/** An online business, as [schema.org](https://schema.org/OnlineBusiness) has it. */
export type OnlineBusiness = Typed<'OnlineBusiness'> & OrganizationFields;
/** An online business, as [schema.org](https://schema.org/OnlineBusiness) has it. */
export const OnlineBusiness: EntitySchema<OnlineBusiness> = entity('OnlineBusiness', organizationFields);

/** An online marketplace, as [schema.org](https://schema.org/OnlineMarketplace) has it. */
export type OnlineMarketplace = Typed<'OnlineMarketplace'> & OnlineMarketplaceFields;
/** An online marketplace, as [schema.org](https://schema.org/OnlineMarketplace) has it. */
export const OnlineMarketplace: EntitySchema<OnlineMarketplace> = entity(
  'OnlineMarketplace',
  onlineMarketplaceFields
);

/** An online store, as [schema.org](https://schema.org/OnlineStore) has it. */
export type OnlineStore = Typed<'OnlineStore'> & OnlineStoreFields;
/** An online store, as [schema.org](https://schema.org/OnlineStore) has it. */
export const OnlineStore: EntitySchema<OnlineStore> = entity('OnlineStore', onlineStoreFields);

/** An organization, as [schema.org](https://schema.org/Organization) has it. */
export type Organization = Typed<'Organization'> & OrganizationFields;
/** An organization, as [schema.org](https://schema.org/Organization) has it. */
export const Organization: EntitySchema<Organization> = entity('Organization', organizationFields);

/** A performing group, as [schema.org](https://schema.org/PerformingGroup) has it. */
export type PerformingGroup = Typed<'PerformingGroup'> & OrganizationFields;
/** A performing group, as [schema.org](https://schema.org/PerformingGroup) has it. */
export const PerformingGroup: EntitySchema<PerformingGroup> = entity('PerformingGroup', organizationFields);

/** A political party, as [schema.org](https://schema.org/PoliticalParty) has it. */
export type PoliticalParty = Typed<'PoliticalParty'> & OrganizationFields;
/** A political party, as [schema.org](https://schema.org/PoliticalParty) has it. */
export const PoliticalParty: EntitySchema<PoliticalParty> = entity('PoliticalParty', organizationFields);

/** A project, as [schema.org](https://schema.org/Project) has it. */
export type Project = Typed<'Project'> & OrganizationFields;
/** A project, as [schema.org](https://schema.org/Project) has it. */
export const Project: EntitySchema<Project> = entity('Project', organizationFields);

/** A research organization, as [schema.org](https://schema.org/ResearchOrganization) has it. */
export type ResearchOrganization = Typed<'ResearchOrganization'> & OrganizationFields;
/** A research organization, as [schema.org](https://schema.org/ResearchOrganization) has it. */
export const ResearchOrganization: EntitySchema<ResearchOrganization> = entity(
  'ResearchOrganization',
  organizationFields
);

/** A research project, as [schema.org](https://schema.org/ResearchProject) has it. */
export type ResearchProject = Typed<'ResearchProject'> & OrganizationFields;
/** A research project, as [schema.org](https://schema.org/ResearchProject) has it. */
export const ResearchProject: EntitySchema<ResearchProject> = entity('ResearchProject', organizationFields);

/** A search rescue organization, as [schema.org](https://schema.org/SearchRescueOrganization) has it. */
export type SearchRescueOrganization = Typed<'SearchRescueOrganization'> & OrganizationFields;
/** A search rescue organization, as [schema.org](https://schema.org/SearchRescueOrganization) has it. */
export const SearchRescueOrganization: EntitySchema<SearchRescueOrganization> = entity(
  'SearchRescueOrganization',
  organizationFields
);

/** A sports organization, as [schema.org](https://schema.org/SportsOrganization) has it. */
export type SportsOrganization = Typed<'SportsOrganization'> & SportsOrganizationFields;
/** A sports organization, as [schema.org](https://schema.org/SportsOrganization) has it. */
export const SportsOrganization: EntitySchema<SportsOrganization> = entity(
  'SportsOrganization',
  sportsOrganizationFields
);

/** A sports team, as [schema.org](https://schema.org/SportsTeam) has it. */
export type SportsTeam = Typed<'SportsTeam'> & SportsTeamFields;
/** A sports team, as [schema.org](https://schema.org/SportsTeam) has it. */
export const SportsTeam: EntitySchema<SportsTeam> = entity('SportsTeam', sportsTeamFields);

/** A theater group, as [schema.org](https://schema.org/TheaterGroup) has it. */
export type TheaterGroup = Typed<'TheaterGroup'> & OrganizationFields;
/** A theater group, as [schema.org](https://schema.org/TheaterGroup) has it. */
export const TheaterGroup: EntitySchema<TheaterGroup> = entity('TheaterGroup', organizationFields);

/** A veterinary care, as [schema.org](https://schema.org/VeterinaryCare) has it. */
export type VeterinaryCare = Typed<'VeterinaryCare'> & MedicalOrganizationFields;
/** A veterinary care, as [schema.org](https://schema.org/VeterinaryCare) has it. */
export const VeterinaryCare: EntitySchema<VeterinaryCare> = entity(
  'VeterinaryCare',
  medicalOrganizationFields
);

/** A workers union, as [schema.org](https://schema.org/WorkersUnion) has it. */
export type WorkersUnion = Typed<'WorkersUnion'> & OrganizationFields;
/** A workers union, as [schema.org](https://schema.org/WorkersUnion) has it. */
export const WorkersUnion: EntitySchema<WorkersUnion> = entity('WorkersUnion', organizationFields);
