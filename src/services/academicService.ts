import { CHILEAN_SCHOOLS } from '../data/chileanSchools';
import { supabase } from '../lib/supabase';
import {
  AppState,
  DbAcademicYearRow,
  DbGradeRow,
  DbProfileRow,
  DbSchoolRow,
  DbSubjectRow,
  GradeEntry,
  School,
  SemesterId,
  Subject,
} from '../types/academic';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isValidUuid(value: string | null | undefined): value is string {
  return typeof value === 'string' && UUID_REGEX.test(value);
}

interface SupabaseErrorLike {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
}

export function logSupabaseError(context: string, error: unknown): void {
  if (error && typeof error === 'object') {
    const err = error as SupabaseErrorLike;
    console.error(`[Supabase Error - ${context}]`, {
      code: err.code ?? null,
      message: err.message ?? String(error),
      details: err.details ?? null,
      hint: err.hint ?? null,
    });
  } else {
    console.error(`[Supabase Error - ${context}]`, error);
  }
}

export function translateSupabaseError(
  error: unknown,
  fallback = 'Ocurrió un error al conectar con el servidor.'
): string {
  if (!error) return fallback;
  if (typeof error === 'string') return error || fallback;
  if (error instanceof Error) return error.message || fallback;
  if (typeof error === 'object' && 'message' in error && typeof error.message === 'string') {
    return error.message || fallback;
  }
  return fallback;
}

export async function getAuthenticatedUser() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error) {
    logSupabaseError('auth.getUser', error);
    return null;
  }
  return user ?? null;
}

function mapDbSchool(row: DbSchoolRow | null | undefined, customName?: string | null): School {
  if (row) {
    return {
      id: row.id,
      rbd: row.rbd ?? null,
      name: row.name,
      commune: row.commune || 'Chile',
      region: row.region || 'Chile',
      dependency: row.dependency || 'Establecimiento',
      isCustom: Boolean(row.created_by),
    };
  }
  if (customName && customName.trim()) {
    return {
      id: 'custom-profile-school',
      name: customName.trim(),
      commune: 'Chile',
      region: 'Chile',
      dependency: 'Personalizado',
      isCustom: true,
    };
  }
  return CHILEAN_SCHOOLS[0];
}

function mapDbGrade(row: DbGradeRow): GradeEntry {
  return {
    id: row.id,
    value: Number(row.score),
    label: row.title || undefined,
    weightPercent: row.weight_percentage ?? undefined,
    createdAt: row.created_at ? row.created_at.slice(0, 10) : new Date().toISOString().slice(0, 10),
  };
}

function mapDbSubject(row: DbSubjectRow): Subject {
  const allGrades = Array.isArray(row.grades) ? row.grades : [];
  return {
    id: row.id,
    name: row.name,
    colorHex: row.color_hex || '#1D4ED8',
    affectsPromotion: row.affects_promotion ?? true,
    sem1: allGrades.filter((g) => g.semester === 1).map(mapDbGrade),
    sem2: allGrades.filter((g) => g.semester === 2).map(mapDbGrade),
  };
}

async function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function getStudentProfile(userId: string): Promise<DbProfileRow | null> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*, school:schools(*)')
    .eq('id', userId)
    .maybeSingle();

  if (error) {
    logSupabaseError('profiles.select', error);
    throw new Error(error.message);
  }

  return data as DbProfileRow | null;
}

export async function getCurrentAcademicData(userId: string): Promise<{
  yearRow: DbAcademicYearRow | null;
  subjects: Subject[];
}> {
  const { data: yearData, error: yearError } = await supabase
    .from('academic_years')
    .select('*')
    .eq('user_id', userId)
    .eq('is_current', true)
    .maybeSingle();

  if (yearError) {
    logSupabaseError('academic_years.select', yearError);
    throw new Error(yearError.message);
  }

  const yearRow = yearData as DbAcademicYearRow | null;
  if (!yearRow) {
    return { yearRow: null, subjects: [] };
  }

  const { data: subjectRows, error: subjectsError } = await supabase
    .from('subjects')
    .select('*, grades(*)')
    .eq('academic_year_id', yearRow.id);

  if (subjectsError) {
    logSupabaseError('subjects.select', subjectsError);
    throw new Error(subjectsError.message);
  }

  return {
    yearRow,
    subjects: ((subjectRows || []) as DbSubjectRow[]).map(mapDbSubject),
  };
}

