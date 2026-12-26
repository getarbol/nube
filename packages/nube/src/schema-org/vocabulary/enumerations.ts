// Written by scripts/generate-schema-org.ts from schema.org 30.1. Edit the script, not this file.

import { members } from '../entity';
import type { MemberOf, MemberSchema } from '../entity';

/** One of the values of [ActionStatusType](https://schema.org/ActionStatusType), by its name or its address. */
export type ActionStatusType = MemberOf<
  'ActiveActionStatus' | 'CompletedActionStatus' | 'FailedActionStatus' | 'PotentialActionStatus'
>;
/** One of the values of [ActionStatusType](https://schema.org/ActionStatusType), by its name or its address. */
export const ActionStatusType: MemberSchema<ActionStatusType> = members('ActionStatusType', [
  'ActiveActionStatus',
  'CompletedActionStatus',
  'FailedActionStatus',
  'PotentialActionStatus',
]);

/** One of the values of [AdultOrientedEnumeration](https://schema.org/AdultOrientedEnumeration), by its name or its address. */
export type AdultOrientedEnumeration = MemberOf<
  | 'AlcoholConsideration'
  | 'DangerousGoodConsideration'
  | 'HealthcareConsideration'
  | 'NarcoticConsideration'
  | 'ReducedRelevanceForChildrenConsideration'
  | 'SexualContentConsideration'
  | 'TobaccoNicotineConsideration'
  | 'UnclassifiedAdultConsideration'
  | 'ViolenceConsideration'
  | 'WeaponConsideration'
>;
/** One of the values of [AdultOrientedEnumeration](https://schema.org/AdultOrientedEnumeration), by its name or its address. */
export const AdultOrientedEnumeration: MemberSchema<AdultOrientedEnumeration> = members(
  'AdultOrientedEnumeration',
  [
    'AlcoholConsideration',
    'DangerousGoodConsideration',
    'HealthcareConsideration',
    'NarcoticConsideration',
    'ReducedRelevanceForChildrenConsideration',
    'SexualContentConsideration',
    'TobaccoNicotineConsideration',
    'UnclassifiedAdultConsideration',
    'ViolenceConsideration',
    'WeaponConsideration',
  ]
);

/** One of the values of [BoardingPolicyType](https://schema.org/BoardingPolicyType), by its name or its address. */
export type BoardingPolicyType = MemberOf<'GroupBoardingPolicy' | 'ZoneBoardingPolicy'>;
/** One of the values of [BoardingPolicyType](https://schema.org/BoardingPolicyType), by its name or its address. */
export const BoardingPolicyType: MemberSchema<BoardingPolicyType> = members('BoardingPolicyType', [
  'GroupBoardingPolicy',
  'ZoneBoardingPolicy',
]);

/** One of the values of [BodyMeasurementTypeEnumeration](https://schema.org/BodyMeasurementTypeEnumeration), by its name or its address. */
export type BodyMeasurementTypeEnumeration = MemberOf<
  | 'BodyMeasurementArm'
  | 'BodyMeasurementBust'
  | 'BodyMeasurementChest'
  | 'BodyMeasurementFoot'
  | 'BodyMeasurementHand'
  | 'BodyMeasurementHead'
  | 'BodyMeasurementHeight'
  | 'BodyMeasurementHips'
  | 'BodyMeasurementInsideLeg'
  | 'BodyMeasurementNeck'
  | 'BodyMeasurementUnderbust'
  | 'BodyMeasurementWaist'
  | 'BodyMeasurementWeight'
>;
/** One of the values of [BodyMeasurementTypeEnumeration](https://schema.org/BodyMeasurementTypeEnumeration), by its name or its address. */
export const BodyMeasurementTypeEnumeration: MemberSchema<BodyMeasurementTypeEnumeration> = members(
  'BodyMeasurementTypeEnumeration',
  [
    'BodyMeasurementArm',
    'BodyMeasurementBust',
    'BodyMeasurementChest',
    'BodyMeasurementFoot',
    'BodyMeasurementHand',
    'BodyMeasurementHead',
    'BodyMeasurementHeight',
    'BodyMeasurementHips',
    'BodyMeasurementInsideLeg',
    'BodyMeasurementNeck',
    'BodyMeasurementUnderbust',
    'BodyMeasurementWaist',
    'BodyMeasurementWeight',
  ]
);

/** One of the values of [BookFormatType](https://schema.org/BookFormatType), by its name or its address. */
export type BookFormatType = MemberOf<
  'AudiobookFormat' | 'EBook' | 'GraphicNovel' | 'Hardcover' | 'Pamphlet' | 'Paperback'
>;
/** One of the values of [BookFormatType](https://schema.org/BookFormatType), by its name or its address. */
export const BookFormatType: MemberSchema<BookFormatType> = members('BookFormatType', [
  'AudiobookFormat',
  'EBook',
  'GraphicNovel',
  'Hardcover',
  'Pamphlet',
  'Paperback',
]);

/** One of the values of [CarUsageType](https://schema.org/CarUsageType), by its name or its address. */
export type CarUsageType = MemberOf<'DrivingSchoolVehicleUsage' | 'RentalVehicleUsage' | 'TaxiVehicleUsage'>;
/** One of the values of [CarUsageType](https://schema.org/CarUsageType), by its name or its address. */
export const CarUsageType: MemberSchema<CarUsageType> = members('CarUsageType', [
  'DrivingSchoolVehicleUsage',
  'RentalVehicleUsage',
  'TaxiVehicleUsage',
]);

/** One of the values of [CertificationStatusEnumeration](https://schema.org/CertificationStatusEnumeration), by its name or its address. */
export type CertificationStatusEnumeration = MemberOf<'CertificationActive' | 'CertificationInactive'>;
/** One of the values of [CertificationStatusEnumeration](https://schema.org/CertificationStatusEnumeration), by its name or its address. */
export const CertificationStatusEnumeration: MemberSchema<CertificationStatusEnumeration> = members(
  'CertificationStatusEnumeration',
  ['CertificationActive', 'CertificationInactive']
);

/** One of the values of [ContactPointOption](https://schema.org/ContactPointOption), by its name or its address. */
export type ContactPointOption = MemberOf<'HearingImpairedSupported' | 'TollFree'>;
/** One of the values of [ContactPointOption](https://schema.org/ContactPointOption), by its name or its address. */
export const ContactPointOption: MemberSchema<ContactPointOption> = members('ContactPointOption', [
  'HearingImpairedSupported',
  'TollFree',
]);

/** One of the values of [DENonprofitType](https://schema.org/DENonprofitType), by its name or its address. */
export type DENonprofitType = MemberOf<
  | 'DECooperativeCharity'
  | 'DEFoundationCharity'
  | 'DEJointStockCompanyCharity'
  | 'DELimitedLiabilityCharity'
  | 'DENotRegisteredAssociationCharity'
  | 'DEPublicCharity'
  | 'DERegisteredAssociationCharity'
>;
/** One of the values of [DENonprofitType](https://schema.org/DENonprofitType), by its name or its address. */
export const DENonprofitType: MemberSchema<DENonprofitType> = members('DENonprofitType', [
  'DECooperativeCharity',
  'DEFoundationCharity',
  'DEJointStockCompanyCharity',
  'DELimitedLiabilityCharity',
  'DENotRegisteredAssociationCharity',
  'DEPublicCharity',
  'DERegisteredAssociationCharity',
]);

/** One of the values of [DayOfWeek](https://schema.org/DayOfWeek), by its name or its address. */
export type DayOfWeek = MemberOf<
  'Friday' | 'Monday' | 'PublicHolidays' | 'Saturday' | 'Sunday' | 'Thursday' | 'Tuesday' | 'Wednesday'
