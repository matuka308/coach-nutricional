import { COACH } from "@/lib/coach";
import { generarPlan } from "@/lib/engine";
import { planAHtml, planATexto } from "@/lib/render/planHtml";
import type { Intake } from "@/lib/types";

export const runtime = "nodejs";

/**
 * Genera el plan en el servidor a partir del intake y lo envía por email.
 *
 * El plan se recalcula acá en vez de aceptar el JSON que manda el navegador:
 * lo que llega del cliente es sólo el cuestionario, nunca el resultado.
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
    html = planAHtml(plan);
    texto = planATexto(plan);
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
        to: [intake.email],
        bcc: [COACH.email],
        reply_to: COACH.email,
        subject: `Tu plan nutricional — ${intake.nombre}`,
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
      mensaje: `Listo. Te enviamos el plan a ${intake.email}. Si no lo ves en unos minutos, revisá la carpeta de spam.`,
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
  if (typeof d.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
    return "El email no es válido.";
  if (typeof d.nombre !== "string" || d.nombre.trim().length < 2) return "Falta el nombre.";
  if (typeof d.peso !== "number" || d.peso < 35 || d.peso > 220) return "El peso no es válido.";
  if (typeof d.altura !== "number" || d.altura < 130 || d.altura > 220)
    return "La altura no es válida.";
  if (typeof d.edad !== "number" || d.edad < 12 || d.edad > 90) return "La edad no es válida.";
  if (!Array.isArray(d.sesiones) || d.sesiones.length === 0)
    return "Hay que cargar al menos una sesión de entrenamiento.";
  return null;
}
