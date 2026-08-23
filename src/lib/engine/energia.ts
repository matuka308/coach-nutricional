import type {
  Antropometria,
  CargaDia,
  Energetica,
  Intake,
  Sesion,
  TipoSesion,
} from "../types";

/**
 * Equivalentes metabólicos (MET) por tipo de sesión.
 * Valores del Compendium of Physical Activities ajustados al perfil de
 * entrenamiento concurrente (CrossFit / Hyrox), donde el trabajo real alterna
 * picos glucolíticos con transiciones aeróbicas.
 */
const MET: Record<TipoSesion, number> = {
  metcon: 10.0,
  fuerza: 5.5,
  // Arranque y envión: demanda neural alta pero densidad metabólica baja, porque
  // el trabajo real son series cortas separadas por descansos largos. Queda
  // apenas debajo de fuerza general, que encadena más volumen por minuto.
  weightlifting: 5.0,
  gimnasia: 5.0,
  "aerobico-z2": 7.5,
  intervalos: 11.0,
  "hyrox-sim": 12.0,
  carrera: 9.5,
  competencia: 11.0,
  movilidad: 2.5,
  descanso: 0,
};

const FACTOR_TRABAJO = {
  sedentario: 1.15,
  "de-pie": 1.25,
  fisico: 1.35,
  "muy-fisico": 1.45,
} as const;

/** kcal por kg de tejido corporal — usado para estimar ritmo de cambio de peso. */
const KCAL_POR_KG = 7700;

export function nombreDia(dia: number): string {
  return ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"][dia];
}

/**
 * Gasto NETO de una sesión: se descuenta el metabolismo basal de esos minutos
 * para no contarlo dos veces (ya está dentro de la TMB).
 */
export function gastoSesion(s: Sesion, peso: number): number {
  if (s.tipo === "descanso" || s.duracion <= 0) return 0;
  // El RPE modula la intensidad real: RPE 5 = MET nominal, RPE 10 = +25%.
  const factorRpe = 0.75 + s.rpe * 0.05;
  const metEfectivo = Math.max(1, MET[s.tipo] * factorRpe);
  return Math.round(((metEfectivo - 1) * 3.5 * peso * s.duracion) / 200);
}

export function calcularAntropometria(i: Intake): Antropometria {
  const alturaM = i.altura / 100;
  const imc = i.peso / (alturaM * alturaM);

  let grasa = i.grasaCorporal ?? 0;
  let estimada = false;

  if (!i.grasaCorporal || i.grasaCorporal <= 0) {
    // Deurenberg: sirve como punto de partida, NO como dato de composición.
    // Sobreestima en personas muy entrenadas, por eso queda marcado como estimado.
    const sexoN = i.sexo === "masculino" ? 1 : 0;
    grasa = 1.2 * imc + 0.23 * i.edad - 10.8 * sexoN - 5.4;
    grasa = Math.min(45, Math.max(i.sexo === "masculino" ? 6 : 12, grasa));
    estimada = true;
  }

  const masaGrasa = (i.peso * grasa) / 100;
  const masaLibreGrasa = i.peso - masaGrasa;

  return {
    imc: round1(imc),
    grasaCorporal: round1(grasa),
    grasaEstimada: estimada,
    masaLibreGrasa: round1(masaLibreGrasa),
    masaGrasa: round1(masaGrasa),
    pesoObjetivoSugerido: i.pesoObjetivo,
  };
}

export function clasificarCarga(gastoDia: number, peso: number): CargaDia {
  // Normalizado por peso corporal para que un atleta de 60 kg y otro de 95 kg
  // se clasifiquen con la misma vara.
  const porKg = gastoDia / peso;
  if (porKg <= 0.5) return "descanso";
  if (porKg < 4) return "baja";
  if (porKg < 8) return "moderada";
  if (porKg < 13) return "alta";
  return "muy-alta";
}

