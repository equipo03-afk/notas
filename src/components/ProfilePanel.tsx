import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  RotateCcw,
  Save,
  Scale,
  Sparkles,
  User,
} from 'lucide-react';
import { COURSE_LEVELS } from '../data/chileanSchools';
import { CourseLevel, School, StudentProfile } from '../types/academic';
import { SchoolAutocomplete } from './SchoolAutocomplete';

interface ProfilePanelProps {
  profile: StudentProfile;
  userId?: string | null;
  userEmail?: string | null;
  onUpdateProfile: (next: StudentProfile) => Promise<boolean> | void;
  onLoadSampleData: () => void;
  onResetData: () => void;
  onSignOut?: () => Promise<void>;
  onOpenAuth?: () => void;
  onGoToDashboard?: () => void;
}

export const ProfilePanel: React.FC<ProfilePanelProps> = ({
  profile,
  userId,
  userEmail,
  onUpdateProfile,
  onLoadSampleData,
  onResetData,
  onSignOut,
  onOpenAuth,
  onGoToDashboard,
}) => {
  const [draftName, setDraftName] = useState(profile.name);
  const [draftCourse, setDraftCourse] = useState(profile.course);
  const [draftSchool, setDraftSchool] = useState(profile.school);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setDraftName(profile.name);
    setDraftCourse(profile.course);
    setDraftSchool(profile.school);
  }, [profile]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2600);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const ok = await onUpdateProfile({
        ...profile,
        name: draftName.trim() || 'Estudiante',
        course: draftCourse,
        school: draftSchool,
        customSchoolName: draftSchool.id === 'custom-profile-school' ? draftSchool.name : null,
      });
      if (ok !== false) {
        showToast(userId ? 'Perfil guardado en tu cuenta.' : 'Perfil actualizado.');
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleSchoolSelect = async (school: School) => {
    setDraftSchool(school);
    const ok = await onUpdateProfile({
      ...profile,
      name: draftName.trim() || profile.name,
      course: draftCourse,
      school,
      customSchoolName: school.id === 'custom-profile-school' ? school.name : null,
    });
    if (ok !== false) {
      showToast(`Colegio actualizado: ${school.name}`);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Perfil Escolar y Normativa
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {userId
              ? `Sesión activa (${userEmail || 'Cuenta estudiante'}). Tus datos se respaldan en PostgreSQL.`
              : 'Estás en Modo Invitado (demo local). Regístrate para guardar tus notas en la nube.'}
          </p>
        </div>
        {feedback && (
          <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-semibold text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
            <span>{feedback}</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5"
        >
          <div className="space-y-1.5">
            <label htmlFor="student-name-input" className="text-sm font-semibold text-slate-800">
              Nombre del Estudiante
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                id="student-name-input"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Ej: Martina González"
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>
          </div>

          <SchoolAutocomplete
            selectedSchool={draftSchool}
            userId={userId}
            onSelectSchool={handleSchoolSelect}
          />

          <div className="space-y-1.5">
            <label htmlFor="course-select" className="text-sm font-semibold text-slate-800">
              Curso
            </label>
            <div className="relative flex items-center">
              <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <select
                id="course-select"
                value={draftCourse}
                onChange={(e) => setDraftCourse(e.target.value as CourseLevel)}
                className="w-full h-11 pl-10 pr-8 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent cursor-pointer"
              >
                {!COURSE_LEVELS.includes(draftCourse as CourseLevel) && (
                  <option value={draftCourse}>{draftCourse}</option>
                )}
                {COURSE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#1D4ED8] text-white hover:bg-blue-800 disabled:opacity-60 text-sm font-semibold transition-colors min-h-[44px]"
            >
              {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{isSaving ? 'Guardando...' : 'Guardar perfil'}</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {onGoToDashboard && (
                <button
                  type="button"
                  onClick={onGoToDashboard}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold transition-colors min-h-[44px]"
                >
                  <BookOpen className="w-4 h-4" />
                  <span>Ir a mis notas</span>
                </button>
              )}

              {userId && onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-red-50 text-[#EF4444] hover:bg-red-100 text-xs font-semibold transition-colors min-h-[44px]"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar sesión</span>
                </button>
              ) : (
                onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 text-[#10B981] hover:bg-emerald-100 text-xs font-semibold transition-colors min-h-[44px]"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Iniciar sesión / Crear cuenta</span>
                  </button>
                )
              )}
            </div>
          </div>

          {!userId && (
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onLoadSampleData();
                  showToast('Datos de ejemplo cargados en modo invitado.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-50 text-[#1D4ED8] hover:bg-blue-100 text-xs font-semibold transition-colors min-h-[44px]"
              >
                <Sparkles className="w-4 h-4" />
                <span>Cargar datos de ejemplo</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onResetData();
                  showToast('Notas reiniciadas en modo invitado.');
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold transition-colors min-h-[44px]"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reiniciar datos</span>
              </button>
            </div>
          )}
        </form>

        {/* Decreto 67 Rules Reference */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center text-[#1D4ED8] shrink-0">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Reglas Oficiales Decreto 67</h2>
              <p className="text-xs text-slate-500">Ministerio de Educación de Chile (Mineduc)</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-slate-700">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <p className="font-semibold text-slate-900">Escala de Notas y Aproximación</p>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Escala de <strong>1,0 a 7,0</strong>. Nota mínima de aprobación: <strong>4,0</strong>. El promedio se redondea a 1 decimal (ej: <span className="tabular-nums font-semibold">3,95</span> sube a <span className="tabular-nums font-semibold">4,0</span>).
              </p>
            </div>

            <ul className="space-y-2.5 text-xs text-slate-700">
              <li className="flex items-start gap-2.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#10B981] mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">0 ramos rojos:</strong> Promovido automáticamente con promedio general ≥ 4,0.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#1D4ED8] mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">1 ramo rojo (&lt; 4,0):</strong> Apruebas el año si tu Promedio General es <strong>4,5 o superior</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-block w-2 h-2 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">2 ramos rojos (&lt; 4,0):</strong> Apruebas el año si tu Promedio General es <strong>5,0 o superior</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="inline-block w-2 h-2 rounded-full bg-[#EF4444] mt-1.5 shrink-0" />
                <span>
                  <strong className="text-slate-900">3 o más ramos rojos:</strong> En riesgo / repitencia directa sin importar el promedio general.
                </span>
              </li>
            </ul>

            <p className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Nota: Además de las calificaciones, el Decreto 67 exige al menos un 85% de asistencia anual regular.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