>;
/** One of the values of [DayOfWeek](https://schema.org/DayOfWeek), by its name or its address. */
export const DayOfWeek: MemberSchema<DayOfWeek> = members('DayOfWeek', [
  'Friday',
  'Monday',
  'PublicHolidays',
  'Saturday',
  'Sunday',
  'Thursday',
  'Tuesday',
  'Wednesday',
]);

/** One of the values of [DeliveryMethod](https://schema.org/DeliveryMethod), by its name or its address. */
export type DeliveryMethod = MemberOf<'LockerDelivery' | 'OnSitePickup' | 'ParcelService'>;
/** One of the values of [DeliveryMethod](https://schema.org/DeliveryMethod), by its name or its address. */
export const DeliveryMethod: MemberSchema<DeliveryMethod> = members('DeliveryMethod', [
  'LockerDelivery',
  'OnSitePickup',
  'ParcelService',
]);

/** One of the values of [DigitalDocumentPermissionType](https://schema.org/DigitalDocumentPermissionType), by its name or its address. */
export type DigitalDocumentPermissionType = MemberOf<
  'CommentPermission' | 'ReadPermission' | 'WritePermission'
>;
/** One of the values of [DigitalDocumentPermissionType](https://schema.org/DigitalDocumentPermissionType), by its name or its address. */
export const DigitalDocumentPermissionType: MemberSchema<DigitalDocumentPermissionType> = members(
  'DigitalDocumentPermissionType',
  ['CommentPermission', 'ReadPermission', 'WritePermission']
);

/** One of the values of [DigitalPlatformEnumeration](https://schema.org/DigitalPlatformEnumeration), by its name or its address. */
export type DigitalPlatformEnumeration = MemberOf<
  'AndroidPlatform' | 'DesktopWebPlatform' | 'GenericWebPlatform' | 'IOSPlatform' | 'MobileWebPlatform'
>;
/** One of the values of [DigitalPlatformEnumeration](https://schema.org/DigitalPlatformEnumeration), by its name or its address. */
export const DigitalPlatformEnumeration: MemberSchema<DigitalPlatformEnumeration> = members(
  'DigitalPlatformEnumeration',
  ['AndroidPlatform', 'DesktopWebPlatform', 'GenericWebPlatform', 'IOSPlatform', 'MobileWebPlatform']
);

/** One of the values of [DriveWheelConfigurationValue](https://schema.org/DriveWheelConfigurationValue), by its name or its address. */
export type DriveWheelConfigurationValue = MemberOf<
  | 'AllWheelDriveConfiguration'
  | 'FourWheelDriveConfiguration'
  | 'FrontWheelDriveConfiguration'
  | 'RearWheelDriveConfiguration'
>;
/** One of the values of [DriveWheelConfigurationValue](https://schema.org/DriveWheelConfigurationValue), by its name or its address. */
export const DriveWheelConfigurationValue: MemberSchema<DriveWheelConfigurationValue> = members(
  'DriveWheelConfigurationValue',
  [
    'AllWheelDriveConfiguration',
    'FourWheelDriveConfiguration',
    'FrontWheelDriveConfiguration',
    'RearWheelDriveConfiguration',
  ]
);

/** One of the values of [EUEnergyEfficiencyEnumeration](https://schema.org/EUEnergyEfficiencyEnumeration), by its name or its address. */
export type EUEnergyEfficiencyEnumeration = MemberOf<
  | 'EUEnergyEfficiencyCategoryA'
  | 'EUEnergyEfficiencyCategoryA1Plus'
  | 'EUEnergyEfficiencyCategoryA2Plus'
  | 'EUEnergyEfficiencyCategoryA3Plus'
  | 'EUEnergyEfficiencyCategoryB'
  | 'EUEnergyEfficiencyCategoryC'
  | 'EUEnergyEfficiencyCategoryD'
  | 'EUEnergyEfficiencyCategoryE'
  | 'EUEnergyEfficiencyCategoryF'
  | 'EUEnergyEfficiencyCategoryG'
>;
/** One of the values of [EUEnergyEfficiencyEnumeration](https://schema.org/EUEnergyEfficiencyEnumeration), by its name or its address. */
export const EUEnergyEfficiencyEnumeration: MemberSchema<EUEnergyEfficiencyEnumeration> = members(
  'EUEnergyEfficiencyEnumeration',
  [
    'EUEnergyEfficiencyCategoryA',
    'EUEnergyEfficiencyCategoryA1Plus',
    'EUEnergyEfficiencyCategoryA2Plus',
    'EUEnergyEfficiencyCategoryA3Plus',
    'EUEnergyEfficiencyCategoryB',
    'EUEnergyEfficiencyCategoryC',
    'EUEnergyEfficiencyCategoryD',
    'EUEnergyEfficiencyCategoryE',
    'EUEnergyEfficiencyCategoryF',
    'EUEnergyEfficiencyCategoryG',
  ]
);

/** One of the values of [EnergyStarEnergyEfficiencyEnumeration](https://schema.org/EnergyStarEnergyEfficiencyEnumeration), by its name or its address. */
export type EnergyStarEnergyEfficiencyEnumeration = MemberOf<'EnergyStarCertified'>;
/** One of the values of [EnergyStarEnergyEfficiencyEnumeration](https://schema.org/EnergyStarEnergyEfficiencyEnumeration), by its name or its address. */
export const EnergyStarEnergyEfficiencyEnumeration: MemberSchema<EnergyStarEnergyEfficiencyEnumeration> =
  members('EnergyStarEnergyEfficiencyEnumeration', ['EnergyStarCertified']);

/** One of the values of [EventAttendanceModeEnumeration](https://schema.org/EventAttendanceModeEnumeration), by its name or its address. */
export type EventAttendanceModeEnumeration = MemberOf<
  'MixedEventAttendanceMode' | 'OfflineEventAttendanceMode' | 'OnlineEventAttendanceMode'
>;
/** One of the values of [EventAttendanceModeEnumeration](https://schema.org/EventAttendanceModeEnumeration), by its name or its address. */
export const EventAttendanceModeEnumeration: MemberSchema<EventAttendanceModeEnumeration> = members(
  'EventAttendanceModeEnumeration',
  ['MixedEventAttendanceMode', 'OfflineEventAttendanceMode', 'OnlineEventAttendanceMode']
);

/** One of the values of [EventStatusType](https://schema.org/EventStatusType), by its name or its address. */
export type EventStatusType = MemberOf<
  'EventCancelled' | 'EventMovedOnline' | 'EventPostponed' | 'EventRescheduled' | 'EventScheduled'
>;
/** One of the values of [EventStatusType](https://schema.org/EventStatusType), by its name or its address. */
export const EventStatusType: MemberSchema<EventStatusType> = members('EventStatusType', [
  'EventCancelled',
  'EventMovedOnline',
  'EventPostponed',
  'EventRescheduled',
  'EventScheduled',
]);

/** One of the values of [FulfillmentTypeEnumeration](https://schema.org/FulfillmentTypeEnumeration), by its name or its address. */
export type FulfillmentTypeEnumeration = MemberOf<
  | 'FulfillmentTypeCollectionPoint'
  | 'FulfillmentTypeDelivery'
  | 'FulfillmentTypePickupDropoff'
  | 'FulfillmentTypePickupInStore'
  | 'FulfillmentTypeScheduledDelivery'
