import { AppState, CourseLevel, School, Subject } from '../types/academic';

export const COURSE_LEVELS: CourseLevel[] = [
  '1° Básico',
  '2° Básico',
  '3° Básico',
  '4° Básico',
  '5° Básico',
  '6° Básico',
  '7° Básico',
  '8° Básico',
  '1° Medio',
  '2° Medio',
  '3° Medio',
  '3° Medio TP',
  '4° Medio',
  '4° Medio TP',
];

export const CHILEAN_SCHOOLS: School[] = [
  // Región Metropolitana
  { id: 'rm-in', name: 'Instituto Nacional General José Miguel Carrera', commune: 'Santiago', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-carmela', name: 'Liceo Carmela Carvajal de Prat', commune: 'Providencia', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-lastarria', name: 'Liceo José Victorino Lastarria', commune: 'Providencia', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-tajamar', name: 'Liceo 7 de Providencia Luisa Saavedra de González', commune: 'Providencia', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-santiago', name: 'Liceo de Aplicación', commune: 'Santiago', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-javiera', name: 'Liceo N° 1 Javiera Carrera', commune: 'Santiago', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-bic-stgo', name: 'Liceo Bicentenario Italia', commune: 'Santiago', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-san-ignacio', name: 'Colegio San Ignacio El Bosque', commune: 'Providencia', region: 'Metropolitana', dependency: 'Particular Pagado' },
  { id: 'rm-don-bosco', name: 'Liceo Salesiano Camilo Ortúzar Montt', commune: 'Macul', region: 'Metropolitana', dependency: 'Particular Subvencionado' },
  { id: 'rm-maipu', name: 'Liceo Bicentenario de Niñas de Maipú', commune: 'Maipú', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-puente', name: 'Colegio Polivalente Domingo Matte Mesías', commune: 'Puente Alto', region: 'Metropolitana', dependency: 'Particular Subvencionado' },
  { id: 'rm-florida', name: 'Colegio Alcántara de La Florida', commune: 'La Florida', region: 'Metropolitana', dependency: 'Particular Subvencionado' },
  { id: 'rm-lascondes', name: 'Liceo Bicentenario Santa María de Las Condes', commune: 'Las Condes', region: 'Metropolitana', dependency: 'Municipal' },
  { id: 'rm-nunoa', name: 'Liceo Augusto D’Halmar', commune: 'Ñuñoa', region: 'Metropolitana', dependency: 'Municipal' },

  // Región de Valparaíso
  { id: 'val-eduardo', name: 'Liceo Eduardo de la Barra', commune: 'Valparaíso', region: 'Valparaíso', dependency: 'Servicio Local' },
  { id: 'val-vina', name: 'Liceo Bicentenario de Viña del Mar', commune: 'Viña del Mar', region: 'Valparaíso', dependency: 'Municipal' },
  { id: 'val-mackay', name: 'The Mackay School', commune: 'Viña del Mar', region: 'Valparaíso', dependency: 'Particular Pagado' },
  { id: 'val-ruben', name: 'Colegio Rubén Castro', commune: 'Viña del Mar', region: 'Valparaíso', dependency: 'Particular Subvencionado' },
  { id: 'val-quilpue', name: 'Liceo Gastronómico y Técnico de Quilpué', commune: 'Quilpué', region: 'Valparaíso', dependency: 'Municipal' },

  // Región del Biobío
  { id: 'bio-angeles', name: 'Liceo Bicentenario de Los Ángeles', commune: 'Los Ángeles', region: 'Biobío', dependency: 'Municipal' },
  { id: 'bio-alem-la', name: 'Colegio San Ignacio de Los Ángeles', commune: 'Los Ángeles', region: 'Biobío', dependency: 'Particular Subvencionado' },
  { id: 'bio-huertos', name: 'Liceo Comercial Diego Portales Palazuelos', commune: 'Los Ángeles', region: 'Biobío', dependency: 'Municipal' },
  { id: 'bio-conce', name: 'Liceo Enrique Molina Garmendia', commune: 'Concepción', region: 'Biobío', dependency: 'Servicio Local' },
  { id: 'bio-fiscal', name: 'Liceo de Niñas de Concepción', commune: 'Concepción', region: 'Biobío', dependency: 'Servicio Local' },
  { id: 'bio-sagrados', name: 'Colegio Sagrados Corazones de Concepción', commune: 'Hualpén', region: 'Biobío', dependency: 'Particular Subvencionado' },
  { id: 'bio-inmaculada', name: 'Colegio Inmaculada Concepción', commune: 'Concepción', region: 'Biobío', dependency: 'Particular Subvencionado' },
  { id: 'bio-talcahuano', name: 'Liceo Bicentenario Almirante Pedro Espina Ritchie', commune: 'Talcahuano', region: 'Biobío', dependency: 'Servicio Local' },

  // Región de Ñuble
  { id: 'nub-marta', name: 'Liceo Marta Brunet Cáraves', commune: 'Chillán', region: 'Ñuble', dependency: 'Servicio Local' },
  { id: 'nub-narciso', name: 'Liceo Narciso Tondreau', commune: 'Chillán', region: 'Ñuble', dependency: 'Servicio Local' },

  // Región de Antofagasta
  { id: 'ant-mario', name: 'Liceo Experimental Artístico de Antofagasta', commune: 'Antofagasta', region: 'Antofagasta', dependency: 'Particular Subvencionado' },
  { id: 'ant-hombres', name: 'Liceo Bicentenario Andrés Sabella', commune: 'Antofagasta', region: 'Antofagasta', dependency: 'Servicio Local' },
  { id: 'ant-sanluis', name: 'Colegio San Luis de Antofagasta', commune: 'Antofagasta', region: 'Antofagasta', dependency: 'Particular Pagado' },
  { id: 'ant-calama', name: 'Liceo Bicentenario Diego Portales', commune: 'Calama', region: 'Antofagasta', dependency: 'Servicio Local' },

  // Región de La Araucanía
  { id: 'ara-temuco', name: 'Liceo Bicentenario de Temuco', commune: 'Temuco', region: 'La Araucanía', dependency: 'Municipal' },
  { id: 'ara-pablo', name: 'Liceo Pablo Neruda', commune: 'Temuco', region: 'La Araucanía', dependency: 'Municipal' },
  { id: 'ara-claret', name: 'Instituto Claret', commune: 'Temuco', region: 'La Araucanía', dependency: 'Particular Subvencionado' },
  { id: 'ara-angol', name: 'Liceo Bicentenario Enrique Ballacey Cottereau', commune: 'Angol', region: 'La Araucanía', dependency: 'Servicio Local' },

  // Región de Los Lagos
  { id: 'lag-pmontt', name: 'Liceo de Hombres Manuel Montt', commune: 'Puerto Montt', region: 'Los Lagos', dependency: 'Servicio Local' },
  { id: 'lag-sanjorge', name: 'Colegio San Francisco Javier', commune: 'Puerto Montt', region: 'Los Lagos', dependency: 'Particular Pagado' },
  { id: 'lag-osorno', name: 'Liceo Carmela Carvajal de Prat de Osorno', commune: 'Osorno', region: 'Los Lagos', dependency: 'Municipal' },
  { id: 'lag-castro', name: 'Liceo Galvarino Riveros Cárdenas', commune: 'Castro', region: 'Los Lagos', dependency: 'Servicio Local' },

  // Región de Los Ríos
  { id: 'rio-valdivia', name: 'Liceo Armando Robles Rivera', commune: 'Valdivia', region: 'Los Ríos', dependency: 'Municipal' },
  { id: 'rio-instituto', name: 'Instituto Salesiano de Valdivia', commune: 'Valdivia', region: 'Los Ríos', dependency: 'Particular Subvencionado' },

  // Región del Maule
  { id: 'mau-talca', name: 'Liceo Abate Molina', commune: 'Talca', region: 'Maule', dependency: 'Municipal' },
  { id: 'mau-curico', name: 'Liceo Bicentenario Zapallar', commune: 'Curicó', region: 'Maule', dependency: 'Municipal' },

  // Región de O'Higgins
  { id: 'ohi-rancagua', name: 'Liceo Óscar Castro Zúñiga', commune: 'Rancagua', region: 'O’Higgins', dependency: 'Municipal' },
  { id: 'ohi-maristas', name: 'Instituto O’Higgins de Rancagua', commune: 'Rancagua', region: 'O’Higgins', dependency: 'Particular Pagado' },

  // Región de Coquimbo
  { id: 'coq-serena', name: 'Liceo Gregorio Cordovez', commune: 'La Serena', region: 'Coquimbo', dependency: 'Servicio Local' },
  { id: 'coq-coquimbo', name: 'Instituto Superior de Comercio de Coquimbo', commune: 'Coquimbo', region: 'Coquimbo', dependency: 'Servicio Local' },

  // Región de Atacama
  { id: 'ata-copiapo', name: 'Liceo José Antonio Carvajal', commune: 'Copiapó', region: 'Atacama', dependency: 'Servicio Local' },

  // Región de Tarapacá
  { id: 'tar-iquique', name: 'Liceo Bicentenario Domingo Santa María', commune: 'Iquique', region: 'Tarapacá', dependency: 'Particular Subvencionado' },

  // Región de Arica y Parinacota
  { id: 'ari-arica', name: 'Liceo Octavio Palma Pérez', commune: 'Arica', region: 'Arica y Parinacota', dependency: 'Servicio Local' },

  // Región de Aysén
  { id: 'ays-coyhaique', name: 'Liceo San Felipe Benicio', commune: 'Coyhaique', region: 'Aysén', dependency: 'Particular Subvencionado' },

  // Región de Magallanes
  { id: 'mag-punta', name: 'Liceo San José de Punta Arenas', commune: 'Punta Arenas', region: 'Magallanes', dependency: 'Particular Subvencionado' },
];

export const createDefaultCurriculumSubjects = (): Subject[] => [
  { id: 'sub-lengua', name: 'Lengua y Literatura', teacher: 'Prof. Andrea Valenzuela', sem1: [], sem2: [] },
  { id: 'sub-matematica', name: 'Matemática', teacher: 'Prof. Carlos Morales', sem1: [], sem2: [] },
  { id: 'sub-historia', name: 'Historia, Geografía y Cs. Sociales', teacher: 'Prof. Marcela Soto', sem1: [], sem2: [] },
  { id: 'sub-biologia', name: 'Biología', teacher: 'Prof. Rodrigo Fuentes', sem1: [], sem2: [] },
  { id: 'sub-fisica', name: 'Física', teacher: 'Prof. Camila Herrera', sem1: [], sem2: [] },
  { id: 'sub-quimica', name: 'Química', teacher: 'Prof. Patricio Lagos', sem1: [], sem2: [] },
  { id: 'sub-ingles', name: 'Inglés', teacher: 'Miss Katherine Rojas', sem1: [], sem2: [] },
  { id: 'sub-edfisica', name: 'Educación Física y Salud', teacher: 'Prof. Sebastián Navarro', sem1: [], sem2: [] },
  { id: 'sub-artes', name: 'Artes y Tecnología', teacher: 'Prof. Valentina Díaz', sem1: [], sem2: [] },
];

export const createSampleAppState = (): AppState => ({
  profile: {
    name: 'Martina González',
    school: CHILEAN_SCHOOLS.find((s) => s.id === 'bio-angeles') || CHILEAN_SCHOOLS[0],
    course: '2° Medio',
  },
  activePeriod: 'annual',
  subjects: [
    {
      id: 'sub-lengua',
      name: 'Lengua y Literatura',
      teacher: 'Prof. Andrea Valenzuela',
      sem1: [
        { id: 'g-len-1', value: 5.1, label: 'Control Lectura', createdAt: '2026-04-10' },
        { id: 'g-len-2', value: 4.9, label: 'Ensayo Argumentativo', createdAt: '2026-05-18' },
        { id: 'g-len-3', value: 5.3, label: 'Prueba Unidad 2', createdAt: '2026-06-25' },
      ],
      sem2: [
        { id: 'g-len-4', value: 5.0, label: 'Análisis Literario', createdAt: '2026-08-22' },
        { id: 'g-len-5', value: 4.8, label: 'Debate Oral', createdAt: '2026-09-29' },
      ],
    },
    {
      id: 'sub-matematica',
      name: 'Matemática',
      teacher: 'Prof. Carlos Morales',
      sem1: [
        { id: 'g-mat-1', value: 3.6, label: 'Prueba Álgebra', createdAt: '2026-04-08' },
        { id: 'g-mat-2', value: 3.4, label: 'Control Ecuaciones', createdAt: '2026-05-14' },
        { id: 'g-mat-3', value: 3.8, label: 'Prueba Funciones', createdAt: '2026-06-20' },
      ],
      sem2: [
        { id: 'g-mat-4', value: 2.9, label: 'Prueba Geometría', createdAt: '2026-08-19' },
        { id: 'g-mat-5', value: 3.3, label: 'Control Logaritmos', createdAt: '2026-10-03' },
        { id: 'g-mat-6', value: 3.1, label: 'Taller Cuadrática', createdAt: '2026-11-05' },
      ],
    },
    {
      id: 'sub-historia',
      name: 'Historia, Geografía y Cs. Sociales',
      teacher: 'Prof. Marcela Soto',
      sem1: [
        { id: 'g-his-1', value: 4.1, label: 'Prueba Siglo XX', createdAt: '2026-04-12' },
        { id: 'g-his-2', value: 3.7, label: 'Informe Fuentes', createdAt: '2026-05-21' },
      ],
      sem2: [
        { id: 'g-his-3', value: 3.2, label: 'Control Geopolítica', createdAt: '2026-08-27' },
        { id: 'g-his-4', value: 3.8, label: 'Ensayo Cívico', createdAt: '2026-10-12' },
        { id: 'g-his-5', value: 4.1, label: 'Prueba Chile Contemporáneo', createdAt: '2026-11-08' },
      ],
    },
    {
      id: 'sub-biologia',
      name: 'Biología',
      teacher: 'Prof. Rodrigo Fuentes',
      sem1: [
        { id: 'g-bio-1', value: 4.6, label: 'Laboratorio Genética', createdAt: '2026-04-17' },
        { id: 'g-bio-2', value: 4.8, label: 'Prueba Sistema Nervioso', createdAt: '2026-06-05' },
      ],
      sem2: [
        { id: 'g-bio-3', value: 4.7, label: 'Control Evolución', createdAt: '2026-09-10' },
        { id: 'g-bio-4', value: 4.9, label: 'Proyecto Ecosistemas', createdAt: '2026-10-28' },
      ],
    },
    {
      id: 'sub-fisica',
      name: 'Física',
      teacher: 'Prof. Camila Herrera',
      sem1: [
        { id: 'g-fis-1', value: 4.1, label: 'Cinemática', createdAt: '2026-04-23' },
        { id: 'g-fis-2', value: 4.3, label: 'Leyes de Newton', createdAt: '2026-06-14' },
      ],
      sem2: [
        { id: 'g-fis-3', value: 4.2, label: 'Trabajo y Energía', createdAt: '2026-09-18' },
      ],
    },
    {
      id: 'sub-quimica',
      name: 'Química',
      teacher: 'Prof. Patricio Lagos',
      sem1: [
        { id: 'g-qui-1', value: 4.3, label: 'Estequiometría', createdAt: '2026-05-03' },
        { id: 'g-qui-2', value: 4.5, label: 'Disoluciones', createdAt: '2026-06-19' },
      ],
      sem2: [
        { id: 'g-qui-3', value: 4.6, label: 'Química Orgánica', createdAt: '2026-10-01' },
      ],
    },
    {
      id: 'sub-ingles',
      name: 'Inglés',
      teacher: 'Miss Katherine Rojas',
      sem1: [
        { id: 'g-ing-1', value: 5.5, label: 'Reading Test', createdAt: '2026-04-15' },
        { id: 'g-ing-2', value: 5.7, label: 'Oral Presentation', createdAt: '2026-06-09' },
      ],
      sem2: [
        { id: 'g-ing-3', value: 5.8, label: 'Listening Quiz', createdAt: '2026-09-07' },
        { id: 'g-ing-4', value: 6.0, label: 'Essay Writing', createdAt: '2026-10-22' },
      ],
    },
    {
      id: 'sub-edfisica',
      name: 'Educación Física y Salud',
      teacher: 'Prof. Sebastián Navarro',
      sem1: [
        { id: 'g-edf-1', value: 5.8, label: 'Test de Navette', createdAt: '2026-04-28' },
        { id: 'g-edf-2', value: 6.2, label: 'Deportes Colectivos', createdAt: '2026-06-22' },
      ],
      sem2: [
        { id: 'g-edf-3', value: 6.0, label: 'Acondicionamiento', createdAt: '2026-09-25' },
      ],
    },
    {
      id: 'sub-artes',
      name: 'Artes y Tecnología',
      teacher: 'Prof. Valentina Díaz',
      sem1: [
        { id: 'g-art-1', value: 4.8, label: 'Portafolio Diseño', createdAt: '2026-05-12' },
      ],
      sem2: [
        { id: 'g-art-2', value: 5.0, label: 'Prototipo Digital', createdAt: '2026-10-14' },
      ],
    },
  ],
});

export const createBlankAppState = (): AppState => ({
  profile: {
    name: '',
    school: CHILEAN_SCHOOLS[0],
    course: '2° Medio',
  },
  activePeriod: 'sem2',
  subjects: createDefaultCurriculumSubjects(),
});
