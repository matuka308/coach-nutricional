import type { Intake, PeriEntreno, Sesion } from "../types";
import { aHora, aMinutos, gastoSesion } from "./energia";

/** De todas las sesiones del día, la que manda la estrategia peri-entreno. */
export function sesionPrincipal(sesiones: Sesion[], peso: number): Sesion | undefined {
  const reales = sesiones.filter((s) => s.tipo !== "descanso" && s.duracion > 0);
  if (reales.length === 0) return undefined;
  return reales.reduce((a, b) => (gastoSesion(b, peso) > gastoSesion(a, peso) ? b : a));
}

const ALTA_INTENSIDAD = new Set([
  "metcon",
  "intervalos",
  "hyrox-sim",
  "competencia",
  "carrera",
]);

export function construirPeri(
  i: Intake,
  sesion: Sesion,
  todasDelDia: Sesion[]
): PeriEntreno {
  const inicio = aMinutos(sesion.hora);
  const despertar = aMinutos(i.horaDespertar);
  const horasDesdeDespertar = (inicio - despertar) / 60;
  const intensa = ALTA_INTENSIDAD.has(sesion.tipo) || sesion.rpe >= 8;

  // ------------------------------------------------------------------ ANTES
  let gramosAntes: number;
  let momentoAntes: string;
  let detalleAntes: string;
  let porqueAntes: string;

  if (horasDesdeDespertar >= 3) {
    // Hay margen para una comida completa: 2 g/kg es el punto dulce entre
    // llenar glucógeno hepático y no llegar pesado.
    gramosAntes = Math.round(2 * i.peso);
    momentoAntes = `${aHora(inicio - 180)} (3 h antes)`;
    detalleAntes = `Comida completa con ${gramosAntes} g de hidratos, 25-35 g de proteína y grasa baja (menos de 15 g). Fibra moderada.`;
    porqueAntes =
      "Con 3 horas de margen el estómago vacía por completo. Esta comida repone el glucógeno hepático consumido durante la noche, que es lo que sostiene la glucemia en la primera media hora de trabajo. La grasa se mantiene baja porque enlentece el vaciado gástrico y es la causa número uno de molestias digestivas en sesiones intensas.";
  } else if (horasDesdeDespertar >= 1.5) {
    gramosAntes = Math.round(1 * i.peso);
    momentoAntes = `${aHora(inicio - 90)} (90 min antes)`;
    detalleAntes = `Snack de ${gramosAntes} g de hidratos de digestión rápida y baja fibra, con 15-20 g de proteína. Sin grasa añadida.`;
    porqueAntes =
      "Con 90 minutos no alcanza para digerir una comida completa. Se prioriza hidrato de absorción rápida y bajo residuo para que el estómago esté vacío en el momento del primer esfuerzo, evitando reflujo y pesadez.";
  } else {
    gramosAntes = Math.round(0.5 * i.peso);
    momentoAntes = `${aHora(inicio - 40)} (30-45 min antes)`;
    detalleAntes = `${gramosAntes} g de hidratos líquidos o muy digeribles (banana, miel, dátiles, bebida deportiva). Nada de fibra ni grasa.`;
    porqueAntes =
      "Entrenás muy cerca de la hora de levantarte. Después de 8 horas de ayuno el glucógeno hepático está bajo y eso limita la intensidad sostenida. Una carga chica y líquida sube la glucemia sin generar plenitud gástrica. Si entrenás en ayunas y te sentís bien, es válido en sesiones aeróbicas suaves, pero no en trabajo de alta intensidad: ahí el rendimiento cae de forma medible.";
  }

  // ---------------------------------------------------------------- DURANTE
  let gHora = 0;
  let detalleDurante: string;
  let porqueDurante: string;

  if (sesion.duracion < 45) {
    detalleDurante =
      "Sólo agua. Si la sesión es competitiva y muy intensa, enjuague bucal con bebida azucarada (6-8 segundos, escupir) cada 10-15 min.";
    porqueDurante =
      "Por debajo de 45 minutos el glucógeno muscular no llega a ser limitante: no hay nada que reponer. El enjuague bucal funciona por vía nerviosa, no metabólica: los receptores de la boca detectan hidratos y el cerebro reduce la percepción de esfuerzo, sin pasar nada por el estómago.";
  } else if (sesion.duracion <= 75) {
    gHora = 30;
    detalleDurante = `${gHora} g de hidratos por hora (bebida deportiva al 6-8% o un gel). Fuente única de glucosa alcanza.`;
    porqueDurante =
      "Entre 45 y 75 minutos de trabajo intenso el aporte de hidratos ya mejora el rendimiento. Con 30 g/h una sola fuente de glucosa basta: el transportador SGLT1 del intestino satura recién cerca de los 60 g/h.";
  } else if (sesion.duracion <= 150) {
    gHora = 60;
    detalleDurante = `${gHora} g de hidratos por hora repartidos cada 15-20 min. Bebida deportiva, geles o mezcla glucosa:fructosa.`;
    porqueDurante =
      "Por encima de la hora y media el glucógeno muscular empieza a ser el factor limitante. 60 g/h es el máximo que absorbe el intestino con glucosa sola, y sostiene la oxidación de hidratos exógenos cuando las reservas propias caen.";
  } else {
    gHora = i.problemasGI ? 75 : 90;
    detalleDurante = `${gHora} g de hidratos por hora en proporción glucosa:fructosa 1:0.8. Repartir cada 15 minutos, no en tomas grandes.`;
    porqueDurante =
      "Superadas las 2.5 horas hay que romper el techo de los 60 g/h, y eso sólo se logra combinando dos azúcares que usan transportadores distintos: la glucosa entra por SGLT1 y la fructosa por GLUT5. Usando ambas vías en paralelo la absorción llega a 90-120 g/h. Es la base del trabajo de Asker Jeukendrup y de lo que aplica Aitor Viribay en ciclismo de alto nivel, donde se documentó que 120 g/h no sólo se toleran sino que reducen el daño muscular y mejoran la recuperación.";
  }

  // El trabajo de fuerza y gimnasia no vacía glucógeno como el trabajo continuo:
  // son esfuerzos cortos con descansos largos. La duración sola sobreestima.
  if ((sesion.tipo === "fuerza" || sesion.tipo === "gimnasia") && gHora > 30) {
    gHora = sesion.duracion > 90 ? 30 : 0;
    detalleDurante =
      gHora > 0
        ? `${gHora} g de hidratos por hora en formato líquido, a sorbos entre series.`
        : "Sólo agua con electrolitos.";
    porqueDurante =
      "Aunque la sesión sea larga, el trabajo de fuerza son esfuerzos de pocos segundos con descansos largos: el gasto real de glucógeno es mucho menor que en trabajo continuo. Lo que decide el rendimiento acá es la comida previa y el total de hidratos del día, no lo que tomes entre series.";
  }

  // Ajustes específicos por deporte y contexto
  if (i.deporte === "hyrox" && sesion.tipo === "competencia") {
    gHora = 25;
    detalleDurante =
      "25-30 g de hidratos en total durante la carrera: un gel completo en el tramo de 1 km que conecta las estaciones 4 y 5, más sorbos de bebida con electrolitos en cada transición.";
    porqueDurante =
      "Una carrera de Hyrox dura entre 55 y 90 minutos: no hay tiempo ni tolerancia gástrica para grandes volúmenes, y el trabajo de fuerza comprime el abdomen. La ventana entre la estación 4 y 5 es la ideal porque estás a mitad de carrera, el intestino todavía absorbe y te adelantás a la caída de glucógeno de la segunda mitad. Cargar más que eso, con el sled y los burpees por delante, es comprar una náusea.";
  }

  if (sesion.tipo === "metcon" && sesion.duracion <= 60 && i.deporte === "crossfit") {
    detalleDurante =
      "Agua con electrolitos. Si la sesión encadena varios metcons o supera los 60 min de trabajo real, sumar 20-30 g de hidratos líquidos entre bloques.";
    porqueDurante =
      "Un WOD típico rara vez agota el glucógeno por sí solo: el problema aparece cuando se encadenan sesiones o se entrena dos veces al día. La comida previa es la que decide el rendimiento de una sesión corta, no lo que tomes durante.";
    gHora = 0;
  }

  // --------------------------------------------------------------- DESPUÉS
  const fin = inicio + sesion.duracion;
  const otra = todasDelDia.find((s) => s !== sesion && aMinutos(s.hora) > fin);
  const horasHastaProxima = otra ? (aMinutos(otra.hora) - fin) / 60 : 24;

  let gramosCarbosPost: number;
  let momentoPost: string;
  let detallePost: string;
  let porquePost: string;
  const proteinaPost = Math.round(0.4 * i.peso);

  if (horasHastaProxima <= 8) {
    gramosCarbosPost = Math.round(1.1 * i.peso);
    momentoPost = `${aHora(fin + 20)} (dentro de los 30 min)`;
    detallePost = `${gramosCarbosPost} g de hidratos y ${proteinaPost} g de proteína lo antes posible, y repetir la carga de hidratos cada hora hasta la próxima sesión.`;
    porquePost = `Tenés otra sesión en ${horasHastaProxima.toFixed(1)} h. Con menos de 8 horas entre estímulos la velocidad de resíntesis de glucógeno sí importa: la enzima glucógeno sintasa está máximamente activa en los primeros 30-60 minutos post-ejercicio y la sensibilidad a la insulina del músculo está elevada. 1.0-1.2 g/kg por hora es la tasa que maximiza esa reposición.`;
  } else {
    gramosCarbosPost = Math.round(0.8 * i.peso);
    momentoPost = `${aHora(fin + 60)} (dentro de las 2 h)`;
    detallePost = `Comida normal con ${gramosCarbosPost} g de hidratos y ${proteinaPost} g de proteína. No hace falta correr.`;
    porquePost =
      "Con más de 8 horas hasta el próximo entrenamiento, la 'ventana anabólica' urgente es un mito: lo que decide la adaptación es el total diario de proteína y de hidratos, no los 30 minutos posteriores. Alan Aragón y Brad Schoenfeld lo demostraron en su revisión sobre timing de nutrientes. Comé bien dentro de las dos horas y ocupate del total del día.";
  }

  // ------------------------------------------------------------ HIDRATACIÓN
  const mlHora = Math.round(7 * i.peso);
  const sodio = intensa ? 800 : 500;

  return {
    sesionRef: sesion,
    antes: { momento: momentoAntes, detalle: detalleAntes, gramosCarbos: gramosAntes, porque: porqueAntes },
    durante: { detalle: detalleDurante, gramosCarbosHora: gHora, porque: porqueDurante },
    despues: {
      momento: momentoPost,
      detalle: detallePost,
      gramosCarbos: gramosCarbosPost,
      gramosProteina: proteinaPost,
      porque: porquePost,
    },
    hidratacion: {
      detalle: `${mlHora} ml por hora de entrenamiento (aprox. ${Math.round(mlHora / 250)} vasos), con ${sodio} mg de sodio por litro. Pesate antes y después: por cada kg perdido, reponé 1.5 litros en las 4-6 h siguientes.`,
      mlPorHora: mlHora,
      sodioMgPorLitro: sodio,
      porque:
        "Una pérdida del 2% del peso corporal por deshidratación ya reduce de forma medible la potencia y la capacidad de repetir esfuerzos, y aumenta la percepción de fatiga. El sodio no es opcional: sin él el agua no se retiene en el compartimento extracelular, se orina, y encima se cae en hiponatremia si se bebe mucho y sin sales. El pesaje antes/después es la única forma barata y precisa de conocer tu tasa de sudoración real.",
    },
  };
}
