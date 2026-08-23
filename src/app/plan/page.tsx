"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Aviso } from "@/components/ui";
import { COACH, whatsappUrl } from "@/lib/coach";
import type { DiaPlan, Plan } from "@/lib/types";

/** sessionStorage no cambia mientras la página está abierta: no hace falta suscribirse. */
const sinSuscripcion = () => () => {};

export default function PaginaPlan() {
  const [diaActivo, setDiaActivo] = useState(0);
  const [envio, setEnvio] = useState<"idle" | "enviando" | "ok" | "error">("idle");
  const [mensajeEnvio, setMensajeEnvio] = useState("");

  // El plan vive en sessionStorage, que sólo existe en el navegador. Se lee como
  // store externo para que el render del servidor devuelva el estado de carga y
  // la hidratación traiga el valor real, sin efectos ni renders en cascada.
  const hidratado = useSyncExternalStore(
    sinSuscripcion,
    () => true,
    () => false
  );
  const crudo = useSyncExternalStore(
    sinSuscripcion,
    () => sessionStorage.getItem("plan"),
    () => null
  );

  const plan = useMemo<Plan | null>(() => {
    if (!crudo) return null;
    try {
      return JSON.parse(crudo) as Plan;
    } catch {
      return null;
    }
  }, [crudo]);

  const cargando = !hidratado;

  // El botón de envío por email sólo aparece si el servidor tiene credenciales
  // cargadas. Un botón que falla es peor que un botón que no está, y así el día
  // que se configure Resend aparece solo, sin tocar código.
  const [emailHabilitado, setEmailHabilitado] = useState(false);
  useEffect(() => {
    let vigente = true;
    fetch("/api/estado")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (vigente && d?.emailHabilitado) setEmailHabilitado(true);
      })
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, []);

  const enviar = async () => {
    if (!plan) return;
    setEnvio("enviando");
    try {
      const r = await fetch("/api/enviar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ intake: plan.intake }),
      });
      const data = await r.json();
      if (!r.ok) throw new Error(data.error ?? "Error desconocido");
      setEnvio("ok");
      setMensajeEnvio(data.mensaje ?? "Plan enviado.");
    } catch (e) {
      setEnvio("error");
      setMensajeEnvio(
        e instanceof Error ? e.message : "No se pudo enviar el plan por email."
      );
    }
  };

  if (cargando) {
    return (
      <Centro>
        <p className="text-muted">Cargando tu plan…</p>
      </Centro>
    );
  }

  if (!plan) {
    return (
      <Centro>
        <h1 className="display mb-4 text-3xl">No hay ningún plan cargado</h1>
        <p className="mb-8 max-w-md text-muted">
          El plan vive en esta sesión del navegador. Si cerraste la pestaña o
          entraste directo a esta dirección, hay que volver a completar la
          evaluación.
        </p>
        <Link
          href="/evaluacion"
          className="bg-accent px-8 py-3.5 text-sm font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft"
        >
          Ir a la evaluación
        </Link>
      </Centro>
    );
  }

  const { intake: i, antropometria: a, energetica: e } = plan;

  /*
   * Plan bloqueado: embarazo, lactancia o menor de 18. El motor no devuelve días
   * ni suplementos, así que acá no hay nada que filtrar — sólo hay que mostrar el
   * motivo en vez de una pantalla de plan vacía. La decisión de bloquear vive en
   * el motor (ver PoliticaEntrega en lib/types.ts), no acá.
   */
  if (plan.restriccion === "bloqueante") {
    return (
      <Centro>
        <h1 className="display mb-4 text-3xl sm:text-4xl">{plan.estrategia.titulo}</h1>
        <p className="mb-8 max-w-lg leading-relaxed text-muted">{plan.estrategia.resumen}</p>
        <div className="mb-10 w-full max-w-2xl space-y-3 text-left">
          {plan.alertas.map((al, k) => (
            <Aviso key={k} nivel={al.nivel} titulo={al.titulo}>
              {al.detalle}
            </Aviso>
          ))}
        </div>
        <a
          href={whatsappUrl(
            `Hola ${COACH.nombre.split(" ")[0]}! Soy ${i.nombre}. Hice la evaluación en tu web y me avisó que mi caso necesita seguimiento profesional. Quería consultarte.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="bg-accent px-8 py-4 text-center text-sm font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft"
        >
          Consultarle a {COACH.nombre.split(" ")[0]}
        </a>
      </Centro>
    );
  }

  const dia = plan.dias[diaActivo];

  return (
    <div className="min-h-screen">
      <header className="no-print sticky top-0 z-40 border-b border-line bg-fondo/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
            <span className="grid h-8 w-8 place-items-center bg-accent text-fondo display text-sm">
              MG
            </span>
            <span className="hidden text-xs tracking-widest text-muted uppercase sm:block">
              Tu plan
            </span>
          </Link>
          <div className="flex gap-2">
            {emailHabilitado && (
              <button
                onClick={enviar}
                disabled={envio === "enviando" || envio === "ok"}
                className="border border-line px-4 py-2 text-[0.7rem] font-bold tracking-widest text-muted uppercase transition hover:border-ink hover:text-ink disabled:opacity-50"
              >
                {envio === "enviando"
                  ? "Enviando…"
                  : envio === "ok"
                    ? "Enviado ✓"
                    : `Enviárselo a ${COACH.nombre.split(" ")[0]}`}
              </button>
            )}
            <button
              onClick={() => window.print()}
              className="bg-accent px-4 py-2 text-[0.7rem] font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft"
            >
              Descargar PDF
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 py-10 sm:py-14">
        {envio !== "idle" && envio !== "enviando" && (
          <div className="no-print mb-8">
            <Aviso nivel={envio === "ok" ? "info" : "critica"}>{mensajeEnvio}</Aviso>
          </div>
        )}

        {/* ------------------------------------------------------ ENCABEZADO */}
        <div className="mb-12">
          <p className="mb-4 text-[0.7rem] tracking-[0.25em] text-accent uppercase">
            Plan nutricional · {new Date(plan.generadoEl).toLocaleDateString("es-AR")}
          </p>
          <h1 className="display mb-4 text-4xl sm:text-6xl">{i.nombre}</h1>
          <p className="display text-xl text-accent sm:text-2xl">
            {plan.estrategia.titulo}
          </p>
          <p className="mt-6 max-w-3xl leading-relaxed text-muted">
            {plan.estrategia.resumen}
          </p>

          <p className="no-print mt-6 border border-line bg-surface p-4 text-xs leading-relaxed text-muted">
            <span className="text-ink">Guardá tu plan antes de cerrar esta página.</span>{" "}
            Con <span className="text-accent">Descargar PDF</span> se abre el
            diálogo de impresión: elegí «Guardar como PDF» como destino y quedan
            los siete días completos en un archivo. El plan vive sólo en esta
            pestaña, así que si la cerrás sin guardarlo hay que volver a completar
            la evaluación.
          </p>
        </div>

        {/* --------------------------------------------------------- ALERTAS */}
        {plan.alertas.length > 0 && (
          <section className="mb-14 space-y-3">
            {plan.alertas.map((al, k) => (
              <Aviso key={k} nivel={al.nivel} titulo={al.titulo}>
                {al.detalle}
              </Aviso>
            ))}
          </section>
        )}

        {/* --------------------------------------------------------- NÚMEROS */}
        <Seccion titulo="Tus números">
          <div className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
            <Dato v={`${e.tmb}`} u="kcal" l="Metabolismo basal" />
            <Dato v={`${e.gastoNeat}`} u="kcal" l="Gasto sin entrenar" />
            <Dato v={`${e.gastoEntrenamientoPromedioDia}`} u="kcal" l="Entreno (prom./día)" />
            <Dato v={`${e.objetivoPromedio}`} u="kcal" l="Objetivo promedio" destacado />
            <Dato v={`${a.imc}`} l="IMC" />
            <Dato
              v={`${a.grasaCorporal}`}
              u="%"
              l={a.grasaEstimada ? "Grasa (estimada)" : "Grasa corporal"}
            />
            <Dato v={`${a.masaLibreGrasa}`} u="kg" l="Masa libre de grasa" />
            <Dato
              v={`${e.disponibilidadEnergetica}`}
              l="Disponibilidad energética"
              u="kcal/kg"
            />
          </div>
          <p className="mt-4 text-xs leading-relaxed text-muted">
            Metabolismo basal calculado con {e.formulaTmb}. El gasto sin entrenar
            usa un factor de {e.factorNeat} sobre el basal, según tu tipo de
            trabajo y tus {i.pasosDiarios.toLocaleString("es-AR")} pasos diarios.
            La disponibilidad energética es lo que te queda por kilo de masa libre
            de grasa después de descontar el entrenamiento: por debajo de 30 hay
            riesgo, el óptimo está en 45.
          </p>
        </Seccion>

        {/* ------------------------------------------------------ PRINCIPIOS */}
        <Seccion titulo="Los principios de tu plan">
          <ul className="space-y-3">
            {plan.estrategia.principios.map((p, k) => (
              <li key={k} className="flex gap-3 border-t border-line pt-3">
                <span aria-hidden className="text-accent">
                  →
                </span>
                <span className="text-sm leading-relaxed text-muted">{p}</span>
              </li>
            ))}
          </ul>
        </Seccion>

        {/* ------------------------------------------------------------ DÍAS */}
        <Seccion titulo="Tu semana, día por día">
          <div className="no-print mb-6 flex flex-wrap gap-1.5">
            {plan.dias.map((x, k) => (
              <button
                key={x.dia}
                onClick={() => setDiaActivo(k)}
                className={`border px-3 py-2 text-xs tracking-widest uppercase transition ${
                  k === diaActivo
                    ? "border-accent bg-accent text-fondo"
                    : "border-line bg-surface text-muted hover:border-muted"
                }`}
              >
                {x.nombreDia.slice(0, 3)}
              </button>
            ))}
          </div>

          <div className="no-print">
            <VistaDia dia={dia} peso={i.peso} />
          </div>

          {/* En impresión se muestran los siete días completos. */}
          <div className="hidden print:block">
            {plan.dias.map((x) => (
              <div key={x.dia} className="mb-10">
                <VistaDia dia={x} peso={i.peso} />
              </div>
            ))}
          </div>
        </Seccion>

        {/* ------------------------------------------------------ SUPLEMENTOS */}
        <Seccion titulo="Suplementación">
          <p className="mb-6 text-sm leading-relaxed text-muted">
            Ordenados por nivel de evidencia. <strong className="text-ink">A</strong> =
            respaldo sólido y consistente en atletas.{" "}
            <strong className="text-ink">B</strong> = evidencia razonable pero
            dependiente del contexto. <strong className="text-ink">C</strong> =
            plausible y seguro, con evidencia limitada. Ninguno entra antes de que
            estén resueltos el total calórico, la proteína y el sueño.
          </p>
          <div className="space-y-px bg-line">
            {plan.suplementos.map((s, k) => (
              <div key={k} className="bg-fondo py-5">
                <div className="mb-2 flex flex-wrap items-baseline gap-3">
                  <span
                    className={`numeric border px-2 py-0.5 text-xs ${
                      s.evidencia === "A"
                        ? "border-accent text-accent"
                        : "border-line text-muted"
                    }`}
                  >
                    {s.evidencia}
                  </span>
                  <h3 className="text-base font-bold">{s.nombre}</h3>
                </div>
                <div className="mb-3 grid grid-cols-1 gap-1 text-sm sm:grid-cols-2">
                  <p className="text-ink">
                    <span className="text-muted">Dosis: </span>
                    {s.dosis}
                  </p>
                  <p className="text-ink">
                    <span className="text-muted">Cuándo: </span>
                    {s.momento}
                  </p>
                </div>
                <p className="text-sm leading-relaxed text-muted">{s.porque}</p>
                {s.alternativaNatural && (
                  <p className="mt-2 border-l-2 border-accent/40 pl-3 text-sm leading-relaxed text-muted">
                    <span className="text-accent">Vía alimentaria: </span>
                    {s.alternativaNatural}
                  </p>
                )}
              </div>
            ))}
          </div>
        </Seccion>

        {/* ----------------------------------------------------- HIDRATACIÓN */}
        <Seccion titulo="Hidratación">
          <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
            {plan.hidratacion.map((h, k) => (
              <div key={k} className="bg-fondo p-5">
                <h3 className="mb-2 text-xs font-bold tracking-widest text-accent uppercase">
                  {h.titulo}
                </h3>
                <p className="text-sm leading-relaxed text-muted">{h.detalle}</p>
              </div>
            ))}
          </div>
        </Seccion>

        {/* ---------------------------------------------------- RECUPERACIÓN */}
        <Seccion titulo="Recuperación">
          <div className="space-y-px bg-line">
            {plan.recuperacion.map((r, k) => (
              <div key={k} className="bg-fondo py-5">
                <h3 className="mb-2 font-bold">{r.titulo}</h3>
                <p className="mb-2 text-sm leading-relaxed text-ink">{r.detalle}</p>
                <p className="text-sm leading-relaxed text-muted">
                  <span className="text-accent">Por qué: </span>
                  {r.porque}
                </p>
              </div>
            ))}
          </div>
        </Seccion>

        {/* ----------------------------------------------------- COMPETENCIA */}
        {plan.competencia && (
          <Seccion
            titulo={`Protocolo de competencia${i.nombreEvento ? ` · ${i.nombreEvento}` : ""}`}
          >
            <div className="space-y-px bg-line">
              {plan.competencia.map((c, k) => (
                <div key={k} className="bg-fondo py-5">
                  <h3 className="mb-2 text-xs font-bold tracking-widest text-accent uppercase">
                    {c.titulo}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">{c.detalle}</p>
                </div>
              ))}
            </div>
          </Seccion>
        )}

        {/* ------------------------------------------------------- MONITOREO */}
        <Seccion titulo="Qué monitorear">
          <ul className="space-y-3">
            {plan.monitoreo.map((m, k) => (
              <li key={k} className="flex gap-3 border-t border-line pt-3">
                <span aria-hidden className="numeric text-xs text-accent">
                  {String(k + 1).padStart(2, "0")}
                </span>
                <span className="text-sm leading-relaxed text-muted">{m}</span>
              </li>
            ))}
          </ul>
        </Seccion>

        {/* ------------------------------------------------------ REFERENCIAS */}
        <Seccion titulo="En qué se apoya este plan">
          <ul className="space-y-2.5">
            {plan.referencias.map((r, k) => (
              <li key={k} className="border-t border-line pt-2.5 text-xs leading-relaxed text-muted">
                {r}
              </li>
            ))}
          </ul>
        </Seccion>

        {/*
         * Cierre del plan. Sin esto el recorrido termina en un PDF descargado y
         * el atleta desaparece sin dejar rastro: el envío por email es opcional
         * y puede estar apagado en el servidor. El mensaje va con el nombre ya
         * escrito para que del otro lado se sepa quién escribe.
         */}
        <section className="no-print mt-16 border border-accent/40 bg-accent/5 p-7 sm:p-9">
          <h2 className="display mb-3 text-2xl sm:text-3xl">
            ¿Lo ajustamos a tu semana real?
          </h2>
          <p className="mb-7 max-w-2xl text-sm leading-relaxed text-muted">
            Este plan sale de lo que cargaste hoy. Si cambian tus horarios, entrás
            en otra fase de entrenamiento o algo no te cierra, escribime y lo
            revisamos juntos.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            {/*
             * Con el envío configurado, la acción principal es mandarle el plan
             * y los datos de contacto de una: un click contra abrir WhatsApp y
             * escribir. WhatsApp queda como la vía inmediata para quien prefiere
             * hablar ahora.
             */}
            {emailHabilitado && (
              <button
                onClick={enviar}
                disabled={envio === "enviando" || envio === "ok"}
                className="bg-accent px-8 py-4 text-center text-sm font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft disabled:opacity-60"
              >
                {envio === "enviando"
                  ? "Enviando…"
                  : envio === "ok"
                    ? "Enviado ✓"
                    : `Enviarle mi plan a ${COACH.nombre.split(" ")[0]}`}
              </button>
            )}
            <a
              href={whatsappUrl(
                `Hola ${COACH.nombre.split(" ")[0]}! Soy ${i.nombre}. Hice la evaluación en tu web y ya tengo mi plan. Quería consultarte sobre`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-8 py-4 text-center text-sm font-bold tracking-widest uppercase transition ${
                emailHabilitado
                  ? "border border-line text-ink hover:border-ink"
                  : "bg-accent text-fondo hover:bg-accent-soft"
              }`}
            >
              Escribirle por WhatsApp
            </a>
            {!emailHabilitado && (
              <a
                href={`mailto:${COACH.email}?subject=${encodeURIComponent(`Consulta sobre mi plan — ${i.nombre}`)}`}
                className="border border-line px-8 py-4 text-center text-sm font-bold tracking-widest text-ink uppercase transition hover:border-ink"
              >
                Por email
              </a>
            )}
          </div>
        </section>

        <footer className="mt-16 border-t border-line pt-8">
          <div className="mb-6">
            <div className="display text-lg">{COACH.nombre}</div>
            <div className="text-sm text-muted">{COACH.credenciales.join(" · ")}</div>
            <div className="mt-2 text-sm text-muted">
              <a href={`mailto:${COACH.email}`} className="hover:text-ink">
                {COACH.email}
              </a>{" "}
              ·{" "}
              <a
                href={whatsappUrl(`Hola ${COACH.nombre.split(" ")[0]}! Soy ${i.nombre}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-ink"
              >
                {COACH.telefono}
              </a>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-muted">
            Este plan tiene fines informativos y educativos sobre nutrición
            deportiva. No constituye diagnóstico ni tratamiento médico y no
            reemplaza la consulta con un profesional de la salud matriculado.
          </p>
        </footer>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function Centro({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen place-items-center px-5">
      <div className="text-center">{children}</div>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="mb-16">
      <h2 className="display mb-6 border-b border-line pb-3 text-2xl sm:text-3xl">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Dato({
  v,
  u,
  l,
  destacado,
}: {
  v: string;
  u?: string;
  l: string;
  destacado?: boolean;
}) {
  return (
    <div className={`p-4 ${destacado ? "bg-accent/10" : "bg-fondo"}`}>
      <div className="numeric mb-1 text-2xl text-ink">
        {v}
        {u && <span className="ml-1 text-xs text-muted">{u}</span>}
      </div>
      <div className="text-[0.7rem] tracking-wide text-muted uppercase">{l}</div>
    </div>
  );
}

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

function VistaDia({ dia, peso }: { dia: DiaPlan; peso: number }) {
  return (
    <div>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3 border border-line bg-surface p-5">
        <div>
          <h3 className="display text-2xl">{dia.nombreDia}</h3>
          <p className="mt-1 text-xs tracking-widest text-accent uppercase">
            Carga {dia.carga.replace("-", " ")}
          </p>
        </div>
        <div className="numeric text-right">
          <div className="text-3xl text-ink">{dia.objetivoDia.kcal}</div>
          <div className="text-xs text-muted">kcal</div>
        </div>
      </div>

      {/* Macros del día */}
      <div className="mb-5 grid grid-cols-3 gap-px bg-line">
        {(
          [
            ["Proteína", dia.objetivoDia.proteina, dia.realDia.proteina, dia.gPorKg.proteina],
            ["Hidratos", dia.objetivoDia.carbos, dia.realDia.carbos, dia.gPorKg.carbos],
            ["Grasas", dia.objetivoDia.grasas, dia.realDia.grasas, dia.gPorKg.grasas],
          ] as const
        ).map(([l, obj, real, gk]) => {
          const desvia = obj > 0 && Math.abs(real - obj) / obj > 0.08;
          return (
            <div key={l} className="bg-fondo p-4">
              <div className="numeric text-xl text-ink">{obj} g</div>
              <div className="numeric text-xs text-accent">{gk} g/kg</div>
              <div className="mt-1 text-[0.7rem] tracking-wide text-muted uppercase">{l}</div>
              {desvia && (
                <div className="numeric mt-1.5 text-[0.7rem] text-muted">
                  el plan suma {real} g
                </div>
              )}
            </div>
          );
        })}
      </div>

      {avisoDesvio(dia)}

      {dia.sesiones.length > 0 && (
        <div className="mb-5 flex flex-wrap gap-2">
          {dia.sesiones.map((s, k) => (
            <span
              key={k}
              className="border border-line bg-surface px-3 py-1.5 text-xs text-muted"
            >
              <span className="text-ink">{ETIQUETA_TIPO[s.tipo] ?? s.tipo}</span> · {s.hora} ·{" "}
              {s.duracion} min · RPE {s.rpe}
            </span>
          ))}
        </div>
      )}

      <p className="mb-8 border-l-2 border-accent/40 pl-4 text-sm leading-relaxed text-muted">
        {dia.porque}
      </p>

      {/* Peri-entreno */}
      {dia.peri && (
        <div className="mb-8">
          <h4 className="display mb-4 text-lg">Alrededor de la sesión</h4>
          <div className="space-y-px bg-line">
            <BloquePeri
              etiqueta="Antes"
              momento={dia.peri.antes.momento}
              detalle={dia.peri.antes.detalle}
              porque={dia.peri.antes.porque}
            />
            <BloquePeri
              etiqueta="Durante"
              momento={`${dia.peri.sesionRef.duracion} min de sesión`}
              detalle={dia.peri.durante.detalle}
              porque={dia.peri.durante.porque}
            />
            <BloquePeri
              etiqueta="Después"
              momento={dia.peri.despues.momento}
              detalle={dia.peri.despues.detalle}
              porque={dia.peri.despues.porque}
            />
            <BloquePeri
              etiqueta="Hidratación"
              momento={`${dia.peri.hidratacion.mlPorHora} ml/h`}
              detalle={dia.peri.hidratacion.detalle}
              porque={dia.peri.hidratacion.porque}
            />
          </div>
        </div>
      )}

      {/* Comidas */}
      <h4 className="display mb-4 text-lg">Las comidas del día</h4>
      <div className="space-y-5">
        {dia.comidas.map((c, k) => (
          <div key={k} className="border border-line">
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-line bg-surface px-5 py-3.5">
              <div>
                <h5 className="font-bold">
                  {c.nombre}
                  <span className="numeric ml-3 text-sm text-accent">{c.hora}</span>
                </h5>
                <p className="mt-0.5 text-xs text-muted">{c.proposito}</p>
              </div>
              <div className="numeric text-xs text-muted">
                <span className="text-ink">{c.macros.kcal}</span> kcal · P{" "}
                {c.macros.proteina} · C {c.macros.carbos} · G {c.macros.grasas}
              </div>
            </div>

            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-[0.7rem] tracking-widest text-muted uppercase">
                  <th className="px-5 py-2 font-normal">Alimento</th>
                  <th className="px-3 py-2 text-right font-normal">Gramos</th>
                  <th className="hidden px-3 py-2 text-right font-normal sm:table-cell">
                    Medida
                  </th>
                  <th className="px-5 py-2 text-right font-normal">kcal</th>
                </tr>
              </thead>
              <tbody>
                {c.alimentos.map((al, j) => (
                  <tr key={j} className="border-b border-line/50 last:border-0">
                    <td className="px-5 py-2.5 text-ink">{al.nombre}</td>
                    <td className="numeric px-3 py-2.5 text-right font-bold text-accent">
                      {al.gramos} g
                    </td>
                    <td className="hidden px-3 py-2.5 text-right text-muted sm:table-cell">
                      {al.medidaCasera}
                    </td>
                    <td className="numeric px-5 py-2.5 text-right text-muted">{al.kcal}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <p className="border-t border-line px-5 py-3.5 text-xs leading-relaxed text-muted">
              {c.porque}
            </p>
          </div>
        ))}
      </div>

      <p className="mt-5 text-xs leading-relaxed text-muted">
        Carnes, pescados y huevos se pesan en crudo. Cereales, legumbres y pastas
        se pesan en seco. Verduras y frutas, limpias y sin cáscara ni carozo.
        Sobre {peso} kg de peso corporal.
      </p>
    </div>
  );
}

/**
 * Cuando los alimentos disponibles no permiten cerrar exactamente el objetivo,
 * se dice por qué en lugar de dejar dos números que no cuadran.
 */
function avisoDesvio(dia: DiaPlan) {
  const casos = (
    [
      ["hidratos", dia.objetivoDia.carbos, dia.realDia.carbos],
      ["grasas", dia.objetivoDia.grasas, dia.realDia.grasas],
      ["proteína", dia.objetivoDia.proteina, dia.realDia.proteina],
    ] as const
  ).filter(([, obj, real]) => obj > 0 && Math.abs(real - obj) / obj > 0.08);

  if (casos.length === 0) return null;
  const sobra = casos.some(([, obj, real]) => real > obj);

  return (
    <p className="mb-5 border border-line bg-surface p-4 text-xs leading-relaxed text-muted">
      Este día suma{" "}
      {casos.map(([m, obj, real], k) => (
        <span key={m}>
          {k > 0 && ", "}
          <span className="text-ink">
            {real} g de {m}
          </span>{" "}
          contra un objetivo de {obj} g
        </span>
      ))}
      .{" "}
      {sobra
        ? "Con los alimentos disponibles en tu patrón alimentario no se puede bajar más: las legumbres, la soja y los cereales arrastran hidratos aunque los elijas por su proteína."
        : "Es lo más cerca que se llega sin inflar las porciones a cantidades que nadie sirve en un plato."}{" "}
      La diferencia es de decenas de calorías sobre el total del día y no compromete el objetivo.
    </p>
  );
}

function BloquePeri({
  etiqueta,
  momento,
  detalle,
  porque,
}: {
  etiqueta: string;
  momento: string;
  detalle: string;
  porque: string;
}) {
  return (
    <div className="bg-fondo py-4">
      <div className="mb-1.5 flex flex-wrap items-baseline gap-3">
        <span className="text-xs font-bold tracking-widest text-accent uppercase">
          {etiqueta}
        </span>
        <span className="numeric text-xs text-muted">{momento}</span>
      </div>
      <p className="mb-2 text-sm leading-relaxed text-ink">{detalle}</p>
      <p className="text-sm leading-relaxed text-muted">{porque}</p>
    </div>
  );
}
