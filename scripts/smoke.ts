/**
 * Prueba de humo del motor nutricional.
 *
 *   npm run smoke
 *
 * Genera planes para varios perfiles extremos y verifica que las comidas
 * armadas realmente cierren contra los macros objetivo del día.
 */
import { generarPlan } from "../src/lib/engine/index";
import { ALIMENTOS, familiaDe, filtrarAlimentos } from "../src/lib/foods";
import type { Intake, Sesion } from "../src/lib/types";

function sesiones(
  spec: [number, Sesion["tipo"], string, number, number][]
): Sesion[] {
  return spec.map(([dia, tipo, hora, duracion, rpe]) => ({ dia, tipo, hora, duracion, rpe }));
}

const base: Intake = {
  nombre: "Test",
  email: "t@t.com",
  edad: 30,
  sexo: "masculino",
  peso: 82,
  altura: 178,
  grasaCorporal: 14,
  metodoGrasa: "ISAK",
  horaDespertar: "06:30",
  horaDormir: "22:30",
  horasSueno: 7.5,
  calidadSueno: 4,
  tipoTrabajo: "sedentario",
  horasTrabajo: 8,
  pasosDiarios: 8000,
  nivelEstres: 3,
  deporte: "crossfit",
  nivel: "avanzado",
  anosExperiencia: 5,
  sesiones: sesiones([
    [0, "fuerza", "18:00", 75, 8],
    [0, "metcon", "19:15", 25, 9],
    [1, "aerobico-z2", "07:00", 60, 5],
    [2, "fuerza", "18:00", 90, 8],
    [3, "metcon", "18:00", 60, 9],
    [4, "gimnasia", "18:00", 60, 7],
    [5, "hyrox-sim", "10:00", 90, 9],
  ]),
  objetivo: "recomposicion",
  urgencia: "moderado",
  patronDieta: "omnivoro",
  restricciones: [],
  alimentosExcluidos: [],
  comidasPorDia: 5,
  tiempoCocinar: "medio",
  presupuesto: "medio",
  problemasGI: false,
  experienciaGeles: true,
  suplementosActuales: [],
  aperturaSuplementos: true,
  usaProteinaPolvo: true,
  condicionesMedicas: [],
};

const casos: { nombre: string; intake: Intake }[] = [
  { nombre: "CrossFit avanzado · recomposición · omnívoro", intake: base },
  {
    nombre: "Hyrox · vegana + celíaca · déficit agresivo · compite en 14 días",
    intake: {
      ...base,
      sexo: "femenino",
      peso: 61,
      altura: 165,
      grasaCorporal: undefined,
      metodoGrasa: undefined,
      deporte: "hyrox",
      objetivo: "perder-grasa",
      urgencia: "agresivo",
      patronDieta: "vegano",
      restricciones: ["gluten", "lactosa"],
      comidasPorDia: 4,
      problemasGI: true,
      horasSueno: 6,
      calidadSueno: 2,
      nivelEstres: 4,
      proximoEvento: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    },
  },
  {
    nombre: "Principiante · 3 comidas · sin suplementos · grasa alta",
    intake: {
      ...base,
      peso: 95,
      altura: 180,
      grasaCorporal: 28,
      nivel: "principiante",
      objetivo: "perder-grasa",
      urgencia: "moderado",
      comidasPorDia: 3,
      aperturaSuplementos: false,
      pasosDiarios: 3000,
      sesiones: sesiones([
        [1, "metcon", "19:00", 60, 7],
        [3, "metcon", "19:00", 60, 7],
        [5, "fuerza", "10:00", 60, 7],
      ]),
    },
  },
  {
    nombre: "Élite endurance · ganar músculo · vegetariano sin frutos secos ni soja",
    intake: {
      ...base,
      nivel: "elite",
      deporte: "endurance",
      objetivo: "ganar-musculo",
      urgencia: "agresivo",
      patronDieta: "vegetariano",
      restricciones: ["frutos-secos", "soja"],
      comidasPorDia: 6,
      tipoTrabajo: "muy-fisico",
      pasosDiarios: 15000,
      sesiones: sesiones([
        [0, "carrera", "06:00", 90, 7],
        [0, "fuerza", "18:00", 60, 8],
        [1, "aerobico-z2", "06:00", 180, 5],
        [2, "intervalos", "06:00", 75, 9],
        [3, "aerobico-z2", "06:00", 120, 5],
        [4, "fuerza", "18:00", 60, 8],
        [5, "carrera", "08:00", 240, 6],
        [6, "movilidad", "10:00", 45, 3],
      ]),
    },
  },
  {
    nombre: "Bajo FODMAP · sin huevo · rendimiento puro · 5 comidas",
    intake: {
      ...base,
      objetivo: "rendimiento",
      urgencia: "conservador",
      restricciones: ["alto-fodmap", "huevo"],
      problemasGI: true,
      deporte: "hibrido",
    },
  },
  {
    nombre: "No usa proteína en polvo · sólo comida real",
    intake: { ...base, aperturaSuplementos: true, usaProteinaPolvo: false },
  },
  {
    nombre: "Vegano que no usa polvos · el caso más exigente",
    intake: {
      ...base,
      patronDieta: "vegano",
      aperturaSuplementos: false,
      usaProteinaPolvo: false,
      objetivo: "ganar-musculo",
    },
  },
];