>;
/** One of the values of [FulfillmentTypeEnumeration](https://schema.org/FulfillmentTypeEnumeration), by its name or its address. */
export const FulfillmentTypeEnumeration: MemberSchema<FulfillmentTypeEnumeration> = members(
  'FulfillmentTypeEnumeration',
  [
    'FulfillmentTypeCollectionPoint',
    'FulfillmentTypeDelivery',
    'FulfillmentTypePickupDropoff',
    'FulfillmentTypePickupInStore',
    'FulfillmentTypeScheduledDelivery',
  ]
);

/** One of the values of [GameAvailabilityEnumeration](https://schema.org/GameAvailabilityEnumeration), by its name or its address. */
export type GameAvailabilityEnumeration = MemberOf<'DemoGameAvailability' | 'FullGameAvailability'>;
/** One of the values of [GameAvailabilityEnumeration](https://schema.org/GameAvailabilityEnumeration), by its name or its address. */
export const GameAvailabilityEnumeration: MemberSchema<GameAvailabilityEnumeration> = members(
  'GameAvailabilityEnumeration',
  ['DemoGameAvailability', 'FullGameAvailability']
);

/** One of the values of [GamePlayMode](https://schema.org/GamePlayMode), by its name or its address. */
export type GamePlayMode = MemberOf<'CoOp' | 'MultiPlayer' | 'SinglePlayer'>;
/** One of the values of [GamePlayMode](https://schema.org/GamePlayMode), by its name or its address. */
export const GamePlayMode: MemberSchema<GamePlayMode> = members('GamePlayMode', [
  'CoOp',
  'MultiPlayer',
  'SinglePlayer',
]);

/** One of the values of [GameServerStatus](https://schema.org/GameServerStatus), by its name or its address. */
export type GameServerStatus = MemberOf<
  'OfflinePermanently' | 'OfflineTemporarily' | 'Online' | 'OnlineFull'
>;
/** One of the values of [GameServerStatus](https://schema.org/GameServerStatus), by its name or its address. */
export const GameServerStatus: MemberSchema<GameServerStatus> = members('GameServerStatus', [
  'OfflinePermanently',
  'OfflineTemporarily',
  'Online',
  'OnlineFull',
]);

/** One of the values of [GenderType](https://schema.org/GenderType), by its name or its address. */
export type GenderType = MemberOf<'Female' | 'Male'>;
/** One of the values of [GenderType](https://schema.org/GenderType), by its name or its address. */
export const GenderType: MemberSchema<GenderType> = members('GenderType', ['Female', 'Male']);

/** One of the values of [GovernmentBenefitsType](https://schema.org/GovernmentBenefitsType), by its name or its address. */
export type GovernmentBenefitsType = MemberOf<
  | 'BasicIncome'
  | 'BusinessSupport'
  | 'DisabilitySupport'
  | 'HealthCare'
  | 'OneTimePayments'
  | 'PaidLeave'
  | 'ParentalSupport'
  | 'UnemploymentSupport'
>;
/** One of the values of [GovernmentBenefitsType](https://schema.org/GovernmentBenefitsType), by its name or its address. */
export const GovernmentBenefitsType: MemberSchema<GovernmentBenefitsType> = members(
  'GovernmentBenefitsType',
  [
    'BasicIncome',
    'BusinessSupport',
    'DisabilitySupport',
    'HealthCare',
    'OneTimePayments',
    'PaidLeave',
    'ParentalSupport',
    'UnemploymentSupport',
  ]
);

/** One of the values of [HealthAspectEnumeration](https://schema.org/HealthAspectEnumeration), by its name or its address. */
export type HealthAspectEnumeration = MemberOf<
  | 'AllergiesHealthAspect'
  | 'BenefitsHealthAspect'
  | 'CausesHealthAspect'
  | 'ContagiousnessHealthAspect'
  | 'EffectivenessHealthAspect'
  | 'GettingAccessHealthAspect'
  | 'HowItWorksHealthAspect'
  | 'HowOrWhereHealthAspect'
  | 'IngredientsHealthAspect'
  | 'LivingWithHealthAspect'
  | 'MayTreatHealthAspect'
  | 'MisconceptionsHealthAspect'
  | 'OverviewHealthAspect'
  | 'PatientExperienceHealthAspect'
  | 'PregnancyHealthAspect'
  | 'PreventionHealthAspect'
  | 'PrognosisHealthAspect'
  | 'RelatedTopicsHealthAspect'
  | 'RisksOrComplicationsHealthAspect'
  | 'SafetyHealthAspect'
  | 'ScreeningHealthAspect'
  | 'SeeDoctorHealthAspect'
  | 'SelfCareHealthAspect'
  | 'SideEffectsHealthAspect'
  | 'StagesHealthAspect'
  | 'SymptomsHealthAspect'
  | 'TreatmentsHealthAspect'
  | 'TypesHealthAspect'
  | 'UsageOrScheduleHealthAspect'
>;
/** One of the values of [HealthAspectEnumeration](https://schema.org/HealthAspectEnumeration), by its name or its address. */
export const HealthAspectEnumeration: MemberSchema<HealthAspectEnumeration> = members(
  'HealthAspectEnumeration',
  [
    'AllergiesHealthAspect',
    'BenefitsHealthAspect',
    'CausesHealthAspect',
    'ContagiousnessHealthAspect',
    'EffectivenessHealthAspect',
    'GettingAccessHealthAspect',
    'HowItWorksHealthAspect',
    'HowOrWhereHealthAspect',
    'IngredientsHealthAspect',
    'LivingWithHealthAspect',
    'MayTreatHealthAspect',
    'MisconceptionsHealthAspect',
    'OverviewHealthAspect',
    'PatientExperienceHealthAspect',
    'PregnancyHealthAspect',
    'PreventionHealthAspect',
    'PrognosisHealthAspect',
    'RelatedTopicsHealthAspect',
    'RisksOrComplicationsHealthAspect',
    'SafetyHealthAspect',
    'ScreeningHealthAspect',
    'SeeDoctorHealthAspect',
    'SelfCareHealthAspect',
    'SideEffectsHealthAspect',
    'StagesHealthAspect',
    'SymptomsHealthAspect',
    'TreatmentsHealthAspect',
    'TypesHealthAspect',
    'UsageOrScheduleHealthAspect',
  ]
);

/** One of the values of [IPTCDigitalSourceEnumeration](https://schema.org/IPTCDigitalSourceEnumeration), by its name or its address. */
export type IPTCDigitalSourceEnumeration = MemberOf<
  | 'AlgorithmicMediaDigitalSource'
  | 'AlgorithmicallyEnhancedDigitalSource'
  | 'CompositeCaptureDigitalSource'
  | 'CompositeDigitalSource'
  | 'CompositeSyntheticDigitalSource'
  | 'CompositeWithTrainedAlgorithmicMediaDigitalSource'
  | 'DataDrivenMediaDigitalSource'
  | 'DigitalArtDigitalSource'
  | 'DigitalCaptureDigitalSource'
  | 'MinorHumanEditsDigitalSource'
  | 'MultiFrameComputationalCaptureDigitalSource'
  | 'NegativeFilmDigitalSource'
  | 'PositiveFilmDigitalSource'
  | 'PrintDigitalSource'
  | 'ScreenCaptureDigitalSource'
  | 'TrainedAlgorithmicMediaDigitalSource'
  | 'VirtualRecordingDigitalSource'
