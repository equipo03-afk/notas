import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  BookOpen,
  Building2,
  Calculator,
  CheckCircle2,
  GraduationCap,
  Loader2,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Sparkles,
  UserCircle,
  X,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { ProfilePanel } from './components/ProfilePanel';
import { SmartRecoverySection } from './components/SmartRecoverySection';
import { SubjectCard } from './components/SubjectCard';
import { createBlankAppState, createSampleAppState } from './data/chileanSchools';
import { supabase } from './lib/supabase';
import {
  createSubjectInDb,
  deleteGradeInDb,
  deleteSubjectInDb,
  getAuthenticatedUser,
  insertGradeInDb,
  loadStudentWorkspace,
  translateSupabaseError,
  updateActiveSemesterInDb,
  updateProfileInDb,
  updateSubjectInDb,
} from './services/academicService';
import {
  AppState,
  AppTab,
  GradeEntry,
  HypotheticalGrade,
  SemesterId,
  StudentProfile,
  Subject,
  ViewPeriod,
} from './types/academic';
import { evaluateDecreto67, formatChilean, summarizeSubjects } from './utils/decreto67';

const GUEST_STORAGE_KEY = 'mipromedio_chile_guest_v1';

function loadGuestState(): AppState {
  try {
    const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AppState;
      if (parsed && parsed.profile && Array.isArray(parsed.subjects)) {
        return parsed;
      }
    }
  } catch {
    // Ignore invalid localStorage state
  }
  return createSampleAppState();
}

