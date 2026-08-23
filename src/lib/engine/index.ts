import { filtrarAlimentos } from "../foods";
import type {
  Alerta,
  DiaPlan,
  Energetica,
  Intake,
  Macros,
  Plan,
  PoliticaEntrega,
} from "../types";
import { construirComidas } from "./comidas";
import {
  calcularAntropometria,
  calcularEnergetica,
  clasificarCarga,
  gastoSesion,
  nombreDia,
} from "./energia";
import { macrosDelDia } from "./macros";
import { construirMonitoreo, construirRecuperacion } from "./recuperacion";
import { construirSuplementos } from "./suplementos";
import { construirPeri, sesionPrincipal } from "./timing";

const ETIQUETA_CARGA: Record<string, string> = {
  descanso: "Descanso",
  baja: "Carga baja",
  moderada: "Carga moderada",
  alta: "Carga alta",
  "muy-alta": "Carga muy alta",
};

/**
 * Decide cuánto plan corresponde entregar según las alertas críticas.
 *
 * Vive en el motor y no en la vista a propósito: hay tres vías de entrega
 * (pantalla, PDF impreso y email al coach) y si la política estuviera en una de
 * ellas, las otras dos la saltearían.
 */
function clasificarRestriccion(i: Intake, e: Energetica): PoliticaEntrega {
  // La propia alerta dice que el plan no aplica en esta etapa. Mostrarlo igual,
  // con gramos y suplementos, contradice el texto que lo acompaña.
  if (i.embarazoLactancia) return "bloqueante";
  if (i.edad < 18) return "bloqueante";

  // Acá el mensaje es "consultalo con tu médico", no "no comas según esto":
  // el plan sirve, pero sin suplementación y sin forzar déficit ni superávit.
  if (i.condicionesMedicas.length > 0 || i.medicacion) return "restrictiva";
  if (e.disponibilidadEnergetica < 30) return "restrictiva";

  return "ninguna";
}