>;
/** One of the values of [IPTCDigitalSourceEnumeration](https://schema.org/IPTCDigitalSourceEnumeration), by its name or its address. */
export const IPTCDigitalSourceEnumeration: MemberSchema<IPTCDigitalSourceEnumeration> = members(
  'IPTCDigitalSourceEnumeration',
  [
    'AlgorithmicMediaDigitalSource',
    'AlgorithmicallyEnhancedDigitalSource',
    'CompositeCaptureDigitalSource',
    'CompositeDigitalSource',
    'CompositeSyntheticDigitalSource',
    'CompositeWithTrainedAlgorithmicMediaDigitalSource',
    'DataDrivenMediaDigitalSource',
    'DigitalArtDigitalSource',
    'DigitalCaptureDigitalSource',
    'MinorHumanEditsDigitalSource',
    'MultiFrameComputationalCaptureDigitalSource',
    'NegativeFilmDigitalSource',
    'PositiveFilmDigitalSource',
    'PrintDigitalSource',
    'ScreenCaptureDigitalSource',
    'TrainedAlgorithmicMediaDigitalSource',
    'VirtualRecordingDigitalSource',
  ]
);

/** One of the values of [ITNonprofitType](https://schema.org/ITNonprofitType), by its name or its address. */
export type ITNonprofitType = MemberOf<
  | 'ITAmateurSportsClubCharity'
  | 'ITAssociativeNetworkCharity'
  | 'ITMutualAidCharity'
  | 'ITOtherThirdSectorEntityCharity'
  | 'ITPhilanthropicEntityCharity'
  | 'ITSocialCooperativeCharity'
  | 'ITSocialEnterpriseCharity'
  | 'ITSocialPromotionCharity'
  | 'ITVolunteerAssociationCharity'
>;
/** One of the values of [ITNonprofitType](https://schema.org/ITNonprofitType), by its name or its address. */
export const ITNonprofitType: MemberSchema<ITNonprofitType> = members('ITNonprofitType', [
  'ITAmateurSportsClubCharity',
  'ITAssociativeNetworkCharity',
  'ITMutualAidCharity',
  'ITOtherThirdSectorEntityCharity',
  'ITPhilanthropicEntityCharity',
  'ITSocialCooperativeCharity',
  'ITSocialEnterpriseCharity',
  'ITSocialPromotionCharity',
  'ITVolunteerAssociationCharity',
]);

/** One of the values of [IncentiveQualifiedExpenseType](https://schema.org/IncentiveQualifiedExpenseType), by its name or its address. */
export type IncentiveQualifiedExpenseType = MemberOf<
  | 'IncentiveQualifiedExpenseTypeGoodsOnly'
  | 'IncentiveQualifiedExpenseTypeGoodsOrServices'
  | 'IncentiveQualifiedExpenseTypeServicesOnly'
  | 'IncentiveQualifiedExpenseTypeUtilityBill'
>;
/** One of the values of [IncentiveQualifiedExpenseType](https://schema.org/IncentiveQualifiedExpenseType), by its name or its address. */
export const IncentiveQualifiedExpenseType: MemberSchema<IncentiveQualifiedExpenseType> = members(
  'IncentiveQualifiedExpenseType',
  [
    'IncentiveQualifiedExpenseTypeGoodsOnly',
    'IncentiveQualifiedExpenseTypeGoodsOrServices',
    'IncentiveQualifiedExpenseTypeServicesOnly',
    'IncentiveQualifiedExpenseTypeUtilityBill',
  ]
);

/** One of the values of [IncentiveStatus](https://schema.org/IncentiveStatus), by its name or its address. */
export type IncentiveStatus = MemberOf<
  | 'IncentiveStatusActive'
  | 'IncentiveStatusInDevelopment'
  | 'IncentiveStatusOnHold'
  | 'IncentiveStatusRetired'
>;
/** One of the values of [IncentiveStatus](https://schema.org/IncentiveStatus), by its name or its address. */
export const IncentiveStatus: MemberSchema<IncentiveStatus> = members('IncentiveStatus', [
  'IncentiveStatusActive',
  'IncentiveStatusInDevelopment',
  'IncentiveStatusOnHold',
  'IncentiveStatusRetired',
]);

/** One of the values of [IncentiveType](https://schema.org/IncentiveType), by its name or its address. */
export type IncentiveType = MemberOf<
  | 'IncentiveTypeLoan'
  | 'IncentiveTypeRebateOrSubsidy'
  | 'IncentiveTypeTaxCredit'
  | 'IncentiveTypeTaxDeduction'
  | 'IncentiveTypeTaxWaiver'
>;
/** One of the values of [IncentiveType](https://schema.org/IncentiveType), by its name or its address. */
export const IncentiveType: MemberSchema<IncentiveType> = members('IncentiveType', [
  'IncentiveTypeLoan',
  'IncentiveTypeRebateOrSubsidy',
  'IncentiveTypeTaxCredit',
  'IncentiveTypeTaxDeduction',
  'IncentiveTypeTaxWaiver',
]);

/** One of the values of [ItemAvailability](https://schema.org/ItemAvailability), by its name or its address. */
export type ItemAvailability = MemberOf<
  | 'BackOrder'
  | 'Discontinued'
  | 'InStock'
  | 'InStoreOnly'
  | 'LimitedAvailability'
  | 'MadeToOrder'
  | 'OnlineOnly'
  | 'OutOfStock'
  | 'PreOrder'
  | 'PreSale'
  | 'Reserved'
  | 'SoldOut'
>;
/** One of the values of [ItemAvailability](https://schema.org/ItemAvailability), by its name or its address. */
export const ItemAvailability: MemberSchema<ItemAvailability> = members('ItemAvailability', [
  'BackOrder',
  'Discontinued',
  'InStock',
  'InStoreOnly',
  'LimitedAvailability',
  'MadeToOrder',
  'OnlineOnly',
  'OutOfStock',
  'PreOrder',
  'PreSale',
  'Reserved',
  'SoldOut',
]);

/** One of the values of [ItemListOrderType](https://schema.org/ItemListOrderType), by its name or its address. */
export type ItemListOrderType = MemberOf<
  'ItemListOrderAscending' | 'ItemListOrderDescending' | 'ItemListUnordered'
>;
/** One of the values of [ItemListOrderType](https://schema.org/ItemListOrderType), by its name or its address. */
export const ItemListOrderType: MemberSchema<ItemListOrderType> = members('ItemListOrderType', [
  'ItemListOrderAscending',
  'ItemListOrderDescending',
  'ItemListUnordered',
]);

/** One of the values of [LegalForceStatus](https://schema.org/LegalForceStatus), by its name or its address. */
export type LegalForceStatus = MemberOf<'InForce' | 'NotInForce' | 'PartiallyInForce'>;
/** One of the values of [LegalForceStatus](https://schema.org/LegalForceStatus), by its name or its address. */
export const LegalForceStatus: MemberSchema<LegalForceStatus> = members('LegalForceStatus', [
  'InForce',
  'NotInForce',
  'PartiallyInForce',
]);

/** One of the values of [LegalValueLevel](https://schema.org/LegalValueLevel), by its name or its address. */
export type LegalValueLevel = MemberOf<
  'AuthoritativeLegalValue' | 'DefinitiveLegalValue' | 'OfficialLegalValue' | 'UnofficialLegalValue'
>;
/** One of the values of [LegalValueLevel](https://schema.org/LegalValueLevel), by its name or its address. */
export const LegalValueLevel: MemberSchema<LegalValueLevel> = members('LegalValueLevel', [
  'AuthoritativeLegalValue',
  'DefinitiveLegalValue',
  'OfficialLegalValue',
  'UnofficialLegalValue',
]);

