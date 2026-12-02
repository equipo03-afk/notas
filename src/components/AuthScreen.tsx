import React, { useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { COURSE_LEVELS } from '../data/chileanSchools';
import { supabase } from '../lib/supabase';
import { CourseLevel } from '../types/academic';

interface AuthScreenProps {
  onAuthSuccess: (session: Session) => void;
  onEnterGuestMode: () => void;
}

function formatAuthError(error: unknown, mode: 'login' | 'register'): string {
  const rawMessage =
    error && typeof error === 'object' && 'message' in error && typeof error.message === 'string'
      ? error.message
      : typeof error === 'string'
      ? error
      : 'Ocurrió un error desconocido al autenticar.';

  const lower = rawMessage.toLowerCase();

  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return "Este correo ya está registrado. Cambia a 'Iniciar sesión' para entrar.";
  }

  if (mode === 'login' && lower.includes('invalid login credentials')) {
    return 'Correo o contraseña incorrectos. Verifica tus datos e intenta nuevamente.';
  }

  if (lower.includes('email not confirmed')) {
    return "Tu correo aún no está confirmado. Desactiva 'Confirm email' en Supabase > Authentication > Providers > Email.";
  }

  if (lower.includes('database error saving new user')) {
    return 'Error en la base de datos al crear tu perfil inicial (revisa el trigger handle_new_student en Supabase).';
  }

  return rawMessage;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  onAuthSuccess,
  onEnterGuestMode,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [gradeLevel, setGradeLevel] = useState<CourseLevel>('2° Medio');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const isRegistering = mode === 'register';

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleLogin = async (trimmedEmail: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: trimmedEmail,
      password,
    });

    if (error) {
      setErrorMsg(formatAuthError(error, 'login'));
      return;
    }

    if (data.session) {
      onAuthSuccess(data.session);
    }
  };

  const handleRegister = async (trimmedEmail: string) => {
    const { data, error } = await supabase.auth.signUp({
      email: trimmedEmail,
      password,
      options: {
        data: {
          full_name: fullName.trim(),
          grade_level: gradeLevel,
        },
      },
    });

    if (error) {
      setErrorMsg(formatAuthError(error, 'register'));
      return;
    }

    // 1) Immediate session returned on signUp
    if (data.session) {
      onAuthSuccess(data.session);
      return;
    }

    // 2) User returned without session
    if (data.user) {
      // Supabase returns an empty identities array when the email already exists and confirm email is enabled
      if (Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setErrorMsg("Este correo ya está registrado. Cambia a 'Iniciar sesión' para entrar.");
        return;
      }

      // Attempt signInWithPassword fallback only when user was created without a session
      const { data: signInData, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

      if (signInData.session) {
        onAuthSuccess(signInData.session);
        return;
      }

      if (signInError) {
        setErrorMsg(formatAuthError(signInError, 'register'));
        return;
      }

      setErrorMsg(
        "Tu correo aún no está confirmado. Desactiva 'Confirm email' en Supabase > Authentication > Providers > Email."
      );
      return;
    }

    setErrorMsg('No se pudo completar el registro. Intenta nuevamente.');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMsg('Ingresa tu correo electrónico y contraseña.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (isRegistering && !fullName.trim()) {
      setErrorMsg('Ingresa tu nombre completo para crear tu perfil escolar.');
      return;
    }

    setIsSubmitting(true);
    try {
      if (isRegistering) {
        await handleRegister(trimmedEmail);
      } else {
        await handleLogin(trimmedEmail);
      }
    } catch (err) {
      setErrorMsg(formatAuthError(err, mode));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col justify-center px-4 py-10">
      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Editorial / Value Prop */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8]">
              Portal Académico Chile · Decreto 67
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight font-display">
              MiPromedio Chile
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Lleva el control exacto de tus notas de colegio o liceo, verifica en tiempo real si pasas de curso según el Mineduc y simula qué nota necesitas para salvar tus ramos.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1">
              <p className="font-bold text-slate-900">Escala Chilena 1,0 a 7,0</p>
              <p className="text-slate-600">
                Redondeo oficial mitad hacia arriba (3,95 aproxima a 4,0) y regla de 1 o 2 ramos rojos.
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1">
              <p className="font-bold text-slate-900">Respaldo en la Nube</p>
              <p className="text-slate-600">
                Guarda tus asignaturas, semestres y colegio en tu cuenta para acceder desde cualquier dispositivo.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-7 space-y-5">
          {/* Login / Register Segmented Control */}
          <div
            role="tablist"
            aria-label="Modo de autenticación"
            className="grid grid-cols-2 p-1 rounded-xl bg-slate-100"
          >
            <button
              type="button"
              role="tab"
              aria-selected={!isRegistering}
              onClick={() => switchMode('login')}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                !isRegistering
                  ? 'bg-white text-[#1D4ED8] shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={isRegistering}
              onClick={() => switchMode('register')}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-colors ${
                isRegistering
                  ? 'bg-white text-[#1D4ED8] shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2.5 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-[#EF4444] shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 flex items-start gap-2.5 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {isRegistering && (
              <>
                <div className="space-y-1.5">
                  <label htmlFor="auth-fullname" className="text-xs font-semibold text-slate-700">
                    Nombre completo del estudiante
                  </label>
                  <div className="relative flex items-center">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                    <input
                      id="auth-fullname"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Ej: Martina González"
                      className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="auth-grade-level" className="text-xs font-semibold text-slate-700">
                    Curso actual
                  </label>
                  <div className="relative flex items-center">
                    <GraduationCap className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                    <select
                      id="auth-grade-level"
                      value={gradeLevel}
                      onChange={(e) => setGradeLevel(e.target.value as CourseLevel)}
                      className="w-full h-11 pl-10 pr-8 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] cursor-pointer"
                    >
                      {COURSE_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <div className="space-y-1.5">
              <label htmlFor="auth-email" className="text-xs font-semibold text-slate-700">
                Correo electrónico
              </label>
              <div className="relative flex items-center">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="estudiante@colegio.cl"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="auth-password" className="text-xs font-semibold text-slate-700">
                Contraseña
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-xl bg-[#1D4ED8] hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRegistering ? 'Creando cuenta...' : 'Ingresando...'}</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>{isRegistering ? 'Crear cuenta' : 'Iniciar sesión'}</span>
                </>
              )}
            </button>
          </form>

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-200" />
            <span className="shrink mx-3 text-xs font-medium text-slate-400">o prueba primero</span>
            <div className="flex-grow border-t border-slate-200" />
          </div>

          <button
            type="button"
            onClick={onEnterGuestMode}
            className="w-full h-11 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
            <span>Modo Invitado (Demo sin cuenta)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
