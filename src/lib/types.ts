// Tipos centrales del sistema de coaching nutricional.

export type Sexo = "masculino" | "femenino";

export type Objetivo =
  | "perder-grasa"
  | "ganar-musculo"
  | "recomposicion"
  | "rendimiento"
  | "mantenimiento";

export type Deporte =
  | "crossfit"
  | "hyrox"
  | "hibrido"
  | "fuerza"
  | "endurance"
  | "equipo"
  | "otro";

export type NivelCompetitivo =
  | "principiante"
  | "intermedio"
  | "avanzado"
  | "elite";

export type PatronDieta =
  | "omnivoro"
  | "pescetariano"
  | "vegetariano"
  | "vegano";

/** Etiquetas de exclusión. Un alimento se descarta si tiene alguna de estas. */
export type Restriccion =
  | "gluten"
  | "lactosa"
  | "frutos-secos"
  | "huevo"
  | "soja"
  | "mariscos"
  | "cerdo"
  | "alto-fodmap";

export type TipoTrabajo = "sedentario" | "de-pie" | "fisico" | "muy-fisico";

export type TipoSesion =
  | "metcon"
  | "fuerza"
  | "weightlifting"
  | "gimnasia"
  | "aerobico-z2"
  | "intervalos"
  | "hyrox-sim"
  | "carrera"
  | "competencia"
  | "movilidad"
  | "descanso";

export interface Sesion {
  /** 0 = lunes ... 6 = domingo */
  dia: number;
  tipo: TipoSesion;
  /** "HH:MM" en 24h */
  hora: string;
  /** duración en minutos */
  duracion: number;
  /** 1-10 */
  rpe: number;
}

export interface Intake {
  // --- Identidad y contacto
  nombre: string;
  email: string;
  /** Tal cual lo escribió el atleta, en formato local. Se normaliza con normalizarTelefono(). */
  telefono?: string;
  /** Código ISO 3166-1 alpha-2 ("AR", "ES"). Define el prefijo del teléfono. */
  pais?: string;

  // --- Antropometría
  edad: number;
  sexo: Sexo;
  peso: number; // kg
  altura: number; // cm
  grasaCorporal?: number; // % — opcional
  metodoGrasa?: string; // ISAK, DEXA, bioimpedancia, estimado
  pesoObjetivo?: number; // kg

  // --- Rutina diaria
  horaDespertar: string; // "HH:MM"
  horaDormir: string; // "HH:MM"
  horasSueno: number;
  calidadSueno: number; // 1-5
  tipoTrabajo: TipoTrabajo;
  horasTrabajo: number;
  pasosDiarios: number;
  nivelEstres: number; // 1-5

  // --- Deporte
  deporte: Deporte;
  nivel: NivelCompetitivo;
  anosExperiencia: number;
  sesiones: Sesion[];
  proximoEvento?: string; // fecha ISO
  nombreEvento?: string;

  // --- Objetivo
  objetivo: Objetivo;
  urgencia: "conservador" | "moderado" | "agresivo";

  // --- Alimentación
  patronDieta: PatronDieta;
  restricciones: Restriccion[];
  alimentosExcluidos: string[]; // texto libre, por gusto
  comidasPorDia: number; // 3-6
  tiempoCocinar: "poco" | "medio" | "bastante";
  presupuesto: "ajustado" | "medio" | "amplio";

  // --- Digestivo / tolerancia
  problemasGI: boolean;
  detalleGI?: string;
  experienciaGeles: boolean;

  // --- Suplementos y salud
  suplementosActuales: string[];
  aperturaSuplementos: boolean;
  /**
   * Si es false, la proteína en polvo no entra en las comidas del plan. No se
   * asume: un plan que reparte batidos a quien no los toma obliga a comprar algo
   * que el atleta no pidió.
   */
  usaProteinaPolvo: boolean;
  condicionesMedicas: string[];
  medicacion?: string;
  embarazoLactancia?: boolean;

  notas?: string;
}

// ---------------------------------------------------------------------------
// Salida del motor
// ---------------------------------------------------------------------------