/** One of the values of [MapCategoryType](https://schema.org/MapCategoryType), by its name or its address. */
export type MapCategoryType = MemberOf<'ParkingMap' | 'SeatingMap' | 'TransitMap' | 'VenueMap'>;
/** One of the values of [MapCategoryType](https://schema.org/MapCategoryType), by its name or its address. */
export const MapCategoryType: MemberSchema<MapCategoryType> = members('MapCategoryType', [
  'ParkingMap',
  'SeatingMap',
  'TransitMap',
  'VenueMap',
]);

/** One of the values of [MeasurementMethodEnum](https://schema.org/MeasurementMethodEnum), by its name or its address. */
export type MeasurementMethodEnum = MemberOf<'ExampleMeasurementMethodEnum'>;
/** One of the values of [MeasurementMethodEnum](https://schema.org/MeasurementMethodEnum), by its name or its address. */
export const MeasurementMethodEnum: MemberSchema<MeasurementMethodEnum> = members('MeasurementMethodEnum', [
  'ExampleMeasurementMethodEnum',
]);

/** One of the values of [MediaManipulationRatingEnumeration](https://schema.org/MediaManipulationRatingEnumeration), by its name or its address. */
export type MediaManipulationRatingEnumeration = MemberOf<
  | 'DecontextualizedContent'
  | 'EditedOrCroppedContent'
  | 'OriginalMediaContent'
  | 'SatireOrParodyContent'
  | 'StagedContent'
  | 'TransformedContent'
>;
/** One of the values of [MediaManipulationRatingEnumeration](https://schema.org/MediaManipulationRatingEnumeration), by its name or its address. */
export const MediaManipulationRatingEnumeration: MemberSchema<MediaManipulationRatingEnumeration> = members(
  'MediaManipulationRatingEnumeration',
  [
    'DecontextualizedContent',
    'EditedOrCroppedContent',
    'OriginalMediaContent',
    'SatireOrParodyContent',
    'StagedContent',
    'TransformedContent',
  ]
);

/** One of the values of [MedicalSpecialty](https://schema.org/MedicalSpecialty), by its name or its address. */
export type MedicalSpecialty = MemberOf<
  | 'Anesthesia'
  | 'Audiology'
  | 'Cardiovascular'
  | 'CommunityHealth'
  | 'Dentistry'
  | 'Dermatology'
  | 'DietNutrition'
  | 'Emergency'
  | 'Endocrine'
  | 'Gastroenterologic'
  | 'Genetic'
  | 'Geriatric'
  | 'Gynecologic'
  | 'Hematologic'
  | 'Infectious'
  | 'LaboratoryScience'
  | 'Midwifery'
  | 'Musculoskeletal'
  | 'Neurologic'
  | 'Nursing'
  | 'Obstetric'
  | 'Oncologic'
  | 'Ophthalmology'
  | 'Optometric'
  | 'Otolaryngologic'
  | 'Pathology'
  | 'Pediatric'
  | 'PharmacySpecialty'
  | 'Physiotherapy'
  | 'PlasticSurgery'
  | 'Podiatric'
  | 'PrimaryCare'
  | 'Psychiatric'
  | 'PublicHealth'
  | 'Pulmonary'
  | 'Radiography'
  | 'Renal'
  | 'RespiratoryTherapy'
  | 'Rheumatologic'
  | 'SpeechPathology'
  | 'Surgical'
  | 'Toxicologic'
  | 'Urologic'
>;
/** One of the values of [MedicalSpecialty](https://schema.org/MedicalSpecialty), by its name or its address. */
export const MedicalSpecialty: MemberSchema<MedicalSpecialty> = members('MedicalSpecialty', [
  'Anesthesia',
  'Audiology',
  'Cardiovascular',
  'CommunityHealth',
  'Dentistry',
  'Dermatology',
  'DietNutrition',
  'Emergency',
  'Endocrine',
  'Gastroenterologic',
  'Genetic',
  'Geriatric',
  'Gynecologic',
  'Hematologic',
  'Infectious',
  'LaboratoryScience',
  'Midwifery',
  'Musculoskeletal',
  'Neurologic',
  'Nursing',
  'Obstetric',
  'Oncologic',
  'Ophthalmology',
  'Optometric',
  'Otolaryngologic',
  'Pathology',
  'Pediatric',
  'PharmacySpecialty',
  'Physiotherapy',
  'PlasticSurgery',
  'Podiatric',
  'PrimaryCare',
  'Psychiatric',
  'PublicHealth',
  'Pulmonary',
  'Radiography',
  'Renal',
  'RespiratoryTherapy',
  'Rheumatologic',
  'SpeechPathology',
  'Surgical',
  'Toxicologic',
  'Urologic',
]);

/** One of the values of [MerchantReturnEnumeration](https://schema.org/MerchantReturnEnumeration), by its name or its address. */
export type MerchantReturnEnumeration = MemberOf<
  | 'MerchantReturnFiniteReturnWindow'
  | 'MerchantReturnNotPermitted'
  | 'MerchantReturnUnlimitedWindow'
  | 'MerchantReturnUnspecified'
>;
/** One of the values of [MerchantReturnEnumeration](https://schema.org/MerchantReturnEnumeration), by its name or its address. */
export const MerchantReturnEnumeration: MemberSchema<MerchantReturnEnumeration> = members(
  'MerchantReturnEnumeration',
  [
    'MerchantReturnFiniteReturnWindow',
    'MerchantReturnNotPermitted',
    'MerchantReturnUnlimitedWindow',
    'MerchantReturnUnspecified',
  ]
);

/** One of the values of [MusicAlbumProductionType](https://schema.org/MusicAlbumProductionType), by its name or its address. */
export type MusicAlbumProductionType = MemberOf<
  | 'CompilationAlbum'
  | 'DJMixAlbum'
  | 'DemoAlbum'
  | 'LiveAlbum'
  | 'MixtapeAlbum'
  | 'RemixAlbum'
  | 'SoundtrackAlbum'
  | 'SpokenWordAlbum'
  | 'StudioAlbum'
>;
/** One of the values of [MusicAlbumProductionType](https://schema.org/MusicAlbumProductionType), by its name or its address. */
export const MusicAlbumProductionType: MemberSchema<MusicAlbumProductionType> = members(
  'MusicAlbumProductionType',
  [
    'CompilationAlbum',
    'DJMixAlbum',
    'DemoAlbum',
    'LiveAlbum',
    'MixtapeAlbum',
    'RemixAlbum',
    'SoundtrackAlbum',
    'SpokenWordAlbum',
    'StudioAlbum',
  ]
);

/** One of the values of [MusicAlbumReleaseType](https://schema.org/MusicAlbumReleaseType), by its name or its address. */
export type MusicAlbumReleaseType = MemberOf<
  'AlbumRelease' | 'BroadcastRelease' | 'EPRelease' | 'SingleRelease'
>;
/** One of the values of [MusicAlbumReleaseType](https://schema.org/MusicAlbumReleaseType), by its name or its address. */
export const MusicAlbumReleaseType: MemberSchema<MusicAlbumReleaseType> = members('MusicAlbumReleaseType', [
  'AlbumRelease',
  'BroadcastRelease',
  'EPRelease',
  'SingleRelease',
]);

/** One of the values of [MusicReleaseFormatType](https://schema.org/MusicReleaseFormatType), by its name or its address. */
export type MusicReleaseFormatType = MemberOf<
  | 'CDFormat'
  | 'CassetteFormat'
  | 'DVDFormat'
  | 'DigitalAudioTapeFormat'
  | 'DigitalFormat'
  | 'LaserDiscFormat'
  | 'VinylFormat'
