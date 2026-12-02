import {
  Decreto67Evaluation,
  GradeEntry,
  HypotheticalGrade,
  NeededGradeCalculation,
  SemesterAverageResult,
  SemesterId,
  StrategicOption,
  Subject,
  SubjectSummary,
  ViewPeriod,
} from '../types/academic';

/**
 * Standard Chilean half-up rounding to 1 decimal place (e.g., 3.95 -> 4.0).
 * Adding 1e-9 avoids floating-point boundary issues like 3.95 * 10 === 39.49999999999999.
 */
export function roundChilean(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const clamped = Math.min(7.0, Math.max(1.0, value));
  return Math.floor(clamped * 10 + 0.5 + 1e-9) / 10;
}

/**
 * Ceiling to 1 decimal place for target grade guarantees (e.g., 4.71 -> 4.8).
 */
export function ceilOneDecimal(value: number): number {
  return Math.ceil((value - 1e-9) * 10) / 10;
}

/**
 * Format grade with Chilean decimal comma (e.g. 5.4 -> "5,4", 4 -> "4,0").
 */
export function formatChilean(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return value.toFixed(1).replace('.', ',');
}

/**
 * Parse grade input accepting both dot and comma (e.g. "5.4" or "5,4").
 * Returns null if invalid or outside [1.0, 7.0].
 */
export function parseChileanGradeInput(raw: string): number | null {
  const normalized = raw.trim().replace(',', '.');
  if (!normalized) return null;
  const parsed = Number(normalized);
  if (!Number.isFinite(parsed)) return null;
  if (parsed < 1.0 || parsed > 7.0) return null;
  return Math.floor(parsed * 10 + 0.5 + 1e-9) / 10;
}

/**
 * Compute semester average supporting both equal weights and optional custom weight percentages.
 */
export function calculateSemesterAverage(grades: GradeEntry[]): SemesterAverageResult {
  if (grades.length === 0) {
    return {
      average: null,
      rawAverage: null,
      gradeCount: 0,
      hasCustomWeights: false,
      totalCustomWeight: 0,
    };
  }

  const weightedEntries = grades.filter(
    (g) => typeof g.weightPercent === 'number' && g.weightPercent > 0
  );
  const unweightedEntries = grades.filter(
    (g) => typeof g.weightPercent !== 'number' || g.weightPercent <= 0
  );

  if (weightedEntries.length === 0) {
    const sum = grades.reduce((acc, g) => acc + g.value, 0);
    const raw = sum / grades.length;
    return {
      average: roundChilean(raw),
      rawAverage: raw,
      gradeCount: grades.length,
      hasCustomWeights: false,
      totalCustomWeight: 0,
    };
  }

  const totalCustomWeight = weightedEntries.reduce((acc, g) => acc + (g.weightPercent || 0), 0);

  let raw = 0;
  if (unweightedEntries.length > 0 && totalCustomWeight < 100) {
    const remainingWeightEach = (100 - totalCustomWeight) / unweightedEntries.length;
    const weightedSum =
      weightedEntries.reduce((acc, g) => acc + g.value * (g.weightPercent || 0), 0) +
      unweightedEntries.reduce((acc, g) => acc + g.value * remainingWeightEach, 0);
    raw = weightedSum / 100;
  } else {
    const denominator = weightedEntries.reduce((acc, g) => acc + (g.weightPercent || 0), 0);
    const weightedSum = weightedEntries.reduce(
      (acc, g) => acc + g.value * (g.weightPercent || 0),
      0
    );
    raw = denominator > 0 ? weightedSum / denominator : grades[0].value;
  }

  return {
    average: roundChilean(raw),
    rawAverage: raw,
    gradeCount: grades.length,
    hasCustomWeights: true,
    totalCustomWeight,
  };
}

/**
 * Merge hypothetical grades (for interactive simulator) into subjects cleanly.
 */
export function applyHypotheticalGrades(
  subjects: Subject[],
  hypotheticals: HypotheticalGrade[]
): Subject[] {
  if (hypotheticals.length === 0) return subjects;
  return subjects.map((subject) => {
    const extraSem1 = hypotheticals
      .filter((h) => h.subjectId === subject.id && h.semester === 'sem1')
      .map<GradeEntry>((h) => ({
        id: h.id,
        value: h.value,
        weightPercent: h.weightPercent,
        label: h.label || 'Simulada',
        createdAt: 'sim',
      }));
    const extraSem2 = hypotheticals
      .filter((h) => h.subjectId === subject.id && h.semester === 'sem2')
      .map<GradeEntry>((h) => ({
        id: h.id,
        value: h.value,
        weightPercent: h.weightPercent,
        label: h.label || 'Simulada',
        createdAt: 'sim',
      }));

    if (extraSem1.length === 0 && extraSem2.length === 0) return subject;
    return {
      ...subject,
      sem1: [...subject.sem1, ...extraSem1],
      sem2: [...subject.sem2, ...extraSem2],
    };
  });
}