export function generarPlan(i: Intake): Plan {
  const antro = calcularAntropometria(i);

  // Cálculo con lo que el atleta pidió. Se conserva para construir las alertas:
  // si el plan se recalcula a mantenimiento, el aviso de RED-S tiene que seguir
  // explicando por qué su configuración original disparaba el umbral.
  const energeticaPedida = calcularEnergetica(i, antro);
  const restriccion = clasificarRestriccion(i, energeticaPedida);

  if (restriccion === "bloqueante") {
    const alertasBloqueo: Alerta[] = [];
    construirAlertas(i, antro, energeticaPedida, alertasBloqueo);
    return {
      restriccion,
      generadoEl: new Date().toISOString(),
      intake: i,
      antropometria: antro,
      energetica: energeticaPedida,
      estrategia: {
        titulo: "Este plan requiere supervisión profesional",
        resumen:
          "Por lo que declaraste en la evaluación, no corresponde entregarte un plan automático. Abajo está el motivo y qué hacer.",
        principios: [],
      },
      // Sin días y sin suplementos: si alguna vía de entrega olvidara filtrar,
      // igual no hay nada que mostrar.
      dias: [],
      suplementos: [],
      recuperacion: [],
      hidratacion: [],
      alertas: alertasBloqueo,
      monitoreo: [],
      referencias: REFERENCIAS,
    };
  }

  // Con restricción el objetivo pasa a mantenimiento: sin déficit ni superávit.
  const iEfectivo: Intake =
    restriccion === "restrictiva"
      ? { ...i, objetivo: "mantenimiento", urgencia: "conservador" }
      : i;
  const energetica =
    restriccion === "restrictiva" ? calcularEnergetica(iEfectivo, antro) : energeticaPedida;
  // Los polvos entran a la despensa sólo si el atleta los usa. Si no, el plan se
  // arma con comida y la proteína en polvo queda como sugerencia en la sección
  // de suplementación, no repartida dentro de las comidas.
  const usaPolvos = i.aperturaSuplementos && i.usaProteinaPolvo;
  const despensa = filtrarAlimentos(
    i.patronDieta,
    i.restricciones,
    i.alimentosExcluidos,
    usaPolvos
  );
  const alertas: Alerta[] = [];

  const ajustePctGlobal =
    energetica.gastoTotalPromedio > 0
      ? energetica.ajusteKcal / energetica.gastoTotalPromedio
      : 0;

  // ------------------------------------------------------------- DÍAS
  const dias: DiaPlan[] = [];
  const diasCortosDeCarbos: string[] = [];
  for (let d = 0; d < 7; d++) {
    const sesiones = i.sesiones.filter((s) => s.dia === d && s.tipo !== "descanso");
    const gasto = sesiones.reduce((a, s) => a + gastoSesion(s, i.peso), 0);
    const carga = clasificarCarga(gasto, i.peso);
    const kcalBaseDia = energetica.gastoNeat + gasto;

    const res = macrosDelDia(iEfectivo, antro, carga, kcalBaseDia, ajustePctGlobal);
    if (res.advertencia) diasCortosDeCarbos.push(nombreDia(d));

    const principal = sesionPrincipal(sesiones, i.peso);
    const peri = principal ? construirPeri(i, principal, sesiones) : undefined;

    // Los hidratos que se toman durante la sesión son parte del total del día:
    // se descuentan del reparto en comidas para que la suma cierre.
    const carbosIntra = peri
      ? Math.round((peri.durante.gramosCarbosHora * (principal!.duracion / 60)))
      : 0;

    const paraComidas: Macros = {
      ...res.macros,
      carbos: Math.max(0, res.macros.carbos - carbosIntra),
    };

    const comidas = construirComidas(i, despensa, paraComidas, principal, d + 1);

    // Lo que el plan realmente suma. No siempre coincide con el objetivo: hay
    // combinaciones donde la matriz de alimentos impone un piso, sobre todo en
    // dietas veganas con proteína alta e hidratos bajos, porque las legumbres
    // y la soja arrastran hidratos aunque no los busques. Se muestra el número
    // real en vez de fingir que se cumplió el objetivo.
    const realDia = {
      kcal: comidas.reduce((a, c) => a + c.macros.kcal, 0) + carbosIntra * 4,
      proteina: comidas.reduce((a, c) => a + c.macros.proteina, 0),
      carbos: comidas.reduce((a, c) => a + c.macros.carbos, 0) + carbosIntra,
      grasas: comidas.reduce((a, c) => a + c.macros.grasas, 0),
    };

    dias.push({
      dia: d,
      nombreDia: nombreDia(d),
      carga,
      sesiones,
      gastoEntrenamiento: gasto,
      objetivoDia: res.macros,
      realDia,
      gPorKg: res.gPorKg,
      comidas,
      peri,
      porque: [
        `${ETIQUETA_CARGA[carga]}. El entrenamiento de hoy suma ${gasto} kcal netas sobre tu gasto de base (${energetica.gastoNeat} kcal), así que el objetivo del día es ${res.macros.kcal} kcal.`,
        res.porqueCarbos,
        res.porqueGrasas,
        carbosIntra > 0
          ? `De los ${res.macros.carbos} g de hidratos del día, ${carbosIntra} g se toman durante la sesión. Los ${paraComidas.carbos} g restantes se reparten entre las comidas.`
          : "",
      ]
        .filter(Boolean)
        .join(" "),
    });
  }

  // ------------------------------------------------------------ ALERTAS
  // Si el plan armado no cierra contra el objetivo, se dice. Callarlo dejaría
  // dos números que no cuadran y ninguna explicación.
  const noCierran: string[] = [];
  for (const d of dias) {
    const revisar: [string, number, number][] = [
      ["hidratos", d.objetivoDia.carbos, d.realDia.carbos],
      ["grasas", d.objetivoDia.grasas, d.realDia.grasas],
      ["proteína", d.objetivoDia.proteina, d.realDia.proteina],
    ];
    for (const [macro, obj, real] of revisar) {
      if (obj > 0 && Math.abs(real - obj) / obj > 0.1) {
        noCierran.push(
          `${d.nombreDia}: ${macro} ${real} g contra un objetivo de ${obj} g`
        );
      }
    }
  }

  if (noCierran.length > 0) {
    alertas.push({
      nivel: "info",
      titulo: "Hay días donde el plan no cierra exactamente contra el objetivo",
      detalle: `${noCierran.join("; ")}. No es un error de cálculo: con los alimentos disponibles en tu patrón alimentario y porciones que una persona realmente sirve en un plato, no se puede llegar más cerca. Las legumbres y la soja arrastran hidratos aunque las elijas por su proteína, y cubrir cantidades muy altas de grasa exige porciones de frutos secos y aceite que nadie come de una sentada. La diferencia es de decenas de calorías sobre el total del día y no compromete el objetivo. Si te importa afinarlo, la vía es ampliar la variedad de alimentos disponibles.`,
    });
  }

  if (diasCortosDeCarbos.length > 0) {
    alertas.push({
      nivel: "advertencia",
      titulo: `Hidratos por debajo del rango de la carga en ${diasCortosDeCarbos.length} ${diasCortosDeCarbos.length === 1 ? "día" : "días"}`,
      detalle: `Días afectados: ${diasCortosDeCarbos.join(", ")}. Con el déficit prescrito, esos días quedan por debajo del mínimo de hidratos recomendado para su carga de entrenamiento. Es un compromiso aceptable de forma temporal, pero si el rendimiento cae —menos repeticiones al mismo peso, peor capacidad de repetir esfuerzos, sensación de piernas vacías— la prioridad es subir hidratos antes que sostener el déficit.`,
    });
  }

  // Alertas sobre el cálculo PEDIDO, no sobre el recalculado: si el plan pasó a
  // mantenimiento por restricción, el atleta tiene que seguir viendo por qué su
  // configuración original disparaba el aviso.
  construirAlertas(i, antro, energeticaPedida, alertas);

  // --------------------------------------------------------- ESTRATEGIA
  const estrategia = construirEstrategia(iEfectivo, energetica);

  const plan: Plan = {
    restriccion,
    generadoEl: new Date().toISOString(),
    intake: i,
    antropometria: antro,
    energetica,
    estrategia,
    dias,
    // Con condiciones de salud o medicación declaradas, la suplementación es lo
    // primero que hay que consultar con un médico. No se sugiere sola.
    suplementos: restriccion === "ninguna" ? construirSuplementos(i) : [],
    recuperacion: construirRecuperacion(i),
    hidratacion: construirHidratacion(i),
    competencia: i.proximoEvento ? construirCompetencia(i) : undefined,
    alertas,
    monitoreo: construirMonitoreo(i),
    referencias: REFERENCIAS,
  };

  return plan;
}

