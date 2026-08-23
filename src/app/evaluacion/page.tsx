"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Area, Aviso, Campo, Escala, Numero, Opciones, Selector, Texto } from "@/components/ui";
import { COACH } from "@/lib/coach";
import { generarPlan } from "@/lib/engine";
import { buscarPais, normalizarTelefono, PAIS_POR_DEFECTO, PAISES } from "@/lib/paises";
import type {
  Intake,
  PatronDieta,
  Restriccion,
  Sesion,
  TipoSesion,
} from "@/lib/types";

const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const TIPOS_SESION: { v: TipoSesion; t: string }[] = [
  { v: "metcon", t: "Metcon / WOD" },
  { v: "fuerza", t: "Fuerza" },
  { v: "weightlifting", t: "Weightlifting" },
  { v: "gimnasia", t: "Gimnasia / skill" },
  { v: "aerobico-z2", t: "Aeróbico Z2" },
  { v: "intervalos", t: "Intervalos" },
  { v: "hyrox-sim", t: "Simulacro Hyrox" },
  { v: "carrera", t: "Carrera" },
  { v: "competencia", t: "Competencia" },
  { v: "movilidad", t: "Movilidad" },
];

const RESTRICCIONES: { v: Restriccion; t: string; d?: string }[] = [
  { v: "gluten", t: "Sin gluten", d: "Celiaquía o sensibilidad" },
  { v: "lactosa", t: "Sin lactosa" },
  { v: "frutos-secos", t: "Sin frutos secos" },
  { v: "huevo", t: "Sin huevo" },
  { v: "soja", t: "Sin soja" },
  { v: "mariscos", t: "Sin mariscos" },
  { v: "cerdo", t: "Sin cerdo" },
  { v: "alto-fodmap", t: "Bajo FODMAP", d: "Colon irritable" },
];

const DEFECTO: Intake = {
  nombre: "",
  email: "",
  telefono: "",
  pais: PAIS_POR_DEFECTO,
  edad: 30,
  sexo: "masculino",
  peso: 75,
  altura: 175,
  grasaCorporal: undefined,
  metodoGrasa: "",
  pesoObjetivo: undefined,
  horaDespertar: "07:00",
  horaDormir: "23:00",
  horasSueno: 7.5,
  calidadSueno: 3,
  tipoTrabajo: "sedentario",
  horasTrabajo: 8,
  pasosDiarios: 7000,
  nivelEstres: 3,
  deporte: "crossfit",
  nivel: "intermedio",
  anosExperiencia: 2,
  sesiones: [],
  proximoEvento: "",
  nombreEvento: "",
  objetivo: "recomposicion",
  urgencia: "moderado",
  patronDieta: "omnivoro",
  restricciones: [],
  alimentosExcluidos: [],
  comidasPorDia: 4,
  tiempoCocinar: "medio",
  presupuesto: "medio",
  problemasGI: false,
  detalleGI: "",
  experienciaGeles: false,
  suplementosActuales: [],
  aperturaSuplementos: true,
  usaProteinaPolvo: false,
  condicionesMedicas: [],
  medicacion: "",
  embarazoLactancia: false,
  notas: "",
};

const PASOS = [
  "Vos",
  "Tu cuerpo",
  "Tu día",
  "Tu deporte",
  "Tu semana",
  "Tu comida",
  "Salud",
];

