import { COACH } from "@/lib/coach";
import { generarPlan } from "@/lib/engine";
import { avisoLeadAHtml, avisoLeadATexto } from "@/lib/render/avisoLead";
import type { Intake } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Genera el plan en el servidor y le avisa al coach que hay un lead nuevo.
 *
 * El plan se recalcula acá en vez de aceptar el JSON que manda el navegador:
 * lo que llega del cliente es sólo el cuestionario, nunca el resultado.
 *
 * El email va dirigido al coach, no al atleta. Sin un dominio propio verificado
 * Resend sólo acepta como destinatario al dueño de la cuenta, así que mandarle
 * al atleta fallaría en todos los casos reales. El atleta se queda con el PDF,
 * que es la vía de entrega principal desde siempre.
 */
export async function POST(request: Request) {
  let intake: Intake;

  try {
    const body = await request.json();
    intake = body?.intake;
  } catch {
    return Response.json({ error: "El cuerpo del pedido no es JSON válido." }, { status: 400 });
  }

  const problema = validar(intake);
  if (problema) return Response.json({ error: problema }, { status: 400 });

  let html: string;
  let texto: string;
  try {
    const plan = generarPlan(intake);
    html = avisoLeadAHtml(plan);
    texto = avisoLeadATexto(plan);
  } catch (e) {
    console.error("Fallo al generar el plan:", e);
    return Response.json(
      { error: "No se pudo generar el plan con esos datos. Revisá el formulario." },
      { status: 422 }
    );
  }

  const apiKey = process.env.RESEND_API_KEY;
  const remitente = process.env.MAIL_FROM;

  if (!apiKey || !remitente) {
    // Sin credenciales configuradas no se puede enviar. Se dice claramente en
    // vez de fingir que salió: el plan ya está en pantalla y se puede imprimir.
    return Response.json(
      {
        error:
          "El envío por email todavía no está configurado en este servidor. Podés descargar tu plan con el botón «Imprimir / PDF». Instrucciones de configuración en el README del proyecto.",
      },
      { status: 503 }
    );
  }

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: remitente,
        // El destinatario es el coach, no el atleta. Sin un dominio propio
        // verificado, Resend sólo acepta como destinatario al dueño de la
        // cuenta; mandarle al atleta fallaría en todos los casos reales.
        to: [COACH.email],
        // Responder al aviso escribe directo al atleta.
        ...(intake.email?.trim() ? { reply_to: intake.email.trim() } : {}),
        subject: `Nuevo plan — ${intake.nombre}`,
        html,
        text: texto,
      }),
    });

    if (!r.ok) {
      const detalle = await r.text();
      console.error("Resend respondió con error:", r.status, detalle);
      return Response.json(
        {
          error:
            "El servicio de email rechazó el envío. Revisá que el dominio remitente esté verificado. Mientras tanto podés usar «Imprimir / PDF».",
        },
        { status: 502 }
      );
    }

    return Response.json({
      ok: true,
      mensaje: `Listo, ${COACH.nombre.split(" ")[0]} recibió tu plan junto con tus datos de contacto. Te va a escribir. Guardá tu copia con «Descargar PDF» antes de cerrar la página.`,
    });
  } catch (e) {
    console.error("Error de red al enviar el email:", e);
    return Response.json(
      { error: "No se pudo contactar al servicio de email. Intentá de nuevo en un momento." },
      { status: 502 }
    );
  }
}

function validar(i: unknown): string | null {
  if (!i || typeof i !== "object") return "Faltan los datos de la evaluación.";
  const d = i as Partial<Intake>;
  // El formulario declara el email como opcional, así que acá también lo es.
  // Lo que no puede faltar es alguna forma de contacto: un aviso de lead sin
  // teléfono ni email no sirve para nada.
  const email = typeof d.email === "string" ? d.email.trim() : "";
  const telefono = typeof d.telefono === "string" ? d.telefono.trim() : "";
  if (email !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "El email no es válido.";
  if (email === "" && telefono === "")
    return "Dejá un email o un teléfono para que el coach pueda responderte.";
  if (typeof d.nombre !== "string" || d.nombre.trim().length < 2) return "Falta el nombre.";
  if (typeof d.peso !== "number" || d.peso < 35 || d.peso > 220) return "El peso no es válido.";
  if (typeof d.altura !== "number" || d.altura < 130 || d.altura > 220)
    return "La altura no es válida.";
  if (typeof d.edad !== "number" || d.edad < 12 || d.edad > 90) return "La edad no es válida.";
  if (!Array.isArray(d.sesiones) || d.sesiones.length === 0)
    return "Hay que cargar al menos una sesión de entrenamiento.";
  return null;
}