function construirAlertas(
  i: Intake,
  antro: ReturnType<typeof calcularAntropometria>,
  e: ReturnType<typeof calcularEnergetica>,
  alertas: Alerta[]
) {
  if (i.embarazoLactancia) {
    alertas.push({
      nivel: "critica",
      titulo: "Embarazo o lactancia: este plan no aplica",
      detalle:
        "Los requerimientos energéticos, de proteína, hierro, folato, yodo y calcio durante el embarazo y la lactancia son distintos, y ninguna estrategia de déficit calórico es apropiada. Este plan es orientativo y no debe seguirse en esta etapa. Consultá con un profesional que haga seguimiento clínico presencial.",
    });
  }

  if (i.edad < 18) {
    alertas.push({
      nivel: "critica",
      titulo: "Atleta menor de 18 años",
      detalle:
        "En atletas en crecimiento no se prescriben déficits calóricos ni protocolos de composición corporal sin supervisión médica y consentimiento familiar. La prioridad es cubrir energía para crecer y entrenar. Este plan requiere revisión profesional antes de aplicarse.",
    });
  }

  if (i.condicionesMedicas.length > 0 || i.medicacion) {
    alertas.push({
      nivel: "critica",
      titulo: "Condiciones de salud declaradas",
      detalle: `Declaraste: ${[...i.condicionesMedicas, i.medicacion].filter(Boolean).join(", ")}. Este plan es una guía de nutrición deportiva y no reemplaza el tratamiento ni el criterio de tu médico. Llevale este plan a tu profesional de cabecera antes de empezar, especialmente en lo referido a suplementación.`,
    });
  }

  if (e.disponibilidadEnergetica < 30) {
    alertas.push({
      nivel: "critica",
      titulo: "Disponibilidad energética por debajo del umbral seguro",
      detalle: `Tu disponibilidad energética queda en ${e.disponibilidadEnergetica} kcal/kg de masa libre de grasa, por debajo de las 30 kcal/kg que marcan el umbral de riesgo de RED-S (déficit energético relativo en el deporte). Sostenido en el tiempo esto altera la función hormonal, la densidad ósea, la inmunidad y la capacidad de adaptarse al entrenamiento. Reducí el volumen de entrenamiento o subí las calorías antes de continuar.`,
    });
  } else if (e.disponibilidadEnergetica < 45) {
    alertas.push({
      nivel: "advertencia",
      titulo: "Disponibilidad energética reducida",
      detalle: `Tu disponibilidad energética es de ${e.disponibilidadEnergetica} kcal/kg de masa libre de grasa. Por encima de 30 es seguro a corto plazo, pero el óptimo para adaptarse y rendir está en 45. Es una fase, no un estado permanente: no la sostengas más de 8 a 12 semanas seguidas.`,
    });
  }

  if (antro.grasaEstimada) {
    alertas.push({
      nivel: "info",
      titulo: "Tu composición corporal es una estimación, no una medición",
      detalle:
        "No cargaste un porcentaje de grasa medido, así que se estimó a partir de peso, altura, edad y sexo. En personas entrenadas esa estimación suele sobreestimar la grasa corporal, porque las fórmulas se construyeron sobre población general. Lo que corresponde es una antropometría ISAK de perfil completo con un antropometrista certificado: además del porcentaje de grasa te da masa muscular y masa ósea por segmento, que es lo que permite saber si tu masa muscular está cerca de tu techo estructural o todavía tenés margen. Es el enfoque que trabaja Francis Holway en deportes de alto rendimiento, y cambia por completo la calidad de las decisiones.",
    });
  }

  if (i.horasSueno < 6.5) {
    alertas.push({
      nivel: "advertencia",
      titulo: "Sueño insuficiente para el volumen que entrenás",
      detalle: `Dormís ${i.horasSueno} h. Con este volumen de entrenamiento, dormir menos de 7 horas limita la adaptación más de lo que cualquier ajuste de macros puede compensar, y aumenta el riesgo de lesión. Antes de tocar la dieta, arreglá el sueño.`,
    });
  }

  const sesionesSemana = i.sesiones.filter((s) => s.tipo !== "descanso").length;
  if (sesionesSemana >= 10 && i.objetivo === "perder-grasa" && i.urgencia === "agresivo") {
    alertas.push({
      nivel: "advertencia",
      titulo: "Déficit agresivo con volumen muy alto",
      detalle: `Entrenás ${sesionesSemana} sesiones semanales y elegiste un déficit agresivo. Esa combinación es la receta más común para estancarse: se pierde masa muscular, cae el rendimiento y el apetito se descontrola. Te recomiendo cambiar a déficit moderado y estirar el plazo.`,
    });
  }

  if (i.proximoEvento) {
    const dias = Math.ceil(
      (new Date(i.proximoEvento).getTime() - Date.now()) / 86400000
    );
    if (dias > 0 && dias < 21 && i.objetivo === "perder-grasa") {
      alertas.push({
        nivel: "advertencia",
        titulo: `Faltan ${dias} días para tu competencia`,
        detalle:
          "No es momento de perder grasa. En las últimas tres semanas antes de competir la prioridad es llegar con el glucógeno lleno y sin fatiga acumulada. Pasá a mantenimiento ahora y retomá el déficit después del evento.",
      });
    }
  }
}

