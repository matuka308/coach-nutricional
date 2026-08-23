/**
 * Aviso de lead para el coach.
 *
 * El email del plan va dirigido al atleta, con copia al coach. Eso sólo
 * funciona con un dominio propio verificado en Resend: sin él, el proveedor
 * únicamente acepta como destinatario al dueño de la cuenta. Este aviso da
 * vuelta el envío —el destinatario es el coach— y por eso funciona sin dominio.
 *
 * Además es más útil que una copia del plan: arriba de todo van los datos de
 * contacto del atleta, con el teléfono ya en formato internacional y un enlace
 * de WhatsApp listo para escribirle.
 */
import { COACH } from "@/lib/coach";
import { normalizarTelefono, buscarPais } from "@/lib/paises";
import { planAHtml, planATexto } from "@/lib/render/planHtml";
import type { Plan } from "@/lib/types";

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Contacto del atleta, listo para actuar. */
function datosDeContacto(plan: Plan) {
  const i = plan.intake;
  const tel = i.telefono ? normalizarTelefono(i.pais, i.telefono) : null;
  const pais = buscarPais(i.pais);
  return {
    nombre: i.nombre,
    email: i.email?.trim() || null,
    telefono: tel?.ok ? tel : null,
    telefonoCrudo: i.telefono?.trim() || null,
    pais: pais?.nombre ?? null,
  };
}

/**
 * Inserta el bloque de contacto arriba del plan.
 *
 * Los estilos van en línea y no por clase: el bloque tiene que verse bien
 * incluso en los clientes que descartan el <style> del head.
 */
export function avisoLeadAHtml(plan: Plan): string {
  const c = datosDeContacto(plan);
  const html = planAHtml(plan);

  const filas: string[] = [];
  const fila = (etiqueta: string, valor: string) =>
    `<tr><td style="padding:3px 14px 3px 0;color:#939ba0;font-size:12px;white-space:nowrap">${esc(etiqueta)}</td><td style="padding:3px 0;color:#f5f6f4;font-size:14px">${valor}</td></tr>`;

  if (c.email) filas.push(fila("Email", `<a href="mailto:${esc(c.email)}" style="color:#ff7a52;text-decoration:none">${esc(c.email)}</a>`));

  if (c.telefono) {
    const wa = `https://wa.me/${c.telefono.wa}?text=${encodeURIComponent(`Hola ${c.nombre.split(" ")[0]}! Soy ${COACH.nombre.split(" ")[0]}. Vi que generaste tu plan en mi web.`)}`;
    filas.push(fila("Teléfono", `<a href="${wa}" style="color:#ff7a52;text-decoration:none">${esc(c.telefono.e164)}</a>`));
  } else if (c.telefonoCrudo) {
    // No se pudo normalizar: se muestra igual, sin enlace, para no perder el dato.
    filas.push(fila("Teléfono", `${esc(c.telefonoCrudo)} <span style="color:#939ba0;font-size:12px">(no se pudo interpretar)</span>`));
  }

  if (c.pais) filas.push(fila("País", esc(c.pais)));

  const sinContacto =
    !c.email && !c.telefono && !c.telefonoCrudo
      ? `<div style="margin-top:10px;color:#ff7a52;font-size:13px">No dejó ningún dato de contacto.</div>`
      : "";

  const bloque = `<tr><td style="background:#141719;border-bottom:2px solid #ff4a1a;padding:22px 26px">
<div style="color:#ff4a1a;font-size:11px;letter-spacing:2px;text-transform:uppercase;margin-bottom:10px">Nuevo plan generado</div>
<div style="color:#f5f6f4;font-size:22px;font-weight:bold;margin-bottom:14px">${esc(c.nombre)}</div>
<table role="presentation" cellpadding="0" cellspacing="0">${filas.join("")}</table>${sinContacto}
</td></tr>`;

  // El plan abre con <table ... class="wrap">; el bloque entra como primera fila.
  const marca = `class="wrap">`;
  const donde = html.indexOf(marca);
  if (donde === -1) return html; // Si cambió el render, el plan se manda igual.
  const corte = donde + marca.length;
  return html.slice(0, corte) + "\n" + bloque + html.slice(corte);
}

/** Versión en texto plano, para los clientes que no muestran HTML. */
export function avisoLeadATexto(plan: Plan): string {
  const c = datosDeContacto(plan);
  const l = [`NUEVO PLAN GENERADO — ${c.nombre}`, ""];
  if (c.email) l.push(`Email: ${c.email}`);
  if (c.telefono) l.push(`Teléfono: ${c.telefono.e164}  (wa.me/${c.telefono.wa})`);
  else if (c.telefonoCrudo) l.push(`Teléfono: ${c.telefonoCrudo} (no se pudo interpretar)`);
  if (c.pais) l.push(`País: ${c.pais}`);
  if (!c.email && !c.telefono && !c.telefonoCrudo) l.push("No dejó ningún dato de contacto.");
  l.push("", "---", "");
  l.push(planATexto(plan));
  return l.join("\n");
}
