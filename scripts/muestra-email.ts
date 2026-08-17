/**
 * Genera una muestra del email que recibe el atleta, para revisarla en el
 * navegador sin necesidad de configurar el servicio de envío.
 *
 *   npm run muestra
 *
 * Deja el archivo en muestra-email.html en la raíz del proyecto.
 */
import { writeFileSync } from "node:fs";
import { generarPlan } from "../src/lib/engine/index";
import { planAHtml } from "../src/lib/render/planHtml";
import type { Intake } from "../src/lib/types";

const intake: Intake = {
  nombre: "Ana Prueba",
  email: "ana@ejemplo.com",
  pais: "Argentina",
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
    { dia: 1, tipo: "intervalos", hora: "18:30", duracion: 60, rpe: 9 },
    { dia: 2, tipo: "aerobico-z2", hora: "07:00", duracion: 60, rpe: 5 },
    { dia: 3, tipo: "fuerza", hora: "18:30", duracion: 75, rpe: 8 },
    { dia: 4, tipo: "metcon", hora: "07:00", duracion: 45, rpe: 9 },
    { dia: 5, tipo: "hyrox-sim", hora: "09:00", duracion: 90, rpe: 9 },
  ],
  proximoEvento: new Date(Date.now() + 45 * 86400000).toISOString().slice(0, 10),
  nombreEvento: "Hyrox Buenos Aires",
  objetivo: "recomposicion",
  urgencia: "moderado",
  patronDieta: "omnivoro",
  restricciones: ["lactosa"],
  alimentosExcluidos: [],
  comidasPorDia: 5,
  tiempoCocinar: "medio",
  presupuesto: "medio",
  problemasGI: false,
  experienciaGeles: true,
  suplementosActuales: ["creatina"],
  aperturaSuplementos: true,
  usaProteinaPolvo: false,
  condicionesMedicas: [],
};

const plan = generarPlan(intake);
const html = planAHtml(plan);
writeFileSync("muestra-email.html", html, "utf8");

console.log(`Muestra generada: muestra-email.html (${(html.length / 1024).toFixed(0)} KB)`);
console.log(`Perfil: ${intake.nombre} · ${plan.estrategia.titulo}`);
console.log(`Días: ${plan.dias.length} · Suplementos: ${plan.suplementos.length} · Alertas: ${plan.alertas.length}`);