/**
 * Summarize each subject for the active view period ('sem1' | 'sem2' | 'annual').
 */
export function summarizeSubjects(
  subjects: Subject[],
  period: ViewPeriod
): SubjectSummary[] {
  return subjects.map((subject) => {
    const sem1 = calculateSemesterAverage(subject.sem1);
    const sem2 = calculateSemesterAverage(subject.sem2);

    let activeAverage: number | null = null;
    let isProjectedAnnual = false;
    let activeGrades: GradeEntry[] = [];

    if (period === 'sem1') {
      activeAverage = sem1.average;
      activeGrades = subject.sem1;
    } else if (period === 'sem2') {
      activeAverage = sem2.average;
      activeGrades = subject.sem2;
    } else {
      // Annual Average: average of 1° Semestre and 2° Semestre; if only one has grades, use that as projection
      if (sem1.average !== null && sem2.average !== null) {
        activeAverage = roundChilean((sem1.average + sem2.average) / 2);
      } else if (sem1.average !== null) {
        activeAverage = sem1.average;
        isProjectedAnnual = true;
      } else if (sem2.average !== null) {
        activeAverage = sem2.average;
        isProjectedAnnual = true;
      }
      activeGrades = [...subject.sem1, ...subject.sem2];
    }

    const isFailing = activeAverage !== null && activeAverage < 4.0;

    return {
      subject,
      sem1,
      sem2,
      activeAverage,
      isFailing,
      isProjectedAnnual,
      activeGrades,
    };
  });
}

/**
 * Evaluate Decreto 67 (Mineduc) promotion rules.
 */
