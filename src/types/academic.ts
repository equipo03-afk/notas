export type SemesterId = 'sem1' | 'sem2';
export type ViewPeriod = 'sem1' | 'sem2' | 'annual';
export type AppTab = 'dashboard' | 'simulator' | 'profile';

export type CourseLevel =
  | '1° Básico'
  | '2° Básico'
  | '3° Básico'
  | '4° Básico'
  | '5° Básico'
  | '6° Básico'
  | '7° Básico'
  | '8° Básico'
  | '1° Medio'
  | '2° Medio'
  | '3° Medio'
  | '3° Medio TP'
  | '4° Medio'
  | '4° Medio TP';

export interface School {
  id: string;
  name: string;
  commune: string;
  region: string;
  dependency: 'Municipal' | 'Servicio Local' | 'Particular Subvencionado' | 'Particular Pagado';
  isCustom?: boolean;
}

export interface GradeEntry {
  id: string;
  value: number;
  label?: string;
  weightPercent?: number;
  createdAt: string;
}

export interface Subject {
  id: string;
  name: string;
  teacher?: string;
  sem1: GradeEntry[];
  sem2: GradeEntry[];
}

export interface StudentProfile {
  name: string;
  school: School;
  course: CourseLevel;
}

export interface AppState {
  profile: StudentProfile;
  activePeriod: ViewPeriod;
  subjects: Subject[];
}

export interface SemesterAverageResult {
  average: number | null;
  rawAverage: number | null;
  gradeCount: number;
  hasCustomWeights: boolean;
  totalCustomWeight: number;
}

export interface SubjectSummary {
  subject: Subject;
  sem1: SemesterAverageResult;
  sem2: SemesterAverageResult;
  activeAverage: number | null;
  isFailing: boolean;
  isProjectedAnnual: boolean;
  activeGrades: GradeEntry[];
}

export type PromotionStatusCode =
  | 'APROBADO'
  | 'APROBADO_1_ROJO'
  | 'APROBADO_2_ROJOS'
  | 'EN_RIESGO'
  | 'REPITIENDO'
  | 'SIN_NOTAS';

export interface Decreto67Evaluation {
  status: PromotionStatusCode;
  isPassing: boolean;
  hasGrades: boolean;
  generalAverage: number | null;
  passingCount: number;
  failingCount: number;
  ungradedCount: number;
  totalSubjects: number;
  failingSubjects: SubjectSummary[];
  headline: string;
  reason: string;
  requiredGeneralAverage: number | null;
}

export interface NeededGradeCalculation {
  targetAverage: number;
  neededOneGrade: number;
  isPossibleInOne: boolean;
  neededTwoGrades: number | null;
  neededGradesCount: number;
  neededMultiGradeValue: number | null;
  message: string;
}

export interface StrategicOption {
  id: string;
  title: string;
  description: string;
  difficulty: 'Recomendado' | 'Alternativa' | 'Crítico';
}

export interface HypotheticalGrade {
  id: string;
  subjectId: string;
  semester: SemesterId;
  value: number;
  weightPercent?: number;
  label?: string;
}
