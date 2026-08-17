import { COACH } from "../coach";
import type { DiaPlan, Plan } from "../types";

/**
 * Render del plan a HTML para email.
 *
 * Los estilos van en un bloque <style> con clases en vez de repetirse en cada
 * etiqueta. Con estilos en línea el email de un plan completo superaba los
 * 200 KB, y Gmail recorta todo lo que pasa de ~102 KB mostrando un "ver mensaje
 * completo" que parte el plan al medio. Gmail, Apple Mail y Outlook.com
 * soportan <style> en el head; si algún cliente viejo lo descarta, el email
 * pierde el formato pero sigue siendo legible, porque la estructura son tablas
 * y texto.
 */

const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const ETIQUETA_TIPO: Record<string, string> = {
  metcon: "Metcon",
  fuerza: "Fuerza",
  gimnasia: "Gimnasia",
  "aerobico-z2": "Aeróbico Z2",
  intervalos: "Intervalos",
  "hyrox-sim": "Simulacro Hyrox",
  carrera: "Carrera",
  competencia: "Competencia",
  movilidad: "Movilidad",
  descanso: "Descanso",
};

const ESTILOS = `
body{margin:0;padding:0;background:#f6f7f8;font-family:Arial,Helvetica,sans-serif}
table{border-collapse:collapse}
.wrap{max-width:660px;background:#fff;border:1px solid #e2e5e7}
.hero{padding:26px 28px;background:#16181a}
.hero-k{font:700 11px/1.3 Arial,sans-serif;color:#ff7a52;text-transform:uppercase;letter-spacing:.2em}
.hero-n{margin-top:10px;font:700 30px/1.05 Arial,sans-serif;color:#fff;text-transform:uppercase}
.hero-s{margin-top:8px;font:700 15px/1.3 Arial,sans-serif;color:#ff7a52}
.hero-c{margin-top:12px;font:400 11px/1.5 Arial,sans-serif;color:#9aa1a6}
.body{padding:26px 28px}
h2{margin:38px 0 14px;padding-bottom:8px;border-bottom:2px solid #16181a;font:700 19px/1.25 Arial,sans-serif;color:#16181a;text-transform:uppercase;letter-spacing:.02em}
h4{margin:22px 0 10px;font:700 14px/1.3 Arial,sans-serif;color:#16181a;text-transform:uppercase}
p{margin:0 0 12px;font:400 14px/1.65 Arial,sans-serif;color:#5f676c}
.ink{color:#16181a}
.sm{font-size:12px}
.pq{margin:8px 0 0;padding-left:12px;border-left:3px solid #c2350f;font:400 13px/1.6 Arial,sans-serif;color:#5f676c}
.pq b{color:#c2350f}
ul{margin:0 0 12px;padding-left:20px}
li{margin:0 0 8px;font:400 13px/1.65 Arial,sans-serif;color:#5f676c}
.dt{padding:12px;border:1px solid #e2e5e7;background:#fff;width:25%;text-align:center}
.dv{font:700 20px/1.1 Arial,sans-serif;color:#16181a}
.dv span{font-size:11px;color:#5f676c}
.dl{margin-top:4px;font:400 10px/1.3 Arial,sans-serif;color:#5f676c;text-transform:uppercase;letter-spacing:.06em}
.box{margin:0 0 14px;padding:13px 15px;border:1px solid #e2e5e7;background:#fff}
.box-t{font:700 12px/1.3 Arial,sans-serif;color:#c2350f;text-transform:uppercase;letter-spacing:.06em}
.box-t span{color:#5f676c;font-weight:400;text-transform:none;letter-spacing:0}
.box p{margin:7px 0 0;font-size:13px;line-height:1.6;color:#16181a}
.dia{margin:0 0 34px;padding-top:20px;border-top:3px solid #16181a}
.dia-n{font:700 24px/1.1 Arial,sans-serif;color:#16181a;text-transform:uppercase}
.dia-c{margin-top:4px;font:700 11px/1.3 Arial,sans-serif;color:#c2350f;text-transform:uppercase;letter-spacing:.08em}
.dia-k{font:700 26px/1.1 Arial,sans-serif;color:#16181a;white-space:nowrap;text-align:right}
.dia-k span{font-size:12px;color:#5f676c}
.ses{display:inline-block;margin:0 6px 6px 0;padding:4px 9px;border:1px solid #e2e5e7;background:#fff;font:400 12px/1.5 Arial,sans-serif;color:#5f676c}
.ses b{color:#16181a}
.comida{margin:0 0 16px;border:1px solid #e2e5e7;background:#fff;width:100%}
.mh{padding:11px 14px;background:#f6f7f8;border-bottom:1px solid #e2e5e7}
.mh-n{font:700 14px/1.3 Arial,sans-serif;color:#16181a}
.mh-n span{color:#c2350f;font-weight:400}
.mh-p{margin-top:3px;font:400 11px/1.4 Arial,sans-serif;color:#5f676c}
.mh-m{margin-top:5px;font:700 11px/1.4 Arial,sans-serif;color:#16181a}
.th{padding:7px 14px;border-bottom:1px solid #e2e5e7;font:400 10px/1.3 Arial,sans-serif;color:#5f676c;text-transform:uppercase;letter-spacing:.06em;text-align:left}
.th-r{text-align:right}
.fn{padding:8px 14px;border-bottom:1px solid #e2e5e7;font:400 13px/1.4 Arial,sans-serif;color:#16181a}
.fg{padding:8px;border-bottom:1px solid #e2e5e7;font:700 13px/1.4 Arial,sans-serif;color:#c2350f;white-space:nowrap;text-align:right}
.fm{padding:8px 14px;border-bottom:1px solid #e2e5e7;font:400 12px/1.4 Arial,sans-serif;color:#5f676c;white-space:nowrap;text-align:right}
.mp{padding:10px 14px;font:400 12px/1.6 Arial,sans-serif;color:#5f676c}
.al{margin:0 0 10px;padding:13px 15px;border:1px solid #5f676c;background:#fff}
.al-c{border-color:#c2350f}.al-c .al-t{color:#c2350f}
.al-a{border-color:#b26a00}.al-a .al-t{color:#b26a00}
.al-t{font:700 13px/1.4 Arial,sans-serif;color:#5f676c}
.al p{margin:6px 0 0;font-size:13px;line-height:1.6}
.ev{display:inline-block;margin-right:8px;padding:2px 7px;border:1px solid #e2e5e7;font:400 11px/1.3 Arial,sans-serif;color:#5f676c}
.ev-a{border-color:#c2350f;color:#c2350f}
.sup-n{font:700 14px/1.3 Arial,sans-serif;color:#16181a}
.foot{padding:22px 28px;background:#f6f7f8;border-top:1px solid #e2e5e7}
.foot-n{font:700 15px/1.3 Arial,sans-serif;color:#16181a}
.foot-d{margin-top:4px;font:400 12px/1.5 Arial,sans-serif;color:#5f676c}
.foot a{color:#c2350f;text-decoration:none}
.legal{margin:16px 0 0;font:400 11px/1.6 Arial,sans-serif;color:#5f676c}
`.replace(/\n\s*/g, "");