/** Suplementos en polvo: no deben aparecer en las comidas si el atleta no los usa. */
const POLVOS = [
  "Proteína de suero (whey)",
  "Proteína vegetal (arveja + arroz)",
  "Dextrosa o maltodextrina",
];

const desvio = (real: number, obj: number) =>
  obj <= 0 ? 0 : Math.round((Math.abs(real - obj) / obj) * 100);

/** `npm run smoke -- --detalle "Hyrox"` imprime las comidas de ese caso. */
const filtroDetalle = process.argv.includes("--detalle")
  ? process.argv[process.argv.indexOf("--detalle") + 1]
  : null;

let fallos = 0;

for (const c of casos) {
  const p = generarPlan(c.intake);
  console.log(`\n=== ${c.nombre} ===`);
  console.log(
    `TMB ${p.energetica.tmb} (${p.energetica.formulaTmb}) · NEAT ${p.energetica.gastoNeat} · entreno/día ${p.energetica.gastoEntrenamientoPromedioDia}`
  );
  console.log(
    `Gasto ${p.energetica.gastoTotalPromedio} → objetivo ${p.energetica.objetivoPromedio} kcal · ritmo ${p.energetica.ritmoSemanalKg} kg/sem · DE ${p.energetica.disponibilidadEnergetica} kcal/kg MLG`
  );
  console.log(
    `Alertas: ${p.alertas.map((a) => `${a.nivel}`).join(", ") || "ninguna"} · Suplementos: ${p.suplementos.length}`
  );

  // Verificación de seguridad: ningún alimento puede violar el patrón
  // alimentario ni las restricciones declaradas. Servirle gluten a alguien con
  // celiaquía es el peor fallo posible de este sistema.
  const permitidos = new Set(
    filtrarAlimentos(
      c.intake.patronDieta,
      c.intake.restricciones,
      c.intake.alimentosExcluidos
    ).map((a) => a.nombre)
  );
  const violaciones = new Set<string>();
  for (const d of p.dias)
    for (const m of d.comidas)
      for (const a of m.alimentos)
        if (!permitidos.has(a.nombre)) violaciones.add(a.nombre);

  if (violaciones.size > 0) {
    fallos++;
    console.log(
      `  ✗ RESTRICCIONES VIOLADAS (${c.intake.patronDieta}, ${c.intake.restricciones.join("/") || "sin restricciones"}): ${[...violaciones].join(", ")}`
    );
  } else {
    console.log("  ✓ Restricciones alimentarias respetadas");
  }

  // Si el atleta no usa proteína en polvo, no puede aparecer repartida en las
  // comidas. Obligarlo a comprar un suplemento que no pidió es pasarse de la
  // raya.
  if (!(c.intake.aperturaSuplementos && c.intake.usaProteinaPolvo)) {
    const colados = new Set<string>();
    for (const d of p.dias)
      for (const m of d.comidas)
        for (const a of m.alimentos) if (POLVOS.includes(a.nombre)) colados.add(a.nombre);
    if (colados.size > 0) {
      fallos++;
      console.log(`  ✗ POLVOS EN LAS COMIDAS SIN CONSENTIMIENTO: ${[...colados].join(", ")}`);
    } else {
      console.log("  ✓ Sin proteína en polvo en las comidas");
    }
  }

  // Ninguna comida puede repetir familia: avena común y avena sin gluten en el
  // mismo plato son la misma cosa servida dos veces.
  const porNombre = new Map(ALIMENTOS.map((a) => [a.nombre, a]));
  const repetidas: string[] = [];
  for (const d of p.dias) {
    for (const m of d.comidas) {
      const fams = m.alimentos
        .map((a) => porNombre.get(a.nombre))
        .filter((a): a is NonNullable<typeof a> => !!a)
        .map(familiaDe);
      const dup = fams.filter((f, k) => fams.indexOf(f) !== k);
      if (dup.length > 0) repetidas.push(`${d.nombreDia}/${m.nombre}: ${dup.join(",")}`);
    }
  }
  if (repetidas.length > 0) {
    fallos++;
    console.log(`  ✗ FAMILIAS REPETIDAS EN UNA COMIDA: ${repetidas.slice(0, 4).join(" · ")}`);
  }

  // Y ningún suplemento duplicado o contradictorio.
  const nombresSup = p.suplementos.map((s) => s.nombre);
  const dupes = nombresSup.filter((n, k) => nombresSup.indexOf(n) !== k);
  if (dupes.length > 0) {
    fallos++;
    console.log(`  ✗ SUPLEMENTOS DUPLICADOS: ${dupes.join(", ")}`);
  }
  if (c.intake.patronDieta === "vegano" && nombresSup.some((n) => n === "Omega-3 (EPA + DHA)")) {
    fallos++;
    console.log("  ✗ Omega-3 de pescado indicado a dieta vegana");
  }

  for (const d of p.dias) {
    const carbosIntra = d.peri
      ? Math.round(d.peri.durante.gramosCarbosHora * (d.peri.sesionRef.duracion / 60))
      : 0;
    const objC = d.objetivoDia.carbos - carbosIntra;

    const s = d.comidas.reduce(
      (a, m) => ({
        kcal: a.kcal + m.macros.kcal,
        p: a.p + m.macros.proteina,
        c: a.c + m.macros.carbos,
        g: a.g + m.macros.grasas,
      }),
      { kcal: 0, p: 0, c: 0, g: 0 }
    );

    const eP = desvio(s.p, d.objetivoDia.proteina);
    const eC = desvio(s.c, objC);
    const eG = desvio(s.g, d.objetivoDia.grasas);
    const vacias = d.comidas.filter((m) => m.alimentos.length === 0).length;

    // Quedarse corto de proteína compromete la masa muscular; pasarse no hace
    // daño. Y con cargas de hidratos muy altas el excedente es inevitable: 900 g
    // de hidratos desde cereales arrastran proteína aunque no la busques.
    const topeProteina = s.p >= d.objetivoDia.proteina ? 22 : 12;
    const fueraDeRango = eP > topeProteina || eC > 12 || eG > 18 || vacias > 0;

    // Hay combinaciones que la matriz de alimentos no puede cerrar. Eso está
    // permitido, pero SÓLO si el plan se lo dice al atleta en vez de mostrar
    // dos números que no cuadran sin explicación.
    const avisado = p.alertas.some((a) => a.titulo.includes("no cierra"));
    const malo = fueraDeRango && !avisado;
    if (malo) fallos++;

    console.log(
      `  ${d.nombreDia.padEnd(10)} ${d.carga.padEnd(9)} obj ${String(d.objetivoDia.kcal).padStart(5)} kcal  P${d.objetivoDia.proteina}/C${d.objetivoDia.carbos}/G${d.objetivoDia.grasas}` +
        `  → comidas ${String(s.kcal).padStart(5)} P${s.p}/C${s.c}/G${s.g}` +
        `  desvío P${eP}% C${eC}% G${eG}%${vacias ? ` vacías:${vacias}` : ""}` +
        `${malo ? "   <-- REVISAR" : fueraDeRango ? "   (desvío avisado en el plan)" : ""}`
    );

    if (filtroDetalle && c.nombre.includes(filtroDetalle)) {
      for (const m of d.comidas) {
        console.log(
          `      ${m.hora} ${m.nombre} — ${m.alimentos.map((a) => `${a.nombre} ${a.gramos}g`).join(" + ")}`
        );
      }
    }
  }
}