export async function ensureActiveAcademicYearInDb(
  gradeLevel?: string
): Promise<DbAcademicYearRow> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para crear el año académico.');
  }

  const { data: existing, error: selectError } = await supabase
    .from('academic_years')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_current', true)
    .maybeSingle();

  if (selectError) {
    logSupabaseError('academic_years.select', selectError);
    throw new Error(selectError.message);
  }

  if (existing) {
    return existing as DbAcademicYearRow;
  }

  const { data: insertedYear, error: insertError } = await supabase
    .from('academic_years')
    .insert({
      user_id: user.id,
      year: new Date().getFullYear(),
      grade_level: gradeLevel || '2° Medio',
      active_semester: 1,
      is_current: true,
    })
    .select('*')
    .single();

  if (insertError) {
    logSupabaseError('academic_years.insert', insertError);
    throw new Error(insertError.message);
  }

  return insertedYear as DbAcademicYearRow;
}

export async function loadStudentWorkspace(
  userId: string,
  fallbackFullName?: string,
  fallbackGradeLevel?: string
): Promise<AppState> {
  // Retry briefly (300ms) right after signUp in case handle_new_student() trigger is finishing
  let profileRow: DbProfileRow | null = null;
  let academicData: { yearRow: DbAcademicYearRow | null; subjects: Subject[] } = {
    yearRow: null,
    subjects: [],
  };

  for (let attempt = 0; attempt < 4; attempt++) {
    const [fetchedProfile, fetchedAcademic] = await Promise.all([
      getStudentProfile(userId),
      getCurrentAcademicData(userId),
    ]);

    profileRow = fetchedProfile;
    academicData = fetchedAcademic;

    if (profileRow && academicData.yearRow) break;
    if (attempt < 3) await wait(300);
  }

  let { yearRow, subjects } = academicData;
  if (!yearRow) {
    const user = await getAuthenticatedUser();
    if (user && user.id === userId) {
      yearRow = await ensureActiveAcademicYearInDb(
        profileRow?.current_grade_level || fallbackGradeLevel || '2° Medio'
      );
    }
  }

  const activeSemesterNum = yearRow?.active_semester === 1 ? 1 : 2;

  return {
    academicYearId: yearRow?.id || null,
    activePeriod: activeSemesterNum === 1 ? 'sem1' : 'sem2',
    profile: {
      name: profileRow?.full_name || fallbackFullName || 'Estudiante',
      school: mapDbSchool(profileRow?.school, profileRow?.custom_school_name),
      customSchoolName: profileRow?.custom_school_name || null,
      course: profileRow?.current_grade_level || fallbackGradeLevel || '2° Medio',
    },
    subjects,
  };
}

export async function searchSchoolsFromDb(rawQuery: string): Promise<School[]> {
  // Sanitize characters with special meaning in PostgREST .or() filter strings
  const cleanQuery = rawQuery.replace(/[,()*%]/g, ' ').trim();
  if (cleanQuery.length < 2) {
    return [];
  }

  const isNumericQuery = /^\d+$/.test(cleanQuery);
  const orFilter = isNumericQuery
    ? `name.ilike.%${cleanQuery}%,commune.ilike.%${cleanQuery}%,rbd.eq.${cleanQuery}`
    : `name.ilike.%${cleanQuery}%,commune.ilike.%${cleanQuery}%`;

  const { data, error } = await supabase
    .from('schools')
    .select('id, rbd, name, commune, region')
    .or(orFilter)
    .order('name', { ascending: true })
    .limit(20);

  if (error) {
    logSupabaseError('schools.select', error);
    throw new Error(error.message);
  }

  return ((data || []) as DbSchoolRow[]).map((row) => mapDbSchool(row));
}

export async function createSchoolInDb(input: {
  name: string;
  commune: string;
  region: string;
  dependency?: string;
}): Promise<School> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para registrar un establecimiento.');
  }

  const name = input.name.trim();
  const commune = input.commune.trim();
  const region = input.region.trim() || 'Chile';

  if (!name || !commune) {
    throw new Error('Debes ingresar el nombre del colegio y su comuna.');
  }

  const { data, error } = await supabase
    .from('schools')
    .insert({
      name,
      commune,
      region,
      dependency: input.dependency || 'Particular Subvencionado',
      created_by: user.id,
    })
    .select('*')
    .single();

  if (error) {
    logSupabaseError('schools.insert', error);
    throw new Error(error.message);
  }

  return mapDbSchool(data as DbSchoolRow);
}