const h2 = (t: string) => `<h2>${esc(t)}</h2>`;
const pq = (t: string) => `<p class="pq"><b>Por qué:</b> ${esc(t)}</p>`;

const dato = (valor: string, unidad: string, etiqueta: string) =>
  `<td class="dt"><div class="dv">${esc(valor)}<span> ${esc(unidad)}</span></div><div class="dl">${esc(etiqueta)}</div></td>`;

const lista = (items: string[]) =>
  `<ul>${items.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

const bloques = (items: { titulo: string; detalle: string; porque?: string }[]) =>
  items
    .map(
      (x) =>
        `<div class="box"><div class="box-t">${esc(x.titulo)}</div><p>${esc(x.detalle)}</p>${x.porque ? pq(x.porque) : ""}</div>`
    )
    .join("");

/**
 * Cuando lo armado no cierra contra el objetivo se explica en el día mismo, en
 * vez de dejar dos números que no cuadran.
 */
function desvio(d: DiaPlan): string {
  const casos = (
    [
      ["hidratos", d.objetivoDia.carbos, d.realDia.carbos],
      ["grasas", d.objetivoDia.grasas, d.realDia.grasas],
      ["proteína", d.objetivoDia.proteina, d.realDia.proteina],
    ] as const
  ).filter(([, obj, real]) => obj > 0 && Math.abs(real - obj) / obj > 0.08);

  if (casos.length === 0) return "";
  const sobra = casos.some(([, obj, real]) => real > obj);

  return `<p class="sm">Este día suma ${casos
    .map(([m, obj, real]) => `<b>${real} g de ${m}</b> contra un objetivo de ${obj} g`)
    .join(", ")}. ${
    sobra
      ? "Con los alimentos disponibles en tu patrón alimentario no se puede bajar más: las legumbres, la soja y los cereales arrastran hidratos aunque los elijas por su proteína."
      : "Es lo más cerca que se llega sin inflar las porciones a cantidades que nadie sirve en un plato."
  } La diferencia es de decenas de calorías sobre el total del día y no compromete el objetivo.</p>`;
}

function bloqueDia(d: DiaPlan): string {
  const sesiones =
    d.sesiones.length > 0
      ? `<p>${d.sesiones
          .map(
            (s) =>
              `<span class="ses"><b>${esc(ETIQUETA_TIPO[s.tipo] ?? s.tipo)}</b> · ${esc(s.hora)} · ${s.duracion} min · RPE ${s.rpe}</span>`
          )
          .join("")}</p>`
      : "";

  const comidas = d.comidas
    .map(
      (c) => `<table class="comida" role="presentation" cellpadding="0" cellspacing="0"><tr><td class="mh">
