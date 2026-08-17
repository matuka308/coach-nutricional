import type { Antropometria, CargaDia, Intake, Macros } from "../types";
import { round1 } from "./energia";

/**
 * Rangos de carbohidratos por kg de peso corporal según la carga del día.
 * Es el marco de "fuel for the work required" de Louise Burke: los hidratos
 * no se fijan como un número plano semanal, se ajustan a la demanda real de
 * cada día. Días duros = alta disponibilidad de glucógeno. Días fáciles =
 * menos hidratos, mejor sensibilidad a la insulina y control energético.
 */
export const RANGO_CARBOS: Record<CargaDia, [number, number]> = {
  descanso: [3, 4],
  baja: [4, 5.5],
  moderada: [5, 7],
  alta: [7, 10],
  "muy-alta": [8, 12],
};

/** Modulación calórica del día según su carga (redistribuye, no cambia el total). */
const MODULACION: Record<CargaDia, number> = {
  descanso: -0.1,
  baja: -0.05,
  moderada: 0,
  alta: 0.05,
  "muy-alta": 0.1,
};

/**
 * Proteína en g/kg.
 * Rango de consenso (Morton 2018, Aragon & Schoenfeld): 1.6 g/kg cubre la
 * síntesis proteica en la mayoría; se sube en déficit para proteger masa magra,
 * porque cuanto más agresivo el déficit y más magro el atleta, mayor el riesgo
 * de perder músculo.
 */
function proteinaPorKg(i: Intake): { valor: number; porque: string } {
  let base: number;
  let porque: string;

  switch (i.objetivo) {
    case "perder-grasa":
      base = { conservador: 2.2, moderado: 2.4, agresivo: 2.6 }[i.urgencia];
      porque =
        "En déficit calórico la proteína es el macro que protege la masa muscular. Cuanto mayor el déficit, mayor el requerimiento: por eso subimos por encima del 1.6 g/kg de mantenimiento.";
      break;
    case "ganar-musculo":
      base = 2.0;
      porque =
        "2.0 g/kg cubre con margen la síntesis proteica en superávit. Subir más no aporta beneficio adicional y le quita espacio a los hidratos, que son los que sostienen el volumen de entrenamiento.";
      break;
    case "recomposicion":
      base = 2.3;
      porque =
        "La recomposición corporal (ganar músculo perdiendo grasa a la vez) sólo funciona con proteína alta y estímulo de fuerza consistente. 2.3 g/kg es el punto donde la evidencia muestra mejores resultados.";
      break;
    default:
      base = 1.8;
      porque =
        "1.8 g/kg cubre reparación tisular y adaptación al entrenamiento concurrente sin desplazar a los hidratos, que en rendimiento son la prioridad.";
  }

  // El atleta de resistencia puro necesita algo menos; el trabajo de fuerza es
  // el que empuja el requerimiento hacia arriba.
  if (i.deporte === "endurance") base -= 0.2;
  if (i.nivel === "elite") base += 0.1;

  return { valor: round1(Math.min(2.8, Math.max(1.4, base))), porque };
}

/**
 * Piso de grasas. Por debajo de ~0.8 g/kg se compromete la producción hormonal
 * y la absorción de vitaminas liposolubles. En mujeres el piso es innegociable
 * por su impacto sobre el ciclo menstrual y la salud ósea.
 */
function pisoGrasas(i: Intake): number {
  return i.sexo === "femenino" ? 0.9 : 0.8;
}

/**
 * Peso de referencia para prescribir proteína. En atletas con grasa corporal
 * alta, calcular sobre el peso total infla el número sin beneficio: se usa un
 * peso ajustado.
 */
export function pesoReferencia(i: Intake, antro: Antropometria): number {
  const umbral = i.sexo === "masculino" ? 25 : 32;
  if (antro.grasaCorporal <= umbral) return i.peso;
  return round1(antro.masaLibreGrasa * 1.25);
}