export function evaluateDecreto67(
  summaries: SubjectSummary[],
  period: ViewPeriod
): Decreto67Evaluation {
  const promotionSummaries = summaries.filter((s) => s.subject.affectsPromotion !== false);
  const graded = promotionSummaries.filter((s) => s.activeAverage !== null);
  const ungradedCount = promotionSummaries.length - graded.length;

  if (graded.length === 0) {
    return {
      status: 'SIN_NOTAS',
      isPassing: true,
      hasGrades: false,
      generalAverage: null,
      passingCount: 0,
      failingCount: 0,
      ungradedCount,
      totalSubjects: summaries.length,
      failingSubjects: [],
      headline: 'Sin calificaciones registradas aún',
      reason: 'Agrega al menos una nota en tus asignaturas para calcular tu promedio y verificar tu situación bajo Decreto 67.',
      requiredGeneralAverage: null,
    };
  }

  const avgSum = graded.reduce((acc, s) => acc + (s.activeAverage || 0), 0);
  const generalAverage = roundChilean(avgSum / graded.length);
  const failingSubjects = graded.filter((s) => s.isFailing);
  const failingCount = failingSubjects.length;
  const passingCount = graded.length - failingCount;
  const periodLabel =
    period === 'annual' ? 'anual' : period === 'sem1' ? 'en el 1° Semestre' : 'en el 2° Semestre';

  if (failingCount === 0) {
    return {
      status: 'APROBADO',
      isPassing: true,
      hasGrades: true,
      generalAverage,
      passingCount,
      failingCount,
      ungradedCount,
      totalSubjects: summaries.length,
      failingSubjects,
      headline: '¡ESTÁS PASANDO DE CURSO!',
      reason: `Tienes todas tus asignaturas aprobadas (${passingCount} de ${graded.length}) y un promedio general ${periodLabel} de ${formatChilean(generalAverage)}.`,
      requiredGeneralAverage: 4.0,
    };
  }

  if (failingCount === 1) {
    if (generalAverage >= 4.5) {
      return {
        status: 'APROBADO_1_ROJO',
        isPassing: true,
        hasGrades: true,
        generalAverage,
        passingCount,
        failingCount,
        ungradedCount,
        totalSubjects: summaries.length,
        failingSubjects,
        headline: '¡ESTÁS PASANDO DE CURSO!',
        reason: `Con 1 ramo rojo (${failingSubjects[0].subject.name}: ${formatChilean(failingSubjects[0].activeAverage)}), tu promedio general de ${formatChilean(generalAverage)} cumple el mínimo legal de 4,5 exigido por Decreto 67.`,
        requiredGeneralAverage: 4.5,
      };
    }

    return {
      status: 'EN_RIESGO',
      isPassing: false,
      hasGrades: true,
      generalAverage,
      passingCount,
      failingCount,
      ungradedCount,
      totalSubjects: summaries.length,
      failingSubjects,
      headline: 'EN RIESGO DE REPETIR',
      reason: `Tienes 1 ramo rojo (${failingSubjects[0].subject.name}: ${formatChilean(failingSubjects[0].activeAverage)}) y tu promedio general es ${formatChilean(generalAverage)}; necesitas 4,5 o subir ese ramo a 4,0.`,
      requiredGeneralAverage: 4.5,
    };
  }

  if (failingCount === 2) {
    if (generalAverage >= 5.0) {
      return {
        status: 'APROBADO_2_ROJOS',
        isPassing: true,
        hasGrades: true,
        generalAverage,
        passingCount,
        failingCount,
        ungradedCount,
        totalSubjects: summaries.length,
        failingSubjects,
        headline: '¡ESTÁS PASANDO DE CURSO!',
        reason: `Tienes 2 ramos rojos, pero tu promedio general de ${formatChilean(generalAverage)} alcanza el mínimo de 5,0 exigido por Decreto 67.`,
        requiredGeneralAverage: 5.0,
      };
    }

    return {
      status: 'EN_RIESGO',
      isPassing: false,
      hasGrades: true,
      generalAverage,
      passingCount,
      failingCount,
      ungradedCount,
      totalSubjects: summaries.length,
      failingSubjects,
      headline: 'EN RIESGO DE REPETIR',
      reason: `Tienes 2 ramos rojos y tu promedio general es ${formatChilean(generalAverage)}; necesitas 5,0 o subir 1 ramo a 4,0.`,
      requiredGeneralAverage: 5.0,
    };
  }

  // 3 or more failing subjects -> Repitiendo regardless of general average
  const neededToLift = failingCount - 2;
  return {
    status: 'REPITIENDO',
    isPassing: false,
    hasGrades: true,
    generalAverage,
    passingCount,
    failingCount,
    ungradedCount,
    totalSubjects: summaries.length,
    failingSubjects,
    headline: 'EN RIESGO DE REPETIR',
    reason: `Tienes ${failingCount} ramos rojos (Decreto 67 permite máximo 2). Debes subir al menos ${neededToLift} ${neededToLift === 1 ? 'ramo' : 'ramos'} a 4,0 o más para optar a promoción.`,
    requiredGeneralAverage: 5.0,
  };
}

/**
 * Calculate the exact grade X needed in the next evaluation to reach 3.95 (which rounds to 4.0).
 * Supports equal weights (exact formula: X = 3.95*(n+1) - sum) or a custom next-evaluation weight %.
 */
