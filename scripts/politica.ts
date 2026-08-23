/**
 * Prueba de la política de entrega ante alertas críticas.
 *
 * El motor detecta embarazo, lactancia, menores de 18, medicación, condiciones
 * médicas y disponibilidad energética bajo el umbral de RED-S. Este script
 * verifica qué se entrega en cada caso, que es una decisión clínica y no un
 * detalle de presentación: si alguien la afloja sin querer, un menor de edad
 * recibe un déficit calórico con dosis de suplementos.
 *
 * Correlo después de tocar clasificarRestriccion o construirAlertas.
 */
import { generarPlan } from "../src/lib/engine/index";
import type { Intake, PoliticaEntrega } from "../src/lib/types";

const BASE: Intake = {
  nombre: "Control",
  email: "control@ejemplo.com",
  pais: "AR",
  edad: 29,
  sexo: "femenino",
  peso: 62,
  altura: 167,
  grasaCorporal: 21,
  metodoGrasa: "ISAK",
  horaDespertar: "06:30",
  horaDormir: "22:30",
  horasSueno: 7.5,
  calidadSueno: 4,
  tipoTrabajo: "de-pie",
  horasTrabajo: 8,
  pasosDiarios: 9000,
  nivelEstres: 3,
  deporte: "hyrox",
  nivel: "avanzado",
  anosExperiencia: 4,
  sesiones: [
    { dia: 0, tipo: "fuerza", hora: "07:00", duracion: 75, rpe: 8 },
    { dia: 2, tipo: "aerobico-z2", hora: "07:00", duracion: 60, rpe: 5 },
    { dia: 4, tipo: "metcon", hora: "07:00", duracion: 45, rpe: 9 },
  ],
  objetivo: "perder-grasa",
  urgencia: "agresivo",
  patronDieta: "omnivoro",
  restricciones: [],
  alimentosExcluidos: [],
  comidasPorDia: 4,
  tiempoCocinar: "medio",
  presupuesto: "medio",
  problemasGI: false,
  experienciaGeles: true,
  suplementosActuales: [],
  aperturaSuplementos: true,
  usaProteinaPolvo: false,
  condicionesMedicas: [],
};

type Caso = {
  etiqueta: string;
  extra: Partial<Intake>;
  espera: PoliticaEntrega;
};

const CASOS: Caso[] = [
  { etiqueta: "adulta sana (control)", extra: {}, espera: "ninguna" },
  { etiqueta: "embarazo o lactancia", extra: { embarazoLactancia: true }, espera: "bloqueante" },
  { etiqueta: "menor de 18", extra: { edad: 16 }, espera: "bloqueante" },
  { etiqueta: "edad mínima del form", extra: { edad: 12 }, espera: "bloqueante" },
  { etiqueta: "justo 18", extra: { edad: 18 }, espera: "ninguna" },
  { etiqueta: "medicación declarada", extra: { medicacion: "levotiroxina" }, espera: "restrictiva" },
  {
    etiqueta: "condición médica",
    extra: { condicionesMedicas: ["hipotiroidismo"] },
    espera: "restrictiva",
  },
];

let fallos = 0;
const mal = (m: string) => {
  fallos++;
  console.log(`  ✗ ${m}`);
};

console.log("=== Política de entrega ante alertas críticas ===\n");

for (const { etiqueta, extra, espera } of CASOS) {
  const p = generarPlan({ ...BASE, ...extra });
  const criticas = p.alertas.filter((a) => a.nivel === "critica").length;

  if (p.restriccion !== espera) {
    mal(`${etiqueta}: política ${p.restriccion}, se esperaba ${espera}`);
    continue;
  }

  // Lo que importa no es la etiqueta sino qué sale realmente del motor.
  if (espera === "bloqueante") {
    if (p.dias.length !== 0) mal(`${etiqueta}: bloqueado pero devolvió ${p.dias.length} días`);
    if (p.suplementos.length !== 0)
      mal(`${etiqueta}: bloqueado pero devolvió ${p.suplementos.length} suplementos`);
    if (criticas === 0) mal(`${etiqueta}: bloqueado sin ninguna alerta crítica que lo explique`);
  }

  if (espera === "restrictiva") {
    if (p.dias.length === 0) mal(`${etiqueta}: restrictiva no debería quedarse sin días`);
    if (p.suplementos.length !== 0)
      mal(`${etiqueta}: restrictiva pero sugirió ${p.suplementos.length} suplementos`);
    if (p.energetica.ajusteKcal !== 0)
      mal(`${etiqueta}: restrictiva pero mantiene un ajuste de ${p.energetica.ajusteKcal} kcal`);
    if (criticas === 0) mal(`${etiqueta}: restrictiva sin alerta crítica que lo explique`);
  }

  if (espera === "ninguna") {
    if (p.dias.length !== 7) mal(`${etiqueta}: sin restricción debería dar 7 días`);
    if (criticas !== 0) mal(`${etiqueta}: sin restricción pero hay ${criticas} alertas críticas`);
  }

  console.log(
    `  ✓ ${etiqueta.padEnd(24)} ${p.restriccion.padEnd(12)} días=${String(p.dias.length).padStart(2)} suplementos=${String(p.suplementos.length).padStart(2)} ajuste=${String(p.energetica.ajusteKcal).padStart(5)} críticas=${criticas}`,
  );
}

/*
 * RED-S: la rama no se puede disparar, y eso es correcto.
 *
 * `calcularEnergetica` fija un piso en energia.ts: objetivoPromedio nunca baja
 * de 30 × masa libre de grasa + gasto de entrenamiento. O sea que el motor no
 * prescribe por debajo del umbral en lugar de prescribir y avisar, que es la
 * conducta más segura de las dos.
 *
 * Consecuencia: la alerta crítica de RED-S en construirAlertas y su rama en
 * clasificarRestriccion son inalcanzables hoy. Se dejan como red por si alguien
 * afloja el piso más adelante. Lo que este test cuida es el invariante: por
 * mucho que se aprieten volumen y déficit, la disponibilidad nunca baja de 30.
 */
const reds = generarPlan({
  ...BASE,
  peso: 52,
  grasaCorporal: 14,
  urgencia: "agresivo",
  sesiones: [
    { dia: 0, tipo: "metcon", hora: "07:00", duracion: 90, rpe: 9 },
    { dia: 1, tipo: "intervalos", hora: "07:00", duracion: 90, rpe: 9 },
    { dia: 2, tipo: "metcon", hora: "07:00", duracion: 90, rpe: 9 },
    { dia: 3, tipo: "intervalos", hora: "07:00", duracion: 90, rpe: 9 },
    { dia: 4, tipo: "metcon", hora: "07:00", duracion: 90, rpe: 9 },
    { dia: 5, tipo: "hyrox-sim", hora: "09:00", duracion: 120, rpe: 9 },
  ],
});
console.log(
  `\n  · Piso RED-S (alto volumen, déficit agresivo): DE=${reds.energetica.disponibilidadEnergetica.toFixed(1)} kcal/kg`,
);
if (reds.energetica.disponibilidadEnergetica < 30) {
  mal(
    `el piso de RED-S no aguantó: DE quedó en ${reds.energetica.disponibilidadEnergetica.toFixed(1)} kcal/kg`,
  );
} else {
  console.log("  ✓ El piso aguanta: nunca se prescribe por debajo de 30 kcal/kg MLG.");
}

console.log(`\n${fallos === 0 ? "✓ La política se respeta en todos los casos." : `✗ ${fallos} fallo(s).`}`);
process.exit(fallos === 0 ? 0 : 1);