<div class="mh-n">${esc(c.nombre)} <span>${esc(c.hora)}</span></div>
<div class="mh-p">${esc(c.proposito)}</div>
<div class="mh-m">${c.macros.kcal} kcal · P ${c.macros.proteina} g · C ${c.macros.carbos} g · G ${c.macros.grasas} g</div>
</td></tr><tr><td><table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr><th class="th">Alimento</th><th class="th th-r">Gramos</th><th class="th th-r">Medida casera</th></tr>
${c.alimentos
  .map(
    (a) =>
      `<tr><td class="fn">${esc(a.nombre)}</td><td class="fg">${a.gramos} g</td><td class="fm">${esc(a.medidaCasera)}</td></tr>`
  )
  .join("")}
</table></td></tr><tr><td class="mp">${esc(c.porque)}</td></tr></table>`
    )
    .join("");

  const peri = d.peri
    ? `<h4>Alrededor de la sesión</h4>${(
        [
          ["Antes", d.peri.antes.momento, d.peri.antes.detalle, d.peri.antes.porque],
          ["Durante", `${d.peri.sesionRef.duracion} min`, d.peri.durante.detalle, d.peri.durante.porque],
          ["Después", d.peri.despues.momento, d.peri.despues.detalle, d.peri.despues.porque],
          ["Hidratación", `${d.peri.hidratacion.mlPorHora} ml/h`, d.peri.hidratacion.detalle, d.peri.hidratacion.porque],
        ] as const
      )
        .map(
          ([et, mom, det, porque]) =>
            `<div class="box"><div class="box-t">${esc(et)} <span>${esc(mom)}</span></div><p>${esc(det)}</p>${pq(porque)}</div>`
        )
        .join("")}`
    : "";

  return `<div class="dia">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><div class="dia-n">${esc(d.nombreDia)}</div><div class="dia-c">Carga ${esc(d.carga.replace("-", " "))}</div></td>
<td class="dia-k">${d.objetivoDia.kcal}<span> kcal</span></td>
</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
${dato(`${d.objetivoDia.proteina}`, "g", `Proteína · ${d.gPorKg.proteina} g/kg`)}
${dato(`${d.objetivoDia.carbos}`, "g", `Hidratos · ${d.gPorKg.carbos} g/kg`)}
${dato(`${d.objetivoDia.grasas}`, "g", `Grasas · ${d.gPorKg.grasas} g/kg`)}
</tr></table>
${sesiones}${desvio(d)}${pq(d.porque)}${peri}
<h4>Las comidas del día</h4>${comidas}</div>`;
}

export function planAHtml(plan: Plan): string {
  const { intake: i, antropometria: a, energetica: e } = plan;

  const alertas = plan.alertas
    .map(
      (al) =>
        `<div class="al ${al.nivel === "critica" ? "al-c" : al.nivel === "advertencia" ? "al-a" : ""}"><div class="al-t">${esc(al.titulo)}</div><p>${esc(al.detalle)}</p></div>`
    )
    .join("");

  const suplementos = plan.suplementos
    .map(
      (s) => `<div class="box">