export function calculateNeededGrade(
  grades: GradeEntry[],
  customNextWeightPercent?: number | null
): NeededGradeCalculation {
  const target = 3.95;

  if (grades.length === 0) {
    return {
      targetAverage: 4.0,
      neededOneGrade: 4.0,
      isPossibleInOne: true,
      neededTwoGrades: null,
      neededGradesCount: 1,
      neededMultiGradeValue: null,
      message: 'Aún no hay notas registradas. Necesitas al menos un 4,0 en tu primera evaluación.',
    };
  }

  const semAvg = calculateSemesterAverage(grades);
  const currentRaw = semAvg.rawAverage ?? 4.0;
  const n = grades.length;
  const sum = grades.reduce((acc, g) => acc + g.value, 0);

  let rawNeededOne: number;
  if (
    typeof customNextWeightPercent === 'number' &&
    customNextWeightPercent > 0 &&
    customNextWeightPercent < 100
  ) {
    const w = customNextWeightPercent / 100;
    rawNeededOne = (target - currentRaw * (1 - w)) / w;
  } else {
    // Exact equal-weight formula: (sum + X) / (n + 1) >= 3.95 => X = 3.95 * (n + 1) - sum
    rawNeededOne = target * (n + 1) - sum;
  }

  const neededOneDisplay = Math.max(1.0, ceilOneDecimal(rawNeededOne));

  if (rawNeededOne <= 7.0 + 1e-9) {
    const clampedOne = Math.min(7.0, neededOneDisplay);
    return {
      targetAverage: 4.0,
      neededOneGrade: clampedOne,
      isPossibleInOne: true,
      neededTwoGrades: null,
      neededGradesCount: 1,
      neededMultiGradeValue: null,
      message:
        rawNeededOne <= 1.0
          ? 'Ya aseguras promedio 4,0 incluso sacando un 1,0 en tu próxima evaluación.'
          : `Necesitas al menos un ${formatChilean(clampedOne)} en tu próxima evaluación para llegar a promedio 4,0.`,
    };
  }

  // Not possible with 1 grade (> 7.0): compute Y for 2+ equal-weight grades
  const rawNeededTwo = (target * (n + 2) - sum) / 2;
  const neededTwoDisplay = ceilOneDecimal(rawNeededTwo);

  let k = 2;
  let yMulti = rawNeededTwo;
  while (yMulti > 7.0 + 1e-9 && k < 12) {
    k += 1;
    yMulti = (target * (n + k) - sum) / k;
  }
  const multiDisplay = Math.min(7.0, ceilOneDecimal(yMulti));

  const neededOneOverSeven = ceilOneDecimal(rawNeededOne);
  const twoOrMoreMessage =
    rawNeededTwo <= 7.0 + 1e-9
      ? `No alcanza con 1 sola nota (necesitarías un ${formatChilean(neededOneOverSeven)}); necesitarás al menos 2 notas sobre ${formatChilean(neededTwoDisplay)} para subir este ramo.`
      : `No alcanza con 1 sola nota (necesitarías un ${formatChilean(neededOneOverSeven)}); necesitarás al menos ${k} notas sobre ${formatChilean(multiDisplay)} para subir este ramo a 4,0.`;

  return {
    targetAverage: 4.0,
    neededOneGrade: neededOneOverSeven,
    isPossibleInOne: false,
    neededTwoGrades: rawNeededTwo <= 7.0 + 1e-9 ? neededTwoDisplay : multiDisplay,
    neededGradesCount: k,
    neededMultiGradeValue: multiDisplay,
    message: twoOrMoreMessage,
  };
}

/**
 * Determine which semester to inspect for recovery calculations when in Annual vs Semester mode.
 */
export function getTargetGradesForCalculation(
  summary: SubjectSummary,
  period: ViewPeriod
): { semester: SemesterId; grades: GradeEntry[]; targetLabel: string } {
  if (period === 'sem1') {
    return { semester: 'sem1', grades: summary.subject.sem1, targetLabel: '1° Semestre' };
  }
  if (period === 'sem2') {
    return { semester: 'sem2', grades: summary.subject.sem2, targetLabel: '2° Semestre' };
  }
  // In annual view: if sem1 & sem2 both have grades, to reach annual 4.0 (>= 3.95),
  // calculate against sem2 (the active closing semester) to lift sem2 average enough that round((sem1 + sem2)/2) >= 4.0
  if (summary.subject.sem2.length > 0 || summary.subject.sem1.length === 0) {
    return { semester: 'sem2', grades: summary.subject.sem2, targetLabel: '2° Semestre' };
  }
  return { semester: 'sem1', grades: summary.subject.sem1, targetLabel: '1° Semestre' };
}

/**
 * In Annual view when Sem 1 is closed and Sem 2 is active, calculate what Sem 2 grade is needed
 * so the ANNUAL average reaches 4.0 (or if Sem 1 is empty, same as Sem 2 reaching 4.0).
 */