export default function Evaluacion() {
  const router = useRouter();
  const [paso, setPaso] = useState(0);
  const [d, setD] = useState<Intake>(DEFECTO);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [fallo, setFallo] = useState<string | null>(null);

  const set = <K extends keyof Intake>(k: K, v: Intake[K]) => {
    setD((prev) => ({ ...prev, [k]: v }));
    setErrores((e) => {
      if (!e[k as string]) return e;
      const n = { ...e };
      delete n[k as string];
      return n;
    });
  };

  // Se comprueba por rango en positivo (`a <= x && x <= b`) y no por lo
  // contrario: cualquier comparación contra NaN devuelve false, así que la forma
  // negada dejaría pasar los campos vacíos sin avisar.
  const enRango = (x: number | undefined, min: number, max: number) =>
    typeof x === "number" && Number.isFinite(x) && x >= min && x <= max;

  const validar = (p: number): Record<string, string> => {
    const e: Record<string, string> = {};
    if (p === 0) {
      if (d.nombre.trim().length < 2) e.nombre = "Escribí tu nombre.";
      // El email es opcional mientras el plan se entregue en PDF, pero si lo
      // cargan tiene que estar bien escrito.
      if (d.email.trim() !== "" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
        e.email = "Ese email no parece válido. Podés dejarlo vacío si preferís.";
      if (!enRango(d.edad, 12, 90)) e.edad = "Ingresá una edad entre 12 y 90.";
    }
    if (p === 1) {
      if (!enRango(d.peso, 35, 220)) e.peso = "Ingresá un peso entre 35 y 220 kg.";
      if (!enRango(d.altura, 130, 220))
        e.altura = "Ingresá una altura entre 130 y 220 cm.";
      if (d.grasaCorporal !== undefined && !enRango(d.grasaCorporal, 3, 60))
        e.grasaCorporal = "El porcentaje de grasa debe estar entre 3 y 60.";
      if (d.pesoObjetivo !== undefined && !enRango(d.pesoObjetivo, 35, 220))
        e.pesoObjetivo = "Ingresá un peso objetivo entre 35 y 220 kg.";
    }
    if (p === 2) {
      if (!enRango(d.horasSueno, 3, 12)) e.horasSueno = "Ingresá entre 3 y 12 horas.";
      if (!enRango(d.pasosDiarios, 0, 40000))
        e.pasosDiarios = "Ingresá un número de pasos realista.";
    }
    if (p === 3) {
      if (!enRango(d.anosExperiencia, 0, 60))
        e.anosExperiencia = "Ingresá los años que llevás entrenando.";
    }
    if (p === 4) {
      if (d.sesiones.length === 0)
        e.sesiones = "Agregá al menos una sesión de entrenamiento. Si no entrenás, este plan no es para vos.";
      // Se valida al avanzar en vez de recortar mientras se escribe: forzar el
      // valor tecla por tecla es justamente lo que hace incómodo tipear.
      if (d.sesiones.some((s) => !enRango(s.duracion, 10, 360)))
        e.sesiones = "Cada sesión debe durar entre 10 y 360 minutos.";
      else if (d.sesiones.some((s) => !enRango(s.rpe, 1, 10)))
        e.sesiones = "El RPE de cada sesión va del 1 al 10.";
    }
    if (p === 5) {
      if (d.comidasPorDia < 3 || d.comidasPorDia > 6) e.comidasPorDia = "Elegí entre 3 y 6 comidas.";
    }
    return e;
  };

  const avanzar = () => {
    const e = validar(paso);
    setErrores(e);
    if (Object.keys(e).length > 0) return;
    if (paso < PASOS.length - 1) {
      setPaso(paso + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      generar();
    }
  };

  const retroceder = () => {
    setPaso(Math.max(0, paso - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const generar = async () => {
    setEnviando(true);
    setFallo(null);
    try {
      const limpio: Intake = {
        ...d,
        nombre: d.nombre.trim(),
        email: d.email.trim().toLowerCase(),
        proximoEvento: d.proximoEvento || undefined,
      };
      // El plan se calcula en el navegador: es cálculo puro, sin datos externos.
      const plan = generarPlan(limpio);
      sessionStorage.setItem("plan", JSON.stringify(plan));
      router.push("/plan");
    } catch (err) {
      setFallo(
        err instanceof Error
          ? `No se pudo generar el plan: ${err.message}`
          : "No se pudo generar el plan. Revisá los datos e intentá de nuevo."
      );
      setEnviando(false);
    }
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-fondo/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-5 py-3.5">
          <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
            <span className="grid h-8 w-8 place-items-center bg-accent text-fondo display text-sm">
              MG
            </span>
            <span className="hidden text-xs tracking-widest text-muted uppercase sm:block">
              Evaluación
            </span>
          </Link>
          <div className="numeric text-xs text-muted">
            Paso {paso + 1} / {PASOS.length}
          </div>
        </div>
        <div className="h-0.5 w-full bg-line">
          <div
            className="h-full bg-accent transition-all duration-300"
            style={{ width: `${((paso + 1) / PASOS.length) * 100}%` }}
          />
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-5 py-10 sm:py-14">
        <nav aria-label="Progreso" className="mb-8 flex flex-wrap gap-x-3 gap-y-1.5">
          {PASOS.map((p, k) => (
            <span
              key={p}
              className={`text-[0.7rem] tracking-widest uppercase ${
                k === paso ? "text-accent" : k < paso ? "text-muted" : "text-muted/40"
              }`}
            >
              {p}
            </span>
          ))}
        </nav>

        <form
          onSubmit={(ev) => {
            ev.preventDefault();
            avanzar();
          }}
          noValidate
        >
          {paso === 0 && <PasoVos d={d} set={set} errores={errores} />}
          {paso === 1 && <PasoCuerpo d={d} set={set} errores={errores} />}
          {paso === 2 && <PasoDia d={d} set={set} errores={errores} />}
          {paso === 3 && <PasoDeporte d={d} set={set} errores={errores} />}
          {paso === 4 && <PasoSemana d={d} set={set} errores={errores} />}
          {paso === 5 && <PasoComida d={d} set={set} errores={errores} />}
          {paso === 6 && <PasoSalud d={d} set={set} errores={errores} />}

          {fallo && (
            <div className="mt-8">
              <Aviso nivel="critica" titulo="Algo salió mal">
                {fallo}
              </Aviso>
            </div>
          )}

          <div className="mt-10 flex flex-col gap-3 border-t border-line pt-7 sm:flex-row-reverse">
            <button
              type="submit"
              disabled={enviando}
              className="bg-accent px-8 py-3.5 text-sm font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              {enviando
                ? "Calculando…"
                : paso === PASOS.length - 1
                  ? "Generar mi plan"
                  : "Continuar"}
            </button>
            {paso > 0 && (
              <button
                type="button"
                onClick={retroceder}
                className="border border-line px-8 py-3.5 text-sm font-bold tracking-widest text-muted uppercase transition hover:border-ink hover:text-ink"
              >
                Volver
              </button>
            )}
          </div>
        </form>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

type Props = {
  d: Intake;
  set: <K extends keyof Intake>(k: K, v: Intake[K]) => void;
  errores: Record<string, string>;
};

function Titulo({ t, s }: { t: string; s: string }) {
  return (
    <div className="mb-8">
      <h1 className="display mb-3 text-3xl sm:text-4xl">{t}</h1>
      <p className="leading-relaxed text-muted">{s}</p>
    </div>
  );
}

const grid = "grid grid-cols-1 gap-5 sm:grid-cols-2";

function PasoVos({ d, set, errores }: Props) {
  const paisElegido = buscarPais(d.pais ?? PAIS_POR_DEFECTO);

  /**
   * El teléfono es opcional, así que un número a medio escribir no bloquea el
   * formulario: se muestra en vivo cómo queda en internacional y recién se
   * marca en rojo si lo escrito no puede convertirse.
   */
  const telefono = useMemo(() => {
    const escrito = (d.telefono ?? "").trim();
    if (escrito === "") return { error: undefined, nota: undefined };
    const r = normalizarTelefono(d.pais ?? PAIS_POR_DEFECTO, escrito);
    return r.ok
      ? { error: undefined, nota: `Se guarda como ${r.e164}` }
      : { error: r.motivo, nota: undefined };
  }, [d.telefono, d.pais]);

  return (
    <>
      <Titulo
        t="Empecemos por vos"
        s="Tus datos no salen de tu navegador: el plan se calcula acá mismo y se descarga en PDF al terminar. No se guarda en ningún servidor ni se comparte con nadie."
      />
      <div className={grid}>
        <Campo label="Nombre y apellido" error={errores.nombre}>
          <Texto
            value={d.nombre}
            onChange={(e) => set("nombre", e.target.value)}
            placeholder="Juan Pérez"
            error={errores.nombre}
            autoComplete="name"
          />
        </Campo>
        <Campo
          label="Email (opcional)"
          ayuda="Hoy el plan se descarga en PDF, así que no hace falta. Queda registrado en el encabezado del plan para que sepas de quién es."
        >
          <Texto
            type="email"
            value={d.email}
            onChange={(e) => set("email", e.target.value)}
            placeholder="tu@email.com"
            autoComplete="email"
          />
        </Campo>
        <Campo label="País" ancho="mitad">
          <Selector
            value={d.pais ?? PAIS_POR_DEFECTO}
            onChange={(e) => set("pais", e.target.value)}
          >
            {PAISES.map((p) => (
              <option key={p.iso} value={p.iso}>
                {p.nombre} (+{p.prefijo})
              </option>
            ))}
          </Selector>
        </Campo>
        <Campo
          label="Teléfono (opcional)"
          ancho="mitad"
          error={telefono.error}
          nota={telefono.nota}
        >
          <Texto
            value={d.telefono ?? ""}
            onChange={(e) => set("telefono", e.target.value)}
            placeholder={paisElegido?.ejemplo}
            autoComplete="tel"
            inputMode="tel"
            error={telefono.error}
          />
        </Campo>
        <Campo label="Edad" error={errores.edad} ancho="mitad">
          <Numero
            valor={d.edad}
            onChange={(v) => set("edad", v as number)}
            error={errores.edad}
          />
        </Campo>
        <Campo
          label="Sexo biológico"
          ayuda="Cambia el cálculo del metabolismo basal y el piso de grasas."
        >
          <Opciones
            valor={d.sexo}
            onChange={(v) => set("sexo", v)}
            opciones={[
              { v: "masculino", t: "Masculino" },
              { v: "femenino", t: "Femenino" },
            ]}
          />
        </Campo>
      </div>
    </>
  );
}

function PasoCuerpo({ d, set, errores }: Props) {
  return (
    <>
      <Titulo
        t="Tu cuerpo"
        s="Si tenés una medición real de composición corporal, cargala: cambia la fórmula que se usa para tu metabolismo basal y mejora bastante la precisión."
      />
      <div className={grid}>
        <Campo label="Peso (kg)" error={errores.peso} ancho="mitad">
          <Numero
            step="0.1"
            valor={d.peso}
            onChange={(v) => set("peso", v as number)}
            error={errores.peso}
          />
        </Campo>
        <Campo label="Altura (cm)" error={errores.altura} ancho="mitad">
          <Numero
            valor={d.altura}
            onChange={(v) => set("altura", v as number)}
            error={errores.altura}
          />
        </Campo>
        <Campo
          label="% de grasa corporal (opcional)"
          ayuda="Dejalo vacío si no tenés una medición. Estimarlo mal es peor que no cargarlo."
          error={errores.grasaCorporal}
          ancho="mitad"
        >
          <Numero
            step="0.1"
            valor={d.grasaCorporal}
            onChange={(v) => set("grasaCorporal", v)}
            placeholder="—"
            error={errores.grasaCorporal}
          />
        </Campo>
        <Campo label="¿Cómo lo mediste?" ancho="mitad">
          <Selector
            value={d.metodoGrasa ?? ""}
            onChange={(e) => set("metodoGrasa", e.target.value)}
          >
            <option value="">No lo medí</option>
            <option value="ISAK">Antropometría ISAK</option>
            <option value="DEXA">DEXA</option>
            <option value="Bioimpedancia">Bioimpedancia</option>
            <option value="Plicómetro">Plicómetro</option>
          </Selector>
        </Campo>
        <Campo
          label="Peso objetivo en kg (opcional)"
          error={errores.pesoObjetivo}
          ancho="mitad"
        >
          <Numero
            step="0.1"
            valor={d.pesoObjetivo}
            onChange={(v) => set("pesoObjetivo", v)}
            placeholder="—"
            error={errores.pesoObjetivo}
          />
        </Campo>
      </div>
      <div className="mt-7">
        <Aviso>
          Si nunca te hiciste una antropometría, vale la pena. Una ISAK de perfil
          completo te da masa muscular y masa ósea por segmento, no sólo un
          porcentaje de grasa, y permite saber si tu masa muscular está cerca de
          su techo estructural o todavía tenés margen.
        </Aviso>
      </div>
    </>
  );
}

function PasoDia({ d, set, errores }: Props) {
  return (
    <>
      <Titulo
        t="Tu día fuera del gimnasio"
        s="Acá se define la mayor parte de tu gasto energético. Un albañil y un programador con el mismo entrenamiento no comen igual."
      />
      <div className={grid}>
        <Campo label="Hora en que te despertás" ancho="mitad">
          <Texto
            type="time"
            value={d.horaDespertar}
            onChange={(e) => set("horaDespertar", e.target.value)}
          />
        </Campo>
        <Campo label="Hora en que te acostás" ancho="mitad">
          <Texto
            type="time"
            value={d.horaDormir}
            onChange={(e) => set("horaDormir", e.target.value)}
          />
        </Campo>
        <Campo label="Horas que dormís por noche" error={errores.horasSueno} ancho="mitad">
          <Numero
            step="0.5"
            valor={d.horasSueno}
            onChange={(v) => set("horasSueno", v as number)}
            error={errores.horasSueno}
          />
        </Campo>
        <Campo label="Pasos diarios aproximados" error={errores.pasosDiarios} ancho="mitad">
          <Numero
            step="500"
            valor={d.pasosDiarios}
            onChange={(v) => set("pasosDiarios", v as number)}
            error={errores.pasosDiarios}
          />
        </Campo>
        <Campo label="Cómo es tu trabajo">
          <Opciones
            valor={d.tipoTrabajo}
            onChange={(v) => set("tipoTrabajo", v)}
            opciones={[
              { v: "sedentario", t: "Sedentario", d: "Sentado la mayor parte del día" },
              { v: "de-pie", t: "De pie", d: "Parado o caminando" },
              { v: "fisico", t: "Físico", d: "Esfuerzo moderado constante" },
              { v: "muy-fisico", t: "Muy físico", d: "Carga pesada, construcción" },
            ]}
          />
        </Campo>
        <Campo label="Calidad de tu sueño">
          <Escala
            valor={d.calidadSueno}
            onChange={(v) => set("calidadSueno", v)}
            etiquetas={["Muy mala", "Excelente"]}
          />
        </Campo>
        <Campo label="Nivel de estrés general">
          <Escala
            valor={d.nivelEstres}
            onChange={(v) => set("nivelEstres", v)}
            etiquetas={["Muy bajo", "Muy alto"]}
          />
        </Campo>
      </div>
    </>
  );
}

function PasoDeporte({ d, set, errores }: Props) {
  return (
    <>
      <Titulo
        t="Tu deporte y tu objetivo"
        s="El objetivo define la dirección del ajuste calórico. La urgencia define qué tan agresivo es, y qué estás dispuesto a resignar en rendimiento."
      />
      <div className={grid}>
        <Campo label="Deporte principal">
          <Opciones
            valor={d.deporte}
            onChange={(v) => set("deporte", v)}
            opciones={[
              { v: "crossfit", t: "CrossFit" },
              { v: "hyrox", t: "Hyrox" },
              { v: "hibrido", t: "Híbrido" },
              { v: "fuerza", t: "Fuerza / powerlifting" },
              { v: "endurance", t: "Resistencia" },
              { v: "equipo", t: "Deporte de equipo" },
              { v: "otro", t: "Otro" },
            ]}
          />
        </Campo>
        <Campo label="Tu nivel">
          <Opciones
            valor={d.nivel}
            onChange={(v) => set("nivel", v)}
            opciones={[
              { v: "principiante", t: "Principiante", d: "Menos de 1 año" },
              { v: "intermedio", t: "Intermedio", d: "1 a 3 años" },
              { v: "avanzado", t: "Avanzado", d: "Más de 3 años, competís" },
              { v: "elite", t: "Élite", d: "Competencia de alto nivel" },
            ]}
          />
        </Campo>
        <Campo label="Años entrenando" error={errores.anosExperiencia} ancho="mitad">
          <Numero
            step="0.5"
            valor={d.anosExperiencia}
            onChange={(v) => set("anosExperiencia", v as number)}
            error={errores.anosExperiencia}
          />
        </Campo>
        <Campo label="Objetivo principal">
          <Opciones
            valor={d.objetivo}
            onChange={(v) => set("objetivo", v)}
            opciones={[
              { v: "perder-grasa", t: "Perder grasa", d: "Bajar peso graso" },
              { v: "ganar-musculo", t: "Ganar músculo", d: "Superávit controlado" },
              { v: "recomposicion", t: "Recomposición", d: "Las dos a la vez" },
              { v: "rendimiento", t: "Rendimiento", d: "Sin cambiar el peso" },
              { v: "mantenimiento", t: "Mantenimiento" },
            ]}
          />
        </Campo>
        <Campo
          label="Qué tan agresivo querés ir"
          ayuda="Cuanto más agresivo, más rápido el cambio en la balanza y mayor el costo en rendimiento y masa muscular."
        >
          <Opciones
            valor={d.urgencia}
            onChange={(v) => set("urgencia", v)}
            opciones={[
              { v: "conservador", t: "Conservador", d: "Prioriza rendimiento" },
              { v: "moderado", t: "Moderado", d: "Equilibrado" },
              { v: "agresivo", t: "Agresivo", d: "Prioriza velocidad" },
            ]}
          />
        </Campo>
        <Campo
          label="Próxima competencia (opcional)"
          ayuda="Si la cargás, el plan suma un protocolo de competencia. Se puede quitar."
          ancho="mitad"
        >
          <div className="flex gap-2">
            <Texto
              type="date"
              value={d.proximoEvento ?? ""}
              onChange={(e) => set("proximoEvento", e.target.value)}
            />
            {d.proximoEvento && (
              <button
                type="button"
                onClick={() => {
                  set("proximoEvento", "");
                  set("nombreEvento", "");
                }}
                className="shrink-0 border border-line px-4 text-xs tracking-widest text-muted uppercase transition hover:border-accent hover:text-accent"
              >
                Quitar
              </button>
            )}
          </div>
        </Campo>
        <Campo label="Nombre del evento (opcional)" ancho="mitad">
          <Texto
            value={d.nombreEvento ?? ""}
            onChange={(e) => set("nombreEvento", e.target.value)}
            placeholder="Hyrox Buenos Aires"
          />
        </Campo>
      </div>
    </>
  );
}

/* ------------------------------- MICROCICLO ------------------------------- */

function PasoSemana({ d, set, errores }: Props) {
  const [diaAbierto, setDiaAbierto] = useState<number | null>(0);

  const agregar = (dia: number) => {
    const nueva: Sesion = { dia, tipo: "metcon", hora: "18:00", duracion: 60, rpe: 8 };
    set("sesiones", [...d.sesiones, nueva]);
  };

  const actualizar = (idx: number, cambios: Partial<Sesion>) => {
    const copia = [...d.sesiones];
    copia[idx] = { ...copia[idx], ...cambios };
    set("sesiones", copia);
  };

  const borrar = (idx: number) => {
    set("sesiones", d.sesiones.filter((_, k) => k !== idx));
  };

  /**
   * Copia las sesiones de un día a otro, reemplazando lo que hubiera.
   *
   * Reemplaza en vez de sumar porque "copiar el lunes al miércoles" significa
   * que el miércoles queda igual al lunes. Agregar dejaría el miércoles con las
   * sesiones viejas más las nuevas, que no es lo que nadie espera.
   */
  const copiarDia = (origen: number, destino: number) => {
    const aCopiar = d.sesiones
      .filter((s) => s.dia === origen)
      .map((s) => ({ ...s, dia: destino }));
    set("sesiones", [...d.sesiones.filter((s) => s.dia !== destino), ...aCopiar]);
  };

  const copiarATodos = (origen: number) => {
    const molde = d.sesiones.filter((s) => s.dia === origen);
    const copias = DIAS.flatMap((_, dia) =>
      dia === origen ? [] : molde.map((s) => ({ ...s, dia }))
    );
    set("sesiones", [...d.sesiones.filter((s) => s.dia === origen), ...copias]);
  };

  const total = d.sesiones.length;
  const minutos = d.sesiones.reduce((a, s) => a + s.duracion, 0);

  return (
    <>
      <Titulo
        t="Tu semana de entrenamiento"
        s="Esta es la parte que hace la diferencia. Cargá cada sesión con su horario real: de acá salen las calorías de cada día y el momento exacto de cada comida."
      />

      {errores.sesiones && (
        <div className="mb-6">
          <Aviso nivel="critica">{errores.sesiones}</Aviso>
        </div>
      )}

      <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 border border-line bg-surface px-4 py-3 text-sm">
        <span className="text-muted">
          Sesiones: <span className="numeric text-ink">{total}</span>
        </span>
        <span className="text-muted">
          Volumen semanal:{" "}
          <span className="numeric text-ink">
            {Math.floor(minutos / 60)} h {minutos % 60} min
          </span>
        </span>
      </div>

      <div className="space-y-px bg-line">
        {DIAS.map((nombre, dia) => {
          const delDia = d.sesiones
            .map((s, idx) => ({ s, idx }))
            .filter(({ s }) => s.dia === dia);
          const abierto = diaAbierto === dia;

          return (
            <div key={nombre} className="bg-fondo">
              <button
                type="button"
                onClick={() => setDiaAbierto(abierto ? null : dia)}
                className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left transition hover:bg-surface"
                aria-expanded={abierto}
              >
                <span className="flex items-center gap-3">
                  <span className="text-sm font-bold tracking-wide uppercase">{nombre}</span>
                  {delDia.length > 0 ? (
                    <span className="numeric text-xs text-accent">
                      {delDia.length} {delDia.length === 1 ? "sesión" : "sesiones"}
                    </span>
                  ) : (
                    <span className="text-xs text-muted">Descanso</span>
                  )}
                </span>
                <span aria-hidden className={`text-accent transition ${abierto ? "rotate-45" : ""}`}>
                  +
                </span>
              </button>

              {abierto && (
                <div className="space-y-3 border-t border-line px-4 py-4">
                  {delDia.map(({ s, idx }) => (
                    <div
                      key={idx}
                      className="grid grid-cols-2 gap-3 border border-line bg-surface p-3 sm:grid-cols-5"
                    >
                      <label className="col-span-2 sm:col-span-1">
                        <span className="mb-1 block text-[0.65rem] tracking-widest text-muted uppercase">
                          Tipo
                        </span>
                        <Selector
                          value={s.tipo}
                          onChange={(e) => actualizar(idx, { tipo: e.target.value as TipoSesion })}
                        >
                          {TIPOS_SESION.map((t) => (
                            <option key={t.v} value={t.v}>
                              {t.t}
                            </option>
                          ))}
                        </Selector>
                      </label>
                      <label>
                        <span className="mb-1 block text-[0.65rem] tracking-widest text-muted uppercase">
                          Hora
                        </span>
                        <Texto
                          type="time"
                          value={s.hora}
                          onChange={(e) => actualizar(idx, { hora: e.target.value })}
                        />
                      </label>
                      <label>
                        <span className="mb-1 block text-[0.65rem] tracking-widest text-muted uppercase">
                          Minutos
                        </span>
                        <Numero
                          step="5"
                          valor={s.duracion}
                          onChange={(v) => actualizar(idx, { duracion: v as number })}
                        />
                      </label>
                      <label>
                        <span className="mb-1 block text-[0.65rem] tracking-widest text-muted uppercase">
                          RPE 1-10
                        </span>
                        <Numero
                          min={1}
                          max={10}
                          valor={s.rpe}
                          onChange={(v) => actualizar(idx, { rpe: v as number })}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => borrar(idx)}
                        className="self-end border border-line px-3 py-2.5 text-xs tracking-widest text-muted uppercase transition hover:border-accent hover:text-accent"
                      >
                        Quitar
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => agregar(dia)}
                    className="w-full border border-dashed border-line py-2.5 text-xs tracking-widest text-muted uppercase transition hover:border-accent hover:text-accent"
                  >
                    + Agregar sesión
                  </button>

                  {/*
                   * Copiar el día. Casi nadie entrena una semana con siete días
                   * distintos: lo normal es repetir dos o tres plantillas. Sin
                   * esto hay que cargar cada sesión de cero, y el formulario ya
                   * es largo.
                   */}
                  {delDia.length > 0 && (
                    <div className="border-t border-line pt-3">
                      <span className="mb-2 block text-[0.7rem] tracking-widest text-muted uppercase">
                        Copiar este día a
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {DIAS.map((otroNombre, otroDia) => {
                          if (otroDia === dia) return null;
                          const ocupado = d.sesiones.some((s) => s.dia === otroDia);
                          return (
                            <button
                              key={otroNombre}
                              type="button"
                              onClick={() => copiarDia(dia, otroDia)}
                              title={
                                ocupado
                                  ? `Reemplaza las sesiones de ${otroNombre}`
                                  : `Copia a ${otroNombre}`
                              }
                              className={`border px-2.5 py-1.5 text-xs tracking-wide transition ${
                                ocupado
                                  ? "border-line text-muted hover:border-accent hover:text-accent"
                                  : "border-line bg-surface text-ink hover:border-accent"
                              }`}
                            >
                              {otroNombre.slice(0, 3)}
                              {ocupado && <span className="ml-1 text-accent">•</span>}
                            </button>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => copiarATodos(dia)}
                          className="border border-line px-2.5 py-1.5 text-xs tracking-wide text-muted uppercase transition hover:border-accent hover:text-accent"
                        >
                          Todos
                        </button>
                      </div>
                      <span className="mt-2 block text-[0.7rem] leading-relaxed text-muted">
                        El punto naranja marca los días que ya tienen sesiones
                        cargadas: copiar las reemplaza.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-6">
        <Aviso titulo="Sobre el RPE">
          Es cuán duro se siente el esfuerzo del 1 al 10. Un aeróbico suave en el
          que podés conversar es 4-5. Un metcon en el que terminás tirado en el
          piso es 9-10. Modula el gasto calórico estimado de cada sesión, así que
          conviene ser honesto.
        </Aviso>
      </div>
    </>
  );
}

/* --------------------------------- COMIDA --------------------------------- */

function PasoComida({ d, set, errores }: Props) {
  const [excluido, setExcluido] = useState("");

  const toggleRestriccion = (v: Restriccion) => {
    set(
      "restricciones",
      d.restricciones.includes(v)
        ? d.restricciones.filter((r) => r !== v)
        : [...d.restricciones, v]
    );
  };

  const agregarExcluido = () => {
    const t = excluido.trim();
    if (t.length < 3) return;
    set("alimentosExcluidos", [...d.alimentosExcluidos, t]);
    setExcluido("");
  };

  return (
    <>
      <Titulo
        t="Cómo comés"
        s="Las restricciones se aplican desde el primer cálculo: cambian qué alimentos entran a tu despensa y cómo se reparten los macros."
      />
      <div className={grid}>
        <Campo label="Patrón alimentario">
          <Opciones
            valor={d.patronDieta}
            onChange={(v) => set("patronDieta", v as PatronDieta)}
            opciones={[
              { v: "omnivoro" as PatronDieta, t: "Omnívoro" },
              { v: "pescetariano" as PatronDieta, t: "Pescetariano", d: "Pescado sí, carne no" },
              { v: "vegetariano" as PatronDieta, t: "Vegetariano", d: "Con huevo y lácteos" },
              { v: "vegano" as PatronDieta, t: "Vegano" },
            ]}
          />
        </Campo>

        <Campo label="Restricciones y alergias" ayuda="Marcá todas las que apliquen.">
          <Opciones
            multiple
            valores={d.restricciones}
            onToggle={toggleRestriccion}
            opciones={RESTRICCIONES}
          />
        </Campo>

        <Campo
          label="Alimentos que no querés ver"
          ayuda="Por gusto, no por alergia. Se excluyen del plan."
        >
          <div className="flex gap-2">
            <Texto
              value={excluido}
              onChange={(e) => setExcluido(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  agregarExcluido();
                }
              }}
              placeholder="Ej: hígado, coliflor…"
            />
            <button
              type="button"
              onClick={agregarExcluido}
              className="shrink-0 border border-line px-4 text-xs tracking-widest text-muted uppercase transition hover:border-accent hover:text-accent"
            >
              Sumar
            </button>
          </div>
          {d.alimentosExcluidos.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {d.alimentosExcluidos.map((a, k) => (
                <li key={`${a}-${k}`}>
                  <button
                    type="button"
                    onClick={() =>
                      set("alimentosExcluidos", d.alimentosExcluidos.filter((_, i) => i !== k))
                    }
                    className="border border-line px-2.5 py-1 text-xs text-muted transition hover:border-accent hover:text-accent"
                  >
                    {a} ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Campo>

        <Campo label="Comidas por día" error={errores.comidasPorDia} ancho="mitad">
          <Selector
            value={d.comidasPorDia}
            onChange={(e) => set("comidasPorDia", Number(e.target.value))}
            error={errores.comidasPorDia}
          >
            {[3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} comidas
              </option>
            ))}
          </Selector>
        </Campo>

        <Campo label="Tiempo para cocinar" ancho="mitad">
          <Selector
            value={d.tiempoCocinar}
            onChange={(e) => set("tiempoCocinar", e.target.value as Intake["tiempoCocinar"])}
          >
            <option value="poco">Poco</option>
            <option value="medio">Medio</option>
            <option value="bastante">Bastante</option>
          </Selector>
        </Campo>

        <Campo label="Presupuesto" ancho="mitad">
          <Selector
            value={d.presupuesto}
            onChange={(e) => set("presupuesto", e.target.value as Intake["presupuesto"])}
          >
            <option value="ajustado">Ajustado</option>
            <option value="medio">Medio</option>
            <option value="amplio">Amplio</option>
          </Selector>
        </Campo>
      </div>
    </>
  );
}

/* ---------------------------------- SALUD --------------------------------- */

function PasoSalud({ d, set }: Props) {
  const [condicion, setCondicion] = useState("");
  const [suplemento, setSuplemento] = useState("");

  const resumen = useMemo(() => {
    const s = d.sesiones.length;
    const min = d.sesiones.reduce((a, x) => a + x.duracion, 0);
    return `${s} ${s === 1 ? "sesión" : "sesiones"} · ${Math.floor(min / 60)} h ${min % 60} min por semana`;
  }, [d.sesiones]);

  return (
    <>
      <Titulo
        t="Salud y digestión"
        s="Este paso define qué alertas se activan. Si algo de acá aplica, el plan te lo va a marcar de forma explícita."
      />

      <div className={grid}>
        <Campo label="¿Tenés molestias digestivas al entrenar?">
          <Opciones
            valor={d.problemasGI ? "si" : "no"}
            onChange={(v) => set("problemasGI", v === "si")}
            opciones={[
              { v: "no", t: "No" },
              { v: "si", t: "Sí", d: "Náuseas, hinchazón, urgencia" },
            ]}
          />
        </Campo>

        {d.problemasGI && (
          <Campo label="Contame un poco más">
            <Area
              value={d.detalleGI ?? ""}
              onChange={(e) => set("detalleGI", e.target.value)}
              placeholder="Cuándo aparece, con qué alimentos, qué tan seguido…"
            />
          </Campo>
        )}

        <Campo label="¿Usaste geles o bebidas deportivas antes?">
          <Opciones
            valor={d.experienciaGeles ? "si" : "no"}
            onChange={(v) => set("experienciaGeles", v === "si")}
            opciones={[
              { v: "no", t: "Nunca" },
              { v: "si", t: "Sí, los tolero" },
            ]}
          />
        </Campo>

        <Campo label="¿Estás abierto a suplementar?">
          <Opciones
            valor={d.aperturaSuplementos ? "si" : "no"}
            onChange={(v) => {
              const abierto = v === "si";
              set("aperturaSuplementos", abierto);
              if (!abierto) set("usaProteinaPolvo", false);
            }}
            opciones={[
              { v: "si", t: "Sí" },
              { v: "no", t: "Prefiero sólo comida" },
            ]}
          />
        </Campo>

        {d.aperturaSuplementos && (
          <Campo
            label="¿Usás proteína en polvo?"
            ayuda="Sólo se reparte dentro de tus comidas si respondés que sí. Si no la usás, el plan se arma con comida real y la vas a ver únicamente como sugerencia en la sección de suplementación."
          >
            <Opciones
              valor={d.usaProteinaPolvo ? "si" : "no"}
              onChange={(v) => set("usaProteinaPolvo", v === "si")}
              opciones={[
                { v: "no", t: "No la uso", d: "Armá el plan con comida" },
                { v: "si", t: "Sí, la uso", d: "Puede entrar en las comidas" },
              ]}
            />
          </Campo>
        )}

        <Campo label="Suplementos que tomás hoy">
          <div className="flex gap-2">
            <Texto
              value={suplemento}
              onChange={(e) => setSuplemento(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (suplemento.trim().length > 1) {
                    set("suplementosActuales", [...d.suplementosActuales, suplemento.trim()]);
                    setSuplemento("");
                  }
                }
              }}
              placeholder="Ej: creatina, whey…"
            />
            <button
              type="button"
              onClick={() => {
                if (suplemento.trim().length > 1) {
                  set("suplementosActuales", [...d.suplementosActuales, suplemento.trim()]);
                  setSuplemento("");
                }
              }}
              className="shrink-0 border border-line px-4 text-xs tracking-widest text-muted uppercase transition hover:border-accent hover:text-accent"
            >
              Sumar
            </button>
          </div>
          {d.suplementosActuales.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {d.suplementosActuales.map((a, k) => (
                <li key={`${a}-${k}`}>
                  <button
                    type="button"
                    onClick={() =>
                      set("suplementosActuales", d.suplementosActuales.filter((_, i) => i !== k))
                    }
                    className="border border-line px-2.5 py-1 text-xs text-muted transition hover:border-accent hover:text-accent"
                  >
                    {a} ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Campo>

        <Campo
          label="Condiciones médicas diagnosticadas"
          ayuda="Diabetes, tiroides, anemia, hipertensión, colon irritable, lo que sea."
        >
          <div className="flex gap-2">
            <Texto
              value={condicion}
              onChange={(e) => setCondicion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  if (condicion.trim().length > 2) {
                    set("condicionesMedicas", [...d.condicionesMedicas, condicion.trim()]);
                    setCondicion("");
                  }
                }
              }}
              placeholder="Ninguna, o escribila acá"
            />
            <button
              type="button"
              onClick={() => {
                if (condicion.trim().length > 2) {
                  set("condicionesMedicas", [...d.condicionesMedicas, condicion.trim()]);
                  setCondicion("");
                }
              }}
              className="shrink-0 border border-line px-4 text-xs tracking-widest text-muted uppercase transition hover:border-accent hover:text-accent"
            >
              Sumar
            </button>
          </div>
          {d.condicionesMedicas.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {d.condicionesMedicas.map((a, k) => (
                <li key={`${a}-${k}`}>
                  <button
                    type="button"
                    onClick={() =>
                      set("condicionesMedicas", d.condicionesMedicas.filter((_, i) => i !== k))
                    }
                    className="border border-line px-2.5 py-1 text-xs text-muted transition hover:border-accent hover:text-accent"
                  >
                    {a} ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Campo>

        <Campo label="Medicación habitual (opcional)">
          <Texto
            value={d.medicacion ?? ""}
            onChange={(e) => set("medicacion", e.target.value)}
            placeholder="—"
          />
        </Campo>

        {d.sexo === "femenino" && (
          <Campo label="¿Estás embarazada o en período de lactancia?">
            <Opciones
              valor={d.embarazoLactancia ? "si" : "no"}
              onChange={(v) => set("embarazoLactancia", v === "si")}
              opciones={[
                { v: "no", t: "No" },
                { v: "si", t: "Sí" },
              ]}
            />
          </Campo>
        )}

        <Campo label="Algo más que deba saber (opcional)">
          <Area
            value={d.notas ?? ""}
            onChange={(e) => set("notas", e.target.value)}
            placeholder="Lesiones, viajes, horarios rotativos, lo que se te ocurra."
          />
        </Campo>
      </div>

      <div className="mt-8 space-y-4">
        <div className="border border-line bg-surface p-5">
          <div className="mb-3 text-xs tracking-widest text-accent uppercase">
            Resumen de lo que cargaste
          </div>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            {[
              ["Peso", `${d.peso} kg`],
              ["Altura", `${d.altura} cm`],
              ["Objetivo", d.objetivo.replace("-", " ")],
              ["Deporte", d.deporte],
              ["Entrenamiento", resumen],
              ["Comidas/día", String(d.comidasPorDia)],
              ["Patrón", d.patronDieta],
              [
                "Restricciones",
                d.restricciones.length > 0 ? d.restricciones.join(", ") : "ninguna",
              ],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-[0.7rem] tracking-wide text-muted uppercase">{k}</dt>
                <dd className="text-ink capitalize">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <Aviso nivel="advertencia" titulo="Antes de generar">
          Este plan es una guía de nutrición deportiva con fines educativos. No
          constituye diagnóstico ni tratamiento médico y no reemplaza la consulta
          con un profesional de la salud matriculado. Ante cualquier condición
          médica, medicación, embarazo, lactancia o antecedente de trastorno de la
          conducta alimentaria, consultá con tu médico antes de aplicar cambios.
          Ante dudas escribime a {COACH.email}.
        </Aviso>
      </div>
    </>
  );
}