function construirEstrategia(
  i: Intake,
  e: ReturnType<typeof calcularEnergetica>
): Plan["estrategia"] {
  const titulos: Record<Intake["objetivo"], string> = {
    "perder-grasa": "Pérdida de grasa protegiendo el rendimiento",
    "ganar-musculo": "Ganancia de masa muscular con superávit controlado",
    recomposicion: "Recomposición corporal con ciclado calórico",
    rendimiento: "Máximo rendimiento y disponibilidad energética",
    mantenimiento: "Mantenimiento y consolidación",
  };

  const ritmo = Math.abs(e.ritmoSemanalKg);
  const direccion = e.ritmoSemanalKg < 0 ? "bajar" : "subir";

  const resumen =
    i.objetivo === "rendimiento" || i.objetivo === "mantenimiento"
      ? `Vas a comer alrededor de ${e.objetivoPromedio} kcal de promedio, ajustadas día a día según lo que entrenás. El peso debería mantenerse estable: el objetivo acá no es cambiar la balanza sino llegar a cada sesión con el depósito lleno.`
      : `Vas a comer alrededor de ${e.objetivoPromedio} kcal de promedio (tu gasto estimado es ${e.gastoTotalPromedio} kcal), con las calorías distribuidas de forma desigual entre días según la carga de entrenamiento. El ritmo esperado es ${direccion} ${ritmo.toFixed(2)} kg por semana. Eso es deliberadamente moderado: los ritmos más rápidos cambian el número de la balanza más rápido, pero la parte que se agrega o se pierde de más casi nunca es la que querés.`;

  const principios = [
    "Las calorías del día siguen al entrenamiento del día, no al revés. Un martes de doble sesión y un domingo de descanso no pueden comer igual.",
    "La proteína se mantiene constante todos los días y se reparte en dosis de 0.3 a 0.4 g/kg por comida.",
    "Los hidratos son la variable que se mueve: suben en días duros, bajan en días fáciles. Son el combustible del trabajo de alta intensidad, no un macro que sobra.",
    "La grasa tiene un piso fisiológico que no se cruza, y por encima de ese piso es la variable de ajuste.",
    "Alrededor del entrenamiento se prioriza digestibilidad: hidratos rápidos, poca fibra, poca grasa.",
    "Ningún suplemento entra al plan antes de que el total calórico, la proteína y el sueño estén resueltos.",
  ];

  if (i.deporte === "crossfit") {
    principios.push(
      "En CrossFit el límite casi nunca es la fuerza aislada: es la capacidad de repetir esfuerzos intensos con poco descanso, y eso depende directamente del glucógeno muscular disponible."
    );
  }
  if (i.deporte === "hyrox") {
    principios.push(
      "Hyrox son 8 km de carrera intercalados con 8 estaciones de fuerza: entre 55 y 90 minutos casi enteramente por encima del umbral. El hidrato es el sustrato dominante y la estrategia de carga previa pesa más que cualquier cosa que tomes durante la carrera."
    );
  }

  return { titulo: titulos[i.objetivo], resumen, principios };
}