>;
/** One of the values of [MusicReleaseFormatType](https://schema.org/MusicReleaseFormatType), by its name or its address. */
export const MusicReleaseFormatType: MemberSchema<MusicReleaseFormatType> = members(
  'MusicReleaseFormatType',
  [
    'CDFormat',
    'CassetteFormat',
    'DVDFormat',
    'DigitalAudioTapeFormat',
    'DigitalFormat',
    'LaserDiscFormat',
    'VinylFormat',
  ]
);

/** One of the values of [NLNonprofitType](https://schema.org/NLNonprofitType), by its name or its address. */
export type NLNonprofitType = MemberOf<'NonprofitANBI' | 'NonprofitSBBI'>;
/** One of the values of [NLNonprofitType](https://schema.org/NLNonprofitType), by its name or its address. */
export const NLNonprofitType: MemberSchema<NLNonprofitType> = members('NLNonprofitType', [
  'NonprofitANBI',
  'NonprofitSBBI',
]);

/** One of the values of [OfferItemCondition](https://schema.org/OfferItemCondition), by its name or its address. */
export type OfferItemCondition = MemberOf<
  'DamagedCondition' | 'NewCondition' | 'RefurbishedCondition' | 'UsedCondition'
>;
/** One of the values of [OfferItemCondition](https://schema.org/OfferItemCondition), by its name or its address. */
export const OfferItemCondition: MemberSchema<OfferItemCondition> = members('OfferItemCondition', [
  'DamagedCondition',
  'NewCondition',
  'RefurbishedCondition',
  'UsedCondition',
]);

/** One of the values of [OrderStatus](https://schema.org/OrderStatus), by its name or its address. */
export type OrderStatus = MemberOf<
  | 'OrderCancelled'
  | 'OrderDelivered'
  | 'OrderInTransit'
  | 'OrderPaymentDue'
  | 'OrderPickupAvailable'
  | 'OrderProblem'
  | 'OrderProcessing'
  | 'OrderReturned'
>;
/** One of the values of [OrderStatus](https://schema.org/OrderStatus), by its name or its address. */
export const OrderStatus: MemberSchema<OrderStatus> = members('OrderStatus', [
  'OrderCancelled',
  'OrderDelivered',
  'OrderInTransit',
  'OrderPaymentDue',
  'OrderPickupAvailable',
  'OrderProblem',
  'OrderProcessing',
  'OrderReturned',
]);

/** One of the values of [PaymentMethodType](https://schema.org/PaymentMethodType), by its name or its address. */
export type PaymentMethodType = MemberOf<
  | 'ByBankTransferInAdvance'
  | 'ByInvoice'
  | 'COD'
  | 'Cash'
  | 'CheckInAdvance'
  | 'DirectDebit'
  | 'InStorePrepay'
  | 'PhoneCarrierPayment'
>;
/** One of the values of [PaymentMethodType](https://schema.org/PaymentMethodType), by its name or its address. */
export const PaymentMethodType: MemberSchema<PaymentMethodType> = members('PaymentMethodType', [
  'ByBankTransferInAdvance',
  'ByInvoice',
  'COD',
  'Cash',
  'CheckInAdvance',
  'DirectDebit',
  'InStorePrepay',
  'PhoneCarrierPayment',
]);

/** One of the values of [PaymentStatusType](https://schema.org/PaymentStatusType), by its name or its address. */
export type PaymentStatusType = MemberOf<
  'PaymentAutomaticallyApplied' | 'PaymentComplete' | 'PaymentDeclined' | 'PaymentDue' | 'PaymentPastDue'
>;
/** One of the values of [PaymentStatusType](https://schema.org/PaymentStatusType), by its name or its address. */
export const PaymentStatusType: MemberSchema<PaymentStatusType> = members('PaymentStatusType', [
  'PaymentAutomaticallyApplied',
  'PaymentComplete',
  'PaymentDeclined',
  'PaymentDue',
  'PaymentPastDue',
]);

/** One of the values of [PhysicalActivityCategory](https://schema.org/PhysicalActivityCategory), by its name or its address. */
export type PhysicalActivityCategory = MemberOf<
  | 'AerobicActivity'
  | 'AnaerobicActivity'
  | 'Balance'
  | 'Flexibility'
  | 'LeisureTimeActivity'
  | 'OccupationalActivity'
  | 'StrengthTraining'
>;
/** One of the values of [PhysicalActivityCategory](https://schema.org/PhysicalActivityCategory), by its name or its address. */
export const PhysicalActivityCategory: MemberSchema<PhysicalActivityCategory> = members(
  'PhysicalActivityCategory',
  [
    'AerobicActivity',
    'AnaerobicActivity',
    'Balance',
    'Flexibility',
    'LeisureTimeActivity',
    'OccupationalActivity',
    'StrengthTraining',
  ]
);

/** One of the values of [PriceComponentTypeEnumeration](https://schema.org/PriceComponentTypeEnumeration), by its name or its address. */
export type PriceComponentTypeEnumeration = MemberOf<
  'ActivationFee' | 'CleaningFee' | 'DistanceFee' | 'Downpayment' | 'Installment' | 'Subscription'
>;
/** One of the values of [PriceComponentTypeEnumeration](https://schema.org/PriceComponentTypeEnumeration), by its name or its address. */
export const PriceComponentTypeEnumeration: MemberSchema<PriceComponentTypeEnumeration> = members(
  'PriceComponentTypeEnumeration',
  ['ActivationFee', 'CleaningFee', 'DistanceFee', 'Downpayment', 'Installment', 'Subscription']
);

/** One of the values of [PriceTypeEnumeration](https://schema.org/PriceTypeEnumeration), by its name or its address. */
export type PriceTypeEnumeration = MemberOf<
  | 'InvoicePrice'
  | 'ListPrice'
  | 'MSRP'
  | 'MaximumRetailPrice'
  | 'MinimumAdvertisedPrice'
  | 'RegularPrice'
  | 'SRP'
  | 'SalePrice'
  | 'StrikethroughPrice'
>;
/** One of the values of [PriceTypeEnumeration](https://schema.org/PriceTypeEnumeration), by its name or its address. */
export const PriceTypeEnumeration: MemberSchema<PriceTypeEnumeration> = members('PriceTypeEnumeration', [
  'InvoicePrice',
  'ListPrice',
  'MSRP',
  'MaximumRetailPrice',
  'MinimumAdvertisedPrice',
  'RegularPrice',
  'SRP',
  'SalePrice',
  'StrikethroughPrice',
]);

/** One of the values of [PurchaseType](https://schema.org/PurchaseType), by its name or its address. */
export type PurchaseType = MemberOf<
  'PurchaseTypeLease' | 'PurchaseTypeNewPurchase' | 'PurchaseTypeTradeIn' | 'PurchaseTypeUsedPurchase'
>;
/** One of the values of [PurchaseType](https://schema.org/PurchaseType), by its name or its address. */
export const PurchaseType: MemberSchema<PurchaseType> = members('PurchaseType', [
  'PurchaseTypeLease',
  'PurchaseTypeNewPurchase',
  'PurchaseTypeTradeIn',
  'PurchaseTypeUsedPurchase',
]);

/** One of the values of [RefundTypeEnumeration](https://schema.org/RefundTypeEnumeration), by its name or its address. */
export type RefundTypeEnumeration = MemberOf<'ExchangeRefund' | 'FullRefund' | 'StoreCreditRefund'>;
/** One of the values of [RefundTypeEnumeration](https://schema.org/RefundTypeEnumeration), by its name or its address. */
export const RefundTypeEnumeration: MemberSchema<RefundTypeEnumeration> = members('RefundTypeEnumeration', [
  'ExchangeRefund',
  'FullRefund',
  'StoreCreditRefund',
]);