export function calculateAnnualRecoveryForSubject(
  summary: SubjectSummary,
  period: ViewPeriod,
  customWeightPercent?: number | null
): NeededGradeCalculation {
  if (period !== 'annual' || summary.sem1.average === null || summary.sem2.average === null) {
    const grades =
      period === 'sem1'
        ? summary.subject.sem1
        : period === 'sem2'
        ? summary.subject.sem2
        : summary.subject.sem2.length > 0
        ? summary.subject.sem2
        : summary.subject.sem1;
    return calculateNeededGrade(grades, customWeightPercent);
  }

  // Both sem1 and sem2 exist in Annual mode:
  // Annual average = roundChilean((sem1Avg + sem2AvgRounded) / 2).
  // Find minimum target sem2AvgRounded such that roundChilean((sem1Avg + sem2AvgRounded) / 2) >= 4.0:
  const sem1Avg = summary.sem1.average;
  let minSem2Avg = 7.1;
  for (let candidate = 10; candidate <= 70; candidate += 1) {
    const sem2Candidate = candidate / 10;
    if (roundChilean((sem1Avg + sem2Candidate) / 2) >= 4.0) {
      minSem2Avg = sem2Candidate;
      break;
    }
  }

  if (minSem2Avg > 7.0) {
    return {
      targetAverage: 4.0,
      neededOneGrade: 7.5,
      isPossibleInOne: false,
      neededTwoGrades: null,
      neededGradesCount: 2,
      neededMultiGradeValue: 7.0,
      message: `Con promedio ${formatChilean(sem1Avg)} en 1° Semestre, incluso un 7,0 en 2° Semestre no alcanza promedio anual 4,0.`,
    };
  }

  // Threshold for sem2 raw average to round to minSem2Avg is (minSem2Avg - 0.05)
  const targetRawSem2 = minSem2Avg - 0.05;
  const grades = summary.subject.sem2;
  const n = grades.length;
  const sum = grades.reduce((acc, g) => acc + g.value, 0);
  const currentRaw = calculateSemesterAverage(grades).rawAverage ?? 4.0;

  let rawNeededOne: number;
  if (
    typeof customWeightPercent === 'number' &&
    customWeightPercent > 0 &&
    customWeightPercent < 100
  ) {
    const w = customWeightPercent / 100;
    rawNeededOne = (targetRawSem2 - currentRaw * (1 - w)) / w;
  } else {
    rawNeededOne = targetRawSem2 * (n + 1) - sum;
  }

  const neededOneDisplay = Math.max(1.0, ceilOneDecimal(rawNeededOne));
  if (rawNeededOne <= 7.0 + 1e-9) {
    const clampedOne = Math.min(7.0, neededOneDisplay);
    return {
      targetAverage: 4.0,
      neededOneGrade: clampedOne,
      isPossibleInOne: true,
      neededTwoGrades: null,
      neededGradesCount: 1,
      neededMultiGradeValue: null,
      message: `Para que tu promedio anual suba a 4,0 (necesitas ${formatChilean(minSem2Avg)} en 2° Semestre), saca al menos un ${formatChilean(clampedOne)} en tu próxima nota.`,
    };
  }

  const rawNeededTwo = (targetRawSem2 * (n + 2) - sum) / 2;
  const neededTwoDisplay = ceilOneDecimal(rawNeededTwo);
  let k = 2;
  let yMulti = rawNeededTwo;
  while (yMulti > 7.0 + 1e-9 && k < 12) {
    k += 1;
    yMulti = (targetRawSem2 * (n + k) - sum) / k;
  }
  const multiDisplay = Math.min(7.0, ceilOneDecimal(yMulti));
  const neededOneOverSeven = ceilOneDecimal(rawNeededOne);

  return {
    targetAverage: 4.0,
    neededOneGrade: neededOneOverSeven,
    isPossibleInOne: false,
    neededTwoGrades: rawNeededTwo <= 7.0 + 1e-9 ? neededTwoDisplay : multiDisplay,
    neededGradesCount: k,
    neededMultiGradeValue: multiDisplay,
    message:
      rawNeededTwo <= 7.0 + 1e-9
        ? `No alcanza con 1 sola nota (necesitarías un ${formatChilean(neededOneOverSeven)}); necesitarás al menos 2 notas sobre ${formatChilean(neededTwoDisplay)} en 2° Semestre para subir el anual.`
        : `No alcanza con 1 sola nota (necesitarías un ${formatChilean(neededOneOverSeven)}); necesitarás al menos ${k} notas sobre ${formatChilean(multiDisplay)} en 2° Semestre.`,
  };
}

/**
 * Generate Strategic Path to Pass under Decreto 67.
 */
