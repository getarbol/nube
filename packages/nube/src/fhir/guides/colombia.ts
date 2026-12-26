/**
 * Colombia's summary of care, the RDA (Resumen Digital de Atención), as the Ministry of Health's guide asks for it: its documents and their profiles.
 *
 * Written by scripts/generate-guides.ts from version 1.0.3 (Ministerio de Salud y Protección Social de Colombia, CC BY-NC-SA 4.0): its rules, codes and addresses, and none
 * of its texts. Edit the script, not this file.
 */
import type {
  AllergyIntolerance,
  Composition,
  Condition,
  DocumentReference,
  Encounter,
  FamilyMemberHistory,
  Location,
  MedicationAdministration,
  MedicationRequest,
  MedicationStatement,
  Observation,
  Organization,
  Patient,
  Practitioner,
  Procedure,
  RiskAssessment,
  ServiceRequest,
} from '../r4/index';
import { defineDocument } from './document';
import type { DocumentGuide } from './document';
import { defineExtension } from './extension';
import type { ExtensionProfile } from './extension';
import { defineProfile } from './profile';
import type { Profile } from './profile';
import type { Codes } from './rules';

/** What the guide names in another way than HL7 and WHO do. */
const renames = {
  'http://id.who.int/icd/release/11/mms': 'http://hl7.org/fhir/sid/icd-11',
  'http://hl7.org/fhir/StructureDefinition/humanname-fathers-family':
    'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName',
  'http://hl7.org/fhir/StructureDefinition/humanname-mothers-family':
    'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName',
};
/** The extension `ExtensionPatientNationality`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientNationality. */
export const ExtensionPatientNationality: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientNationality' },
    'value[x]': { min: 1 },
    valueCoding: {
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ISO31661' },
        version: { max: 0 },
        code: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
/** The extension `ExtensionBirthPlace`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthPlace. */
export const ExtensionBirthPlace: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthPlace' },
    'value[x]': { min: 1 },
    valueAddress: {
      parts: {
        use: { max: 0 },
        type: { max: 0 },
        text: { max: 0 },
        line: { list: true, max: 0 },
        city: { min: 1 },
        district: { max: 0 },
        state: { min: 1 },
        postalCode: { max: 0 },
        country: { min: 1 },
        period: { max: 0 },
      },
    },
  },
});
const codesColombianEthnicGroupCodes: Codes = [
  ['1', 'Indigena'],
  ['2', 'ROM (Gitano)'],
  ['3', 'Raizal (Archipielago San Andrés y Providencia)'],
  ['4', 'Palenquero de San Basilio'],
  ['5', 'Negro(a) o mulato(a) o afrocolombiano(a) o afrodescendiente'],
  ['6', 'Otras etnias'],
  ['99', 'Ninguna de las anteriores'],
];
/** The extension `ExtensionPatientEthnicity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicity. */
export const ExtensionPatientEthnicity: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicity' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianEthnicGroupCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianEthnicGroup' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
/** The extension `ExtensionPatientEthnicCommunity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicCommunity. */
export const ExtensionPatientEthnicCommunity: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientEthnicCommunity',
    },
    'value[x]': { min: 1 },
  },
});
const codesColombianDisabilityClassificationCodes: Codes = [
  ['01', 'Discapacidad física'],
  ['02', 'Discapacidad visual'],
  ['03', 'Discapacidad auditiva'],
  ['04', 'Discapacidad intelectual'],
  ['05', 'Discapacidad sicosocial'],
  ['06', 'Sordoceguera'],
  ['07', 'Discapacidad múltiple'],
  ['08', 'Sin discapacidad'],
];
/** The extension `ExtensionPatientDisability`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientDisability. */
export const ExtensionPatientDisability: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientDisability' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianDisabilityClassificationCodes,
      parts: {
        system: {
          min: 1,
          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDisabilityClassification',
        },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesColombianGenderIdentityCodes: Codes = [
  ['01', 'Masculino'],
  ['02', 'Femenino'],
  ['03', 'Transgénero'],
  ['04', 'Neutro'],
  ['05', 'No lo declara'],
];
/** The extension `ExtensionPatientGenderIdentity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientGenderIdentity. */
export const ExtensionPatientGenderIdentity: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionPatientGenderIdentity',
    },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianGenderIdentityCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderIdentity' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesColombianPersonIdentifierCodes: Codes = [
  ['CN', 'Certificado de nacido vivo'],
  ['RC', 'Registro civil'],
  ['TI', 'Tarjeta de Identidad'],
  ['CC', 'Cédula ciudadanía'],
  ['PA', 'Pasaporte'],
  ['CD', 'Carné diplomático'],
  ['CE', 'Cédula de extranjería'],
  ['DE', 'Documento Extranjero'],
  ['SC', 'Salvoconducto de permanencia'],
  ['PE', 'Permiso Especial de Permanencia'],
  ['PT', 'Permiso Temporal de Permanencia'],
  ['PPT', 'Permiso por protección temporal'],
  ['PC', 'PEP-TUTOR'],
  ['RUT', 'Registro Único Tributario'],
  ['AS', 'Adulto sin identificar'],
  ['MS', 'Menor sin identificar'],
  ['SI', 'Sin identificación'],
];
/** The extension `ExtensionFathersFamilyName`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName. */
export const ExtensionFathersFamilyName: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionFathersFamilyName' },
    'value[x]': { min: 1 },
  },
});
/** The extension `ExtensionMothersFamilyName`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName. */
export const ExtensionMothersFamilyName: ExtensionProfile = defineExtension({
  parts: {
    id: { only: 'ExtensionMothersFamilyName' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMothersFamilyName' },
    'value[x]': { min: 1 },
  },
});
const codesColombianGenderGroupCodes: Codes = [
  ['01', 'Hombre'],
  ['02', 'Mujer'],
  ['03', 'Indeterminado o Intersexual'],
];
/** The extension `ExtensionBiologicalGender`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBiologicalGender. */
export const ExtensionBiologicalGender: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBiologicalGender' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianGenderGroupCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianGenderGroup' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
/** The extension `ExtensionBirthTime`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthTime. */
export const ExtensionBirthTime: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionBirthTime' },
    'value[x]': { min: 1 },
  },
});
const codesColombianResidenceZoneCodes: Codes = [
  ['01', 'Urbana'],
  ['02', 'Rural'],
];
/** The extension `ExtensionResidenceZone`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionResidenceZone. */
export const ExtensionResidenceZone: ExtensionProfile = defineExtension({
  parts: {
    id: { only: 'ExtensionResidenceZone' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionResidenceZone' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianResidenceZoneCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianResidenceZone' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
/** The extension `ExtensionDivipolaMunicipality`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaMunicipality. */
export const ExtensionDivipolaMunicipality: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaMunicipality',
    },
    'value[x]': { min: 1 },
    valueCoding: {
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/DIVIPOLA' },
        version: { max: 0 },
        code: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
/** The extension `ExtensionCountryCode`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionCountryCode. */
export const ExtensionCountryCode: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionCountryCode' },
    'value[x]': { min: 1 },
    valueCoding: {
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ISO31661' },
        version: { max: 0 },
        code: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesColombianOrganizationIdentifierCodes: Codes = [
  ['NIT', 'Número de Identificación Tributaria'],
  ['CodigoPrestador', 'Código de habilitación de prestador de servicios de salud'],
  ['EAPB', 'Entidad Administradora de Planes de Beneficios'],
];
const codesColombianProviderClassCodes: Codes = [
  ['IPS', 'Institución Prestadora de Servicios de Salud'],
  ['TEP', 'Transporte Especial de Pacientes'],
  ['OTHER', 'Objeto social diferente a la prestación de servicios de salud'],
  ['GFA', 'Gestor Farmacéutico'],
  ['IND', 'Profesional Independiente'],
];
const codesColombianLegalNatureTypeCodes: Codes = [
  ['PRIV', 'Privada'],
  ['PUB', 'Pública'],
  ['ESE', 'Empresa Social del Estado'],
  ['MIX', 'Mixta'],
];
const codesColombianHealthcareLevelCodes: Codes = [
  ['1', 'Nivel I'],
  ['2', 'Nivel II'],
  ['3', 'Nivel III'],
  ['4', 'Nivel IV'],
];
const codesDIVIPOLAdepartments: Codes = [
  ['05', 'ANTIOQUIA'],
  ['08', 'ATLÁNTICO'],
  ['11', 'BOGOTÁ, D.C.'],
  ['13', 'BOLÍVAR'],
  ['15', 'BOYACÁ'],
  ['17', 'CALDAS'],
  ['18', 'CAQUETÁ'],
  ['19', 'CAUCA'],
  ['20', 'CESAR'],
  ['23', 'CÓRDOBA'],
  ['25', 'CUNDINAMARCA'],
  ['27', 'CHOCÓ'],
  ['41', 'HUILA'],
  ['44', 'LA GUAJIRA'],
  ['47', 'MAGDALENA'],
  ['50', 'META'],
  ['52', 'NARIÑO'],
  ['54', 'NORTE DE SANTANDER'],
  ['63', 'QUINDÍO'],
  ['66', 'RISARALDA'],
  ['68', 'SANTANDER'],
  ['70', 'SUCRE'],
  ['73', 'TOLIMA'],
  ['76', 'VALLE DEL CAUCA'],
  ['81', 'ARAUCA'],
  ['85', 'CASANARE'],
  ['86', 'PUTUMAYO'],
  ['88', 'ARCHIPIÉLAGO DE SAN ANDRÉS, PROVIDENCIA Y SANTA CATALINA'],
  ['91', 'AMAZONAS'],
  ['94', 'GUAINÍA'],
  ['95', 'GUAVIARE'],
  ['97', 'VAUPÉS'],
  ['99', 'VICHADA'],
];
/** The extension `ExtensionDivipolaDepartment`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaDepartment. */
export const ExtensionDivipolaDepartment: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDivipolaDepartment' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesDIVIPOLAdepartments,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/DIVIPOLA' },
        version: { max: 0 },
        code: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesTipoAlergiaCodigos: Codes = [
  ['01', 'Medicamento'],
  ['02', 'Alimento'],
  ['03', 'Sustancia del ambiente'],
  ['04', 'Sustancia que entran en contacto con la piel'],
  ['05', 'Picadura de insectos'],
  ['06', 'Otra'],
];
const codesColombianHealthTechnologyMedicationCodes: Codes = [
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
];
/** The extension `ExtensionAddress`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionAddress. */
export const ExtensionAddress: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionAddress' },
    'value[x]': { min: 1 },
    valueAddress: {
      parts: {
        use: { max: 0 },
        type: { max: 0 },
        line: { list: true, max: 0 },
        _city: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaMunicipality: { from: ExtensionDivipolaMunicipality, max: 1 } },
            },
          },
        },
        district: { max: 0 },
        _state: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaDepartment: { from: ExtensionDivipolaDepartment, max: 1 } },
            },
          },
        },
        postalCode: { max: 0 },
        _country: {
          parts: {
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionCountryCode: { from: ExtensionCountryCode, min: 1, max: 1 } },
            },
          },
        },
        period: { max: 0 },
      },
    },
  },
});
/** The extension `ExtensionTelecomPhone`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionTelecomPhone. */
export const ExtensionTelecomPhone: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionTelecomPhone' },
    'value[x]': { min: 1 },
    valueContactPoint: {
      parts: { system: { min: 1, only: 'phone' }, value: { min: 1 }, rank: { max: 0 }, period: { max: 0 } },
    },
  },
});
const codesRIPSFinalidadConsultaVersion2Codigos: Codes = [
  ['11', 'VALORACION INTEGRAL PARA LA PROMOCION Y MANTENIMIENTO'],
  ['12', 'DETECCION TEMPRANA DE ENFERMEDAD GENERAL'],
  ['13', 'DETECCION TEMPRANA DE ENFERMEDAD LABORAL'],
  ['14', 'PROTECCION ESPECIFICA'],
  ['15', 'DIAGNOSTICO'],
  ['16', 'TRATAMIENTO'],
  ['17', 'REHABILITACION'],
  ['18', 'PALIACION'],
  ['19', 'PLANIFICACION FAMILIAR Y ANTICONCEPCION'],
  ['20', 'PROMOCION Y APOYO A LA LACTANCIA MATERNA'],
  ['21', 'ATENCION BASICA DE ORIENTACION FAMILIAR'],
  ['22', 'ATENCION PARA EL CUIDADO PRECONCEPCIONAL'],
  ['23', 'ATENCION PARA EL CUIDADO PRENATAL'],
  ['24', 'INTERRUPCION VOLUNTARIA DEL EMBARAZO'],
  ['25', 'ATENCION DEL PARTO Y PUERPERIO'],
  ['26', 'ATENCION PARA EL CUIDADO DEL RECIEN NACIDO'],
  ['27', 'ATENCION PARA EL SEGUIMIENTO DEL RECIEN NACIDO'],
  ['28', 'PREPARACION PARA LA MATERNIDAD Y LA PATERNIDAD'],
  ['29', 'PROMOCION DE ACTIVIDAD FISICA'],
  ['30', 'PROMOCION DE LA CESACION DEL TABAQUISMO'],
  ['31', 'PREVENCION DEL CONSUMO DE SUSTANCIAS PSICOACTIVAS'],
  ['32', 'PROMOCION DE LA ALIMENTACION SALUDABLE'],
  ['33', 'PROMOCION PARA EL EJERCICIO DE LOS DERECHOS SEXUALES Y DERECHOS REPRODUCTIVOS'],
  ['34', 'PROMOCION PARA EL DESARROLLO DE HABILIDADES PARA LA VIDA'],
  ['35', 'PROMOCION PARA LA CONSTRUCCION DE ESTRATEGIAS DE AFRONTAMIENTO FRENTE A SUCESOS VITALES'],
  ['36', 'PROMOCION DE LA SANA CONVIVENCIA Y EL TEJIDO SOCIAL'],
  ['37', 'PROMOCION DE UN AMBIENTE SEGURO Y DE CUIDADO Y PROTECCION DEL AMBIENTE'],
  ['38', 'PROMOCION DEL EMPODERAMIENTO PARA EL EJERCICIO DEL DERECHO A LA SALUD'],
  ['39', 'PROMOCION PARA LA ADOPCION DE PRACTICAS DE CRIANZA Y CUIDADO PARA LA SALUD'],
  ['40', 'PROMOCION DE LA CAPACIDAD DE LA AGENCIA Y CUIDADO DE LA SALUD'],
  ['41', 'DESARROLLO DE HABILIDADES COGNITIVAS'],
  ['42', 'INTERVENCION COLECTIVA'],
  ['43', 'MODIFICACION DE LA ESTETICA CORPORAL FINES ESTETICOS'],
  ['44', 'OTRA'],
];
const codesMipresSpecialInstructionCodes: Codes = [
  ['1', 'Administración en dosis única'],
  ['2', 'Administración inmediata'],
  ['3', 'Administrar en Bolo'],
  ['4', 'Administrar en Goteo'],
  ['5', 'Infusión contínua'],
  ['6', 'Infusión intermitente'],
  ['7', 'Infusión intermitente simultánea con perfusión de otra solución'],
  ['8', 'Microgoteo'],
  ['9', 'Perfusión'],
  ['10', 'Sin indicación Especial'],
];
const codesMedicationTimeCodes: Codes = [
  ['1', 'Minutos'],
  ['2', 'Horas'],
  ['3', 'Día'],
  ['4', 'Semanas'],
  ['5', 'Mes'],
  ['6', 'Año'],
  ['7', 'Según respuesta al tratamiento'],
];
const codesMipresDoseFormCodes: Codes = [
  ['C28944', 'CREMA'],
  ['C29167', 'LOCION'],
  ['C29269', 'ENJUAGUE'],
  ['C42887', 'AEROSOL'],
  ['C42909', 'GRANULOS EFERVESCENTES'],
  ['C42912', 'ELIXIR'],
  ['C42932', 'CINTA ADHESIVA / PELICULA'],
  ['C42933', 'GAS'],
  ['C42938', 'GRANULOS CONVENCIONALES'],
  ['C42941', 'GOMA'],
  ['C42942', 'IMPLANTE'],
  ['C42948', 'GELES y JALEAS'],
  ['C42953', 'LIQUIDO (Diferentes a soluciones)'],
  ['C42966', 'UNGUENTO'],
  ['C42967', 'PASTA'],
  ['C42968', 'SISTEMAS TRASNDERMICOS'],
  ['C42969', 'PELLETS'],
  ['C42983', 'JABONES Y CHAMPU'],
  ['C42989', 'ESPRAY'],
  ['C42993', 'SUPOSITORIO / OVULO'],
  ['C42994', 'SUSPENSION'],
  ['C42996', 'JARABE'],
  ['C43000', 'TINTURA'],
  ['C47913', 'EMPLASTO'],
  ['C47914', 'TIRA'],
  ['C47915', 'SISTEMAS INTRAUTERINOS'],
  ['C64898', 'ESPUMA'],
  ['C69031', 'SISTEMAS OCULARES'],
  ['C91199', 'SISTEMAS DE ANILLOS VAGINALES'],
  ['COLFF001', 'TABLETAS DE LIBERACION NO MODIFICADA'],
  ['COLFF002', 'POLVOS PARA NO RECONSTITUIR'],
  ['COLFF003', 'POLVOS PARA RECONSTITUIR'],
  ['COLFF004', 'OTRAS SOLUCIONES'],
  ['COLFF005', 'OTRAS EMULSIONES'],
  ['COLFF006', 'CAPSULAS DE LIBERACION NO MODIFICADA'],
  ['COLFF007', 'CAPSULAS DE LIBERACION MODIFICADA'],
  ['COLFF008', 'TABLETAS DE LIBERACION MODIFICADA'],
  ['COLFF009', 'GRANULOS DE LIBERACION NO MODIFICADA'],
  ['COLFF010', 'GRANULOS DE LIBERACION MODIFICADA'],
];
/** The extension `ExtensionMedicationDispenseQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationDispenseQuantity. */
export const ExtensionMedicationDispenseQuantity: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationDispenseQuantity',
    },
    'value[x]': { min: 1 },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        comparator: { max: 0 },
        unit: { min: 1 },
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDispenseUnit' },
        code: { min: 1 },
      },
    },
  },
});
const codesColombianLicenseScopeCodes: Codes = [
  ['01', 'Nueva'],
  ['02', 'Prórroga'],
];
const codesColombianRetroactiveReasonCodes: Codes = [
  ['1', 'Internación del paciente'],
  ['2', 'Trastorno de Memoria'],
  ['3', 'Evento catastrófico y terrorista'],
];
const codesColombianMemoryDisorderCodes: Codes = [
  ['1', 'Confusión mental'],
  ['2', 'Desorientación en persona tiempo y lugar'],
  ['3', 'Otras alteraciones de la esfera psíquica, orgánica o funcional'],
];
const codesFactorRiesgoCodigos: Codes = [
  ['01', 'Químicos'],
  ['02', 'Físicos'],
  ['03', 'Biomecánicos'],
  ['04', 'Psicosociales'],
  ['05', 'Biológicos'],
  ['06', 'Otro'],
];
const codesColombianHealthTechnologyCodes: Codes = [
  ['01', 'Procedimiento en salud'],
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
];
const codesColombianOtherHealthTechnologyCategoryCodes: Codes = [
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
];
/** The extension `ExtensionContentSignatureRDA`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionContentSignatureRDA. */
export const ExtensionContentSignatureRDA: ExtensionProfile = defineExtension({
  parts: {
    extension: {
      list: true,
      slices: {
        Signature: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'Signature' },
            'value[x]': { min: 1 },
            valueSignature: {
              parts: {
                type: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'urn:iso-astm:E1762-95:2013' },
                    code: { min: 1, only: '1.2.840.10065.1.12.1.14' },
                    display: { min: 1, only: 'Source Signature' },
                  },
                },
                when: { min: 1 },
                who: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
                targetFormat: { min: 1, only: 'application/pdf' },
              },
            },
          },
        },
        GlobalValidationSuccess: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'GlobalValidationSuccess' },
            'value[x]': { min: 1 },
          },
        },
        DigitalRecordItemUuid: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'DigitalRecordItemUuid' },
            'value[x]': { min: 1 },
          },
        },
        RegistrationDate: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'RegistrationDate' },
            'value[x]': { min: 1 },
          },
        },
        ValidationSuccess: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ValidationSuccess' },
            'value[x]': { min: 1 },
          },
        },
        IntegrityValidation: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'IntegrityValidation' },
            'value[x]': { min: 1 },
          },
        },
        ExpirationDateValidation: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ExpirationDateValidation' },
            'value[x]': { min: 1 },
          },
        },
        TrustValidation: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'TrustValidation' },
            'value[x]': { min: 1 },
          },
        },
        CRLRevocationValidation: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'CRLRevocationValidation' },
            'value[x]': { min: 1 },
          },
        },
        ResponsePropertiesListName: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ResponsePropertiesListName' },
            'value[x]': { min: 1 },
          },
        },
        ResponsePropertiesListValue: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ResponsePropertiesListValue' },
            'value[x]': { min: 1 },
          },
        },
        ErrorMessage: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ErrorMessage' },
            'value[x]': { min: 1 },
          },
        },
      },
    },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionContentSignatureRDA',
    },
    'value[x]': { max: 0 },
  },
});
const codesCondicionyDestinoUsuarioEgresoCodigos: Codes = [
  ['01', 'PACIENTE CON DESTINO A SU DOMICILIO'],
  ['02', 'PACIENTE MUERTO'],
  ['03', 'PACIENTE DERIVADO A OTRO SERVICIO'],
  ['04', 'REFERIDO A OTRA INSTITUCION'],
  ['05', 'CONTRAREFERIDO A OTRA INSTITUCION'],
  ['06', 'DERIVADO O REFERIDO A HOSPITALIZACION DOMICILIRIA'],
  ['07', 'DERIVADO A SERVICIO SOCIAL'],
  ['08', 'PACIENTE CONTINUA EN EL SERVICIO (CORTE FACTURACION)'],
];
/** The extension `ExtensionDischargeDisposition`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDisposition. */
export const ExtensionDischargeDisposition: ExtensionProfile = defineExtension({
  parts: {
    extension: {
      list: true,
      min: 1,
      slices: {
        DispositionCode: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'DispositionCode' },
            'value[x]': { min: 1 },
            valueCoding: {
              codes: codesCondicionyDestinoUsuarioEgresoCodigos,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso',
                },
                version: { max: 0 },
                code: { min: 1 },
                display: { min: 1 },
                userSelected: { max: 0 },
              },
            },
          },
        },
        ReferenceOrganization: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            url: { min: 1, only: 'ReferenceOrganization' },
            'value[x]': { min: 1 },
            valueReference: {
              targets: ['CareDeliveryOrganizationRDA', 'CareDeliveryLocationRDA'],
              parts: { identifier: { max: 0 }, display: { max: 0 } },
            },
          },
        },
      },
    },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDisposition',
    },
    'value[x]': { max: 0 },
  },
});
const codesColombianTechModalityCodes: Codes = [
  ['01', 'Intramural'],
  ['02', 'Extramural unidad móvil'],
  ['03', 'Extramural domiciliaria'],
  ['04', 'Extramural jornada de salud'],
  ['05', 'Extramural (atención pre hospitalaria o transporte asistencial)'],
  ['06', 'Telemedicina interactiva'],
  ['07', 'Telemedicina no interactiva'],
  ['08', 'Telemedicina - Telexperticia'],
  ['09', 'Telemedicina - Telemonitoreo'],
];
const codesGrupoServiciosCodigos: Codes = [
  ['01', 'Consulta externa'],
  ['02', 'Apoyo diagnóstico y complementación terapéutica'],
  ['03', 'Internación'],
  ['04', 'Quirúrgico'],
  ['05', 'Atención inmediata'],
];
const codesEntornoAtencionCodigos: Codes = [
  ['01', 'Hogar'],
  ['02', 'Comunitario'],
  ['03', 'Escolar'],
  ['04', 'Laboral'],
  ['05', 'Institucional'],
];
const codesMipresAmbitosAtencionAmbulatorio: Codes = [
  ['11', 'Ambulatorio - priorizado'],
  ['12', 'Ambulatorio - no priorizado'],
];
const codesRIPSCausaExternaVersion2Codigos: Codes = [
  ['21', 'ACCIDENTE DE TRABAJO'],
  ['22', 'ACCIDENTE EN EL HOGAR'],
  ['23', 'ACCIDENTE DE TRANSITO DE ORIGEN COMUN'],
  ['24', 'ACCIDENTE DE TRANSITO DE ORIGEN LABORAL'],
  ['25', 'ACCIDENTE EN EL ENTORNO EDUCATIVO'],
  ['26', 'OTRO TIPO DE ACCIDENTE'],
  ['27', 'EVENTO CATASTROFICO DE ORIGEN NATURAL'],
  ['28', 'LESION POR AGRESION'],
  ['29', 'LESION AUTO INFLIGIDA'],
  ['30', 'SOSPECHA DE VIOLENCIA FISICA'],
  ['31', 'SOSPECHA DE VIOLENCIA PSICOLOGICA'],
  ['32', 'SOSPECHA DE VIOLENCIA SEXUAL'],
  ['33', 'SOSPECHA DE NEGLIGENCIA Y ABANDONO'],
  ['34', 'IVE RELACIONADO CON PELIGRO A LA SALUD O VIDA DE LA MUJER'],
  ['35', 'IVE POR MALFORMACION CONGENITA INCOMPATIBLE CON LA VIDA'],
  [
    '36',
    'IVE POR VIOLENCIA SEXUAL, INCESTO O POR INSEMINACION ARTIFICIAL O TRANSFERENCIA DE OVULO FECUNDADO NO CONSENTIDA',
  ],
  ['37', 'EVENTO ADVERSO EN SALUD'],
  ['38', 'ENFERMEDAD GENERAL'],
  ['39', 'ENFERMEDAD LABORAL'],
  ['40', 'PROMOCION Y MANTENIMIENTO DE LA SALUD - INTERVENCIONES INDIVIDUALES'],
  ['41', 'INTERVENCION COLECTIVA'],
  ['42', 'ATENCION DE POBLACION MATERNO PERINATAL'],
  ['43', 'RIESGO AMBIENTAL'],
  ['44', 'OTROS EVENTOS CATASTROFICOS'],
  ['45', 'ACCIDENTE DE MINA ANTIPERSONAL - MAP'],
  ['46', 'ACCIDENTE DE ARTEFACTO EXPLOSIVO IMPROVISADO - AEI'],
  ['47', 'ACCIDENTE DE MUNICION SIN EXPLOTAR - MUSE'],
  ['48', 'OTRA VICTIMA DE CONFLICTO ARMADO COLOMBIANO'],
  [
    '49',
    'IVE POR DECISION O MANIFESTACION DE VOLUNTAD DE LA PERSONA GESTANTE HASTA LA SEMANA 24 DE GESTACION',
  ],
];
const codesRIPSTipoDiagnosticoPrincipalVersion2Codigos: Codes = [
  ['01', 'Impresión Diagnóstica'],
  ['02', 'Confirmado Nuevo'],
  ['03', 'Confirmado Repetido'],
];
/** The extension `ExtensionDiagnosisType`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDiagnosisType. */
export const ExtensionDiagnosisType: ExtensionProfile = defineExtension({
  parts: {
    id: { only: 'SurgicalMethod' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDiagnosisType' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesRIPSTipoDiagnosticoPrincipalVersion2Codigos,
      parts: {
        system: {
          min: 1,
          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSTipoDiagnosticoPrincipalVersion2',
        },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesColombianDiagnosisRoleCodes: Codes = [
  ['8319008', 'diagnóstico primario'],
  ['398192003', 'comorbilidades'],
  ['89100005', 'diagnóstico final (alta)'],
  ['16100001', 'diagnóstico de la causa de muerte'],
  ['52870002', 'diagnóstico de ingreso'],
  ['263718001', 'complicación'],
];
const codesClaseTriageCodigos: Codes = [
  ['01', 'Triage I'],
  ['02', 'Triage II'],
  ['03', 'Triage III'],
  ['04', 'Triage IV'],
  ['05', 'Triage V'],
];
/** The extension `ExtensionMedicationQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationQuantity. */
export const ExtensionMedicationQuantity: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionMedicationQuantity' },
    'value[x]': { min: 1 },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        comparator: { max: 0 },
        unit: { min: 1 },
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/UMM' },
        code: { min: 1 },
      },
    },
  },
});
/** The extension `ExtensionDoseQuantity`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDoseQuantity. */
export const ExtensionDoseQuantity: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDoseQuantity' },
    'value[x]': { min: 1 },
    valueQuantity: {
      parts: {
        value: { min: 1 },
        comparator: { max: 0 },
        unit: { min: 1 },
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/FormaFarmaceutica' },
        code: { min: 1 },
      },
    },
  },
});
const codesColombianSurgicalMethodCodes: Codes = [
  ['1', 'Único o unilateral'],
  ['2', 'Múltiple o bilateral, misma vía, diferente especialidad'],
  ['3', 'Múltiple o bilateral, misma vía, igual especialidad'],
  ['4', 'Múltiple o bilateral, diferente vía, diferente especialidad'],
  ['5', 'Múltiple o bilateral, diferente vía, igual especialidad'],
];
/** The extension `ExtensionSurgicalMethod`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionSurgicalMethod. */
export const ExtensionSurgicalMethod: ExtensionProfile = defineExtension({
  parts: {
    id: { only: 'SurgicalMethod' },
    extension: { list: true, max: 0 },
    url: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionSurgicalMethod' },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianSurgicalMethodCodes,
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianSurgicalMethod' },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesColombianHealthTechnologyCategoryCodes: Codes = [
  ['01', 'Procedimiento en salud'],
  ['02', 'Medicamento con registro sanitario'],
  ['03', 'Medicamento vital no disponible'],
  ['04', 'Preparación magistral'],
  ['05', 'Medicamento UNIRS'],
  ['06', 'Dispositivo médico'],
  ['07', 'Componentes sanguíneos'],
  ['08', 'Fluidos orgánicos'],
  ['09', 'Órganos'],
  ['10', 'Tejidos'],
  ['11', 'Células'],
  ['12', 'Producto Soporte Nutricional'],
  ['13', 'Servicio complementario'],
];
const codesMipresAmbitosAtencionUrgencias: Codes = [['30', 'Urgencias']];
const codesColombianDischargeDeceasedStatusCodes: Codes = [
  ['1', 'Vivo (a)'],
  ['2', 'Muerto (a)'],
];
/** The extension `ExtensionDischargeDeceasedStatus`: https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDeceasedStatus. */
export const ExtensionDischargeDeceasedStatus: ExtensionProfile = defineExtension({
  parts: {
    extension: { list: true, max: 0 },
    url: {
      min: 1,
      only: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ExtensionDischargeDeceasedStatus',
    },
    'value[x]': { min: 1 },
    valueCoding: {
      codes: codesColombianDischargeDeceasedStatusCodes,
      parts: {
        system: {
          min: 1,
          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDischargeDeceasedStatus',
        },
        version: { max: 0 },
        code: { min: 1 },
        display: { min: 1 },
        userSelected: { max: 0 },
      },
    },
  },
});
const codesViaIngresoCodigos: Codes = [
  ['01', 'DEMANDA ESPONTANEA'],
  ['02', 'DERIVADO DE CONSULTA EXTERNA'],
  ['03', 'DERIVADO DE URGENCIAS'],
  ['04', 'DERIVADO DE HOSPITALIZACION'],
  ['05', 'DERIVADO DE SALA DE CIRUGIA'],
  ['06', 'DERIVADO DE SALA DE PARTOS'],
  ['07', 'RECIEN NACIDO EN LA INSTITUCION'],
  ['08', 'RECIEN NACIDO EN OTRA INSTITUCION'],
  ['09', 'DERIVADO O REFERIDO DE HOSPITALIZACION DOMICILIARIA'],
  ['10', 'DERIVADO DE ATENCION DOMICILIARIA'],
  ['11', 'DERIVADO DE TELEMEDICINA'],
  ['12', 'DERIVADO DE JORNADA DE SALUD'],
  ['13', 'REFERIDO DE OTRA INSTITUCION'],
  ['14', 'CONTRAREFERIDO DE OTRA INSTITUCION'],
];
const codesMipresAmbitosAtencionHospitalario: Codes = [
  ['21', 'Hospitalario - domiciliario'],
  ['22', 'Hospitalario - internación'],
];
const codesDocumentTypeCodesRDA: Codes = [
  ['60591-5', 'Patient Summary Document'],
  ['18842-5', 'Discharge summary'],
  ['11502-2', 'Laboratory report'],
  ['18748-4', 'Diagnostic imaging study'],
  ['11526-1', 'Pathology study'],
  ['61358-8', 'Patient Surgical operation consent'],
  ['34848-2', 'Surgery Note'],
  ['34745-0', 'Nurse Discharge summary'],
  ['34746-8', 'Nurse Note'],
  ['59258-4', 'Emergency department Discharge summary'],
  ['34105-7', 'Hospital Discharge summary'],
  ['59284-0', 'Patient Consent'],
  ['64300-7', 'Organ donation consent'],
  ['64293-4', 'Procedure consent'],
  ['64292-6', 'Release of information consent'],
  ['34099-2', 'Cardiology Consult note'],
  ['34896-1', 'Cardiology Interventional procedure note'],
  ['52040-3', 'Dental X-rays and other images (not DICOM)'],
  ['34756-7', 'Dentistry Consult note'],
  ['29761-4', 'Dentist Discharge summary'],
  ['68572-7', 'Ophthalmology Discharge summary'],
  ['34808-6', 'Ophthalmology Note'],
  ['34806-0', 'Oncology Note'],
  ['28578-3', 'Occupational therapy Note'],
  ['34802-9', 'Occupational medicine Note'],
  ['34778-1', 'Obstetrics and Gynecology Note'],
  ['34801-1', 'Nutrition and dietetics Note'],
  ['102089-0', 'FHIR resource patient medical record'],
];
const codesParentescoAntecedenteCodigos: Codes = [
  ['01', 'Padres'],
  ['02', 'Hermanos'],
  ['03', 'Tíos'],
  ['04', 'Abuelos'],
];
/** `Composition` as `CompositionAmbulatoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionAmbulatoryRDA. */
export const CompositionAmbulatoryRDA: Profile<Composition> = defineProfile({
  name: 'CompositionAmbulatoryRDA',
  resourceType: 'Composition',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionAmbulatoryRDA',
  renames,
  parts: {
    text: { max: 0 },
    status: { min: 1, modifies: true },
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://loinc.org' },
            code: { min: 1, only: '51845-6' },
            display: { only: 'Outpatient Consult note' },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'], parts: { reference: { min: 1 } } },
    encounter: { min: 1, targets: ['EncounterAmbulatoryRDA'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] },
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: {
      list: true,
      max: 1,
      parts: {
        mode: { min: 1, only: 'legal' },
        party: { targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] },
      },
    },
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: {
      list: true,
      max: 1,
      parts: {
        code: { min: 1, only: 'appends' },
        'target[x]': { min: 1, types: ['Reference'] },
        targetReference: { targets: ['CompositionPatientStatementRDA'] },
      },
    },
    section: {
      list: true,
      min: 9,
      max: 10,
      closed: true,
      parts: {
        author: {
          list: true,
          targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'],
        },
      },
      slices: {
        sectionPayers: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: {
              min: 1,
              only: 'Entidad(es) responsable(s) por el plan de beneficios en salud (consulta)',
            },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '48768-6', display: 'Payment sources Document' },
                ],
              },
            },
            entry: {
              list: true,
              slices: {
                EAPBPayer: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] },
                privatePayer: { max: 1, targets: ['PatientRDA'] },
              },
            },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionHistoryOfOccupation: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { only: 'Otros datos demográficos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '74208-0',
                    display: 'Demographic information + History of occupation Document',
                  },
                ],
              },
            },
            entry: { list: true, max: 1, targets: ['PatientOccupationAtEncounterRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAttendanceAllowance: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: {
              min: 1,
              only: 'Datos incapacidad (SIPE – Sistema de Incapacidades y Prestaciones Economicas)',
            },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '105583-9', display: 'Worker Sick leave form' }],
              },
            },
            entry: { list: true, max: 1, targets: ['AttendanceAllowanceRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de medicamentos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '10160-0',
                    display: 'History of Medication use Narrative',
                  },
                ],
              },
            },
            entry: { list: true, slices: { medicationRequest: { targets: ['MedicationRequestRDA'] } } },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de alergias, intolerancias y reacciones adversas' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '48765-2',
                    display: 'Allergies and adverse reactions Document',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['AllergyIntoleranceRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionProblems: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de diagnósticos de problemas de salud' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '11450-4', display: 'Problem list - Reported' }],
              },
            },
            entry: { list: true, min: 1, targets: ['ConditionRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionRiskFactors: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Factores de riesgo' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '75492-9',
                    display: 'Risk assessment and screening note',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['RiskFactorRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionServiceRequests: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Órdenes, prescripciones o solicitudes de servicio' },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '61146-1', display: 'Orders for services Document' },
                ],
              },
            },
            entry: {
              list: true,
              slices: {
                serviceRequest: { targets: ['ServiceRequestRDA'] },
                OtherTechnologyServiceRequest: { targets: ['OtherTechnologyServiceRequestRDA'] },
              },
            },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionClarificationNotes: {
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Notas aclaratorias' },
            code: {
              min: 1,
              only: { coding: [{ system: 'http://loinc.org', code: '34109-9', display: 'Note' }] },
            },
            entry: { list: true, min: 1, targets: ['ObservationClarificationNoteRDA'] },
          },
        },
        sectionAddendumDocuments: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Documentos de soporte' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '55107-7', display: 'Addendum Document' }],
              },
            },
            entry: { list: true, min: 1, max: 1, targets: ['DocumentReferenceEPIRDA'] },
            emptyReason: { max: 0 },
          },
        },
      },
    },
  },
});
/** `Patient` as `PatientRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientRDA. */
export const PatientRDA: Profile<Patient> = defineProfile({
  name: 'PatientRDA',
  resourceType: 'Patient',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientRDA',
  renames,
  parts: {
    extension: {
      list: true,
      min: 3,
      slices: {
        ExtensionPatientNationality: { from: ExtensionPatientNationality, min: 1 },
        ExtensionBirthPlace: { from: ExtensionBirthPlace, max: 1 },
        ExtensionPatientEthnicity: { from: ExtensionPatientEthnicity, min: 1, max: 1 },
        ExtensionPatientEthnicCommunity: { from: ExtensionPatientEthnicCommunity, max: 1 },
        ExtensionPatientDisability: { from: ExtensionPatientDisability, min: 1 },
        ExtensionPatientGenderIdentity: { from: ExtensionPatientGenderIdentity, max: 1 },
      },
    },
    identifier: {
      list: true,
      min: 1,
      closed: true,
      slices: {
        NationalPersonIdentifier: {
          max: 1,
          parts: {
            id: { min: 1, only: 'NationalPersonIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  closed: true,
                  slices: {
                    InternationalCode: {
                      min: 1,
                      max: 1,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'PN' },
                        display: { min: 1, only: 'Person number' },
                      },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianPersonIdentifierCodes,
                      parts: {
                        system: {
                          min: 1,
                          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianPersonIdentifier',
                        },
                        code: { min: 1 },
                        display: { min: 1 },
                      },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/RNEC' },
            value: { min: 1 },
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    name: {
      list: true,
      min: 1,
      max: 1,
      closed: true,
      slices: {
        OfficialPatientName: {
          min: 1,
          max: 1,
          parts: {
            use: { min: 1, only: 'official' },
            family: { min: 1 },
            _family: {
              parts: {
                extension: {
                  list: true,
                  slices: {
                    FathersFamilyName: { from: ExtensionFathersFamilyName, max: 1 },
                    MothersFamilyName: { from: ExtensionMothersFamilyName, max: 1 },
                  },
                },
              },
            },
            given: { list: true, min: 1, max: 2 },
          },
        },
        PatientIdentifyingName: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            use: { min: 1, only: 'usual' },
            text: { min: 1 },
            family: { max: 0 },
            given: { list: true, max: 0 },
            prefix: { list: true, max: 0 },
            suffix: { list: true, max: 0 },
            period: { max: 0 },
          },
        },
      },
    },
    telecom: { list: true, max: 0 },
    _gender: {
      parts: {
        extension: {
          list: true,
          min: 1,
          slices: { ExtensionBiologicalGender: { from: ExtensionBiologicalGender, min: 1, max: 1 } },
        },
      },
    },
    birthDate: { min: 1 },
    _birthDate: {
      parts: {
        extension: { list: true, slices: { ExtensionBirthTime: { from: ExtensionBirthTime, max: 1 } } },
      },
    },
    address: {
      list: true,
      min: 1,
      closed: true,
      slices: {
        HomeAddress: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'HomeAddress-0' },
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionResidenceZone: { from: ExtensionResidenceZone, min: 1, max: 1 } },
            },
            use: { min: 1, only: 'home' },
            type: { min: 1, only: 'physical' },
            text: { max: 0 },
            line: { list: true, max: 0 },
            city: { min: 1 },
            _city: {
              parts: {
                extension: {
                  list: true,
                  slices: { ExtensionDivipolaMunicipality: { from: ExtensionDivipolaMunicipality, max: 1 } },
                },
              },
            },
            district: { max: 0 },
            state: { max: 0 },
            postalCode: { max: 0 },
            country: { min: 1 },
            _country: {
              parts: {
                extension: {
                  list: true,
                  min: 1,
                  slices: { ExtensionCountryCode: { from: ExtensionCountryCode, min: 1, max: 1 } },
                },
              },
            },
          },
        },
      },
    },
    maritalStatus: { max: 0 },
    'multipleBirth[x]': { max: 0 },
    multipleBirthBoolean: { max: 0 },
    multipleBirthInteger: { max: 0 },
    photo: { list: true, max: 0 },
    contact: { list: true, max: 0 },
    communication: { list: true, max: 0, parts: { language: { min: 1 } } },
    generalPractitioner: { list: true, max: 0 },
    managingOrganization: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] },
    link: {
      list: true,
      modifies: true,
      parts: { other: { min: 1, targets: ['PatientRDA'] }, type: { min: 1 } },
    },
  },
});
/** `Organization` as `CareDeliveryOrganizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryOrganizationRDA. */
export const CareDeliveryOrganizationRDA: Profile<Organization> = defineProfile({
  name: 'CareDeliveryOrganizationRDA',
  resourceType: 'Organization',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryOrganizationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 2,
      max: 2,
      slices: {
        TaxIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'TaxIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: {
                      min: 1,
                      max: 1,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'TAX' },
                        display: { min: 1, only: 'Tax ID number' },
                      },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: {
                        system: {
                          min: 1,
                          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers',
                        },
                        code: { min: 1, only: 'NIT' },
                        display: { min: 1, only: 'Número de Identificación Tributaria' },
                      },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/DIAN' },
            value: { min: 1 },
            period: { parts: { start: { min: 1 } } },
            assigner: { parts: { display: { only: 'DIAN' } } },
          },
        },
        HealthcareProviderIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'HealthcareProviderIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: {
                      min: 1,
                      max: 1,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'PRN' },
                        display: { min: 1, only: 'Provider number' },
                      },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: {
                        system: {
                          min: 1,
                          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers',
                        },
                        code: { min: 1, only: 'CodigoPrestador' },
                        display: {
                          min: 1,
                          only: 'Código de habilitación de prestador de servicios de salud',
                        },
                      },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/REPS' },
            value: { min: 1 },
            period: { parts: { start: { min: 1 } } },
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    type: {
      list: true,
      min: 1,
      max: 4,
      slices: {
        ProviderClass: {
          min: 1,
          max: 1,
          codes: codesColombianProviderClassCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianProviderClass',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        LegalNatureType: {
          max: 1,
          codes: codesColombianLegalNatureTypeCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLegalNatureType',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        HealthcareLevel: {
          max: 1,
          codes: codesColombianHealthcareLevelCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthcareLevel',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        TerritorialJurisdiction: { max: 1 },
      },
    },
    name: { min: 1 },
    telecom: {
      list: true,
      slices: {
        TelecomPhone: {
          parts: {
            id: { min: 1, only: 'TelecomPhone-0' },
            system: { min: 1, only: 'phone' },
            value: { min: 1 },
          },
        },
        TelecomMobile: {
          parts: {
            id: { min: 1, only: 'TelecomMobile-0' },
            system: { min: 1, only: 'phone' },
            value: { min: 1 },
            use: { min: 1, only: 'mobile' },
          },
        },
        TelecomEmail: {
          parts: {
            id: { min: 1, only: 'TelecomEmail-0' },
            system: { min: 1, only: 'email' },
            value: { min: 1 },
          },
        },
        TelecomURL: {
          parts: { id: { min: 1, only: 'TelecomURL-0' }, system: { min: 1, only: 'url' }, value: { min: 1 } },
        },
      },
    },
    address: {
      list: true,
      min: 1,
      parts: {
        use: { min: 1, only: 'work' },
        type: { min: 1, only: 'physical' },
        text: { min: 1 },
        city: { min: 1 },
        _city: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaMunicipality: { from: ExtensionDivipolaMunicipality, max: 1 } },
            },
          },
        },
        state: { min: 1 },
        _state: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaDepartment: { from: ExtensionDivipolaDepartment, max: 1 } },
            },
          },
        },
        country: { min: 1, only: 'CO' },
      },
    },
  },
});
/** `Practitioner` as `PractitionerRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/PractitionerRDA. */
export const PractitionerRDA: Profile<Practitioner> = defineProfile({
  name: 'PractitionerRDA',
  resourceType: 'Practitioner',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/PractitionerRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 1,
      slices: {
        NationalPersonIdentifier: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'NationalPersonIdentifier-0' },
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: {
                      min: 1,
                      max: 1,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'PN' },
                        display: { min: 1, only: 'Person number' },
                      },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianPersonIdentifierCodes,
                      parts: {
                        system: {
                          min: 1,
                          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianPersonIdentifier',
                        },
                        code: { min: 1 },
                        display: { min: 1 },
                      },
                    },
                  },
                },
              },
            },
            system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/RNEC' },
            value: { min: 1 },
            period: { max: 0 },
            assigner: { max: 0 },
          },
        },
      },
    },
    active: { min: 1 },
    name: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        use: { min: 1, only: 'official' },
        family: { min: 1 },
        _family: {
          parts: {
            extension: {
              list: true,
              min: 1,
              slices: {
                FathersFamilyName: { from: ExtensionFathersFamilyName, min: 1, max: 1 },
                MothersFamilyName: { from: ExtensionMothersFamilyName, max: 1 },
              },
            },
          },
        },
        given: { list: true, min: 1 },
        prefix: { list: true, max: 0 },
        suffix: { list: true, max: 0 },
      },
    },
    telecom: { list: true, max: 0 },
    address: {
      list: true,
      max: 1,
      parts: {
        use: { min: 1, only: 'work' },
        type: { min: 1, only: 'physical' },
        city: { min: 1 },
        _city: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaMunicipality: { from: ExtensionDivipolaMunicipality, max: 1 } },
            },
          },
        },
        state: { min: 1 },
        _state: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaDepartment: { from: ExtensionDivipolaDepartment, max: 1 } },
            },
          },
        },
        country: { min: 1, only: 'CO' },
      },
    },
    qualification: {
      list: true,
      min: 1,
      parts: { code: { min: 1 } },
      slices: {
        Rethus: {
          parts: {
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RETHUSqualification',
                    },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
            identifier: {
              list: true,
              min: 1,
              parts: {
                use: { min: 1, only: 'official' },
                type: {
                  min: 1,
                  parts: {
                    coding: {
                      list: true,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'LN' },
                        display: { min: 1, only: 'License number' },
                      },
                    },
                  },
                },
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/RETHUS' },
                value: { min: 1 },
                assigner: { parts: { type: { only: 'Organization' } } },
              },
            },
          },
        },
        Sso: {
          max: 1,
          parts: {
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RETHUSqualification',
                    },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
            identifier: {
              list: true,
              min: 1,
              parts: {
                use: { min: 1, only: 'official' },
                type: {
                  min: 1,
                  parts: {
                    coding: {
                      list: true,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'TRL' },
                        display: { min: 1, only: 'Training License Number' },
                      },
                    },
                  },
                },
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/SSO' },
                value: { min: 1 },
                assigner: { parts: { type: { only: 'Organization' } } },
              },
            },
          },
        },
      },
    },
  },
});
/** `Organization` as `HealthBenefitPlanAdminOrganizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/HealthBenefitPlanAdminOrganizationRDA. */
export const HealthBenefitPlanAdminOrganizationRDA: Profile<Organization> = defineProfile({
  name: 'HealthBenefitPlanAdminOrganizationRDA',
  resourceType: 'Organization',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/HealthBenefitPlanAdminOrganizationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 1,
      max: 1,
      slices: {
        EAPBIdentifier: {
          min: 1,
          max: 1,
          parts: {
            use: { min: 1, only: 'official' },
            type: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 2,
                  max: 2,
                  slices: {
                    InternationalCode: {
                      min: 1,
                      max: 1,
                      parts: {
                        system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v2-0203' },
                        code: { min: 1, only: 'NIIP' },
                        display: { min: 1, only: 'National Insurance Payor Identifier' },
                      },
                    },
                    ColombianCode: {
                      min: 1,
                      max: 1,
                      codes: codesColombianOrganizationIdentifierCodes,
                      parts: {
                        system: {
                          min: 1,
                          only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianOrganizationIdentifiers',
                        },
                        code: { min: 1, only: 'EAPB' },
                        display: { min: 1, only: 'Entidad Administradora de Planes de Beneficios' },
                      },
                    },
                  },
                },
              },
            },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/EAPB' },
            value: { min: 1 },
          },
        },
      },
    },
    active: { min: 1, modifies: true },
    name: { min: 1 },
  },
});
/** `Condition` as `ConditionRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionRDA. */
export const ConditionRDA: Profile<Condition> = defineProfile({
  name: 'ConditionRDA',
  resourceType: 'Condition',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionRDA',
  renames,
  parts: {
    clinicalStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/condition-clinical' },
            code: { min: 1, only: 'active' },
            display: { min: 1, only: 'Active' },
          },
        },
      },
    },
    verificationStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://terminology.hl7.org/CodeSystem/condition-ver-status' },
            code: { min: 1, only: 'confirmed' },
            display: { min: 1, only: 'Confirmed' },
          },
        },
      },
    },
    severity: { max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            ICD10: {
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
            ICD11: {
              max: 1,
              parts: {
                system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-11' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
            EHuerfana: {
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresOrphanDiseases' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    bodySite: { list: true, max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    'onset[x]': { max: 0 },
    'abatement[x]': { max: 0 },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
    note: { list: true, max: 0 },
  },
});
/** `AllergyIntolerance` as `AllergyIntoleranceRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceRDA. */
export const AllergyIntoleranceRDA: Profile<AllergyIntolerance> = defineProfile({
  name: 'AllergyIntoleranceRDA',
  resourceType: 'AllergyIntolerance',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    clinicalStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical' },
            code: { min: 1 },
          },
        },
      },
    },
    verificationStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-verification' },
            code: { min: 1, only: 'confirmed' },
            display: { min: 1, only: 'Confirmed' },
          },
        },
      },
    },
    type: { max: 0 },
    category: { list: true, max: 0 },
    criticality: { max: 0 },
    code: {
      min: 1,
      codes: codesTipoAlergiaCodigos,
      parts: {
        coding: {
          list: true,
          max: 1,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
        text: { min: 1 },
      },
    },
    patient: { min: 1, targets: ['PatientRDA'] },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
    lastOccurrence: { max: 0 },
    note: { list: true, max: 0 },
    reaction: { list: true, max: 0, parts: { manifestation: { list: true, min: 1 } } },
  },
});
/** `MedicationRequest` as `MedicationRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationRequestRDA. */
export const MedicationRequestRDA: Profile<MedicationRequest> = defineProfile({
  name: 'MedicationRequestRDA',
  resourceType: 'MedicationRequest',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationRequestRDA',
  renames,
  parts: {
    contained: { list: true, max: 0 },
    identifier: {
      list: true,
      max: 2,
      slices: {
        PrescriptionNumber: {
          max: 1,
          parts: { id: { min: 1, only: 'PrescriptionNumber' }, system: { min: 1 }, value: { min: 1 } },
        },
        MipresID: {
          max: 1,
          parts: {
            id: { min: 1, only: 'MipresID' },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/MIPRES' },
            value: { min: 1 },
          },
        },
      },
    },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            R866: {
              max: 1,
              codes: codesColombianHealthTechnologyMedicationCodes,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    'reported[x]': { min: 1, types: ['Boolean'] },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            DCI: {
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresINN' },
                code: { min: 1 },
              },
            },
            IUMPrimerNivel: {
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/IUMPrimerNivel' },
                code: { min: 1 },
              },
            },
          },
        },
      },
    },
    subject: {
      min: 1,
      targets: ['PatientRDA'],
      parts: {
        extension: {
          list: true,
          slices: {
            ExtensionPatientAddress: { from: ExtensionAddress, max: 1 },
            ExtensionPatientPhone: { from: ExtensionTelecomPhone, max: 1 },
          },
        },
      },
    },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    supportingInformation: { list: true, max: 0 },
    authoredOn: { min: 1 },
    requester: {
      targets: ['PractitionerRDA'],
      parts: {
        extension: {
          list: true,
          slices: {
            ExtensionPrescriberAddress: { from: ExtensionAddress, max: 1 },
            ExtensionPrescriberPhone: { from: ExtensionTelecomPhone, max: 1 },
          },
        },
      },
    },
    performer: { max: 0 },
    performerType: { max: 0 },
    recorder: { max: 0 },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSFinalidadConsultaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: {
              min: 1,
              only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2',
            },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    reasonReference: { list: true, targets: ['ConditionRDA'] },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    groupIdentifier: { parts: { system: { min: 1 }, value: { min: 1 } } },
    courseOfTherapyType: { max: 0 },
    insurance: { list: true, max: 0 },
    dosageInstruction: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        sequence: { max: 0 },
        additionalInstruction: {
          list: true,
          max: 1,
          parts: {
            coding: {
              list: true,
              codes: codesMipresSpecialInstructionCodes,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresSpecialInstruction',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        timing: {
          min: 1,
          parts: {
            event: { list: true, max: 0 },
            repeat: {
              min: 1,
              parts: {
                duration: { min: 1 },
                durationMax: { max: 0 },
                durationUnit: { min: 1 },
                frequencyMax: { max: 0 },
              },
            },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  codes: codesMedicationTimeCodes,
                  parts: {
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime' },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
          },
        },
        route: {
          min: 1,
          parts: {
            coding: {
              list: true,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/VAD' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        doseAndRate: {
          list: true,
          min: 1,
          closed: true,
          slices: {
            UMM: {
              max: 1,
              parts: {
                'dose[x]': { min: 1, types: ['Quantity'] },
                doseQuantity: {
                  parts: {
                    value: { min: 1 },
                    comparator: { max: 0 },
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/UMM' },
                    code: { min: 1 },
                  },
                },
                'rate[x]': { min: 1, types: ['Quantity'] },
                rateQuantity: {
                  parts: {
                    value: { min: 1 },
                    comparator: { max: 0 },
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime' },
                    code: { min: 1, codes: codesMedicationTimeCodes },
                  },
                },
              },
            },
            MipresDoseForm: {
              max: 1,
              parts: {
                'dose[x]': { min: 1, types: ['Quantity'] },
                doseQuantity: {
                  parts: {
                    value: { min: 1 },
                    comparator: { max: 0 },
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresDoseForm' },
                    code: { min: 1, codes: codesMipresDoseFormCodes },
                  },
                },
              },
            },
          },
        },
      },
    },
    dispenseRequest: {
      parts: {
        extension: {
          list: true,
          max: 1,
          slices: {
            ExtensionMedicationDispenseQuantity: { from: ExtensionMedicationDispenseQuantity, max: 1 },
          },
        },
      },
    },
    substitution: { parts: { 'allowed[x]': { min: 1 } } },
  },
});
/** `Observation` as `AttendanceAllowanceRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AttendanceAllowanceRDA. */
export const AttendanceAllowanceRDA: Profile<Observation> = defineProfile({
  name: 'AttendanceAllowanceRDA',
  resourceType: 'Observation',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AttendanceAllowanceRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: {
            system: { min: 1, only: 'http://snomed.info/sct' },
            code: { min: 1, only: '160983005' },
            display: { min: 1, only: 'permiso de concurrencia' },
          },
        },
        text: {
          min: 1,
          only: 'Datos incapacidad (SIPE – Sistema de Incapacidades y Prestaciones Economicas)',
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'effective[x]': { max: 0 },
    issued: { max: 0 },
    performer: { list: true, max: 0 },
    'value[x]': { max: 0 },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: {
      list: true,
      min: 2,
      max: 8,
      closed: true,
      parts: {
        extension: { list: true, max: 0 },
        modifierExtension: { list: true, max: 0 },
        code: { min: 1 },
        dataAbsentReason: { max: 0 },
        interpretation: { list: true, max: 0 },
        referenceRange: { list: true, max: 0 },
      },
      slices: {
        LicenseScope: {
          min: 1,
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '255590007' },
                    display: { min: 1, only: 'alcance' },
                  },
                },
                text: { min: 1, only: 'Incapacidad - Alcance de la incapacidad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'LicenseScope' },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianLicenseScopeCodes,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianLicenseScope',
                    },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
          },
        },
        LicenseTime: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '410670007' },
                    display: { min: 1, only: 'tiempo' },
                  },
                },
                text: { min: 1, only: 'Días de incapacidad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'LicenseTime' },
            'value[x]': { min: 1, types: ['Quantity'] },
            valueQuantity: {
              min: 1,
              parts: {
                value: { min: 1 },
                unit: { min: 1, only: 'días' },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'd' },
              },
            },
          },
        },
        LicensePeriod: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '259037005' },
                    display: { min: 1, only: 'por período' },
                  },
                },
                text: { min: 1, only: 'Período de incapacidad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'LicensePeriod' },
            'value[x]': { min: 1, types: ['Period'] },
            valuePeriod: { min: 1, parts: { start: { min: 1 }, end: { min: 1 } } },
          },
        },
        Prospective: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '255234002' },
                    display: { min: 1, only: 'después' },
                  },
                },
                text: { min: 1, only: 'Incapacidad - Prospectiva' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'Prospective' },
            'value[x]': { min: 1, types: ['Boolean'] },
            valueBoolean: { min: 1 },
          },
        },
        Retroactive: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '288556008' },
                    display: { min: 1, only: 'antes' },
                  },
                },
                text: { min: 1, only: 'Incapacidad - Retroactiva' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'Retroactive' },
            'value[x]': { min: 1, types: ['Boolean'] },
            valueBoolean: { min: 1 },
          },
        },
        RetroactiveReason: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '410666004' },
                    display: { min: 1, only: 'motivo de' },
                  },
                },
                text: { min: 1, only: 'Incapacidad - Motivo de la retroactividad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'RetroactiveReason' },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianRetroactiveReasonCodes,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianRetroactiveReason',
                    },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
          },
        },
        MemoryDisorder: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '106136008' },
                    display: { min: 1, only: 'hallazgo en el área de la memoria' },
                  },
                },
                text: {
                  min: 1,
                  only: 'Incapacidad - Motivo de la retroactividad - hallazgo en el área de la memoria',
                },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'MemoryDisorder' },
            'value[x]': { min: 1, types: ['CodeableConcept'] },
            valueCodeableConcept: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianMemoryDisorderCodes,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianMemoryDisorder',
                    },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
          },
        },
        MaternityLicenseTime: {
          max: 1,
          parts: {
            extension: { list: true, max: 0 },
            modifierExtension: { list: true, max: 0 },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://snomed.info/sct' },
                    code: { min: 1, only: '410670007' },
                    display: { min: 1, only: 'tiempo' },
                  },
                },
                text: { min: 1, only: 'Días de licencia de maternidad' },
              },
            },
            dataAbsentReason: { max: 0 },
            interpretation: { list: true, max: 0 },
            referenceRange: { list: true, max: 0 },
            id: { min: 1, only: 'MaternityLicenseTime' },
            'value[x]': { min: 1, types: ['Quantity'] },
            valueQuantity: {
              min: 1,
              parts: {
                value: { min: 1 },
                unit: { min: 1, only: 'días' },
                system: { min: 1, only: 'http://unitsofmeasure.org' },
                code: { min: 1, only: 'd' },
              },
            },
          },
        },
      },
    },
  },
});
/** `Observation` as `PatientOccupationAtEncounterRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientOccupationAtEncounterRDA. */
export const PatientOccupationAtEncounterRDA: Profile<Observation> = defineProfile({
  name: 'PatientOccupationAtEncounterRDA',
  resourceType: 'Observation',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/PatientOccupationAtEncounterRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: {
            system: { min: 1, only: 'http://snomed.info/sct' },
            code: { min: 1, only: '184104002' },
            display: { min: 1, only: 'ocupación del paciente' },
          },
        },
        text: { min: 1, only: 'Ocupación del paciente en el momento de la atención' },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'effective[x]': { max: 0 },
    issued: { max: 0 },
    performer: { list: true, max: 0 },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CIUO88AC' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
        text: { max: 0 },
      },
    },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `RiskAssessment` as `RiskFactorRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/RiskFactorRDA. */
export const RiskFactorRDA: Profile<RiskAssessment> = defineProfile({
  name: 'RiskFactorRDA',
  resourceType: 'RiskAssessment',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/RiskFactorRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    basedOn: { max: 0 },
    parent: { max: 0 },
    status: { min: 1, only: 'registered' },
    method: { max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          codes: codesFactorRiesgoCodigos,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/FactorRiesgo' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
        text: { min: 1 },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: {
      min: 1,
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'occurrence[x]': { max: 0 },
    condition: { max: 0 },
    performer: { max: 0 },
    reasonCode: { list: true, max: 0 },
    reasonReference: { list: true, max: 0 },
    basis: { list: true, max: 0 },
    prediction: { list: true, max: 0 },
    mitigation: { max: 0 },
    note: { list: true, max: 0 },
  },
});
/** `ServiceRequest` as `ServiceRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA. */
export const ServiceRequestRDA: Profile<ServiceRequest> = defineProfile({
  name: 'ServiceRequestRDA',
  resourceType: 'ServiceRequest',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ServiceRequestRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    replaces: { list: true, max: 0 },
    requisition: { max: 0 },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            R866: {
              max: 1,
              codes: codesColombianHealthTechnologyCodes,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
                },
                code: { min: 1, only: '01' },
                display: { min: 1, only: 'Procedimiento en salud' },
              },
            },
          },
        },
      },
    },
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    orderDetail: { list: true, max: 0 },
    'quantity[x]': { max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'occurrence[x]': { max: 0 },
    'asNeeded[x]': { max: 0 },
    authoredOn: { min: 1 },
    requester: { targets: ['PractitionerRDA'] },
    performerType: { max: 0 },
    performer: { list: true, max: 0 },
    locationCode: { list: true, max: 0 },
    locationReference: { list: true, max: 0 },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSFinalidadConsultaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: {
              min: 1,
              only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2',
            },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    reasonReference: { list: true, max: 0 },
    insurance: { list: true, max: 0 },
    supportingInfo: { list: true, max: 0 },
    specimen: { list: true, max: 0 },
    bodySite: { list: true, max: 0 },
    note: { list: true, max: 0 },
    patientInstruction: { max: 0 },
    relevantHistory: { list: true, max: 0 },
  },
});
/** `ServiceRequest` as `OtherTechnologyServiceRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/OtherTechnologyServiceRequestRDA. */
export const OtherTechnologyServiceRequestRDA: Profile<ServiceRequest> = defineProfile({
  name: 'OtherTechnologyServiceRequestRDA',
  resourceType: 'ServiceRequest',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/OtherTechnologyServiceRequestRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    replaces: { list: true, max: 0 },
    requisition: { max: 0 },
    status: { min: 1, only: 'active', modifies: true },
    intent: { min: 1, only: 'order', modifies: true },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            R866: {
              max: 1,
              codes: codesColombianOtherHealthTechnologyCategoryCodes,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          max: 1,
          parts: { system: { only: 'http://snomed.info/sct' }, code: { min: 1 } },
        },
        text: { min: 1 },
      },
    },
    orderDetail: { list: true, max: 0 },
    'quantity[x]': { max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'occurrence[x]': { max: 0 },
    'asNeeded[x]': { max: 0 },
    authoredOn: { min: 1 },
    requester: { targets: ['PractitionerRDA'] },
    performerType: { max: 0 },
    performer: { list: true, max: 0 },
    locationCode: { list: true, max: 0 },
    locationReference: { list: true, max: 0 },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSFinalidadConsultaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: {
              min: 1,
              only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2',
            },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    reasonReference: { list: true, max: 0 },
    insurance: { list: true, max: 0 },
    supportingInfo: { list: true, max: 0 },
    specimen: { list: true, max: 0 },
    bodySite: { list: true, max: 0 },
    note: { list: true, max: 0 },
    patientInstruction: { max: 0 },
    relevantHistory: { list: true, max: 0 },
  },
});
/** `DocumentReference` as `DocumentReferenceEPIRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/DocumentReferenceEPIRDA. */
export const DocumentReferenceEPIRDA: Profile<DocumentReference> = defineProfile({
  name: 'DocumentReferenceEPIRDA',
  resourceType: 'DocumentReference',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/DocumentReferenceEPIRDA',
  renames,
  parts: {
    extension: {
      list: true,
      slices: { ExtensionContentSignatureRDA: { from: ExtensionContentSignatureRDA, max: 1 } },
    },
    masterIdentifier: {
      parts: {
        use: { max: 0 },
        type: { max: 0 },
        system: { only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/EPI' },
        value: { min: 1 },
        period: { max: 0 },
        assigner: { max: 0 },
      },
    },
    identifier: { list: true, max: 0 },
    status: { min: 1, only: 'current', modifies: true },
    docStatus: { max: 0 },
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 2,
          closed: true,
          slices: {
            LOINC: {
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'http://loinc.org' },
                code: { min: 1, only: '18842-5' },
                display: { min: 1, only: 'Discharge summary' },
              },
            },
            R2284: {
              min: 1,
              max: 1,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDocumentTypes',
                },
                code: { min: 1, only: 'EPI' },
                display: { min: 1, only: 'Epicrisis' },
              },
            },
          },
        },
      },
    },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://loinc.org' },
            code: { min: 1, only: '55108-5' },
            display: { only: 'Clinical presentation Document' },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    date: { min: 1 },
    author: { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] },
    custodian: { min: 1, parts: { reference: { only: 'Organization/MinSalud' } } },
    relatesTo: { list: true, max: 0, parts: { code: { min: 1 }, target: { min: 1 } } },
    description: { min: 1, only: 'Epicrisis del encuentro de atención en salud - RDA' },
    securityLabel: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v3-Confidentiality' },
            code: { min: 1, only: 'R' },
            display: { min: 1, only: 'restricted' },
          },
        },
      },
    },
    content: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        attachment: { min: 1, parts: { contentType: { max: 0 } } },
        format: {
          parts: {
            system: { min: 1, only: 'urn:ietf:bcp:13' },
            code: { min: 1, only: 'application/pdf' },
            display: { only: 'PDF' },
          },
        },
      },
    },
    context: {
      parts: {
        encounter: {
          list: true,
          min: 1,
          max: 1,
          targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
        },
        event: { list: true, max: 0 },
        period: { max: 0 },
        facilityType: { max: 0 },
        practiceSetting: { max: 0 },
        sourcePatientInfo: { max: 0 },
        related: { list: true, max: 0 },
      },
    },
  },
});
/** `Encounter` as `EncounterAmbulatoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterAmbulatoryRDA. */
export const EncounterAmbulatoryRDA: Profile<Encounter> = defineProfile({
  name: 'EncounterAmbulatoryRDA',
  resourceType: 'Encounter',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterAmbulatoryRDA',
  renames,
  parts: {
    extension: {
      list: true,
      slices: { ExtensionDischargeDisposition: { from: ExtensionDischargeDisposition, max: 1 } },
    },
    identifier: {
      list: true,
      max: 1,
      closed: true,
      slices: {
        EncounterIdentifier: {
          max: 1,
          parts: {
            id: { min: 1, only: 'EncounterIdentifier' },
            use: { min: 1, only: 'usual' },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/Encounters' },
            value: { min: 1 },
          },
        },
      },
    },
    status: { min: 1, only: 'finished', modifies: true },
    statusHistory: { list: true, parts: { status: { min: 1 }, period: { min: 1 } } },
    class: {
      min: 1,
      parts: {
        system: { only: 'http://terminology.hl7.org/CodeSystem/v3-ActCode' },
        code: { min: 1, only: 'AMB' },
        display: { min: 1, only: 'ambulatory' },
      },
    },
    classHistory: { list: true, parts: { class: { min: 1 }, period: { min: 1 } } },
    type: {
      list: true,
      min: 3,
      max: 5,
      closed: true,
      slices: {
        encounterModality: {
          min: 1,
          max: 1,
          codes: codesColombianTechModalityCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        encounterServiceGroup: {
          min: 1,
          max: 1,
          codes: codesGrupoServiciosCodigos,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios' },
                code: { min: 1, only: '01' },
                display: { min: 1, only: 'Consulta externa' },
              },
            },
          },
        },
        encounterService: {
          max: 1,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/REPShealthcareServices',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        encounterEnvironment: {
          min: 1,
          max: 1,
          codes: codesEntornoAtencionCodigos,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        encounterAmbitosAtencionMipres: {
          max: 1,
          codes: codesMipresAmbitosAtencionAmbulatorio,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresAmbitosAtencion' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    serviceType: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: {
      list: true,
      min: 1,
      max: 1,
      closed: true,
      slices: {
        AttenderPhysician: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'AttenderPhysician' },
            type: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType' },
                    code: { min: 1, only: 'ATND' },
                    display: { min: 1, only: 'attender' },
                  },
                },
              },
            },
            period: { max: 0 },
            individual: { min: 1, targets: ['PractitionerRDA'] },
          },
        },
      },
    },
    period: { min: 1, parts: { start: { min: 1 }, end: { min: 1 } } },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSCausaExternaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    diagnosis: {
      list: true,
      min: 1,
      max: 4,
      closed: true,
      parts: { condition: { min: 1 } },
      slices: {
        MainDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'MainDiagnosis' },
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionDiagnosisType: { from: ExtensionDiagnosisType, min: 1, max: 1 } },
            },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '8319008' },
                    display: { min: 1, only: 'diagnóstico primario' },
                  },
                },
              },
            },
            rank: { min: 1, only: 1 },
          },
        },
        'Comorbidity-1': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'Comorbidity-1' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 2 },
          },
        },
        'Comorbidity-2': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'Comorbidity-2' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 3 },
          },
        },
        'Comorbidity-3': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'Comorbidity-3' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 4 },
          },
        },
      },
    },
    location: { list: true, parts: { location: { min: 1, targets: ['CareDeliveryLocationRDA'] } } },
    serviceProvider: { targets: ['CareDeliveryOrganizationRDA'] },
  },
});
/** `Observation` as `ObservationClarificationNoteRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationClarificationNoteRDA. */
export const ObservationClarificationNoteRDA: Profile<Observation> = defineProfile({
  name: 'ObservationClarificationNoteRDA',
  resourceType: 'Observation',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationClarificationNoteRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: {
            system: { min: 1, only: 'http://snomed.info/sct' },
            code: { min: 1, only: '445664008' },
            display: { min: 1, only: 'informe enmendado' },
          },
        },
        text: { min: 1, only: 'Nota aclaratoria' },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: {
      list: true,
      min: 1,
      closed: true,
      slices: {
        CompositionRDA: {
          min: 1,
          max: 1,
          targets: ['CompositionAmbulatoryRDA', 'CompositionEmergencyRDA', 'CompositionHospitalizationRDA'],
          parts: { id: { min: 1, only: 'CompositionRDA' } },
        },
        Resource: {
          targets: [
            'ConditionRDA',
            'AllergyIntoleranceRDA',
            'MedicationAdministrationRDA',
            'MedicationRequestRDA',
            'MedicationAdminRequestRDA',
            'ProcedureRDA',
            'OtherTechnologyProcedureRDA',
            'AttendanceAllowanceRDA',
            'PatientOccupationAtEncounterRDA',
            'RiskFactorRDA',
            'ProcedureResultRDA',
            'ServiceRequestRDA',
            'OtherTechnologyServiceRequestRDA',
            'ObservationTriageRDA',
          ],
          parts: { id: { min: 1, only: 'Resource-1' } },
        },
      },
    },
    encounter: {
      targets: ['EncounterEmergencyRDA', 'EncounterHospitalizationRDA', 'EncounterAmbulatoryRDA'],
    },
    'effective[x]': { min: 1, types: ['DateTime'] },
    issued: { max: 0 },
    performer: { list: true, min: 1, max: 1, targets: ['PractitionerRDA'] },
    'value[x]': { min: 1, types: ['String'] },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `Location` as `CareDeliveryLocationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryLocationRDA. */
export const CareDeliveryLocationRDA: Profile<Location> = defineProfile({
  name: 'CareDeliveryLocationRDA',
  resourceType: 'Location',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CareDeliveryLocationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      min: 1,
      max: 1,
      slices: {
        REPS: {
          max: 1,
          parts: {
            use: { only: 'official' },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/REPS' },
            value: { min: 1 },
          },
        },
        NoREPS: {
          max: 1,
          parts: {
            use: { only: 'official' },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/NoREPS' },
            value: { min: 1 },
          },
        },
      },
    },
    status: { min: 1, modifies: true },
    name: { min: 1 },
    alias: { list: true, max: 0 },
    description: { max: 0 },
    mode: { only: 'instance' },
    type: { list: true, max: 0 },
    telecom: { list: true, max: 0 },
    address: {
      parts: {
        use: { min: 1, only: 'work' },
        type: { min: 1, only: 'physical' },
        city: { min: 1 },
        _city: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaMunicipality: { from: ExtensionDivipolaMunicipality, max: 1 } },
            },
          },
        },
        state: { min: 1 },
        _state: {
          parts: {
            extension: {
              list: true,
              slices: { ExtensionDivipolaDepartment: { from: ExtensionDivipolaDepartment, max: 1 } },
            },
          },
        },
        country: { min: 1, only: 'CO' },
      },
    },
    position: { max: 0, parts: { longitude: { min: 1 }, latitude: { min: 1 } } },
    managingOrganization: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    partOf: { max: 0 },
    availabilityExceptions: { max: 0 },
  },
});
/** The document `BundleAmbulatoryRDA`, with the profile of each resource it takes. */
export const AmbulatoryRDA: DocumentGuide = defineDocument({
  name: 'AmbulatoryRDA',
  composition: CompositionAmbulatoryRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    HealthBenefitPlanAdminOrganizationRDA,
    ConditionRDA,
    AllergyIntoleranceRDA,
    MedicationRequestRDA,
    AttendanceAllowanceRDA,
    PatientOccupationAtEncounterRDA,
    RiskFactorRDA,
    ServiceRequestRDA,
    OtherTechnologyServiceRequestRDA,
    DocumentReferenceEPIRDA,
    EncounterAmbulatoryRDA,
    ObservationClarificationNoteRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'PractitionerRDA', 'DocumentReferenceEPIRDA'],
  closed: true,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
});
/** `Composition` as `CompositionEmergencyRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionEmergencyRDA. */
export const CompositionEmergencyRDA: Profile<Composition> = defineProfile({
  name: 'CompositionEmergencyRDA',
  resourceType: 'Composition',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionEmergencyRDA',
  renames,
  parts: {
    status: { min: 1, modifies: true },
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://loinc.org' },
            code: { min: 1, only: '59258-4' },
            display: { only: 'Emergency department Discharge summary' },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'], parts: { reference: { min: 1 } } },
    encounter: { min: 1, targets: ['EncounterEmergencyRDA'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] },
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: {
      list: true,
      max: 1,
      parts: {
        mode: { min: 1, only: 'legal' },
        party: { targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] },
      },
    },
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: {
      list: true,
      max: 1,
      parts: {
        code: { min: 1, only: 'appends' },
        'target[x]': { min: 1, types: ['Reference'] },
        targetReference: { targets: ['CompositionPatientStatementRDA'] },
      },
    },
    section: {
      list: true,
      min: 12,
      max: 13,
      closed: true,
      parts: {
        author: {
          list: true,
          targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'],
        },
      },
      slices: {
        sectionPayers: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: {
              min: 1,
              only: 'Entidad(es) responsable(s) por el plan de beneficios en salud (urgencias)',
            },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '48768-6', display: 'Payment sources Document' },
                ],
              },
            },
            entry: {
              list: true,
              min: 1,
              slices: {
                EAPBPayer: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] },
                privatePayer: { max: 1, targets: ['PatientRDA'] },
              },
            },
          },
        },
        sectionHistoryOfOccupation: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { only: 'Otros datos demográficos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '74208-0',
                    display: 'Demographic information + History of occupation Document',
                  },
                ],
              },
            },
            entry: { list: true, max: 1, targets: ['PatientOccupationAtEncounterRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAttendanceAllowance: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: {
              min: 1,
              only: 'Datos incapacidad (SIPE – Sistema de Incapacidades y Prestaciones Economicas)',
            },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '105583-9', display: 'Worker Sick leave form' }],
              },
            },
            entry: { list: true, max: 1, targets: ['AttendanceAllowanceRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de medicamentos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '10160-0',
                    display: 'History of Medication use Narrative',
                  },
                ],
              },
            },
            entry: {
              list: true,
              slices: {
                medicationAdminRequest: { targets: ['MedicationAdminRequestRDA'] },
                medicationAdministration: { targets: ['MedicationAdministrationRDA'] },
                medicationRequest: { targets: ['MedicationRequestRDA'] },
              },
            },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de alergias, intolerancias y reacciones adversas' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '48765-2',
                    display: 'Allergies and adverse reactions Document',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['AllergyIntoleranceRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionProblems: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de diagnósticos de problemas de salud' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '11450-4', display: 'Problem list - Reported' }],
              },
            },
            entry: { list: true, min: 1, targets: ['ConditionRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionTriage: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Clasificación de triaje' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '54094-8',
                    display: 'Emergency department Triage note',
                  },
                ],
              },
            },
            entry: { list: true, min: 1, max: 1, targets: ['ObservationTriageRDA'] },
            emptyReason: { max: 0 },
          },
        },
        sectionRiskFactors: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Factores de riesgo' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '75492-9',
                    display: 'Risk assessment and screening note',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['RiskFactorRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionProceduresHx: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de procedimientos' },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '47519-4', display: 'History of Procedures Document' },
                ],
              },
            },
            entry: { list: true, targets: ['ProcedureRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionResults: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Resultados del uso de las tecnologías en salud' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '30954-2',
                    display: 'Relevant diagnostic tests/laboratory data note',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['ProcedureResultRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionServiceRequests: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Órdenes, prescripciones o solicitudes de servicio' },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '61146-1', display: 'Orders for services Document' },
                ],
              },
            },
            entry: {
              list: true,
              slices: {
                serviceRequest: { targets: ['ServiceRequestRDA'] },
                OtherTechnologyServiceRequest: { targets: ['OtherTechnologyServiceRequestRDA'] },
              },
            },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionClarificationNotes: {
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Notas aclaratorias' },
            code: {
              min: 1,
              only: { coding: [{ system: 'http://loinc.org', code: '34109-9', display: 'Note' }] },
            },
            entry: { list: true, min: 1, targets: ['ObservationClarificationNoteRDA'] },
          },
        },
        sectionAddendumDocuments: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Documentos de soporte' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '55107-7', display: 'Addendum Document' }],
              },
            },
            entry: { list: true, min: 1, max: 1, targets: ['DocumentReferenceEPIRDA'] },
            emptyReason: { max: 0 },
          },
        },
      },
    },
  },
});
/** `Observation` as `ObservationTriageRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationTriageRDA. */
export const ObservationTriageRDA: Profile<Observation> = defineProfile({
  name: 'ObservationTriageRDA',
  resourceType: 'Observation',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ObservationTriageRDA',
  renames,
  parts: {
    extension: { list: true, max: 0 },
    modifierExtension: { list: true, max: 0, modifies: true },
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, only: 'final', modifies: true },
    category: { list: true, max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          parts: {
            system: { min: 1, only: 'http://snomed.info/sct' },
            code: { min: 1, only: '225390008' },
            display: { min: 1, only: 'triaje' },
          },
        },
        text: { min: 1, only: 'Triage' },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: { targets: ['EncounterEmergencyRDA'] },
    'effective[x]': { min: 1, types: ['DateTime'] },
    issued: { max: 0 },
    performer: { list: true, max: 0 },
    'value[x]': { min: 1, types: ['CodeableConcept'] },
    valueCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 1,
          codes: codesClaseTriageCodigos,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ClaseTriage' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
        text: { max: 0 },
      },
    },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { max: 0 },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: { list: true, max: 0, parts: { code: { min: 1 } } },
  },
});
/** `MedicationAdministration` as `MedicationAdministrationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdministrationRDA. */
export const MedicationAdministrationRDA: Profile<MedicationAdministration> = defineProfile({
  name: 'MedicationAdministrationRDA',
  resourceType: 'MedicationAdministration',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdministrationRDA',
  renames,
  parts: {
    extension: {
      list: true,
      slices: {
        ExtensionMedicationQuantity: { from: ExtensionMedicationQuantity, max: 1 },
        ExtensionDoseQuantity: { from: ExtensionDoseQuantity, max: 1 },
      },
    },
    identifier: { list: true, max: 0 },
    status: { min: 1, only: 'completed', modifies: true },
    category: {
      min: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            R866: {
              max: 1,
              codes: codesColombianHealthTechnologyMedicationCodes,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 3,
          closed: true,
          slices: {
            IUM: {
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/IUM' },
                code: { min: 1 },
              },
            },
            CUMS: {
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS' },
                code: { min: 1 },
              },
            },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    context: { targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'] },
    supportingInformation: {
      list: true,
      closed: true,
      slices: {
        CareDeliveryOrganization: {
          max: 1,
          targets: ['CareDeliveryOrganizationRDA'],
          parts: { id: { min: 1, only: 'CareDeliveryOrganization' }, reference: { min: 1 } },
        },
      },
    },
    'effective[x]': { min: 1, types: ['DateTime'] },
    performer: { list: true, max: 1, parts: { actor: { min: 1, targets: ['PractitionerRDA'] } } },
    request: { min: 1, targets: ['MedicationAdminRequestRDA'] },
    dosage: {
      min: 1,
      parts: {
        text: { max: 0 },
        route: {
          min: 1,
          parts: {
            coding: {
              list: true,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/VAD' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        dose: {
          min: 1,
          parts: {
            value: { min: 1 },
            comparator: { max: 0 },
            unit: { min: 1 },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/UMM' },
            code: { min: 1 },
          },
        },
        'rate[x]': { min: 1, types: ['Quantity'] },
        rateQuantity: {
          codes: codesMedicationTimeCodes,
          parts: {
            value: { min: 1 },
            comparator: { max: 0 },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime' },
            code: { min: 1 },
          },
        },
      },
    },
  },
});
/** `MedicationRequest` as `MedicationAdminRequestRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdminRequestRDA. */
export const MedicationAdminRequestRDA: Profile<MedicationRequest> = defineProfile({
  name: 'MedicationAdminRequestRDA',
  resourceType: 'MedicationRequest',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationAdminRequestRDA',
  renames,
  parts: {
    contained: { list: true, max: 0 },
    identifier: { list: true, max: 0 },
    status: { min: 1, only: 'completed', modifies: true },
    statusReason: { max: 0 },
    intent: { min: 1, only: 'order', modifies: true },
    category: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            R866: {
              max: 1,
              codes: codesColombianHealthTechnologyMedicationCodes,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    priority: { max: 0 },
    doNotPerform: { max: 0, modifies: true },
    'reported[x]': { min: 1, types: ['Boolean'] },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: {
      parts: {
        coding: {
          list: true,
          min: 1,
          max: 3,
          closed: true,
          slices: {
            IUM: {
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/IUM' },
                code: { min: 1 },
              },
            },
            CUMS: {
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUMS' },
                code: { min: 1 },
              },
            },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    supportingInformation: { list: true, max: 0 },
    authoredOn: { min: 1 },
    requester: { targets: ['PractitionerRDA'] },
    performer: { targets: ['CareDeliveryOrganizationRDA'] },
    performerType: { max: 0 },
    recorder: { max: 0 },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSFinalidadConsultaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: {
              min: 1,
              only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2',
            },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    reasonReference: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    groupIdentifier: { max: 0 },
    courseOfTherapyType: { max: 0 },
    insurance: { list: true, max: 0 },
    note: { list: true, max: 0 },
    dosageInstruction: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        sequence: { max: 0 },
        text: { max: 0 },
        additionalInstruction: { list: true, max: 0 },
        patientInstruction: { max: 0 },
        timing: {
          min: 1,
          parts: {
            event: { list: true, max: 0 },
            repeat: {
              min: 1,
              parts: {
                duration: { min: 1 },
                durationMax: { max: 0 },
                durationUnit: { min: 1 },
                frequency: { max: 0 },
                frequencyMax: { max: 0 },
                period: { max: 0 },
                periodMax: { max: 0 },
                periodUnit: { max: 0 },
              },
            },
            code: {
              min: 1,
              parts: {
                coding: {
                  list: true,
                  codes: codesMedicationTimeCodes,
                  parts: {
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MedicationTime' },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
          },
        },
        'asNeeded[x]': { max: 0 },
        site: { max: 0 },
        route: { max: 0 },
        method: { max: 0 },
        doseAndRate: { list: true, max: 0 },
        maxDosePerPeriod: { max: 0 },
        maxDosePerAdministration: { max: 0 },
        maxDosePerLifetime: { max: 0 },
      },
    },
    dispenseRequest: { max: 0 },
    substitution: { max: 0, parts: { 'allowed[x]': { min: 1 } } },
    priorPrescription: { max: 0 },
    detectedIssue: { list: true, max: 0 },
    eventHistory: { list: true, max: 0 },
  },
});
/** `Procedure` as `ProcedureRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureRDA. */
export const ProcedureRDA: Profile<Procedure> = defineProfile({
  name: 'ProcedureRDA',
  resourceType: 'Procedure',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureRDA',
  renames,
  parts: {
    contained: { list: true, max: 0 },
    extension: { list: true, slices: { ExtensionSurgicalMethod: { from: ExtensionSurgicalMethod, max: 1 } } },
    modifierExtension: { list: true, max: 0, modifies: true },
    status: { min: 1, modifies: true },
    category: {
      codes: codesColombianHealthTechnologyCategoryCodes,
      parts: {
        coding: {
          list: true,
          parts: {
            system: {
              min: 1,
              only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianHealthTechnologyCategory',
            },
            code: { min: 1, only: '01' },
            display: { min: 1, only: 'Procedimiento en salud' },
          },
        },
      },
    },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'performed[x]': { min: 1, types: ['DateTime'] },
    performer: {
      list: true,
      min: 1,
      parts: { function: { max: 0 }, actor: { min: 1, targets: ['PractitionerRDA'] } },
    },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSFinalidadConsultaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: {
              min: 1,
              only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSFinalidadConsultaVersion2',
            },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    reasonReference: {
      list: true,
      min: 2,
      closed: true,
      slices: {
        MainDiagnosis: {
          min: 1,
          max: 1,
          targets: ['ConditionRDA'],
          parts: { id: { min: 1, only: 'MainDiagnosis' } },
        },
        Comobility: {
          min: 1,
          max: 1,
          targets: ['ConditionRDA'],
          parts: { id: { min: 1, only: 'Comobility-1' } },
        },
      },
    },
    complication: {
      list: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    focalDevice: { list: true, parts: { manipulated: { min: 1 } } },
  },
});
/** `Observation` as `ProcedureResultRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureResultRDA. */
export const ProcedureResultRDA: Profile<Observation> = defineProfile({
  name: 'ProcedureResultRDA',
  resourceType: 'Observation',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ProcedureResultRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, min: 1, max: 1, targets: ['ProcedureRDA'] },
    status: { min: 1, only: 'final', modifies: true },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CUPS' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    focus: { list: true, max: 0 },
    encounter: {
      targets: ['EncounterAmbulatoryRDA', 'EncounterEmergencyRDA', 'EncounterHospitalizationRDA'],
    },
    'effective[x]': { min: 1 },
    effectiveDateTime: { min: 1 },
    issued: { max: 0 },
    performer: { list: true, min: 1, max: 1, targets: ['PractitionerRDA'] },
    'value[x]': { max: 0 },
    dataAbsentReason: { max: 0 },
    interpretation: { list: true, max: 0 },
    note: { list: true, max: 0 },
    bodySite: { max: 0 },
    method: { max: 0 },
    specimen: { max: 0 },
    device: { parts: { identifier: { parts: { value: { min: 1 } } } } },
    referenceRange: { list: true, max: 0 },
    hasMember: { list: true, max: 0 },
    derivedFrom: { list: true, max: 0 },
    component: {
      list: true,
      min: 1,
      parts: {
        code: { min: 1, parts: { text: { min: 1 } } },
        'value[x]': { types: ['Quantity', 'CodeableConcept', 'String'] },
        dataAbsentReason: { max: 0 },
        interpretation: { list: true, max: 0 },
        referenceRange: { list: true, max: 0 },
      },
    },
  },
});
/** `Encounter` as `EncounterEmergencyRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterEmergencyRDA. */
export const EncounterEmergencyRDA: Profile<Encounter> = defineProfile({
  name: 'EncounterEmergencyRDA',
  resourceType: 'Encounter',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterEmergencyRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      max: 1,
      closed: true,
      slices: {
        EncounterIdentifier: {
          max: 1,
          parts: {
            id: { min: 1, only: 'EncounterIdentifier' },
            use: { min: 1, only: 'usual' },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/Encounters' },
            value: { min: 1 },
          },
        },
      },
    },
    status: { min: 1, only: 'finished', modifies: true },
    statusHistory: { list: true, parts: { status: { min: 1 }, period: { min: 1 } } },
    class: {
      min: 1,
      parts: {
        system: { only: 'http://terminology.hl7.org/CodeSystem/v3-ActCode' },
        code: { min: 1, only: 'EMER' },
        display: { min: 1, only: 'emergency' },
      },
    },
    classHistory: { list: true, parts: { class: { min: 1 }, period: { min: 1 } } },
    type: {
      list: true,
      min: 3,
      max: 4,
      closed: true,
      slices: {
        encounterModality: {
          min: 1,
          max: 1,
          codes: codesColombianTechModalityCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        encounterServiceGroup: {
          min: 1,
          max: 1,
          codes: codesGrupoServiciosCodigos,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios' },
                code: { min: 1, only: '05' },
                display: { min: 1, only: 'Atención inmediata' },
              },
            },
          },
        },
        encounterEnvironment: {
          min: 1,
          max: 1,
          codes: codesEntornoAtencionCodigos,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion' },
                code: { min: 1, only: '05' },
                display: { min: 1, only: 'Institucional' },
              },
            },
          },
        },
        encounterAmbitosAtencionMipres: {
          max: 1,
          codes: codesMipresAmbitosAtencionUrgencias,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresAmbitosAtencion' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: {
      list: true,
      min: 1,
      max: 1,
      closed: true,
      slices: {
        DischargePhysician: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'DischargePhysician' },
            type: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType' },
                    code: { min: 1, only: 'DIS' },
                    display: { min: 1, only: 'discharger' },
                  },
                },
              },
            },
            period: { max: 0 },
            individual: { min: 1, targets: ['PractitionerRDA'] },
          },
        },
      },
    },
    period: { min: 1, parts: { start: { min: 1 }, end: { min: 1 } } },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSCausaExternaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    diagnosis: {
      list: true,
      min: 2,
      max: 5,
      closed: true,
      parts: { condition: { min: 1 } },
      slices: {
        AdmissionDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'AdmissionDiagnosis' },
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionDiagnosisType: { from: ExtensionDiagnosisType, min: 1, max: 1 } },
            },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '52870002' },
                    display: { min: 1, only: 'diagnóstico de ingreso' },
                  },
                },
              },
            },
            rank: { min: 1, only: 1 },
          },
        },
        DischargeDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeDiagnosis' },
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionDiagnosisType: { from: ExtensionDiagnosisType, min: 1, max: 1 } },
            },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '89100005' },
                    display: { min: 1, only: 'diagnóstico final (alta)' },
                  },
                },
              },
            },
            rank: { min: 1, only: 2 },
          },
        },
        'DischargeComorbidity-1': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeComorbidity-1' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 3 },
          },
        },
        'DischargeComorbidity-2': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeComorbidity-2' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 4 },
          },
        },
        'DischargeComorbidity-3': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeComorbidity-3' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 5 },
          },
        },
        ComplicationDiagnosis: {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'ComplicationDiagnosis' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '263718001' },
                    display: { min: 1, only: 'complicación' },
                  },
                },
              },
            },
            rank: { min: 1, only: 7 },
          },
        },
        CauseOfDeath: {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'CauseOfDeath' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '16100001' },
                    display: { min: 1, only: 'diagnóstico de la causa de muerte' },
                  },
                },
              },
            },
            rank: { min: 1, only: 6 },
          },
        },
      },
    },
    hospitalization: {
      parts: {
        extension: {
          list: true,
          slices: { ExtensionDischargeDeceasedStatus: { from: ExtensionDischargeDeceasedStatus, max: 1 } },
        },
        admitSource: {
          codes: codesViaIngresoCodigos,
          parts: {
            coding: {
              list: true,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        destination: { targets: ['CareDeliveryOrganizationRDA'] },
        dischargeDisposition: {
          codes: codesCondicionyDestinoUsuarioEgresoCodigos,
          parts: {
            coding: {
              list: true,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    location: { list: true, parts: { location: { min: 1, targets: ['CareDeliveryLocationRDA'] } } },
    serviceProvider: { targets: ['CareDeliveryOrganizationRDA'] },
  },
});
/** The document `BundleEmergencyRDA`, with the profile of each resource it takes. */
export const EmergencyRDA: DocumentGuide = defineDocument({
  name: 'EmergencyRDA',
  composition: CompositionEmergencyRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    HealthBenefitPlanAdminOrganizationRDA,
    ConditionRDA,
    ObservationTriageRDA,
    AllergyIntoleranceRDA,
    MedicationAdministrationRDA,
    MedicationAdminRequestRDA,
    MedicationRequestRDA,
    AttendanceAllowanceRDA,
    PatientOccupationAtEncounterRDA,
    RiskFactorRDA,
    ProcedureRDA,
    ProcedureResultRDA,
    ServiceRequestRDA,
    OtherTechnologyServiceRequestRDA,
    DocumentReferenceEPIRDA,
    EncounterEmergencyRDA,
    ObservationClarificationNoteRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'CareDeliveryOrganizationRDA', 'PractitionerRDA', 'DocumentReferenceEPIRDA'],
  closed: true,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
});
/** `Composition` as `CompositionHospitalizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionHospitalizationRDA. */
export const CompositionHospitalizationRDA: Profile<Composition> = defineProfile({
  name: 'CompositionHospitalizationRDA',
  resourceType: 'Composition',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionHospitalizationRDA',
  renames,
  parts: {
    status: { min: 1, modifies: true },
    type: {
      min: 1,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://loinc.org' },
            code: { min: 1, only: '34105-7' },
            display: { only: 'Hospital Discharge summary' },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'], parts: { reference: { min: 1 } } },
    encounter: { min: 1, targets: ['EncounterHospitalizationRDA'], parts: { reference: { min: 1 } } },
    date: { min: 1 },
    author: { list: true, min: 1, max: 1, targets: ['CareDeliveryOrganizationRDA'] },
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: {
      list: true,
      max: 1,
      parts: {
        mode: { min: 1, only: 'legal' },
        party: { targets: ['CareDeliveryOrganizationRDA', 'PractitionerRDA'] },
      },
    },
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: {
      list: true,
      max: 1,
      parts: {
        code: { min: 1, only: 'appends' },
        'target[x]': { min: 1, types: ['Reference'] },
        targetReference: { targets: ['CompositionPatientStatementRDA'] },
      },
    },
    section: {
      list: true,
      min: 11,
      max: 12,
      closed: true,
      parts: {
        author: {
          list: true,
          targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'],
        },
      },
      slices: {
        sectionPayers: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: {
              min: 1,
              only: 'Entidad(es) responsable(s) por el plan de beneficios en salud (Hospitalización / Internación)',
            },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '48768-6', display: 'Payment sources Document' },
                ],
              },
            },
            entry: {
              list: true,
              min: 1,
              slices: {
                EAPBPayer: { targets: ['HealthBenefitPlanAdminOrganizationRDA'] },
                privatePayer: { max: 1, targets: ['PatientRDA'] },
              },
            },
          },
        },
        sectionHistoryOfOccupation: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { only: 'Otros datos demográficos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '74208-0',
                    display: 'Demographic information + History of occupation Document',
                  },
                ],
              },
            },
            entry: { list: true, max: 1, targets: ['PatientOccupationAtEncounterRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAttendanceAllowance: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: {
              min: 1,
              only: 'Datos incapacidad (SIPE – Sistema de Incapacidades y Prestaciones Economicas)',
            },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '105583-9', display: 'Worker Sick leave form' }],
              },
            },
            entry: { list: true, max: 1, targets: ['AttendanceAllowanceRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de medicamentos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '10160-0',
                    display: 'History of Medication use Narrative',
                  },
                ],
              },
            },
            entry: {
              list: true,
              slices: {
                medicationAdminRequest: { targets: ['MedicationAdminRequestRDA'] },
                medicationAdministration: { targets: ['MedicationAdministrationRDA'] },
                medicationRequest: { targets: ['MedicationRequestRDA'] },
              },
            },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de alergias, intolerancias y reacciones adversas' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '48765-2',
                    display: 'Allergies and adverse reactions Document',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['AllergyIntoleranceRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionProblems: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de diagnósticos de problemas de salud' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '11450-4', display: 'Problem list - Reported' }],
              },
            },
            entry: { list: true, targets: ['ConditionRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionRiskFactors: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Factores de riesgo' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '75492-9',
                    display: 'Risk assessment and screening note',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['RiskFactorRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionProceduresHx: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de procedimientos' },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '47519-4', display: 'History of Procedures Document' },
                ],
              },
            },
            entry: { list: true, targets: ['ProcedureRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionResults: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Resultados del uso de las tecnologías en salud' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '30954-2',
                    display: 'Relevant diagnostic tests/laboratory data note',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['ProcedureResultRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionServiceRequests: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Órdenes, prescripciones o solicitudes de servicio' },
            code: {
              min: 1,
              only: {
                coding: [
                  { system: 'http://loinc.org', code: '61146-1', display: 'Orders for services Document' },
                ],
              },
            },
            entry: {
              list: true,
              slices: {
                serviceRequest: { targets: ['ServiceRequestRDA'] },
                OtherTechnologyServiceRequest: { targets: ['OtherTechnologyServiceRequestRDA'] },
              },
            },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionClarificationNotes: {
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Notas aclaratorias' },
            code: {
              min: 1,
              only: { coding: [{ system: 'http://loinc.org', code: '34109-9', display: 'Note' }] },
            },
            entry: { list: true, min: 1, targets: ['ObservationClarificationNoteRDA'] },
          },
        },
        sectionAddendumDocuments: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Documentos de soporte' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '55107-7', display: 'Addendum Document' }],
              },
            },
            entry: { list: true, max: 1, targets: ['DocumentReferenceEPIRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
});
/** `Encounter` as `EncounterHospitalizationRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterHospitalizationRDA. */
export const EncounterHospitalizationRDA: Profile<Encounter> = defineProfile({
  name: 'EncounterHospitalizationRDA',
  resourceType: 'Encounter',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/EncounterHospitalizationRDA',
  renames,
  parts: {
    identifier: {
      list: true,
      max: 1,
      closed: true,
      slices: {
        EncounterIdentifier: {
          max: 1,
          parts: {
            id: { min: 1, only: 'EncounterIdentifier' },
            use: { min: 1, only: 'usual' },
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/Encounters' },
            value: { min: 1 },
          },
        },
      },
    },
    status: { min: 1, only: 'finished', modifies: true },
    statusHistory: { list: true, parts: { status: { min: 1 }, period: { min: 1 } } },
    class: {
      min: 1,
      parts: {
        system: { only: 'http://terminology.hl7.org/CodeSystem/v3-ActCode' },
        code: { min: 1, only: 'IMP' },
        display: { min: 1, only: 'inpatient encounter' },
      },
    },
    classHistory: { list: true, parts: { class: { min: 1 }, period: { min: 1 } } },
    type: {
      list: true,
      min: 3,
      max: 4,
      closed: true,
      slices: {
        encounterModality: {
          min: 1,
          max: 1,
          codes: codesColombianTechModalityCodes,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        encounterServiceGroup: {
          min: 1,
          max: 1,
          codes: codesGrupoServiciosCodigos,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios' },
                code: { min: 1, only: '03' },
                display: { min: 1, only: 'Internación' },
              },
            },
          },
        },
        encounterEnvironment: {
          min: 1,
          max: 1,
          codes: codesEntornoAtencionCodigos,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/EntornoAtencion' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        encounterAmbitosAtencionMipres: {
          max: 1,
          codes: codesMipresAmbitosAtencionHospitalario,
          parts: {
            coding: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresAmbitosAtencion' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    participant: {
      list: true,
      min: 1,
      max: 1,
      closed: true,
      slices: {
        DischargePhysician: {
          min: 1,
          max: 1,
          parts: {
            id: { min: 1, only: 'DischargePhysician' },
            type: {
              list: true,
              min: 1,
              max: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType' },
                    code: { min: 1, only: 'DIS' },
                    display: { min: 1, only: 'discharger' },
                  },
                },
              },
            },
            period: { max: 0 },
            individual: { min: 1, targets: ['PractitionerRDA'] },
          },
        },
      },
    },
    period: { min: 1, parts: { start: { min: 1 }, end: { min: 1 } } },
    reasonCode: {
      list: true,
      min: 1,
      max: 1,
      codes: codesRIPSCausaExternaVersion2Codigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/RIPSCausaExternaVersion2' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
      },
    },
    diagnosis: {
      list: true,
      min: 2,
      max: 7,
      closed: true,
      parts: { condition: { min: 1 } },
      slices: {
        AdmissionDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'AdmissionDiagnosis' },
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionDiagnosisType: { from: ExtensionDiagnosisType, min: 1, max: 1 } },
            },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '52870002' },
                    display: { min: 1, only: 'diagnóstico de ingreso' },
                  },
                },
              },
            },
            rank: { min: 1, only: 1 },
          },
        },
        DischargeDiagnosis: {
          min: 1,
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeDiagnosis' },
            extension: {
              list: true,
              min: 1,
              slices: { ExtensionDiagnosisType: { from: ExtensionDiagnosisType, min: 1, max: 1 } },
            },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '89100005' },
                    display: { min: 1, only: 'diagnóstico final (alta)' },
                  },
                },
              },
            },
            rank: { min: 1, only: 2 },
          },
        },
        'DischargeComorbidity-1': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeComorbidity-1' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 3 },
          },
        },
        'DischargeComorbidity-2': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeComorbidity-2' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 4 },
          },
        },
        'DischargeComorbidity-3': {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'DischargeComorbidity-3' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '398192003' },
                    display: { min: 1, only: 'comorbilidades' },
                  },
                },
              },
            },
            rank: { min: 1, only: 5 },
          },
        },
        CauseOfDeath: {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'CauseOfDeath' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '16100001' },
                    display: { min: 1, only: 'diagnóstico de la causa de muerte' },
                  },
                },
              },
            },
            rank: { min: 1, only: 6 },
          },
        },
        ComplicationDiagnosis: {
          max: 1,
          parts: {
            condition: { min: 1, targets: ['ConditionRDA'] },
            id: { min: 1, only: 'ComplicationDiagnosis' },
            use: {
              min: 1,
              codes: codesColombianDiagnosisRoleCodes,
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianDiagnosisRole',
                    },
                    code: { min: 1, only: '263718001' },
                    display: { min: 1, only: 'complicación' },
                  },
                },
              },
            },
            rank: { min: 1, only: 7 },
          },
        },
      },
    },
    hospitalization: {
      parts: {
        extension: {
          list: true,
          slices: { ExtensionDischargeDeceasedStatus: { from: ExtensionDischargeDeceasedStatus, max: 1 } },
        },
        admitSource: {
          codes: codesViaIngresoCodigos,
          parts: {
            coding: {
              list: true,
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ViaIngreso' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
        destination: { targets: ['CareDeliveryOrganizationRDA'] },
        dischargeDisposition: {
          codes: codesCondicionyDestinoUsuarioEgresoCodigos,
          parts: {
            coding: {
              list: true,
              parts: {
                system: {
                  min: 1,
                  only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/CondicionyDestinoUsuarioEgreso',
                },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    location: { list: true, parts: { location: { min: 1, targets: ['CareDeliveryLocationRDA'] } } },
    serviceProvider: { targets: ['CareDeliveryOrganizationRDA'] },
  },
});
/** The document `BundleHospitalizationRDA`, with the profile of each resource it takes. */
export const HospitalizationRDA: DocumentGuide = defineDocument({
  name: 'HospitalizationRDA',
  composition: CompositionHospitalizationRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    HealthBenefitPlanAdminOrganizationRDA,
    ConditionRDA,
    AllergyIntoleranceRDA,
    MedicationAdministrationRDA,
    MedicationAdminRequestRDA,
    MedicationRequestRDA,
    AttendanceAllowanceRDA,
    PatientOccupationAtEncounterRDA,
    RiskFactorRDA,
    ProcedureRDA,
    ProcedureResultRDA,
    ServiceRequestRDA,
    OtherTechnologyServiceRequestRDA,
    DocumentReferenceEPIRDA,
    EncounterHospitalizationRDA,
    ObservationClarificationNoteRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'CareDeliveryOrganizationRDA', 'PractitionerRDA', 'DocumentReferenceEPIRDA'],
  closed: true,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
});
/** `Composition` as `CompositionPatientStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionPatientStatementRDA. */
export const CompositionPatientStatementRDA: Profile<Composition> = defineProfile({
  name: 'CompositionPatientStatementRDA',
  resourceType: 'Composition',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/CompositionPatientStatementRDA',
  renames,
  parts: {
    identifier: {
      parts: {
        system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA' },
        value: { min: 1 },
      },
    },
    status: { min: 1, only: 'final', modifies: true },
    type: {
      min: 1,
      codes: codesDocumentTypeCodesRDA,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://loinc.org' },
            code: { min: 1, only: '102089-0' },
            display: { only: 'FHIR resource patient medical record' },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    date: { min: 1 },
    author: { list: true, min: 1, max: 1, targets: ['PractitionerRDA'] },
    title: { min: 1 },
    confidentiality: { only: 'N' },
    attester: {
      list: true,
      max: 1,
      parts: {
        mode: { min: 1, only: 'legal' },
        party: { targets: ['PatientRDA'], parts: { reference: { min: 1 } } },
      },
    },
    custodian: { min: 1, targets: ['CareDeliveryOrganizationRDA'] },
    relatesTo: { list: true, max: 0, parts: { code: { min: 1 }, 'target[x]': { min: 1 } } },
    event: {
      list: true,
      min: 1,
      max: 1,
      parts: {
        code: {
          list: true,
          min: 2,
          max: 2,
          closed: true,
          slices: {
            eventCodeModality: {
              min: 1,
              max: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesColombianTechModalityCodes,
                  parts: {
                    system: {
                      min: 1,
                      only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ColombianTechModality',
                    },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
                text: { max: 0 },
              },
            },
            eventCodeServiceGroup: {
              min: 1,
              max: 1,
              parts: {
                coding: {
                  list: true,
                  min: 1,
                  max: 1,
                  codes: codesGrupoServiciosCodigos,
                  parts: {
                    system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/GrupoServicios' },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
                text: { max: 0 },
              },
            },
          },
        },
        period: { min: 1, parts: { start: { min: 1 }, end: { min: 1 } } },
        detail: { list: true, max: 1, targets: ['CareDeliveryLocationRDA'] },
      },
    },
    section: {
      list: true,
      min: 4,
      max: 4,
      closed: true,
      parts: {
        author: {
          list: true,
          targets: ['Practitioner', 'PractitionerRole', 'Device', 'Patient', 'RelatedPerson', 'Organization'],
        },
      },
      slices: {
        sectionMedications: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de medicamentos' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '10160-0',
                    display: 'History of Medication use Narrative',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['MedicationStatementRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionAllergies: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de alergias, intolerancias y reacciones adversas' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '48765-2',
                    display: 'Allergies and adverse reactions Document',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['AllergyIntoleranceStatementRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionProblems: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de diagnósticos de problemas de salud' },
            code: {
              min: 1,
              only: {
                coding: [{ system: 'http://loinc.org', code: '11450-4', display: 'Problem list - Reported' }],
              },
            },
            entry: { list: true, targets: ['ConditionStatementRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
        sectionFamilyMemberHistory: {
          min: 1,
          max: 1,
          parts: {
            author: {
              list: true,
              targets: [
                'Practitioner',
                'PractitionerRole',
                'Device',
                'Patient',
                'RelatedPerson',
                'Organization',
              ],
            },
            title: { min: 1, only: 'Historial de antecedentes familiares' },
            code: {
              min: 1,
              only: {
                coding: [
                  {
                    system: 'http://loinc.org',
                    code: '10157-6',
                    display: 'History of family member diseases Narrative',
                  },
                ],
              },
            },
            entry: { list: true, targets: ['FamilyMemberHistoryRDA'] },
            emptyReason: {
              parts: {
                coding: {
                  list: true,
                  parts: {
                    system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/list-empty-reason' },
                    code: { min: 1, only: 'nilknown' },
                    display: { min: 1, only: 'Nil Known' },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
});
/** `Condition` as `ConditionStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionStatementRDA. */
export const ConditionStatementRDA: Profile<Condition> = defineProfile({
  name: 'ConditionStatementRDA',
  resourceType: 'Condition',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/ConditionStatementRDA',
  renames,
  parts: {
    clinicalStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { min: 1, only: 'http://terminology.hl7.org/CodeSystem/condition-clinical' },
            code: { min: 1, only: 'active' },
            display: { min: 1, only: 'Active' },
          },
        },
      },
    },
    verificationStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://terminology.hl7.org/CodeSystem/condition-ver-status' },
            code: { min: 1, only: 'unconfirmed' },
            display: { min: 1, only: 'Unconfirmed' },
          },
        },
      },
    },
    severity: { max: 0 },
    code: {
      min: 1,
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            ICD10: {
              max: 1,
              parts: {
                system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
            ICD11: {
              max: 1,
              parts: {
                system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-11' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    bodySite: { list: true, max: 0 },
    subject: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    'onset[x]': { max: 0 },
    'abatement[x]': { max: 0 },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
  },
});
/** `AllergyIntolerance` as `AllergyIntoleranceStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceStatementRDA. */
export const AllergyIntoleranceStatementRDA: Profile<AllergyIntolerance> = defineProfile({
  name: 'AllergyIntoleranceStatementRDA',
  resourceType: 'AllergyIntolerance',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/AllergyIntoleranceStatementRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    clinicalStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-clinical' },
            code: { min: 1 },
          },
        },
      },
    },
    verificationStatus: {
      modifies: true,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'http://terminology.hl7.org/CodeSystem/allergyintolerance-verification' },
            code: { min: 1, only: 'unconfirmed' },
            display: { min: 1, only: 'Unconfirmed' },
          },
        },
      },
    },
    category: { list: true, max: 0 },
    criticality: { max: 0 },
    code: {
      min: 1,
      codes: codesTipoAlergiaCodigos,
      parts: {
        coding: {
          list: true,
          max: 1,
          parts: {
            system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/TipoAlergia' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
        text: { min: 1 },
      },
    },
    patient: { min: 1, targets: ['PatientRDA'] },
    encounter: { max: 0 },
    recordedDate: { max: 0 },
    recorder: { max: 0 },
    asserter: { max: 0 },
    lastOccurrence: { max: 0 },
    note: { list: true, max: 0 },
    reaction: { list: true, max: 0, parts: { manifestation: { list: true, min: 1 } } },
  },
});
/** `MedicationStatement` as `MedicationStatementRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationStatementRDA. */
export const MedicationStatementRDA: Profile<MedicationStatement> = defineProfile({
  name: 'MedicationStatementRDA',
  resourceType: 'MedicationStatement',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/MedicationStatementRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    basedOn: { list: true, max: 0 },
    partOf: { list: true, max: 0 },
    status: { min: 1, modifies: true },
    statusReason: { list: true, max: 0 },
    category: { max: 0 },
    'medication[x]': { min: 1, types: ['CodeableConcept'] },
    medicationCodeableConcept: {
      parts: {
        coding: {
          list: true,
          closed: true,
          slices: {
            DCI: {
              parts: {
                system: { min: 1, only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/MipresINN' },
                code: { min: 1 },
                display: { min: 1 },
              },
            },
          },
        },
      },
    },
    subject: { min: 1, targets: ['PatientRDA'] },
    context: { max: 0 },
    'effective[x]': { max: 0 },
    dateAsserted: { max: 0 },
    informationSource: { targets: ['PatientRDA'] },
    derivedFrom: { list: true, max: 0 },
    reasonCode: { list: true, max: 0 },
    reasonReference: { list: true, max: 0 },
    dosage: {
      list: true,
      parts: {
        sequence: { max: 0 },
        additionalInstruction: { list: true, max: 0 },
        patientInstruction: { max: 0 },
        timing: { max: 0 },
        'asNeeded[x]': { max: 0 },
        site: { max: 0 },
        route: { max: 0 },
        method: { max: 0 },
        doseAndRate: { list: true, max: 0 },
        maxDosePerPeriod: { max: 0 },
        maxDosePerAdministration: { max: 0 },
        maxDosePerLifetime: { max: 0 },
      },
    },
  },
});
/** `FamilyMemberHistory` as `FamilyMemberHistoryRDA` asks for it: https://fhir.minsalud.gov.co/rda/StructureDefinition/FamilyMemberHistoryRDA. */
export const FamilyMemberHistoryRDA: Profile<FamilyMemberHistory> = defineProfile({
  name: 'FamilyMemberHistoryRDA',
  resourceType: 'FamilyMemberHistory',
  url: 'https://fhir.minsalud.gov.co/rda/StructureDefinition/FamilyMemberHistoryRDA',
  renames,
  parts: {
    identifier: { list: true, max: 0 },
    instantiatesCanonical: { list: true, max: 0 },
    instantiatesUri: { list: true, max: 0 },
    status: { min: 1, modifies: true },
    dataAbsentReason: { max: 0 },
    patient: { min: 1, targets: ['PatientRDA'] },
    date: { max: 0 },
    name: { max: 0 },
    relationship: {
      min: 1,
      codes: codesParentescoAntecedenteCodigos,
      parts: {
        coding: {
          list: true,
          parts: {
            system: { only: 'https://fhir.minsalud.gov.co/rda/CodeSystem/ParentescoAntecedente' },
            code: { min: 1 },
            display: { min: 1 },
          },
        },
        text: { max: 0 },
      },
    },
    sex: { max: 0 },
    'born[x]': { max: 0 },
    'age[x]': { max: 0 },
    'deceased[x]': { max: 0 },
    reasonCode: { list: true, max: 0 },
    reasonReference: { list: true, max: 0 },
    note: { list: true, max: 0 },
    condition: {
      list: true,
      parts: {
        code: {
          min: 1,
          parts: {
            coding: {
              list: true,
              closed: true,
              slices: {
                ICD10: {
                  max: 1,
                  parts: {
                    system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-10' },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
                ICD11: {
                  parts: {
                    system: { min: 1, only: 'http://hl7.org/fhir/sid/icd-11' },
                    code: { min: 1 },
                    display: { min: 1 },
                  },
                },
              },
            },
          },
        },
        outcome: { max: 0 },
        contributedToDeath: { max: 0 },
        'onset[x]': { max: 0 },
        note: { list: true, max: 0 },
      },
    },
  },
});
/** The document `BundlePatientStatementRDA`, with the profile of each resource it takes. */
export const PatientStatementRDA: DocumentGuide = defineDocument({
  name: 'PatientStatementRDA',
  composition: CompositionPatientStatementRDA,
  profiles: [
    PatientRDA,
    CareDeliveryOrganizationRDA,
    PractitionerRDA,
    ConditionStatementRDA,
    AllergyIntoleranceStatementRDA,
    MedicationStatementRDA,
    FamilyMemberHistoryRDA,
    CareDeliveryLocationRDA,
  ],
  required: ['PatientRDA', 'PractitionerRDA'],
  closed: true,
  identifierSystem: 'https://fhir.minsalud.gov.co/rda/NamingSystem/identifier-RDA',
});