console.log(
  fallos === 0
    ? "\n✓ Todos los días cierran dentro de tolerancia."
    : `\n✗ ${fallos} días fuera de tolerancia.`
);

/*
 * Coherencia del plato.
 *
 * Cerrar los macros no alcanza: una comida con arroz, fideos y polenta cumple
 * la planilla y no la come nadie. Sólo puede haber un plato base por comida
 * (ver el campo `plato` en foods.ts). Esto salió de usar la app de verdad, no
 * de un test que fallara.
 */
console.log("\n=== Coherencia del plato ===\n");

const ROL = new Map(ALIMENTOS.map((a) => [a.nombre, a.plato]));
let incoherentes = 0;

for (const c of casos) {
  const plan = generarPlan(c.intake);
  for (const d of plan.dias) {
    for (const comida of d.comidas) {
      const bases = comida.alimentos.filter((a) => ROL.get(a.nombre) === "base");
      if (bases.length > 1) {
        incoherentes++;
        console.log(
          `  ✗ ${c.nombre} · ${d.nombreDia} · ${comida.nombre}: ${bases.map((b) => b.nombre).join(" + ")}`
        );
      }
    }
  }
}

if (incoherentes === 0) console.log("  ✓ Ninguna comida con más de un plato base.");

process.exit(fallos === 0 && incoherentes === 0 ? 0 : 1);