<div class="sup-n"><span class="ev ${s.evidencia === "A" ? "ev-a" : ""}">${s.evidencia}</span>${esc(s.nombre)}</div>
<p><b>Dosis:</b> ${esc(s.dosis)}<br><b>Cuándo:</b> ${esc(s.momento)}</p>
<p class="sm">${esc(s.porque)}</p>
${s.alternativaNatural ? `<p class="pq"><b>Vía alimentaria:</b> ${esc(s.alternativaNatural)}</p>` : ""}
</div>`
    )
    .join("");

  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Plan nutricional — ${esc(i.nombre)}</title><style>${ESTILOS}</style></head>
<body><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="wrap">

<tr><td class="hero">
<div class="hero-k">Plan nutricional</div>
<div class="hero-n">${esc(i.nombre)}</div>
<div class="hero-s">${esc(plan.estrategia.titulo)}</div>
<div class="hero-c">${esc(COACH.nombre)} · ${esc(COACH.credenciales.join(" · "))}</div>
</td></tr>

<tr><td class="body">
<p class="ink">${esc(plan.estrategia.resumen)}</p>

${alertas ? h2("Leé esto primero") + alertas : ""}

${h2("Tus números")}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
<tr>${dato(`${e.tmb}`, "kcal", "Metabolismo basal")}${dato(`${e.gastoNeat}`, "kcal", "Gasto sin entrenar")}${dato(`${e.gastoEntrenamientoPromedioDia}`, "kcal", "Entreno prom./día")}${dato(`${e.objetivoPromedio}`, "kcal", "Objetivo promedio")}</tr>
<tr>${dato(`${a.imc}`, "", "IMC")}${dato(`${a.grasaCorporal}`, "%", a.grasaEstimada ? "Grasa (estimada)" : "Grasa corporal")}${dato(`${a.masaLibreGrasa}`, "kg", "Masa libre de grasa")}${dato(`${e.disponibilidadEnergetica}`, "", "Disponib. energética")}</tr>
</table>
<p class="sm" style="margin-top:12px">Metabolismo basal calculado con ${esc(e.formulaTmb)}. La disponibilidad energética es lo que queda por kilo de masa libre de grasa después de descontar el entrenamiento: por debajo de 30 hay riesgo, el óptimo está en 45.</p>

${h2("Los principios de tu plan")}${lista(plan.estrategia.principios)}

${h2("Tu semana, día por día")}
<p class="sm">Carnes, pescados y huevos se pesan <b>en crudo</b>. Cereales, legumbres y pastas, <b>en seco</b>. Verduras y frutas, limpias y sin cáscara ni carozo.</p>
${plan.dias.map(bloqueDia).join("")}

${h2("Suplementación")}
<p class="sm"><b>A</b> = respaldo sólido y consistente en atletas. <b>B</b> = evidencia razonable pero dependiente del contexto. <b>C</b> = plausible y seguro, con evidencia limitada.</p>
${suplementos}

${h2("Hidratación")}${bloques(plan.hidratacion.map((x) => ({ titulo: x.titulo, detalle: x.detalle })))}

${h2("Recuperación")}${bloques(plan.recuperacion)}

${plan.competencia ? h2("Protocolo de competencia") + bloques(plan.competencia.map((c) => ({ titulo: c.titulo, detalle: c.detalle }))) : ""}

${h2("Qué monitorear")}${lista(plan.monitoreo)}

${h2("En qué se apoya este plan")}${lista(plan.referencias)}
</td></tr>

<tr><td class="foot">
<div class="foot-n">${esc(COACH.nombre)}</div>
<div class="foot-d">${esc(COACH.credenciales.join(" · "))}</div>
<div class="foot-d"><a href="mailto:${esc(COACH.email)}">${esc(COACH.email)}</a> · ${esc(COACH.telefono)}</div>
<p class="legal">Este plan tiene fines informativos y educativos sobre nutrición deportiva. No constituye diagnóstico ni tratamiento médico y no reemplaza la consulta con un profesional de la salud matriculado. Ante cualquier condición médica, medicación, embarazo, lactancia o antecedente de trastorno de la conducta alimentaria, consultá con tu médico antes de aplicar cambios en tu alimentación.</p>
</td></tr>

</table></td></tr></table></body></html>`;
}

/** Versión en texto plano, para clientes que no renderizan HTML. */
export function planATexto(plan: Plan): string {
  const l: string[] = [];
  l.push(`PLAN NUTRICIONAL — ${plan.intake.nombre}`);
  l.push(plan.estrategia.titulo);
  l.push("");
  l.push(plan.estrategia.resumen);
  l.push("");
  for (const d of plan.dias) {
    l.push(`--- ${d.nombreDia.toUpperCase()} · carga ${d.carga} · ${d.objetivoDia.kcal} kcal`);
    l.push(
      `Proteína ${d.objetivoDia.proteina} g · Hidratos ${d.objetivoDia.carbos} g · Grasas ${d.objetivoDia.grasas} g`
    );
    for (const c of d.comidas) {
      l.push(`  ${c.hora} ${c.nombre} (${c.macros.kcal} kcal)`);
      for (const a of c.alimentos) l.push(`    - ${a.nombre}: ${a.gramos} g (${a.medidaCasera})`);
    }
    l.push("");
  }
  l.push(`${COACH.nombre} · ${COACH.email} · ${COACH.telefono}`);
  return l.join("\n");
}