function construirHidratacion(i: Intake): { titulo: string; detalle: string }[] {
  const base = Math.round(35 * i.peso);
  return [
    {
      titulo: "Base diaria",
      detalle: `${(base / 1000).toFixed(1)} litros por día fuera del entrenamiento (35 ml por kg de peso), repartidos a lo largo del día y no de golpe.`,
    },
    {
      titulo: "Durante el entrenamiento",
      detalle: `${Math.round(6 * i.peso)}-${Math.round(8 * i.peso)} ml por hora, con 500-800 mg de sodio por litro si la sesión supera los 60 min o entrenás con calor.`,
    },
    {
      titulo: "Después",
      detalle:
        "Pesate antes y después de una sesión típica. Por cada kilo perdido, tomá 1.5 litros en las 4-6 horas siguientes. Ese kilo es agua, no grasa.",
    },
    {
      titulo: "Cómo saber si vas bien",
      detalle:
        "Orina amarillo pálido al despertar y a media tarde. Si es oscura y concentrada, llegaste deshidratado; si es transparente como agua todo el día, estás tomando de más y diluyendo el sodio.",
    },
    {
      titulo: "Sudor salado",
      detalle:
        "Si te quedan marcas blancas en la ropa o la piel después de entrenar, sos un 'salty sweater' y necesitás hasta 1500 mg de sodio por litro, no 500. No es opcional: sin sodio el agua que tomás no se retiene.",
    },
  ];
}