export interface ResultadoMacros {
  macros: Macros;
  gPorKg: { proteina: number; carbos: number; grasas: number };
  porqueProteina: string;
  porqueCarbos: string;
  porqueGrasas: string;
  advertencia?: string;
}

export function macrosDelDia(
  i: Intake,
  antro: Antropometria,
  carga: CargaDia,
  kcalBaseDia: number,
  ajustePctGlobal: number
): ResultadoMacros {
  const pesoRef = pesoReferencia(i, antro);
  const { valor: pgkg, porque: porqueProteina } = proteinaPorKg(i);

  // --- Calorías del día
  let modulacion = MODULACION[carga];
  if (i.objetivo === "recomposicion") {
    // Ciclado más marcado: comer alrededor del entrenamiento, recortar el resto.
    modulacion = { descanso: -0.18, baja: -0.1, moderada: 0, alta: 0.08, "muy-alta": 0.14 }[carga];
  }
  let kcal = Math.round(kcalBaseDia * (1 + ajustePctGlobal) * (1 + modulacion));

  // --- Proteína (constante todos los días)
  const proteina = Math.round(pgkg * pesoRef);

  // --- Grasas
  const piso = pisoGrasas(i);
  let grasas = Math.round(Math.max(piso * i.peso, (kcal * 0.25) / 9));

  // --- Carbohidratos: lo que queda
  let carbos = Math.round((kcal - proteina * 4 - grasas * 9) / 4);

  const [minCarbo] = RANGO_CARBOS[carga];
  const carbosMinimos = Math.round(minCarbo * i.peso);
  let advertencia: string | undefined;

  if (carbos < carbosMinimos) {
    // Primero se recorta grasa hasta su piso fisiológico: los hidratos tienen
    // prioridad porque son el sustrato del trabajo de alta intensidad.
    const grasasPiso = Math.round(piso * i.peso);
    if (grasas > grasasPiso) {
      grasas = grasasPiso;
      carbos = Math.round((kcal - proteina * 4 - grasas * 9) / 4);
    }
  }

  if (carbos < carbosMinimos) {
    if (i.objetivo === "perder-grasa" || i.objetivo === "recomposicion") {
      advertencia = `Con el déficit prescrito, los hidratos de este día (${carbos} g) quedan por debajo del mínimo recomendado para su carga de entrenamiento (${carbosMinimos} g). Es un compromiso aceptable de forma temporal, pero si el rendimiento cae, la prioridad es subir hidratos antes que sostener el déficit.`;
    } else {
      // Sin déficit no hay razón para quedarse corto: se suben las calorías.
      carbos = carbosMinimos;
      kcal = proteina * 4 + carbos * 4 + grasas * 9;
    }
  }

  carbos = Math.max(carbos, Math.round(2 * i.peso));
  kcal = proteina * 4 + carbos * 4 + grasas * 9;

  return {
    macros: { kcal, proteina, carbos, grasas },
    gPorKg: {
      proteina: round1(proteina / i.peso),
      carbos: round1(carbos / i.peso),
      grasas: round1(grasas / i.peso),
    },
    porqueProteina,
    porqueCarbos: `Día de carga ${carga}: el marco de referencia son ${RANGO_CARBOS[carga][0]}-${RANGO_CARBOS[carga][1]} g/kg. Se prescriben ${round1(carbos / i.peso)} g/kg (${carbos} g). Los hidratos son el combustible dominante por encima del 65% del VO2máx, que es exactamente donde vive el trabajo de CrossFit y Hyrox.`,
    porqueGrasas: `${grasas} g (${round1(grasas / i.peso)} g/kg). El piso es ${piso} g/kg por función hormonal y absorción de vitaminas A, D, E y K. Por encima de ese piso, la grasa es la variable de ajuste: se recorta primero cuando hace falta espacio para hidratos en días duros.`,
    advertencia,
  };
}