function saveGuestState(state: AppState): void {
  try {
    window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);
  const [isGuestMode, setIsGuestMode] = useState(false);

  const [appState, setAppState] = useState<AppState>(() => loadGuestState());
  const [isLoadingWorkspace, setIsLoadingWorkspace] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [sortCriticalFirst, setSortCriticalFirst] = useState<boolean>(true);

  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectTeacher, setNewSubjectTeacher] = useState('');
  const [isMutating, setIsMutating] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const showNotice = useCallback((msg: string) => {
    setErrorMessage(null);
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3000);
  }, []);

  const showError = useCallback((msg: string) => {
    setErrorMessage(msg);
  }, []);

  const loadedUserIdRef = React.useRef<string | null>(null);

  const fetchWorkspaceForSession = useCallback(
    async (activeSession: Session, force = false) => {
      if (!force && loadedUserIdRef.current === activeSession.user.id) {
        return;
      }
      loadedUserIdRef.current = activeSession.user.id;
      setIsLoadingWorkspace(true);
      setErrorMessage(null);
      try {
        const meta = activeSession.user.user_metadata as
          | { full_name?: string; grade_level?: string }
          | undefined;
        const workspace = await loadStudentWorkspace(
          activeSession.user.id,
          meta?.full_name,
          meta?.grade_level
        );
        setAppState(workspace);
      } catch (err) {
        loadedUserIdRef.current = null;
        showError(
          translateSupabaseError(err, 'No pudimos cargar tus datos académicos desde Supabase.')
        );
      } finally {
        setIsLoadingWorkspace(false);
      }
    },
    [showError]
  );

  const handleAuthSuccess = useCallback(
    (newSession: Session) => {
      setSession(newSession);
      setIsGuestMode(false);
      setIsAuthChecking(false);
      setActiveTab('dashboard');
      fetchWorkspaceForSession(newSession, true);
    },
    [fetchWorkspaceForSession]
  );

  // Manage Supabase session lifecycle (INITIAL_SESSION, SIGNED_IN, SIGNED_OUT)
  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          showError(translateSupabaseError(error));
        }
        const currentSession = data.session ?? null;
        setSession(currentSession);
        setIsAuthChecking(false);
        if (currentSession) {
          setIsGuestMode(false);
          fetchWorkspaceForSession(currentSession);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setIsAuthChecking(false);
        showError(translateSupabaseError(err));
      });

    const { data: authListener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;

      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        setSession(nextSession);
        setIsAuthChecking(false);

        if (nextSession) {
          setIsGuestMode(false);
          if (event === 'SIGNED_IN') {
            setActiveTab('dashboard');
          }
          fetchWorkspaceForSession(nextSession);
        }
      } else if (event === 'SIGNED_OUT') {
        loadedUserIdRef.current = null;
        setSession(null);
        setIsAuthChecking(false);
        setAppState(createSampleAppState());
      }
    });

    return () => {
      mounted = false;
      authListener.subscription.unsubscribe();
    };
  }, [fetchWorkspaceForSession, showError]);

  const summaries = useMemo(
    () => summarizeSubjects(appState.subjects, appState.activePeriod),
    [appState.subjects, appState.activePeriod]
  );

  const evaluation = useMemo(
    () => evaluateDecreto67(summaries, appState.activePeriod),
    [summaries, appState.activePeriod]
  );

  const displayedSummaries = useMemo(() => {
    if (!sortCriticalFirst) return summaries;
    return [...summaries].sort((a, b) => {
      if (a.activeAverage === null && b.activeAverage === null) return 0;
      if (a.activeAverage === null) return 1;
      if (b.activeAverage === null) return -1;
      return a.activeAverage - b.activeAverage;
    });
  }, [summaries, sortCriticalFirst]);

  const handleSignOut = async () => {
    setErrorMessage(null);
    const { error } = await supabase.auth.signOut();
    if (error) {
      showError(translateSupabaseError(error, 'No se pudo cerrar sesión.'));
      return;
    }
    loadedUserIdRef.current = null;
    setSession(null);
    setIsGuestMode(false);
    setActiveTab('dashboard');
  };

  const updateLocalGuestState = useCallback((updater: (prev: AppState) => AppState) => {
    setAppState((prev) => {
      const next = updater(prev);
      saveGuestState(next);
      return next;
    });
  }, []);

  const handleEnterGuestMode = () => {
    setAppState(loadGuestState());
    setIsGuestMode(true);
    setErrorMessage(null);
    setActiveTab('dashboard');
    showNotice('Modo Invitado activado con datos locales.');
  };

  const handleSetPeriod = async (period: ViewPeriod) => {
    const previousPeriod = appState.activePeriod;
    setAppState((prev) => ({ ...prev, activePeriod: period }));

    const activeUser = isGuestMode ? null : await getAuthenticatedUser();
    if (!activeUser) {
      saveGuestState({ ...appState, activePeriod: period });
      return;
    }

    if (period === 'sem1' || period === 'sem2') {
      try {
        const yearId = await updateActiveSemesterInDb(
          appState.academicYearId ?? null,
          period === 'sem1' ? 1 : 2,
          appState.profile.course
        );
        setAppState((prev) => ({ ...prev, academicYearId: yearId }));
      } catch (err) {
        setAppState((prev) => ({ ...prev, activePeriod: previousPeriod }));
        showError(translateSupabaseError(err));
      }
    }
  };

  const handleUpdateProfile = async (profile: StudentProfile): Promise<boolean> => {
    setErrorMessage(null);
    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      updateLocalGuestState((prev) => ({ ...prev, profile }));
      return true;
    }

    try {
      await updateProfileInDb({
        fullName: profile.name,
        schoolId: profile.school.id,
        customSchoolName: profile.customSchoolName ?? profile.school.name,
        currentGradeLevel: profile.course,
      });
      setAppState((prev) => ({ ...prev, profile }));
      return true;
    } catch (err) {
      showError(translateSupabaseError(err));
      return false;
    }
  };

  const handleLoadSampleData = () => {
    if (session) return;
    const sample = createSampleAppState();
    setAppState(sample);
    saveGuestState(sample);
    showNotice('Datos de ejemplo cargados en modo invitado.');
  };

  const handleResetData = () => {
    if (session) return;
    const blank = createBlankAppState();
    setAppState(blank);
    saveGuestState(blank);
    showNotice('Todos los promedios y notas fueron reiniciados.');
  };

  const handleAddGrade = async (
    subjectId: string,
    semester: SemesterId,
    grade: Omit<GradeEntry, 'id' | 'createdAt'>
  ) => {
    setErrorMessage(null);
    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      const newEntry: GradeEntry = {
        ...grade,
        id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      updateLocalGuestState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) =>
          sub.id === subjectId ? { ...sub, [semester]: [...sub[semester], newEntry] } : sub
        ),
      }));
      return;
    }

    try {
      const inserted = await insertGradeInDb(subjectId, semester, grade);
      setAppState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) =>
          sub.id === subjectId ? { ...sub, [semester]: [...sub[semester], inserted] } : sub
        ),
      }));
    } catch (err) {
      showError(translateSupabaseError(err));
    }
  };

  const handleDeleteGrade = async (subjectId: string, semester: SemesterId, gradeId: string) => {
    setErrorMessage(null);
    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      updateLocalGuestState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) =>
          sub.id === subjectId
            ? { ...sub, [semester]: sub[semester].filter((g) => g.id !== gradeId) }
            : sub
        ),
      }));
      return;
    }

    const previousSubjects = appState.subjects;
    setAppState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) =>
        sub.id === subjectId
          ? { ...sub, [semester]: sub[semester].filter((g) => g.id !== gradeId) }
          : sub
      ),
    }));

    try {
      await deleteGradeInDb(gradeId);
    } catch (err) {
      setAppState((prev) => ({ ...prev, subjects: previousSubjects }));
      showError(translateSupabaseError(err));
    }
  };

  const handleRenameSubject = async (subjectId: string, nextName: string, nextTeacher?: string) => {
    setErrorMessage(null);
    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      updateLocalGuestState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) =>
          sub.id === subjectId ? { ...sub, name: nextName, teacher: nextTeacher } : sub
        ),
      }));
      return;
    }

    const previousSubjects = appState.subjects;
    setAppState((prev) => ({
      ...prev,
      subjects: prev.subjects.map((sub) =>
        sub.id === subjectId ? { ...sub, name: nextName } : sub
      ),
    }));

    try {
      await updateSubjectInDb(subjectId, nextName);
      showNotice(`Asignatura actualizada a "${nextName}".`);
    } catch (err) {
      setAppState((prev) => ({ ...prev, subjects: previousSubjects }));
      showError(translateSupabaseError(err));
    }
  };

  const handleDeleteSubject = async (subjectId: string) => {
    setErrorMessage(null);
    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      updateLocalGuestState((prev) => ({
        ...prev,
        subjects: prev.subjects.filter((sub) => sub.id !== subjectId),
      }));
      return;
    }

    const previousSubjects = appState.subjects;
    setAppState((prev) => ({
      ...prev,
      subjects: prev.subjects.filter((sub) => sub.id !== subjectId),
    }));

    try {
      await deleteSubjectInDb(subjectId);
      showNotice('Asignatura eliminada.');
    } catch (err) {
      setAppState((prev) => ({ ...prev, subjects: previousSubjects }));
      showError(translateSupabaseError(err));
    }
  };

  const handleCreateSubject = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newSubjectName.trim();
    if (!cleanName) return;
    setErrorMessage(null);

    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      const newSub: Subject = {
        id: `sub-${Date.now()}`,
        name: cleanName,
        teacher: newSubjectTeacher.trim() || undefined,
        colorHex: '#1D4ED8',
        affectsPromotion: true,
        sem1: [],
        sem2: [],
      };
      updateLocalGuestState((prev) => ({
        ...prev,
        subjects: [...prev.subjects, newSub],
      }));
      setNewSubjectName('');
      setNewSubjectTeacher('');
      setIsAddingSubject(false);
      showNotice(`Asignatura "${cleanName}" agregada.`);
      return;
    }

    setIsMutating(true);
    try {
      const { subject: created, academicYearId } = await createSubjectInDb(
        appState.academicYearId ?? null,
        {
          name: cleanName,
          colorHex: '#1D4ED8',
          affectsPromotion: true,
          gradeLevel: appState.profile.course,
        }
      );
      setAppState((prev) => ({
        ...prev,
        academicYearId,
        subjects: [...prev.subjects, created],
      }));
      setNewSubjectName('');
      setNewSubjectTeacher('');
      setIsAddingSubject(false);
      showNotice(`Asignatura "${cleanName}" guardada en tu cuenta.`);
    } catch (err) {
      showError(translateSupabaseError(err));
    } finally {
      setIsMutating(false);
    }
  };

  const handleApplyHypotheticalsToReal = async (hypotheticals: HypotheticalGrade[]) => {
    setErrorMessage(null);
    const activeUser = isGuestMode ? null : await getAuthenticatedUser();

    if (!activeUser) {
      updateLocalGuestState((prev) => {
        const nextSubjects = prev.subjects.map((sub) => {
          const extraSem1 = hypotheticals
            .filter((h) => h.subjectId === sub.id && h.semester === 'sem1')
            .map<GradeEntry>((h) => ({
              id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              value: h.value,
              weightPercent: h.weightPercent,
              label: 'Simulada aplicada',
              createdAt: new Date().toISOString().slice(0, 10),
            }));
          const extraSem2 = hypotheticals
            .filter((h) => h.subjectId === sub.id && h.semester === 'sem2')
            .map<GradeEntry>((h) => ({
              id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              value: h.value,
              weightPercent: h.weightPercent,
              label: 'Simulada aplicada',
              createdAt: new Date().toISOString().slice(0, 10),
            }));
          return {
            ...sub,
            sem1: [...sub.sem1, ...extraSem1],
            sem2: [...sub.sem2, ...extraSem2],
          };
        });
        return { ...prev, subjects: nextSubjects };
      });
      showNotice('Notas simuladas guardadas en tus asignaturas.');
      return;
    }

    try {
      const createdEntries = await Promise.all(
        hypotheticals.map(async (h) => ({
          subjectId: h.subjectId,
          semester: h.semester,
          entry: await insertGradeInDb(h.subjectId, h.semester, {
            value: h.value,
            label: 'Simulada aplicada',
            weightPercent: h.weightPercent,
          }),
        }))
      );

      setAppState((prev) => ({
        ...prev,
        subjects: prev.subjects.map((sub) => {
          const addS1 = createdEntries
            .filter((c) => c.subjectId === sub.id && c.semester === 'sem1')
            .map((c) => c.entry);
          const addS2 = createdEntries
            .filter((c) => c.subjectId === sub.id && c.semester === 'sem2')
            .map((c) => c.entry);
          return {
            ...sub,
            sem1: [...sub.sem1, ...addS1],
            sem2: [...sub.sem2, ...addS2],
          };
        }),
      }));
      showNotice('Notas simuladas guardadas en tu base de datos.');
    } catch (err) {
      showError(translateSupabaseError(err));
    }
  };

  if (isAuthChecking) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center gap-3 px-4">
        <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
        <p className="text-sm font-semibold text-slate-600">Verificando sesión académica...</p>
      </div>
    );
  }

  if (!session && !isGuestMode) {
    return (
      <AuthScreen
        onAuthSuccess={handleAuthSuccess}
        onEnterGuestMode={handleEnterGuestMode}
      />
    );
  }

  const studentDisplayName = appState.profile.name.trim() || 'Estudiante';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col">
      {/* Top Bar (3-zone contract) */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="text-lg font-extrabold tracking-tight text-[#1D4ED8] whitespace-nowrap shrink-0 font-display"
          >
            MiPromedio Chile
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                activeTab === 'dashboard'
                  ? 'text-[#1D4ED8] border-[#1D4ED8] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Mis Notas
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('simulator')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                activeTab === 'simulator'
                  ? 'text-[#1D4ED8] border-[#1D4ED8] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Simulador Decreto 67
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                activeTab === 'profile'
                  ? 'text-[#1D4ED8] border-[#1D4ED8] font-semibold'
                  : 'border-transparent hover:text-slate-900'
              }`}
            >
              Perfil Escolar
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('dashboard');
                setIsAddingSubject(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white hover:bg-blue-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              <span>Nuevo Ramo</span>
            </button>
            {session ? (
              <button
                type="button"
                onClick={handleSignOut}
                title="Cerrar sesión"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-[#EF4444] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cerrar sesión</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsGuestMode(false)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#10B981] text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Iniciar sesión</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:pb-12 space-y-6">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-800 flex items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              type="button"
              aria-label="Cerrar error"
              onClick={() => setErrorMessage(null)}
              className="text-red-700 hover:text-red-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {statusMessage && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0" />
              <span>{statusMessage}</span>
            </div>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setStatusMessage(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {isGuestMode && !session && (
          <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-900">
            <span>
              <strong>Modo Invitado (Demo):</strong> tus cambios son locales y no se guardan en la nube.
            </span>
            <button
              type="button"
              onClick={() => setIsGuestMode(false)}
              className="font-bold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Crear cuenta o iniciar sesión
            </button>
          </div>
        )}

        {isLoadingWorkspace ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-10 flex flex-col items-center justify-center gap-3 text-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#1D4ED8]" />
            <div>
              <p className="text-sm font-bold text-slate-900">Cargando tus asignaturas y notas...</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Sincronizando tu perfil escolar con PostgreSQL
              </p>
            </div>
          </div>
        ) : activeTab === 'profile' ? (
          <ProfilePanel
            profile={appState.profile}
            userId={session?.user.id ?? null}
            userEmail={session?.user.email ?? null}
            onUpdateProfile={handleUpdateProfile}
            onLoadSampleData={handleLoadSampleData}
            onResetData={handleResetData}
            onSignOut={handleSignOut}
            onOpenAuth={() => setIsGuestMode(false)}
            onGoToDashboard={() => setActiveTab('dashboard')}
          />
        ) : activeTab === 'simulator' ? (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                  Simulador de Notas Faltantes
                </h1>
                <p className="text-sm text-slate-600 mt-0.5">
                  Calcula exactamente qué nota necesitas y simula escenarios bajo el Decreto 67.
                </p>
              </div>
              <SemesterTabs activePeriod={appState.activePeriod} onChange={handleSetPeriod} />
            </div>

            <SmartRecoverySection
              subjects={appState.subjects}
              summaries={summaries}
              evaluation={evaluation}
              activePeriod={appState.activePeriod}
              onApplyHypotheticalsToReal={handleApplyHypotheticalsToReal}
            />
          </div>
        ) : (
          /* DASHBOARD PRINCIPAL */
          <div className="space-y-6">
            {/* Top Student Banner + Testing Actions (Guest Mode) */}
            <section className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                    Hola, {studentDisplayName}
                  </h1>
                  <button
                    type="button"
                    onClick={() => setActiveTab('profile')}
                    className="text-xs font-semibold text-[#1D4ED8] hover:underline px-1.5 py-0.5"
                  >
                    Editar perfil
                  </button>
                </div>
                <p className="text-sm text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                    <span className="font-medium text-slate-800">{appState.profile.school.name}</span>
                  </span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span>{appState.profile.school.commune}</span>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                    <GraduationCap className="w-4 h-4 text-slate-500" />
                    {appState.profile.course}
                  </span>
                </p>
              </div>

              {!session && (
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={handleLoadSampleData}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-xs font-semibold text-[#1D4ED8] shadow-xs transition-colors min-h-[40px] whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Cargar datos de ejemplo</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetData}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-slate-300 text-xs font-semibold text-slate-700 shadow-xs transition-colors min-h-[40px] whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reiniciar datos</span>
                  </button>
                </div>
              )}
            </section>

            {/* Semester Segmented Tabs */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <SemesterTabs activePeriod={appState.activePeriod} onChange={handleSetPeriod} />
              <p className="text-xs text-slate-500">
                {appState.activePeriod === 'annual'
                  ? 'Promedio anual = media entre 1° y 2° Semestre (Decreto 67).'
                  : appState.activePeriod === 'sem1'
                  ? 'Mostrando calificaciones del 1° Semestre.'
                  : 'Mostrando calificaciones del 2° Semestre.'}
              </p>
            </div>

            {/* Prominent Promotion Status Card + Summary KPIs */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
              <div
                className={`lg:col-span-7 rounded-2xl border p-5 sm:p-6 shadow-sm flex flex-col justify-between gap-4 ${
                  !evaluation.hasGrades
                    ? 'bg-white border-slate-200'
                    : evaluation.isPassing
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-red-50 border-red-200'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                      !evaluation.hasGrades
                        ? 'bg-slate-100 text-slate-600'
                        : evaluation.isPassing
                        ? 'bg-[#10B981] text-white'
                        : 'bg-[#EF4444] text-white'
                    }`}
                  >
                    {evaluation.isPassing ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <AlertTriangle className="w-6 h-6" />
                    )}
                  </div>
                  <div className="space-y-1 min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Evaluación Decreto 67 (Mineduc)
                    </p>
                    <h2
                      className={`text-xl sm:text-2xl font-extrabold tracking-tight ${
                        !evaluation.hasGrades
                          ? 'text-slate-900'
                          : evaluation.isPassing
                          ? 'text-emerald-900'
                          : 'text-red-900'
                      }`}
                    >
                      {evaluation.headline}
                    </h2>
                    <p
                      className={`text-sm leading-relaxed ${
                        !evaluation.hasGrades
                          ? 'text-slate-600'
                          : evaluation.isPassing
                          ? 'text-emerald-800'
                          : 'text-red-800'
                      }`}
                    >
                      {evaluation.reason}
                    </p>
                  </div>
                </div>

                {!evaluation.isPassing && evaluation.hasGrades && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-red-200/70">
                    <span className="text-xs font-semibold text-red-900">
                      Revisa abajo el cálculo exacto de notas faltantes para revertir esta situación.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('simulator')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#EF4444] text-white hover:bg-red-600 text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px]"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Abrir Simulador</span>
                    </button>
                  </div>
                )}
              </div>

              <div className="lg:col-span-5 grid grid-cols-3 gap-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-col justify-between">
                  <span className="text-xs font-semibold text-slate-500">Promedio General</span>
                  <div className="mt-2">
                    <span
                      className={`text-3xl font-extrabold tabular-nums tracking-tight ${
                        evaluation.generalAverage === null
                          ? 'text-slate-400'
                          : evaluation.generalAverage < 4.0
                          ? 'text-[#EF4444]'
                          : 'text-[#1D4ED8]'
                      }`}
                    >
                      {formatChilean(evaluation.generalAverage)}
                    </span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">Escala 1,0 a 7,0</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-col justify-between">
                  <span className="text-xs font-semibold text-slate-500">Ramos Aprobados</span>
                  <div className="mt-2">
                    <span className="text-3xl font-extrabold tabular-nums text-[#10B981]">
                      {evaluation.passingCount}
                    </span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">Nota ≥ 4,0</span>
                  </div>
                </div>

                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-col justify-between">
                  <span className="text-xs font-semibold text-slate-500">Ramos Rojos</span>
                  <div className="mt-2">
                    <span
                      className={`text-3xl font-extrabold tabular-nums ${
                        evaluation.failingCount > 0 ? 'text-[#EF4444]' : 'text-slate-800'
                      }`}
                    >
                      {evaluation.failingCount}
                    </span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">Nota ≤ 3,9</span>
                  </div>
                </div>
              </div>
            </section>

            {/* Dedicated Smart Recovery Section shown automatically when Repitiendo / En Riesgo */}
            {!evaluation.isPassing && evaluation.hasGrades && (
              <SmartRecoverySection
                subjects={appState.subjects}
                summaries={summaries}
                evaluation={evaluation}
                activePeriod={appState.activePeriod}
                onApplyHypotheticalsToReal={handleApplyHypotheticalsToReal}
              />
            )}

            {/* Subjects Section Header & Add Subject Form */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Asignaturas ({appState.subjects.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Ingresa tus notas con coma o punto (ej: 5,4 o 5.4). Haz clic en una nota para eliminarla.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSortCriticalFirst((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors min-h-[40px]"
                  >
                    <ArrowUpDown className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>
                      {sortCriticalFirst ? 'Más críticos primero' : 'Orden del plan'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingSubject((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1D4ED8] text-white hover:bg-blue-800 text-xs font-semibold transition-colors min-h-[40px]"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar asignatura</span>
                  </button>
                </div>
              </div>

              {isAddingSubject && (
                <form
                  onSubmit={handleCreateSubject}
                  className="bg-white rounded-2xl border border-blue-200 shadow-sm p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
                >
                  <div className="sm:col-span-5 space-y-1">
                    <label
                      htmlFor="new-subject-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Nombre de la nueva asignatura
                    </label>
                    <input
                      id="new-subject-name"
                      type="text"
                      value={newSubjectName}
                      onChange={(e) => setNewSubjectName(e.target.value)}
                      placeholder="Ej: Filosofía, Electivo Matemática, Programación..."
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      autoFocus
                    />
                  </div>
                  <div className="sm:col-span-4 space-y-1">
                    <label
                      htmlFor="new-subject-teacher"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Profesor/a (opcional)
                    </label>
                    <input
                      id="new-subject-teacher"
                      type="text"
                      value={newSubjectTeacher}
                      onChange={(e) => setNewSubjectTeacher(e.target.value)}
                      placeholder="Ej: Prof. Claudia Pérez"
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <div className="sm:col-span-3 flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={isMutating}
                      className="flex-1 h-11 px-4 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-1.5"
                    >
                      {isMutating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      <span>Crear ramo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsAddingSubject(false)}
                      className="h-11 px-3 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold hover:bg-slate-200 transition-colors"
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              )}

              {displayedSummaries.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-600">
                    No tienes asignaturas agregadas todavía.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsAddingSubject(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold hover:bg-blue-800"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Agregar primera asignatura</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {displayedSummaries.map((summary) => (
                    <SubjectCard
                      key={summary.subject.id}
                      summary={summary}
                      activePeriod={appState.activePeriod}
                      onAddGrade={handleAddGrade}
                      onDeleteGrade={handleDeleteGrade}
                      onRenameSubject={handleRenameSubject}
                      onDeleteSubject={handleDeleteSubject}
                    />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navegación principal móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-3 h-16">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
              activeTab === 'dashboard' ? 'text-[#1D4ED8] font-semibold' : 'text-slate-500'
            }`}
          >
            <BookOpen className="w-5 h-5" />
            <span className="text-[11px] whitespace-nowrap">Notas</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('simulator')}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
              activeTab === 'simulator' ? 'text-[#1D4ED8] font-semibold' : 'text-slate-500'
            }`}
          >
            <Calculator className="w-5 h-5" />
            <span className="text-[11px] whitespace-nowrap">Simulador</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors ${
              activeTab === 'profile' ? 'text-[#1D4ED8] font-semibold' : 'text-slate-500'
            }`}
          >
            <UserCircle className="w-5 h-5" />
            <span className="text-[11px] whitespace-nowrap">Perfil</span>
          </button>
        </div>
      </nav>
    </div>
  );
}

interface SemesterTabsProps {
  activePeriod: ViewPeriod;
  onChange: (period: ViewPeriod) => void;
}

const SemesterTabs: React.FC<SemesterTabsProps> = ({ activePeriod, onChange }) => {
  const tabs: Array<{ id: ViewPeriod; label: string }> = [
    { id: 'sem1', label: '1° Semestre' },
    { id: 'sem2', label: '2° Semestre' },
    { id: 'annual', label: 'Resumen Anual' },
  ];

  return (
    <div
      role="tablist"
      aria-label="Selector de período académico"
      className="inline-flex items-center p-1 rounded-xl bg-slate-200/75 w-full sm:w-auto"
    >
      {tabs.map((tab) => {
        const isActive = activePeriod === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`flex-1 sm:flex-initial px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap min-h-[38px] ${
              isActive
                ? 'bg-white text-[#1D4ED8] shadow-xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default App;
