import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Compass,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  Decreto67Evaluation,
  HypotheticalGrade,
  SemesterId,
  Subject,
  SubjectSummary,
  ViewPeriod,
} from '../types/academic';
import {
  applyHypotheticalGrades,
  calculateAnnualRecoveryForSubject,
  evaluateDecreto67,
  formatChilean,
  generateStrategicPath,
  parseChileanGradeInput,
  summarizeSubjects,
} from '../utils/decreto67';

interface SmartRecoverySectionProps {
  subjects: Subject[];
  summaries: SubjectSummary[];
  evaluation: Decreto67Evaluation;
  activePeriod: ViewPeriod;
  onApplyHypotheticalsToReal?: (hypotheticals: HypotheticalGrade[]) => void;
}

export const SmartRecoverySection: React.FC<SmartRecoverySectionProps> = ({
  subjects,
  summaries,
  evaluation,
  activePeriod,
  onApplyHypotheticalsToReal,
}) => {
  // Optional customizable weight per subject for the "What Grade Do I Need?" formula
  const [customWeights, setCustomWeights] = useState<Record<string, string>>({});

  // Interactive "¿Qué pasa si...?" hypothetical grades state
  const [hypotheticals, setHypotheticals] = useState<HypotheticalGrade[]>([]);
  const [simSubjectId, setSimSubjectId] = useState<string>(
    evaluation.failingSubjects[0]?.subject.id || subjects[0]?.id || ''
  );
  const [simSemester, setSimSemester] = useState<SemesterId>(
    activePeriod === 'sem1' ? 'sem1' : 'sem2'
  );
  const [simGradeInput, setSimGradeInput] = useState<string>('5,5');
  const [simWeightInput, setSimWeightInput] = useState<string>('');
  const [simError, setSimError] = useState<string>('');

  const failingSubjects = evaluation.failingSubjects;
  const strategicOptions = useMemo(
    () => generateStrategicPath(summaries, evaluation, activePeriod),
    [summaries, evaluation, activePeriod]
  );

  // Live simulated state merging real subjects + hypothetical grades
  const simulatedSubjects = useMemo(
    () => applyHypotheticalGrades(subjects, hypotheticals),
    [subjects, hypotheticals]
  );
  const simulatedSummaries = useMemo(
    () => summarizeSubjects(simulatedSubjects, activePeriod),
    [simulatedSubjects, activePeriod]
  );
  const simulatedEvaluation = useMemo(
    () => evaluateDecreto67(simulatedSummaries, activePeriod),
    [simulatedSummaries, activePeriod]
  );

  const selectedSimSubjectId =
    subjects.some((s) => s.id === simSubjectId) ? simSubjectId : subjects[0]?.id || '';

  const handleAddHypothetical = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSimSubjectId) return;
    const parsed = parseChileanGradeInput(simGradeInput);
    if (parsed === null) {
      setSimError('Ingresa una nota simulada válida entre 1,0 y 7,0.');
      return;
    }

    let parsedWeight: number | undefined;
    if (simWeightInput.trim() !== '') {
      const w = Number(simWeightInput.trim().replace(',', '.'));
      if (!Number.isFinite(w) || w <= 0 || w > 100) {
        setSimError('El porcentaje debe estar entre 1 y 100.');
        return;
      }
      parsedWeight = Math.round(w);
    }

    setHypotheticals((prev) => [
      ...prev,
      {
        id: `hyp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        subjectId: selectedSimSubjectId,
        semester: activePeriod === 'annual' ? simSemester : activePeriod,
        value: parsed,
        weightPercent: parsedWeight,
      },
    ]);
    setSimError('');
  };

  const handleQuickSliderSimulate = (subjectId: string, value: number) => {
    const targetSem: SemesterId = activePeriod === 'sem1' ? 'sem1' : 'sem2';
    setHypotheticals((prev) => {
      const existingIdx = prev.findIndex(
        (h) => h.subjectId === subjectId && h.label === 'Slider rápido'
      );
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], value, semester: targetSem };
        return next;
      }
      return [
        ...prev,
        {
          id: `hyp-slider-${subjectId}`,
          subjectId,
          semester: targetSem,
          value,
          label: 'Slider rápido',
        },
      ];
    });
  };

  const flippedToPassing =
    !evaluation.isPassing && simulatedEvaluation.isPassing && hypotheticals.length > 0;

  return (
    <section className="space-y-6" aria-label="Simulador de Notas Faltantes y Recuperación">
      {/* Recovery Breakdown for Failing Subjects */}
      {failingSubjects.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-[#EF4444] shrink-0">
                <Calculator className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  ¿Qué nota me falta para pasar cada ramo rojo?
                </h2>
                <p className="text-xs text-slate-500">
                  Cálculo exacto para alcanzar promedio 3,95 (que aproxima a 4,0 en Chile)
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {failingSubjects.map((item) => {
              const weightStr = customWeights[item.subject.id] ?? '';
              const weightNum =
                weightStr.trim() !== ''
                  ? Number(weightStr.trim().replace(',', '.'))
                  : null;
              const validWeight =
                weightNum !== null && Number.isFinite(weightNum) && weightNum > 0 && weightNum < 100
                  ? weightNum
                  : null;

              const calc = calculateAnnualRecoveryForSubject(item, activePeriod, validWeight);
              const simSliderEntry = hypotheticals.find(
                (h) => h.subjectId === item.subject.id && h.label === 'Slider rápido'
              );
              const sliderVal = simSliderEntry?.value ?? (calc.isPossibleInOne ? calc.neededOneGrade : 6.0);

              return (
                <div
                  key={item.subject.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-slate-900 truncate">
                        {item.subject.name}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Promedio actual:{' '}
                        <strong className="text-[#EF4444] tabular-nums">
                          {formatChilean(item.activeAverage)}
                        </strong>
                        {' · '}
                        {item.activeGrades.length} notas registradas
                      </p>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums border ${
                        calc.isPossibleInOne
                          ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                          : 'bg-red-50 text-[#EF4444] border-red-200'
                      }`}
                    >
                      {calc.isPossibleInOne
                        ? `Meta: ${formatChilean(calc.neededOneGrade)}`
                        : `Requiere ${calc.neededGradesCount} notas`}
                    </span>
                  </div>

                  {/* Exact message */}
                  <div
                    className={`rounded-lg p-3 text-xs leading-relaxed border ${
                      calc.isPossibleInOne
                        ? 'bg-white border-slate-200 text-slate-700'
                        : 'bg-red-50/80 border-red-200 text-red-900 font-medium'
                    }`}
                  >
                    {calc.message}
                  </div>

                  {/* Optional custom weight input + Quick Slider */}
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pt-1">
                    <div className="sm:col-span-5 flex items-center gap-2">
                      <label
                        htmlFor={`weight-${item.subject.id}`}
                        className="text-[11px] font-medium text-slate-600 whitespace-nowrap"
                      >
                        Peso próxima nota:
                      </label>
                      <div className="relative w-20">
                        <input
                          id={`weight-${item.subject.id}`}
                          type="text"
                          inputMode="numeric"
                          value={weightStr}
                          onChange={(e) =>
                            setCustomWeights((prev) => ({
                              ...prev,
                              [item.subject.id]: e.target.value,
                            }))
                          }
                          placeholder="Igual"
                          className="w-full h-8 px-2 pr-5 rounded-lg bg-white border border-slate-300 text-xs tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                        <span className="text-[11px] text-slate-400 absolute right-2 top-1.5">%</span>
                      </div>
                    </div>

                    <div className="sm:col-span-7 flex items-center gap-2">
                      <span className="text-[11px] font-medium text-slate-600 whitespace-nowrap">
                        Probar: <strong className="text-[#1D4ED8] tabular-nums">{formatChilean(sliderVal)}</strong>
                      </span>
                      <input
                        type="range"
                        min="1.0"
                        max="7.0"
                        step="0.1"
                        value={sliderVal}
                        aria-label={`Probar nota simulada en ${item.subject.name}`}
                        onChange={(e) =>
                          handleQuickSliderSimulate(item.subject.id, Number(e.target.value))
                        }
                        className="chilean-slider flex-1"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Strategic Path to Pass (Decreto 67) */}
      {strategicOptions.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600 shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Ruta Estratégica para Pasar de Curso
              </h2>
              <p className="text-xs text-slate-500">
                Comparación de caminos posibles según Decreto 67 Mineduc
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {strategicOptions.map((opt) => (
              <div
                key={opt.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">{opt.title}</h3>
                  <span
                    className={`shrink-0 text-[11px] font-bold px-2 py-0.5 rounded-md ${
                      opt.difficulty === 'Crítico'
                        ? 'bg-red-100 text-[#EF4444]'
                        : opt.difficulty === 'Recomendado'
                        ? 'bg-emerald-100 text-[#10B981]'
                        : 'bg-blue-100 text-[#1D4ED8]'
                    }`}
                  >
                    {opt.difficulty}
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">{opt.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive "¿Qué pasa si...?" Simulator */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-[#1D4ED8] shrink-0">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Simulador ¿Qué pasa si...?
              </h2>
              <p className="text-xs text-slate-500">
                Agrega notas hipotéticas en cualquier ramo y comprueba en tiempo real si cambias tu estado a PASANDO DE CURSO.
              </p>
            </div>
          </div>

          {hypotheticals.length > 0 && (
            <button
              type="button"
              onClick={() => setHypotheticals([])}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition-colors min-h-[40px] self-start sm:self-auto"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar simulación ({hypotheticals.length})</span>
            </button>
          )}
        </div>

        {/* Comparison Banner: Real vs Simulated */}
        <div
          className={`rounded-xl border p-4 transition-colors ${
            simulatedEvaluation.isPassing
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-red-50/70 border-red-200'
          }`}
        >
          <div className="grid grid-cols-1 md:grid-cols-11 gap-4 items-center">
            <div className="md:col-span-5 bg-white/80 rounded-xl p-3.5 border border-slate-200/70">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Estado Real Actual
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-extrabold tabular-nums text-slate-900">
                  {formatChilean(evaluation.generalAverage)}
                </span>
                <span
                  className={`text-xs font-bold ${
                    evaluation.isPassing ? 'text-[#10B981]' : 'text-[#EF4444]'
                  }`}
                >
                  {evaluation.failingCount} {evaluation.failingCount === 1 ? 'rojo' : 'rojos'} ·{' '}
                  {evaluation.isPassing ? 'Pasando' : 'En Riesgo'}
                </span>
              </div>
            </div>

            <div className="md:col-span-1 flex justify-center text-slate-400">
              <ArrowRight className="w-5 h-5 rotate-90 md:rotate-0" />
            </div>

            <div className="md:col-span-5 bg-white rounded-xl p-3.5 border border-slate-200 shadow-xs">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
                Proyección Simulada
              </span>
              <div className="flex items-baseline justify-between mt-1">
                <span className="text-2xl font-extrabold tabular-nums text-slate-900">
                  {formatChilean(simulatedEvaluation.generalAverage)}
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-bold ${
                    simulatedEvaluation.isPassing ? 'text-[#10B981]' : 'text-[#EF4444]'
                  }`}
                >
                  {simulatedEvaluation.isPassing ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <AlertTriangle className="w-4 h-4" />
                  )}
                  <span>
                    {simulatedEvaluation.failingCount}{' '}
                    {simulatedEvaluation.failingCount === 1 ? 'rojo' : 'rojos'} ·{' '}
                    {simulatedEvaluation.isPassing ? 'PASANDO DE CURSO' : 'REPITIENDO / RIESGO'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs font-medium text-slate-700 mt-3">
            {flippedToPassing
              ? '¡Cambio logrado! Con estas notas hipotéticas tu situación cambia de EN RIESGO a ¡ESTÁS PASANDO DE CURSO! bajo Decreto 67.'
              : simulatedEvaluation.reason}
          </p>
        </div>

        {/* Add Hypothetical Grade Form */}
        <form
          onSubmit={handleAddHypothetical}
          className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end bg-slate-50 rounded-xl border border-slate-200 p-3.5"
        >
          <div className="sm:col-span-4 space-y-1">
            <label htmlFor="sim-subject" className="block text-xs font-semibold text-slate-700">
              Asignatura
            </label>
            <select
              id="sim-subject"
              value={selectedSimSubjectId}
              onChange={(e) => setSimSubjectId(e.target.value)}
              className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            >
              {subjects.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.name}
                </option>
              ))}
            </select>
          </div>

          {activePeriod === 'annual' && (
            <div className="sm:col-span-2 space-y-1">
              <label htmlFor="sim-semester" className="block text-xs font-semibold text-slate-700">
                Semestre
              </label>
              <select
                id="sim-semester"
                value={simSemester}
                onChange={(e) => setSimSemester(e.target.value as SemesterId)}
                className="w-full h-11 px-2.5 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              >
                <option value="sem1">1° Sem</option>
                <option value="sem2">2° Sem</option>
              </select>
            </div>
          )}

          <div className={`${activePeriod === 'annual' ? 'sm:col-span-2' : 'sm:col-span-3'} space-y-1`}>
            <label htmlFor="sim-grade" className="block text-xs font-semibold text-slate-700">
              Nota hipotética
            </label>
            <input
              id="sim-grade"
              type="text"
              inputMode="decimal"
              value={simGradeInput}
              onChange={(e) => {
                setSimGradeInput(e.target.value);
                setSimError('');
              }}
              placeholder="Ej: 5,5"
              className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm font-bold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label htmlFor="sim-weight" className="block text-xs font-semibold text-slate-700">
              Peso % (opc.)
            </label>
            <input
              id="sim-weight"
              type="text"
              inputMode="numeric"
              value={simWeightInput}
              onChange={(e) => setSimWeightInput(e.target.value)}
              placeholder="Igual"
              className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div className={`${activePeriod === 'annual' ? 'sm:col-span-2' : 'sm:col-span-3'}`}>
            <button
              type="submit"
              className="w-full h-11 px-4 rounded-lg bg-[#1D4ED8] text-white text-sm font-semibold hover:bg-blue-800 transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Simular</span>
            </button>
          </div>

          {simError && (
            <p className="sm:col-span-12 text-xs text-[#EF4444] font-medium">{simError}</p>
          )}
        </form>

        {/* Active Hypothetical Grades List */}
        {hypotheticals.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Notas hipotéticas activas ({hypotheticals.length})
              </h3>
              {onApplyHypotheticalsToReal && (
                <button
                  type="button"
                  onClick={() => {
                    onApplyHypotheticalsToReal(hypotheticals);
                    setHypotheticals([]);
                  }}
                  className="text-xs font-semibold text-[#10B981] hover:text-emerald-700 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 transition-colors"
                >
                  Guardar notas simuladas en mis ramos reales
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {hypotheticals.map((h) => {
                const sub = subjects.find((s) => s.id === h.subjectId);
                const simSubSummary = simulatedSummaries.find(
                  (s) => s.subject.id === h.subjectId
                );
                return (
                  <div
                    key={h.id}
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-slate-800"
                  >
                    <span className="font-semibold">{sub?.name || 'Ramo'}:</span>
                    <span className="font-bold tabular-nums text-[#1D4ED8]">
                      {formatChilean(h.value)}
                    </span>
                    {h.weightPercent && (
                      <span className="text-slate-500">({h.weightPercent}%)</span>
                    )}
                    {simSubSummary && (
                      <span className="text-slate-500">
                        → Prom.{' '}
                        <strong
                          className={`tabular-nums ${
                            simSubSummary.isFailing ? 'text-[#EF4444]' : 'text-[#10B981]'
                          }`}
                        >
                          {formatChilean(simSubSummary.activeAverage)}
                        </strong>
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Eliminar nota simulada"
                      onClick={() =>
                        setHypotheticals((prev) => prev.filter((item) => item.id !== h.id))
                      }
                      className="p-0.5 text-slate-400 hover:text-[#EF4444]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