export async function updateProfileInDb(updates: {
  fullName: string;
  schoolId: string | null;
  customSchoolName: string | null;
  currentGradeLevel: string;
}): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para actualizar tu perfil.');
  }

  const validSchoolId = isValidUuid(updates.schoolId) ? updates.schoolId : null;
  const customSchoolName = validSchoolId ? null : updates.customSchoolName;

  const { error } = await supabase
    .from('profiles')
    .upsert(
      {
        id: user.id,
        full_name: updates.fullName.trim(),
        school_id: validSchoolId,
        custom_school_name: customSchoolName,
        current_grade_level: updates.currentGradeLevel,
      },
      { onConflict: 'id' }
    );

  if (error) {
    logSupabaseError('profiles.upsert', error);
    throw new Error(error.message);
  }
}

export async function updateActiveSemesterInDb(
  academicYearId: string | null,
  semester: 1 | 2,
  gradeLevel?: string
): Promise<string> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para actualizar el semestre.');
  }

  let targetYearId = academicYearId;
  if (!targetYearId) {
    const activeYear = await ensureActiveAcademicYearInDb(gradeLevel);
    targetYearId = activeYear.id;
  }

  const { error } = await supabase
    .from('academic_years')
    .update({ active_semester: semester })
    .eq('id', targetYearId)
    .eq('user_id', user.id);

  if (error) {
    logSupabaseError('academic_years.update', error);
    throw new Error(error.message);
  }

  return targetYearId;
}

export async function createSubjectInDb(
  academicYearId: string | null,
  input: {
    name: string;
    colorHex?: string;
    affectsPromotion?: boolean;
    gradeLevel?: string;
  }
): Promise<{ subject: Subject; academicYearId: string }> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para crear una asignatura.');
  }

  const cleanName = input.name.trim();
  if (!cleanName) {
    throw new Error('Ingresa el nombre de la asignatura.');
  }

  let targetYearId = academicYearId;
  if (!targetYearId) {
    const activeYear = await ensureActiveAcademicYearInDb(input.gradeLevel);
    targetYearId = activeYear.id;
  }

  const { data, error } = await supabase
    .from('subjects')
    .insert({
      user_id: user.id,
      academic_year_id: targetYearId,
      name: cleanName,
      color_hex: input.colorHex || '#1D4ED8',
      affects_promotion: input.affectsPromotion ?? true,
    })
    .select('*, grades(*)')
    .single();

  if (error) {
    logSupabaseError('subjects.insert', error);
    throw new Error(error.message);
  }

  return {
    subject: mapDbSubject(data as DbSubjectRow),
    academicYearId: targetYearId,
  };
}

export async function updateSubjectInDb(subjectId: string, name: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para actualizar la asignatura.');
  }

  const cleanName = name.trim();
  if (!cleanName) {
    throw new Error('El nombre de la asignatura no puede estar vacío.');
  }

  const { error } = await supabase
    .from('subjects')
    .update({ name: cleanName })
    .eq('id', subjectId)
    .eq('user_id', user.id);

  if (error) {
    logSupabaseError('subjects.update', error);
    throw new Error(error.message);
  }
}

export async function deleteSubjectInDb(subjectId: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para eliminar la asignatura.');
  }

  const { error } = await supabase
    .from('subjects')
    .delete()
    .eq('id', subjectId)
    .eq('user_id', user.id);

  if (error) {
    logSupabaseError('subjects.delete', error);
    throw new Error(error.message);
  }
}

export async function insertGradeInDb(
  subjectId: string,
  semester: SemesterId,
  grade: { value: number; label?: string; weightPercent?: number }
): Promise<GradeEntry> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para guardar la calificación.');
  }

  if (grade.value < 1.0 || grade.value > 7.0) {
    throw new Error('La calificación debe estar entre 1,0 y 7,0.');
  }

  const { data, error } = await supabase
    .from('grades')
    .insert({
      user_id: user.id,
      subject_id: subjectId,
      semester: semester === 'sem1' ? 1 : 2,
      score: grade.value,
      title: grade.label || null,
      weight_percentage: grade.weightPercent ?? null,
    })
    .select('*')
    .single();

  if (error) {
    logSupabaseError('grades.insert', error);
    throw new Error(error.message);
  }

  return mapDbGrade(data as DbGradeRow);
}

export async function deleteGradeInDb(gradeId: string): Promise<void> {
  const user = await getAuthenticatedUser();
  if (!user) {
    throw new Error('No hay sesión activa para eliminar la calificación.');
  }

  const { error } = await supabase
    .from('grades')
    .delete()
    .eq('id', gradeId)
    .eq('user_id', user.id);

  if (error) {
    logSupabaseError('grades.delete', error);
    throw new Error(error.message);
  }
}