export function calcularEnergetica(i: Intake, antro: Antropometria): Energetica {
  // --- TMB
  let tmb: number;
  let formula: string;
  if (!antro.grasaEstimada) {
    // Cunningham usa masa libre de grasa: es la fórmula de referencia cuando
    // hay una medición real de composición corporal.
    tmb = 500 + 22 * antro.masaLibreGrasa;
    formula = "Cunningham (sobre masa libre de grasa medida)";
  } else {
    // Mifflin-St Jeor: la más precisa cuando sólo hay peso, altura, edad y sexo.
    const base = 10 * i.peso + 6.25 * i.altura - 5 * i.edad;
    tmb = i.sexo === "masculino" ? base + 5 : base - 161;
    formula = "Mifflin-St Jeor";
  }
  tmb = Math.round(tmb);

  // --- NEAT (todo lo que no es entrenamiento: trabajo, pasos, vida diaria)
  const ajustePasos = clamp((i.pasosDiarios - 5000) / 10000 * 0.1, -0.1, 0.15);
  const factorNeat = round2(FACTOR_TRABAJO[i.tipoTrabajo] + ajustePasos);
  const gastoNeat = Math.round(tmb * factorNeat);

  // --- Gasto de entrenamiento
  const semanal = i.sesiones.reduce((acc, s) => acc + gastoSesion(s, i.peso), 0);
  const promedioDia = Math.round(semanal / 7);
  const gastoTotalPromedio = gastoNeat + promedioDia;

  // --- Ajuste según objetivo
  const pctPorUrgencia = {
    "perder-grasa": { conservador: -0.1, moderado: -0.18, agresivo: -0.25 },
    "ganar-musculo": { conservador: 0.08, moderado: 0.12, agresivo: 0.18 },
    recomposicion: { conservador: 0, moderado: 0, agresivo: -0.05 },
    rendimiento: { conservador: 0, moderado: 0, agresivo: 0 },
    mantenimiento: { conservador: 0, moderado: 0, agresivo: 0 },
  } as const;

  let pct = pctPorUrgencia[i.objetivo][i.urgencia];

  // Techo de velocidad: perder más de 0.8% del peso por semana canibaliza
  // masa muscular y hunde el rendimiento. Ganar más de 0.5% es casi todo grasa.
  const limiteKcalDia =
    pct < 0
      ? (0.008 * i.peso * KCAL_POR_KG) / 7
      : (0.005 * i.peso * KCAL_POR_KG) / 7;
  let ajuste = gastoTotalPromedio * pct;
  if (Math.abs(ajuste) > limiteKcalDia) {
    ajuste = Math.sign(ajuste) * limiteKcalDia;
    pct = ajuste / gastoTotalPromedio;
  }

  let objetivoPromedio = Math.round(gastoTotalPromedio + ajuste);

  // --- Piso de disponibilidad energética (RED-S)
  // DE = (ingesta - gasto de entrenamiento) / kg de masa libre de grasa.
  // Por debajo de 30 kcal/kg MLG se compromete función endocrina, densidad ósea
  // y adaptación al entrenamiento. Nunca prescribimos por debajo de ese umbral.
  const pisoDE = Math.round(30 * antro.masaLibreGrasa + promedioDia);
  if (objetivoPromedio < pisoDE) objetivoPromedio = pisoDE;

  const disponibilidadEnergetica =
    (objetivoPromedio - promedioDia) / antro.masaLibreGrasa;

  const ritmoSemanalKg =
    ((objetivoPromedio - gastoTotalPromedio) * 7) / KCAL_POR_KG;

  return {
    tmb,
    formulaTmb: formula,
    factorNeat,
    gastoNeat,
    gastoEntrenamientoSemanal: semanal,
    gastoEntrenamientoPromedioDia: promedioDia,
    gastoTotalPromedio,
    objetivoPromedio,
    ajusteKcal: objetivoPromedio - gastoTotalPromedio,
    ritmoSemanalKg: round2(ritmoSemanalKg),
    disponibilidadEnergetica: round1(disponibilidadEnergetica),
  };
}

export const round1 = (n: number) => Math.round(n * 10) / 10;
export const round2 = (n: number) => Math.round(n * 100) / 100;
export const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, n));

/** "HH:MM" -> minutos desde medianoche */
export function aMinutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** minutos desde medianoche -> "HH:MM" (envuelve en 24 h) */
export function aHora(min: number): string {
  const t = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60);
  const m = Math.round(t % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
