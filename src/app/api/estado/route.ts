export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Le dice al navegador qué funciones están habilitadas en este servidor.
 *
 * Existe para que el botón de envío por email aparezca solo cuando el envío
 * realmente funciona. Mostrar un botón que falla es peor que no mostrarlo, y
 * atar la interfaz a la configuración evita tener que tocar código el día que
 * se cargan las credenciales.
 */
export async function GET() {
  return Response.json({
    emailHabilitado: Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM),
  });
}
