import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, ChevronDown, Loader2, MapPin, Plus, Search, X } from 'lucide-react';
import { CHILEAN_SCHOOLS } from '../data/chileanSchools';
import {
  createSchoolInDb,
  getAuthenticatedUser,
  searchSchoolsFromDb,
  translateSupabaseError,
} from '../services/academicService';
import { School } from '../types/academic';

interface SchoolAutocompleteProps {
  selectedSchool: School;
  userId?: string | null;
  onSelectSchool: (school: School) => void;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const SchoolAutocomplete: React.FC<SchoolAutocompleteProps> = ({
  selectedSchool,
  userId,
  onSelectSchool,
}) => {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [dbResults, setDbResults] = useState<School[]>([]);

  const [isManualMode, setIsManualMode] = useState(false);
  const [manualName, setManualName] = useState('');
  const [manualCommune, setManualCommune] = useState('');
  const [manualRegion, setManualRegion] = useState('Metropolitana');
  const [manualError, setManualError] = useState('');
  const [isSavingManual, setIsSavingManual] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedQuery = query.trim();
  const hasMinChars = trimmedQuery.length >= 2;

  // Query public.schools via Supabase with 300ms debounce when >= 2 characters are typed
  useEffect(() => {
    if (!userId || !isOpen) return;

    if (!hasMinChars) {
      setDbResults([]);
      setIsSearching(false);
      setSearchError(null);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const results = await searchSchoolsFromDb(trimmedQuery);
        if (!cancelled) {
          setDbResults(results);
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(translateSupabaseError(err, 'Error al buscar colegios en la base de datos.'));
        }
      } finally {
        if (!cancelled) {
          setIsSearching(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery, hasMinChars, isOpen, userId]);

  const localFilteredSchools = useMemo(() => {
    const q = normalizeText(query);
    if (q.length < 2) return [];
    return CHILEAN_SCHOOLS.filter((school) => {
      const haystack = normalizeText(
        `${school.name} ${school.commune} ${school.region} ${school.rbd ?? ''} ${school.dependency || ''}`
      );
      return haystack.includes(q);
    }).slice(0, 20);
  }, [query]);

  const displayedSchools = userId ? dbResults : localFilteredSchools;

  const handleManualSubmit = async () => {
    const cleanName = manualName.trim();
    const cleanCommune = manualCommune.trim();
    if (!cleanName || !cleanCommune) {
      setManualError('Ingresa el nombre del colegio o liceo y su comuna o ciudad.');
      return;
    }

    setManualError('');
    const activeUser = userId ? await getAuthenticatedUser() : null;

    if (activeUser) {
      setIsSavingManual(true);
      try {
        const createdSchool = await createSchoolInDb({
          name: cleanName,
          commune: cleanCommune,
          region: manualRegion.trim() || 'Chile',
          dependency: 'Particular Subvencionado',
        });
        onSelectSchool(createdSchool);
        setManualName('');
        setManualCommune('');
        setIsManualMode(false);
        setIsOpen(false);
        setQuery('');
      } catch (err) {
        setManualError(translateSupabaseError(err, 'No se pudo guardar el colegio en la base de datos.'));
      } finally {
        setIsSavingManual(false);
      }
      return;
    }

    const customSchool: School = {
      id: `custom-${Date.now()}`,
      name: cleanName,
      commune: cleanCommune,
      region: manualRegion.trim() || 'Chile',
      dependency: 'Particular Subvencionado',
      isCustom: true,
    };
    onSelectSchool(customSchool);
    setManualName('');
    setManualCommune('');
    setIsManualMode(false);
    setIsOpen(false);
    setQuery('');
  };

  const openManualForm = () => {
    setManualName(trimmedQuery);
    setManualError('');
    setIsManualMode(true);
    setIsOpen(false);
  };

  return (
    <div ref={containerRef} className="relative space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor="school-search-input" className="text-sm font-semibold text-slate-800">
          Colegio o Liceo en Chile
        </label>
        <button
          type="button"
          onClick={() => {
            setIsManualMode((prev) => !prev);
            setIsOpen(false);
          }}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:text-blue-800 min-h-[36px] px-2 rounded-lg hover:bg-blue-50 transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{isManualMode ? 'Volver al buscador' : 'Agregar manualmente'}</span>
        </button>
      </div>

      {/* Selected School Card */}
      <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <Building2 className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 truncate">{selectedSchool.name}</p>
            <p className="text-xs text-slate-500 flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span>
                {selectedSchool.commune} • {selectedSchool.region}
                {selectedSchool.rbd ? ` (RBD: ${selectedSchool.rbd})` : ''}
                {selectedSchool.isCustom ? ' · Agregado manualmente' : ''}
              </span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setIsManualMode(false);
            setIsOpen((prev) => !prev);
          }}
          className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8] bg-white border border-slate-200 px-2.5 py-1.5 rounded-lg transition-colors min-h-[36px]"
        >
          <span>Cambiar</span>
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {isManualMode ? (
        <div className="rounded-xl border border-blue-200 bg-blue-50/40 p-3.5 space-y-3">
          <p className="text-xs font-semibold text-slate-800">
            Ingresa los datos de tu establecimiento
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Nombre del Colegio o Liceo
              </label>
              <input
                type="text"
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                placeholder="Ej: Liceo Polivalente San Carlos"
                maxLength={140}
                className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Comuna / Ciudad
              </label>
              <input
                type="text"
                value={manualCommune}
                onChange={(e) => setManualCommune(e.target.value)}
                placeholder="Ej: Maipú, Concepción, Los Ángeles..."
                maxLength={80}
                className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Región</label>
              <input
                type="text"
                value={manualRegion}
                onChange={(e) => setManualRegion(e.target.value)}
                placeholder="Ej: Biobío"
                maxLength={80}
                className="w-full h-11 px-3 rounded-lg bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
              />
            </div>
          </div>
          {manualError && <p className="text-xs text-[#EF4444] font-medium">{manualError}</p>}
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setIsManualMode(false);
                setManualError('');
              }}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-200/70 min-h-[40px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleManualSubmit}
              disabled={isSavingManual}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#1D4ED8] text-white hover:bg-blue-800 disabled:opacity-60 transition-colors min-h-[40px] inline-flex items-center gap-1.5"
            >
              {isSavingManual && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isSavingManual ? 'Guardando...' : 'Usar este colegio'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            <input
              id="school-search-input"
              type="text"
              value={query}
              onFocus={() => setIsOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsOpen(true);
              }}
              placeholder="Busca por nombre, comuna o RBD (ej: Liceo Bicentenario, Los Ángeles)..."
              className="w-full h-11 pl-9 pr-9 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:border-transparent"
            />
            {query && (
              <button
                type="button"
                aria-label="Limpiar búsqueda de colegio"
                onClick={() => {
                  setQuery('');
                  setDbResults([]);
                  setIsOpen(true);
                }}
                className="absolute right-2 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {isOpen && (
            <div className="absolute z-30 mt-1.5 w-full bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {!hasMinChars ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    Escribe al menos <strong>2 caracteres</strong> para buscar entre más de 11.000 colegios de Chile (por nombre, comuna o RBD).
                  </div>
                ) : isSearching ? (
                  <div className="p-4 flex items-center justify-center gap-2 text-xs text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
                    <span>Buscando establecimientos en Chile...</span>
                  </div>
                ) : searchError ? (
                  <div className="p-4 text-center text-xs text-[#EF4444] font-medium">
                    {searchError}
                  </div>
                ) : displayedSchools.length === 0 ? (
                  <div className="p-4 text-center space-y-1">
                    <p className="text-sm font-medium text-slate-700">
                      No encontramos establecimientos que coincidan con “{trimmedQuery}”.
                    </p>
                    <p className="text-xs text-slate-500">
                      Intenta con la comuna o agrégalo manualmente abajo.
                    </p>
                  </div>
                ) : (
                  displayedSchools.map((school) => {
                    const isSelected = school.id === selectedSchool.id;
                    return (
                      <button
                        key={school.id}
                        type="button"
                        onClick={() => {
                          onSelectSchool(school);
                          setIsOpen(false);
                          setQuery('');
                        }}
                        className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 transition-colors min-h-[48px] ${
                          isSelected ? 'bg-blue-50/70' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{school.name}</p>
                          <p className="text-xs text-slate-500 truncate mt-0.5">
                            {school.commune} • {school.region}
                            {school.rbd ? ` (RBD: ${school.rbd})` : ''}
                          </p>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-[#1D4ED8] shrink-0" />}
                      </button>
                    );
                  })
                )}
              </div>
              <div className="border-t border-slate-200 bg-slate-50 p-2">
                <button
                  type="button"
                  onClick={openManualForm}
                  className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold text-[#1D4ED8] hover:bg-blue-100/60 transition-colors min-h-[40px]"
                >
                  <span>+ ¿No encuentras tu colegio? Agrégalo manualmente</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