export function generateStrategicPath(
  summaries: SubjectSummary[],
  evaluation: Decreto67Evaluation,
  period: ViewPeriod
): StrategicOption[] {
  if (evaluation.isPassing || !evaluation.hasGrades) return [];

  const options: StrategicOption[] = [];
  const gradedCount = evaluation.passingCount + evaluation.failingCount;
  const failingSorted = [...evaluation.failingSubjects].sort(
    (a, b) => (b.activeAverage || 0) - (a.activeAverage || 0)
  );

  const easiestFailing = failingSorted[0];
  const easiestCalc = easiestFailing
    ? calculateAnnualRecoveryForSubject(easiestFailing, period)
    : null;

  if (evaluation.failingCount === 1 && evaluation.generalAverage !== null) {
    const gapTo45 = Math.max(0.1, roundChilean((4.45 * gradedCount) - gradedCount * evaluation.generalAverage));
    const totalDecimasNeeded = Math.max(
      1,
      Math.ceil((4.45 * gradedCount - summaries.filter((s) => s.activeAverage !== null).reduce((a, b) => a + (b.activeAverage || 0), 0)) * 10)
    );

    if (easiestFailing && easiestCalc) {
      options.push({
        id: 'lift-1-to-4',
        title: `Opción A: Subir ${easiestFailing.subject.name} a 4,0`,
        description: easiestCalc.isPossibleInOne
          ? `Es el camino más directo: con un ${formatChilean(easiestCalc.neededOneGrade)} en la próxima evaluación quedas con 0 rojos y apruebas automáticamente (promedio ≥ 4,0).`
          : `Requiere al menos ${easiestCalc.neededGradesCount} notas sobre ${formatChilean(easiestCalc.neededMultiGradeValue)} en ${easiestFailing.subject.name}.`,
        difficulty: easiestCalc.isPossibleInOne ? 'Recomendado' : 'Alternativa',
      });
    }

    options.push({
      id: 'lift-avg-45',
      title: 'Opción B: Subir tu Promedio General a 4,5',
      description: `Decreto 67 permite pasar con 1 rojo si tu promedio general es ≥ 4,5. Te faltan ${totalDecimasNeeded} décimas repartidas entre todas tus asignaturas (aprox. +${formatChilean(gapTo45 / gradedCount)} por ramo).`,
      difficulty: easiestCalc && !easiestCalc.isPossibleInOne ? 'Recomendado' : 'Alternativa',
    });
  } else if (evaluation.failingCount === 2 && evaluation.generalAverage !== null) {
    const totalDecimasTo50 = Math.max(
      1,
      Math.ceil((4.95 * gradedCount - summaries.filter((s) => s.activeAverage !== null).reduce((a, b) => a + (b.activeAverage || 0), 0)) * 10)
    );
    const need45AfterLiftingOne = evaluation.generalAverage >= 4.5;

    if (easiestFailing && easiestCalc) {
      options.push({
        id: 'lift-1-of-2',
        title: `Opción A: Salvar ${easiestFailing.subject.name} (quedar con 1 rojo)`,
        description: `${
          easiestCalc.isPossibleInOne
            ? `Saca un ${formatChilean(easiestCalc.neededOneGrade)} en ${easiestFailing.subject.name} para llegar a 4,0.`
            : easiestCalc.message
        } Al quedar con 1 solo rojo, el mínimo exigido de promedio general baja de 5,0 a 4,5${
          need45AfterLiftingOne ? ' (que ya cumples).' : '.'
        }`,
        difficulty: 'Recomendado',
      });
    }

    options.push({
      id: 'lift-avg-50',
      title: 'Opción B: Subir tu Promedio General a 5,0',
      description: `Si mantienes los 2 ramos rojos, Decreto 67 exige promedio general ≥ 5,0. Necesitas sumar ${totalDecimasTo50} décimas entre todos tus promedios (hoy tienes ${formatChilean(evaluation.generalAverage)}).`,
      difficulty: 'Alternativa',
    });
  } else if (evaluation.failingCount >= 3) {
    const mustSaveCount = evaluation.failingCount - 2;
    const subjectsToFocus = failingSorted.slice(0, mustSaveCount).map((s) => s.subject.name);

    options.push({
      id: 'must-reduce-rojos',
      title: `Prioridad Crítica: Bajar de ${evaluation.failingCount} a máximo 2 ramos rojos`,
      description: `Con 3 o más ramos bajo 4,0 repites sin importar tu promedio general. Debes aprobar al menos ${mustSaveCount} ${
        mustSaveCount === 1 ? 'asignatura' : 'asignaturas'
      } (las más cercanas son: ${subjectsToFocus.join(' y ')}).`,
      difficulty: 'Crítico',
    });

    if (easiestFailing && easiestCalc) {
      options.push({
        id: 'first-target',
        title: `Primer paso: ${easiestFailing.subject.name} (${formatChilean(easiestFailing.activeAverage)})`,
        description: easiestCalc.message,
        difficulty: 'Recomendado',
      });
    }
  }

  return options;
}