/** One of the values of [ReservationStatusType](https://schema.org/ReservationStatusType), by its name or its address. */
export type ReservationStatusType = MemberOf<
  'ReservationCancelled' | 'ReservationConfirmed' | 'ReservationHold' | 'ReservationPending'
>;
/** One of the values of [ReservationStatusType](https://schema.org/ReservationStatusType), by its name or its address. */
export const ReservationStatusType: MemberSchema<ReservationStatusType> = members('ReservationStatusType', [
  'ReservationCancelled',
  'ReservationConfirmed',
  'ReservationHold',
  'ReservationPending',
]);

/** One of the values of [RestrictedDiet](https://schema.org/RestrictedDiet), by its name or its address. */
export type RestrictedDiet = MemberOf<
  | 'DiabeticDiet'
  | 'GlutenFreeDiet'
  | 'HalalDiet'
  | 'HinduDiet'
  | 'KosherDiet'
  | 'LowCalorieDiet'
  | 'LowFatDiet'
  | 'LowLactoseDiet'
  | 'LowSaltDiet'
  | 'VeganDiet'
  | 'VegetarianDiet'
>;
/** One of the values of [RestrictedDiet](https://schema.org/RestrictedDiet), by its name or its address. */
export const RestrictedDiet: MemberSchema<RestrictedDiet> = members('RestrictedDiet', [
  'DiabeticDiet',
  'GlutenFreeDiet',
  'HalalDiet',
  'HinduDiet',
  'KosherDiet',
  'LowCalorieDiet',
  'LowFatDiet',
  'LowLactoseDiet',
  'LowSaltDiet',
  'VeganDiet',
  'VegetarianDiet',
]);

/** One of the values of [ReturnFeesEnumeration](https://schema.org/ReturnFeesEnumeration), by its name or its address. */
export type ReturnFeesEnumeration = MemberOf<
  | 'FreeReturn'
  | 'OriginalShippingFees'
  | 'RestockingFees'
  | 'ReturnFeesCustomerResponsibility'
  | 'ReturnShippingFees'
>;
/** One of the values of [ReturnFeesEnumeration](https://schema.org/ReturnFeesEnumeration), by its name or its address. */
export const ReturnFeesEnumeration: MemberSchema<ReturnFeesEnumeration> = members('ReturnFeesEnumeration', [
  'FreeReturn',
  'OriginalShippingFees',
  'RestockingFees',
  'ReturnFeesCustomerResponsibility',
  'ReturnShippingFees',
]);

/** One of the values of [ReturnLabelSourceEnumeration](https://schema.org/ReturnLabelSourceEnumeration), by its name or its address. */
export type ReturnLabelSourceEnumeration = MemberOf<
  'ReturnLabelCustomerResponsibility' | 'ReturnLabelDownloadAndPrint' | 'ReturnLabelInBox'
>;
/** One of the values of [ReturnLabelSourceEnumeration](https://schema.org/ReturnLabelSourceEnumeration), by its name or its address. */
export const ReturnLabelSourceEnumeration: MemberSchema<ReturnLabelSourceEnumeration> = members(
  'ReturnLabelSourceEnumeration',
  ['ReturnLabelCustomerResponsibility', 'ReturnLabelDownloadAndPrint', 'ReturnLabelInBox']
);

/** One of the values of [ReturnMethodEnumeration](https://schema.org/ReturnMethodEnumeration), by its name or its address. */
export type ReturnMethodEnumeration = MemberOf<
  'KeepProduct' | 'ReturnAtKiosk' | 'ReturnByMail' | 'ReturnInStore'
>;
/** One of the values of [ReturnMethodEnumeration](https://schema.org/ReturnMethodEnumeration), by its name or its address. */
export const ReturnMethodEnumeration: MemberSchema<ReturnMethodEnumeration> = members(
  'ReturnMethodEnumeration',
  ['KeepProduct', 'ReturnAtKiosk', 'ReturnByMail', 'ReturnInStore']
);

/** One of the values of [RsvpResponseType](https://schema.org/RsvpResponseType), by its name or its address. */
export type RsvpResponseType = MemberOf<'RsvpResponseMaybe' | 'RsvpResponseNo' | 'RsvpResponseYes'>;
/** One of the values of [RsvpResponseType](https://schema.org/RsvpResponseType), by its name or its address. */
export const RsvpResponseType: MemberSchema<RsvpResponseType> = members('RsvpResponseType', [
  'RsvpResponseMaybe',
  'RsvpResponseNo',
  'RsvpResponseYes',
]);

/** One of the values of [SizeSystemEnumeration](https://schema.org/SizeSystemEnumeration), by its name or its address. */
export type SizeSystemEnumeration = MemberOf<'SizeSystemImperial' | 'SizeSystemMetric'>;
/** One of the values of [SizeSystemEnumeration](https://schema.org/SizeSystemEnumeration), by its name or its address. */
export const SizeSystemEnumeration: MemberSchema<SizeSystemEnumeration> = members('SizeSystemEnumeration', [
  'SizeSystemImperial',
  'SizeSystemMetric',
]);

/** One of the values of [SteeringPositionValue](https://schema.org/SteeringPositionValue), by its name or its address. */
export type SteeringPositionValue = MemberOf<'LeftHandDriving' | 'RightHandDriving'>;
/** One of the values of [SteeringPositionValue](https://schema.org/SteeringPositionValue), by its name or its address. */
export const SteeringPositionValue: MemberSchema<SteeringPositionValue> = members('SteeringPositionValue', [
  'LeftHandDriving',
  'RightHandDriving',
]);

/** One of the values of [TierBenefitEnumeration](https://schema.org/TierBenefitEnumeration), by its name or its address. */
export type TierBenefitEnumeration = MemberOf<
  | 'TierBenefitLoyaltyPoints'
  | 'TierBenefitLoyaltyPrice'
  | 'TierBenefitLoyaltyReturns'
  | 'TierBenefitLoyaltyShipping'
>;
/** One of the values of [TierBenefitEnumeration](https://schema.org/TierBenefitEnumeration), by its name or its address. */
export const TierBenefitEnumeration: MemberSchema<TierBenefitEnumeration> = members(
  'TierBenefitEnumeration',
  [
    'TierBenefitLoyaltyPoints',
    'TierBenefitLoyaltyPrice',
    'TierBenefitLoyaltyReturns',
    'TierBenefitLoyaltyShipping',
  ]
);

/** One of the values of [UKNonprofitType](https://schema.org/UKNonprofitType), by its name or its address. */
export type UKNonprofitType = MemberOf<
  | 'CharitableIncorporatedOrganization'
  | 'LimitedByGuaranteeCharity'
  | 'UKTrust'
  | 'UnincorporatedAssociationCharity'
>;
/** One of the values of [UKNonprofitType](https://schema.org/UKNonprofitType), by its name or its address. */
export const UKNonprofitType: MemberSchema<UKNonprofitType> = members('UKNonprofitType', [
  'CharitableIncorporatedOrganization',
  'LimitedByGuaranteeCharity',
  'UKTrust',
  'UnincorporatedAssociationCharity',
]);

