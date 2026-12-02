import React, { useState } from 'react';
import { Check, Pencil, Plus, Trash2, X } from 'lucide-react';
import { GradeEntry, SemesterId, SubjectSummary, ViewPeriod } from '../types/academic';
import { formatChilean, parseChileanGradeInput } from '../utils/decreto67';

interface SubjectCardProps {
  summary: SubjectSummary;
  activePeriod: ViewPeriod;
  onAddGrade: (
    subjectId: string,
    semester: SemesterId,
    grade: Omit<GradeEntry, 'id' | 'createdAt'>
  ) => Promise<void> | void;
  onDeleteGrade: (subjectId: string, semester: SemesterId, gradeId: string) => Promise<void> | void;
  onRenameSubject: (subjectId: string, nextName: string, nextTeacher?: string) => Promise<void> | void;
  onDeleteSubject: (subjectId: string) => Promise<void> | void;
}

export const SubjectCard: React.FC<SubjectCardProps> = ({
  summary,
  activePeriod,
  onAddGrade,
  onDeleteGrade,
  onRenameSubject,
  onDeleteSubject,
}) => {
  const { subject, sem1, sem2, activeAverage, isFailing, isProjectedAnnual } = summary;

  const [isAdding, setIsAdding] = useState(false);
  const [isSubmittingGrade, setIsSubmittingGrade] = useState(false);
  const [gradeText, setGradeText] = useState('');
  const [evalLabel, setEvalLabel] = useState('');
  const [weightText, setWeightText] = useState('');
  const [targetSemester, setTargetSemester] = useState<SemesterId>(
    activePeriod === 'sem1' ? 'sem1' : 'sem2'
  );
  const [inputError, setInputError] = useState('');

  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editName, setEditName] = useState(subject.name);
  const [editTeacher, setEditTeacher] = useState(subject.teacher || '');

  const effectiveSemester: SemesterId =
    activePeriod === 'annual' ? targetSemester : activePeriod;

  const displayedGrades: Array<{ grade: GradeEntry; semester: SemesterId }> =
    activePeriod === 'sem1'
      ? subject.sem1.map((g) => ({ grade: g, semester: 'sem1' }))
      : activePeriod === 'sem2'
      ? subject.sem2.map((g) => ({ grade: g, semester: 'sem2' }))
      : [
          ...subject.sem1.map((g) => ({ grade: g, semester: 'sem1' as const })),
          ...subject.sem2.map((g) => ({ grade: g, semester: 'sem2' as const })),
        ];

  const handleOpenAdd = () => {
    setTargetSemester(activePeriod === 'sem1' ? 'sem1' : 'sem2');
    setIsAdding(true);
    setInputError('');
  };

  const handleSubmitGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedGrade = parseChileanGradeInput(gradeText);
    if (parsedGrade === null) {
      setInputError('Ingresa una nota válida entre 1,0 y 7,0 (puedes usar coma o punto).');
      return;
    }

    let parsedWeight: number | undefined;
    if (weightText.trim() !== '') {
      const w = Number(weightText.trim().replace(',', '.'));
      if (!Number.isFinite(w) || w <= 0 || w > 100) {
        setInputError('La ponderación debe ser un porcentaje entre 1 y 100.');
        return;
      }
      parsedWeight = Math.round(w);
    }

    setIsSubmittingGrade(true);
    try {
      await onAddGrade(subject.id, effectiveSemester, {
        value: parsedGrade,
        label: evalLabel.trim() || undefined,
        weightPercent: parsedWeight,
      });

      setGradeText('');
      setEvalLabel('');
      setWeightText('');
      setInputError('');
      setIsAdding(false);
    } finally {
      setIsSubmittingGrade(false);
    }
  };

  const handleSaveSubjectEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    onRenameSubject(subject.id, editName.trim(), editTeacher.trim() || undefined);
    setIsEditingSubject(false);
  };

  const avgBadgeStyles =
    activeAverage === null
      ? 'bg-slate-100 text-slate-500 border-slate-200'
      : isFailing
      ? 'bg-red-50 text-[#EF4444] border-red-200'
      : 'bg-emerald-50 text-[#10B981] border-emerald-200';

  return (
    <article className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 flex flex-col justify-between gap-4 transition-shadow hover:shadow-md">
      {/* Header Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {isEditingSubject ? (
            <form onSubmit={handleSaveSubjectEdit} className="space-y-2">
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                placeholder="Nombre de la asignatura"
                autoFocus
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={editTeacher}
                  onChange={(e) => setEditTeacher(e.target.value)}
                  className="flex-1 h-9 px-2.5 rounded-lg border border-slate-300 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  placeholder="Profesor/a (opcional)"
                />
                <button
                  type="submit"
                  aria-label="Guardar asignatura"
                  className="h-9 w-9 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center hover:bg-blue-800 shrink-0"
                >
                  <Check className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Cancelar edición"
                  onClick={() => {
                    setEditName(subject.name);
                    setEditTeacher(subject.teacher || '');
                    setIsEditingSubject(false);
                  }}
                  className="h-9 w-9 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div className="flex items-center gap-1.5">
                <h3 className="text-base font-bold text-slate-900 truncate">{subject.name}</h3>
                <button
                  type="button"
                  onClick={() => setIsEditingSubject(true)}
                  aria-label={`Editar ${subject.name}`}
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors shrink-0"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteSubject(subject.id)}
                  aria-label={`Eliminar ${subject.name}`}
                  className="p-1.5 text-slate-400 hover:text-[#EF4444] rounded-lg transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {subject.teacher ? `${subject.teacher} · ` : ''}
                {displayedGrades.length}{' '}
                {displayedGrades.length === 1 ? 'evaluación' : 'evaluaciones'}
                {activePeriod === 'annual' && (
                  <>
                    {' · '}1° Sem: <span className="tabular-nums font-medium">{formatChilean(sem1.average)}</span>
                    {' · '}2° Sem: <span className="tabular-nums font-medium">{formatChilean(sem2.average)}</span>
                  </>
                )}
              </p>
              {activePeriod === 'annual' && isProjectedAnnual && (
                <p className="text-[11px] font-medium text-amber-700 mt-0.5">
                  Proyección anual usando semestre con notas
                </p>
              )}
            </div>
          )}
        </div>

        {/* Average Box */}
        <div
          className={`shrink-0 min-w-[74px] px-3 py-1.5 rounded-xl border text-center ${avgBadgeStyles}`}
        >
          <span className="block text-[10px] font-semibold uppercase tracking-wide">
            {isFailing ? 'Rojo' : activeAverage !== null ? 'Promedio' : 'Sin notas'}
          </span>
          <span className="block text-xl font-extrabold tabular-nums leading-tight">
            {formatChilean(activeAverage)}
          </span>
        </div>
      </div>

      {/* Grades List (Interactive Grade Pills) */}
      <div className="space-y-2">
        {displayedGrades.length === 0 ? (
          <p className="text-xs text-slate-400 py-1">
            No hay notas ingresadas en este período.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            {displayedGrades.map(({ grade, semester }) => {
              const isGradeFail = grade.value < 4.0;
              return (
                <button
                  key={grade.id}
                  type="button"
                  onClick={() => onDeleteGrade(subject.id, semester, grade.id)}
                  title={`Eliminar nota ${formatChilean(grade.value)}${
                    grade.label ? ` (${grade.label})` : ''
                  }`}
                  aria-label={`Eliminar nota ${formatChilean(grade.value)} ${
                    grade.label ? grade.label : ''
                  }`}
                  className={`group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border text-xs font-bold tabular-nums transition-colors min-h-[34px] ${
                    isGradeFail
                      ? 'bg-red-50 text-[#EF4444] border-red-200 hover:bg-red-100'
                      : 'bg-blue-50 text-[#1D4ED8] border-blue-200 hover:bg-blue-100'
                  }`}
                >
                  <span>{formatChilean(grade.value)}</span>
                  {grade.label && (
                    <span className="font-medium opacity-80 max-w-[96px] truncate">
                      · {grade.label}
                    </span>
                  )}
                  {grade.weightPercent && (
                    <span className="font-semibold opacity-75">({grade.weightPercent}%)</span>
                  )}
                  {activePeriod === 'annual' && (
                    <span className="text-[10px] font-semibold opacity-65">
                      {semester === 'sem1' ? 'S1' : 'S2'}
                    </span>
                  )}
                  <X className="w-3 h-3 opacity-55 group-hover:opacity-100 shrink-0" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Inline Add Grade */}
      {isAdding ? (
        <form
          onSubmit={handleSubmitGrade}
          className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">Nueva calificación</span>
            {activePeriod === 'annual' && (
              <div className="inline-flex rounded-lg bg-slate-200/70 p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setTargetSemester('sem1')}
                  className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                    targetSemester === 'sem1'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  1° Sem
                </button>
                <button
                  type="button"
                  onClick={() => setTargetSemester('sem2')}
                  className={`px-2 py-1 rounded-md font-semibold transition-colors ${
                    targetSemester === 'sem2'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  2° Sem
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-4">
              <input
                type="text"
                inputMode="decimal"
                value={gradeText}
                onChange={(e) => {
                  setGradeText(e.target.value);
                  setInputError('');
                }}
                placeholder="Ej: 5,4"
                aria-label="Nota (1,0 a 7,0)"
                className="w-full h-10 px-2.5 rounded-lg bg-white border border-slate-300 text-sm font-bold tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                autoFocus
              />
            </div>
            <div className="col-span-5">
              <input
                type="text"
                value={evalLabel}
                onChange={(e) => setEvalLabel(e.target.value)}
                placeholder="Nombre (opc.)"
                aria-label="Nombre de evaluación opcional"
                className="w-full h-10 px-2.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div className="col-span-3">
              <input
                type="text"
                inputMode="numeric"
                value={weightText}
                onChange={(e) => setWeightText(e.target.value)}
                placeholder="% opc."
                aria-label="Ponderación en porcentaje opcional"
                className="w-full h-10 px-2 rounded-lg bg-white border border-slate-300 text-xs tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Quick grade shortcuts */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1">
              {['3,5', '4,0', '5,0', '6,0', '7,0'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setGradeText(preset);
                    setInputError('');
                  }}
                  className="px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-[#1D4ED8] text-[11px] font-semibold tabular-nums text-slate-700"
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setIsAdding(false);
                  setInputError('');
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70 min-h-[36px]"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSubmittingGrade}
                className="px-3 py-1.5 rounded-lg bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors min-h-[36px]"
              >
                {isSubmittingGrade ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>

          {inputError && <p className="text-xs text-[#EF4444] font-medium">{inputError}</p>}
        </form>
      ) : (
        <div className="pt-1 flex items-center justify-between border-t border-slate-100">
          <span className="text-[11px] text-slate-400">
            {displayedGrades.length > 0 ? 'Clic en una nota para eliminarla' : 'Escala 1,0 a 7,0'}
          </span>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold transition-colors min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Agregar nota</span>
          </button>
        </div>
      )}
    </article>
  );
};