export interface Macros {
  kcal: number;
  proteina: number; // g
  carbos: number; // g
  grasas: number; // g
}

export interface AlimentoPorcion {
  nombre: string;
  gramos: number;
  medidaCasera: string;
  kcal: number;
  proteina: number;
  carbos: number;
  grasas: number;
}

export interface Comida {
  nombre: string;
  hora: string;
  proposito: string;
  alimentos: AlimentoPorcion[];
  macros: Macros;
  porque: string;
}

export type CargaDia = "descanso" | "baja" | "moderada" | "alta" | "muy-alta";

export interface DiaPlan {
  dia: number;
  nombreDia: string;
  carga: CargaDia;
  sesiones: Sesion[];
  gastoEntrenamiento: number; // kcal netas
  objetivoDia: Macros;
  /** Lo que realmente suman las comidas más lo que se toma durante la sesión. */
  realDia: Macros;
  gPorKg: { proteina: number; carbos: number; grasas: number };
  comidas: Comida[];
  peri?: PeriEntreno;
  porque: string;
}

export interface PeriEntreno {
  sesionRef: Sesion;
  antes: { momento: string; detalle: string; gramosCarbos: number; porque: string };
  durante: { detalle: string; gramosCarbosHora: number; porque: string };
  despues: { momento: string; detalle: string; gramosCarbos: number; gramosProteina: number; porque: string };
  hidratacion: { detalle: string; mlPorHora: number; sodioMgPorLitro: number; porque: string };
}

export interface Suplemento {
  nombre: string;
  dosis: string;
  momento: string;
  evidencia: "A" | "B" | "C";
  porque: string;
  alternativaNatural?: string;
}

export interface Alerta {
  nivel: "critica" | "advertencia" | "info";
  titulo: string;
  detalle: string;
}

export interface Antropometria {
  imc: number;
  grasaCorporal: number;
  grasaEstimada: boolean;
  masaLibreGrasa: number;
  masaGrasa: number;
  pesoObjetivoSugerido?: number;
}

export interface Energetica {
  tmb: number;
  formulaTmb: string;
  factorNeat: number;
  gastoNeat: number;
  gastoEntrenamientoSemanal: number;
  gastoEntrenamientoPromedioDia: number;
  gastoTotalPromedio: number;
  objetivoPromedio: number;
  ajusteKcal: number;
  ritmoSemanalKg: number;
  disponibilidadEnergetica: number;
}

/**
 * Qué tan lejos llega el plan cuando el atleta dispara una alerta crítica.
 *
 * - `ninguna`: plan completo.
 * - `restrictiva`: se entrega el plan pero sin suplementación y sin déficit ni
 *   superávit calórico. Aplica a medicación, condiciones médicas declaradas y
 *   disponibilidad energética bajo el umbral de RED-S: son casos de "consultalo
 *   con tu médico", donde comer según el gasto sigue siendo útil.
 * - `bloqueante`: no se entrega plan, sólo la alerta y la derivación. Aplica a
 *   embarazo, lactancia y menores de 18, donde la propia alerta dice que el plan
 *   no corresponde. Mostrarlo igual contradiría el texto que lo acompaña.
 */
export type PoliticaEntrega = "ninguna" | "restrictiva" | "bloqueante";

export interface Plan {
  /**
   * Política aplicada por las alertas críticas. Se decide en el motor y no en
   * la vista, para que ninguna vía de entrega (pantalla, PDF, email) pueda
   * saltearse el filtro por olvido.
   */
  restriccion: PoliticaEntrega;
  generadoEl: string;
  intake: Intake;
  antropometria: Antropometria;
  energetica: Energetica;
  estrategia: { titulo: string; resumen: string; principios: string[] };
  dias: DiaPlan[];
  suplementos: Suplemento[];
  recuperacion: { titulo: string; detalle: string; porque: string }[];
  hidratacion: { titulo: string; detalle: string }[];
  competencia?: { titulo: string; detalle: string }[];
  alertas: Alerta[];
  monitoreo: string[];
  referencias: string[];
}