/** One of the values of [USNonprofitType](https://schema.org/USNonprofitType), by its name or its address. */
export type USNonprofitType = MemberOf<
  | 'Nonprofit501a'
  | 'Nonprofit501c1'
  | 'Nonprofit501c10'
  | 'Nonprofit501c11'
  | 'Nonprofit501c12'
  | 'Nonprofit501c13'
  | 'Nonprofit501c14'
  | 'Nonprofit501c15'
  | 'Nonprofit501c16'
  | 'Nonprofit501c17'
  | 'Nonprofit501c18'
  | 'Nonprofit501c19'
  | 'Nonprofit501c2'
  | 'Nonprofit501c20'
  | 'Nonprofit501c21'
  | 'Nonprofit501c22'
  | 'Nonprofit501c23'
  | 'Nonprofit501c24'
  | 'Nonprofit501c25'
  | 'Nonprofit501c26'
  | 'Nonprofit501c27'
  | 'Nonprofit501c28'
  | 'Nonprofit501c3'
  | 'Nonprofit501c4'
  | 'Nonprofit501c5'
  | 'Nonprofit501c6'
  | 'Nonprofit501c7'
  | 'Nonprofit501c8'
  | 'Nonprofit501c9'
  | 'Nonprofit501d'
  | 'Nonprofit501e'
  | 'Nonprofit501f'
  | 'Nonprofit501k'
  | 'Nonprofit501n'
  | 'Nonprofit501q'
  | 'Nonprofit527'
>;
/** One of the values of [USNonprofitType](https://schema.org/USNonprofitType), by its name or its address. */
export const USNonprofitType: MemberSchema<USNonprofitType> = members('USNonprofitType', [
  'Nonprofit501a',
  'Nonprofit501c1',
  'Nonprofit501c10',
  'Nonprofit501c11',
  'Nonprofit501c12',
  'Nonprofit501c13',
  'Nonprofit501c14',
  'Nonprofit501c15',
  'Nonprofit501c16',
  'Nonprofit501c17',
  'Nonprofit501c18',
  'Nonprofit501c19',
  'Nonprofit501c2',
  'Nonprofit501c20',
  'Nonprofit501c21',
  'Nonprofit501c22',
  'Nonprofit501c23',
  'Nonprofit501c24',
  'Nonprofit501c25',
  'Nonprofit501c26',
  'Nonprofit501c27',
  'Nonprofit501c28',
  'Nonprofit501c3',
  'Nonprofit501c4',
  'Nonprofit501c5',
  'Nonprofit501c6',
  'Nonprofit501c7',
  'Nonprofit501c8',
  'Nonprofit501c9',
  'Nonprofit501d',
  'Nonprofit501e',
  'Nonprofit501f',
  'Nonprofit501k',
  'Nonprofit501n',
  'Nonprofit501q',
  'Nonprofit527',
]);

/** One of the values of [WearableMeasurementTypeEnumeration](https://schema.org/WearableMeasurementTypeEnumeration), by its name or its address. */
export type WearableMeasurementTypeEnumeration = MemberOf<
  | 'WearableMeasurementBack'
  | 'WearableMeasurementChestOrBust'
  | 'WearableMeasurementCollar'
  | 'WearableMeasurementCup'
  | 'WearableMeasurementHeight'
  | 'WearableMeasurementHips'
  | 'WearableMeasurementInseam'
  | 'WearableMeasurementLength'
  | 'WearableMeasurementOutsideLeg'
  | 'WearableMeasurementSleeve'
  | 'WearableMeasurementWaist'
  | 'WearableMeasurementWidth'
>;
/** One of the values of [WearableMeasurementTypeEnumeration](https://schema.org/WearableMeasurementTypeEnumeration), by its name or its address. */
export const WearableMeasurementTypeEnumeration: MemberSchema<WearableMeasurementTypeEnumeration> = members(
  'WearableMeasurementTypeEnumeration',
  [
    'WearableMeasurementBack',
    'WearableMeasurementChestOrBust',
    'WearableMeasurementCollar',
    'WearableMeasurementCup',
    'WearableMeasurementHeight',
    'WearableMeasurementHips',
    'WearableMeasurementInseam',
    'WearableMeasurementLength',
    'WearableMeasurementOutsideLeg',
    'WearableMeasurementSleeve',
    'WearableMeasurementWaist',
    'WearableMeasurementWidth',
  ]
);

/** One of the values of [WearableSizeGroupEnumeration](https://schema.org/WearableSizeGroupEnumeration), by its name or its address. */
export type WearableSizeGroupEnumeration = MemberOf<
  | 'WearableSizeGroupBig'
  | 'WearableSizeGroupBoys'
  | 'WearableSizeGroupExtraShort'
  | 'WearableSizeGroupExtraTall'
  | 'WearableSizeGroupGirls'
  | 'WearableSizeGroupHusky'
  | 'WearableSizeGroupInfants'
  | 'WearableSizeGroupJuniors'
  | 'WearableSizeGroupMaternity'
  | 'WearableSizeGroupMens'
  | 'WearableSizeGroupMisses'
  | 'WearableSizeGroupPetite'
  | 'WearableSizeGroupPlus'
  | 'WearableSizeGroupRegular'
  | 'WearableSizeGroupShort'
  | 'WearableSizeGroupTall'
  | 'WearableSizeGroupWomens'
>;
/** One of the values of [WearableSizeGroupEnumeration](https://schema.org/WearableSizeGroupEnumeration), by its name or its address. */
export const WearableSizeGroupEnumeration: MemberSchema<WearableSizeGroupEnumeration> = members(
  'WearableSizeGroupEnumeration',
  [
    'WearableSizeGroupBig',
    'WearableSizeGroupBoys',
    'WearableSizeGroupExtraShort',
    'WearableSizeGroupExtraTall',
    'WearableSizeGroupGirls',
    'WearableSizeGroupHusky',
    'WearableSizeGroupInfants',
    'WearableSizeGroupJuniors',
    'WearableSizeGroupMaternity',
    'WearableSizeGroupMens',
    'WearableSizeGroupMisses',
    'WearableSizeGroupPetite',
    'WearableSizeGroupPlus',
    'WearableSizeGroupRegular',
    'WearableSizeGroupShort',
    'WearableSizeGroupTall',
    'WearableSizeGroupWomens',
  ]
);

/** One of the values of [WearableSizeSystemEnumeration](https://schema.org/WearableSizeSystemEnumeration), by its name or its address. */
export type WearableSizeSystemEnumeration = MemberOf<
  | 'WearableSizeSystemAU'
  | 'WearableSizeSystemBR'
  | 'WearableSizeSystemCN'
  | 'WearableSizeSystemContinental'
  | 'WearableSizeSystemDE'
  | 'WearableSizeSystemEN13402'
  | 'WearableSizeSystemEurope'
  | 'WearableSizeSystemFR'
  | 'WearableSizeSystemGS1'
  | 'WearableSizeSystemIT'
  | 'WearableSizeSystemJP'
  | 'WearableSizeSystemMX'
  | 'WearableSizeSystemUK'
  | 'WearableSizeSystemUS'
>;
/** One of the values of [WearableSizeSystemEnumeration](https://schema.org/WearableSizeSystemEnumeration), by its name or its address. */
export const WearableSizeSystemEnumeration: MemberSchema<WearableSizeSystemEnumeration> = members(
  'WearableSizeSystemEnumeration',
  [
    'WearableSizeSystemAU',
    'WearableSizeSystemBR',
    'WearableSizeSystemCN',
    'WearableSizeSystemContinental',
    'WearableSizeSystemDE',
    'WearableSizeSystemEN13402',
    'WearableSizeSystemEurope',
    'WearableSizeSystemFR',
    'WearableSizeSystemGS1',
    'WearableSizeSystemIT',
    'WearableSizeSystemJP',
    'WearableSizeSystemMX',
    'WearableSizeSystemUK',
    'WearableSizeSystemUS',
  ]
);