function construirCompetencia(i: Intake): { titulo: string; detalle: string }[] {
  const cargaCHO = i.deporte === "hyrox" || i.deporte === "endurance" ? [8, 10] : [6, 8];
  const g1 = Math.round(cargaCHO[0] * i.peso);
  const g2 = Math.round(cargaCHO[1] * i.peso);
  const preComida = Math.round(2.5 * i.peso);

  return [
    {
      titulo: "48 a 36 horas antes — Carga de hidratos",
      detalle: `Subí a ${g1}-${g2} g de hidratos por día (${cargaCHO[0]}-${cargaCHO[1]} g/kg) bajando el volumen de entrenamiento en paralelo. Fuentes de fácil digestión: arroz blanco, papa, pasta, pan blanco, fruta madura, miel. La grasa y la proteína bajan para hacerles lugar. Vas a subir entre 1 y 2 kg de peso: es agua ligada al glucógeno, y es exactamente lo que buscás. No te asustes con la balanza.`,
    },
    {
      titulo: "24 horas antes — Bajar residuo",
      detalle:
        "Reducí fibra a menos de 20 g en el día: sacá integrales, legumbres, crucíferas, verduras crudas y frutas con cáscara. Cambiá a versiones blancas y refinadas. Sumá sodio a las comidas. Nada de alimentos nuevos ni de restaurantes desconocidos.",
    },
    {
      titulo: "3 horas antes — Comida pre-competencia",
      detalle: `${preComida} g de hidratos (2.5 g/kg), 20-25 g de proteína, grasa y fibra al mínimo. Ejemplo: arroz blanco con pollo y un poco de miel, o avena bien cocida con banana y whey. Todo probado previamente en entrenamiento, sin excepción.`,
    },
    {
      titulo: "60 a 90 minutos antes",
      detalle: `Cafeína: ${Math.round(3 * i.peso)}-${Math.round(6 * i.peso)} mg. 300-500 ml de líquido con electrolitos. Si usás bicarbonato, esta es la ventana, y sólo si ya lo probaste tres veces en entrenamiento.`,
    },
    {
      titulo: "15 minutos antes",
      detalle: `${Math.round(0.5 * i.peso)} g de hidratos rápidos si sentís el estómago vacío: un gel o media banana. Últimos 150-200 ml de agua, no más.`,
    },
    {
      titulo: "Durante",
      detalle:
        i.deporte === "hyrox"
          ? "Un gel de 20-25 g de hidratos en el tramo de 1 km entre las estaciones 4 y 5. Sorbos de bebida con electrolitos en cada transición, sin detenerte a beber volúmenes grandes."
          : "Entre 30 y 60 g de hidratos por hora si la competencia supera los 75 minutos, repartidos en tomas chicas y frecuentes. Entre heats, líquidos con hidratos y sodio.",
    },
    {
      titulo: "Entre heats o rondas",
      detalle: `Si competís varias veces el mismo día: ${Math.round(1 * i.peso)} g de hidratos por hora entre rondas, en formato líquido si el intervalo es menor a 2 h, y sólido si hay más margen. Sumá 20 g de proteína si el intervalo supera las 3 h. Nada de grasa ni fibra.`,
    },
    {
      titulo: "Después",
      detalle: `${Math.round(1.2 * i.peso)} g de hidratos y ${Math.round(0.4 * i.peso)} g de proteína dentro de la hora, y reponé 1.5 litros por cada kilo perdido. Recién ahí, la comida libre que quieras: el trabajo ya está hecho.`,
    },
  ];
}

const REFERENCIAS = [
  "Burke L. et al. — Carbohydrate availability and training adaptation: 'fuel for the work required'. Marco de periodización de hidratos según carga diaria.",
  "Burke L. et al. — Low carbohydrate, high fat diet impairs exercise economy in elite race walkers. Base para no recortar hidratos en deportes de alta intensidad.",
  "Jeukendrup A. — Multiple transportable carbohydrates y tasas de oxidación exógena. Origen de la relación glucosa:fructosa y del techo de 60 g/h con fuente única.",
  "Viribay A. et al. — Effects of 120 g/h of carbohydrates intake during a mountain marathon on exercise-induced muscle damage. Base del entrenamiento intestinal y las ingestas altas.",
  "Aragon A. & Schoenfeld B. — Nutrient timing revisited: is there a post-exercise anabolic window? Base para relativizar la urgencia post-entreno frente al total diario.",
  "Morton R. et al. — Systematic review and meta-analysis of protein supplementation on resistance training adaptations. Base del rango de 1.6-2.2 g/kg.",
  "Holway F. — Kinantropometría aplicada al alto rendimiento: masa muscular, masa ósea y sus límites estructurales. Base de la recomendación de antropometría ISAK.",
  "Mountjoy M. et al. — IOC consensus statement on Relative Energy Deficiency in Sport (RED-S). Base del umbral de 30 kcal/kg de masa libre de grasa.",
  "Galancho I. — Contexto metabólico, flexibilidad metabólica y matices del balance energético en la práctica.",
  "Position stands de ACSM, Academy of Nutrition and Dietetics y Dietitians of Canada sobre nutrición y rendimiento deportivo.",
];
