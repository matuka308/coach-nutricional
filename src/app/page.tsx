import Link from "next/link";
import { RevelarTodo } from "@/components/revelar";
import { COACH, whatsappUrl } from "@/lib/coach";

const WA = whatsappUrl(
  `Hola ${COACH.nombre.split(" ")[0]}! Vi tu web y quiero consultarte sobre un plan de nutrición deportiva.`
);

export default function Home() {
  return (
    <div className="min-h-screen">
      <RevelarTodo />
      <Nav />
      <Hero />
      <Pilares />
      <ParaQuien />
      <ComoFunciona />
      <QueIncluye />
      <Metodo />
      <SobreMi />
      <Faq />
      <CtaFinal />
      <Footer />
    </div>
  );
}

/* -------------------------------------------------------------------------- */

const SECCIONES = [
  { href: "#como-funciona", t: "Cómo funciona" },
  { href: "#metodo", t: "Método" },
  { href: "#sobre-mi", t: "Sobre mí" },
];

function Nav() {
  return (
    <header className="fixed top-0 z-50 w-full border-b border-line bg-fondo/90 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 whitespace-nowrap">
          <span className="grid h-8 w-8 shrink-0 place-items-center bg-accent text-fondo display text-sm">
            MG
          </span>
          <span className="hidden text-[0.7rem] leading-tight tracking-widest text-muted uppercase sm:block">
            {COACH.nombre}
            <br />
            <span className="text-ink">{COACH.marca}</span>
          </span>
        </Link>

        <div className="flex items-center gap-3 sm:gap-5">
          <div className="hidden items-center gap-5 text-xs tracking-widest text-muted uppercase md:flex">
            {SECCIONES.map((s) => (
              <a key={s.href} href={s.href} className="transition hover:text-ink">
                {s.t}
              </a>
            ))}
          </div>

          <Link
            href="/evaluacion"
            className="whitespace-nowrap bg-accent px-3.5 py-2 text-[0.7rem] font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft sm:px-5 sm:text-xs"
          >
            Armar mi plan
          </Link>

          {/*
            Menú de celular con <details>: funciona sin JavaScript, así que no
            puede quedar roto si un script falla o tarda en cargar.
          */}
          <details className="group relative md:hidden">
            <summary
              aria-label="Abrir menú"
              className="flex h-10 w-10 items-center justify-center border border-line text-muted transition hover:border-ink hover:text-ink"
            >
              <span aria-hidden className="text-lg leading-none group-open:hidden">
                ≡
              </span>
              <span aria-hidden className="hidden text-lg leading-none group-open:block">
                ✕
              </span>
            </summary>
            {/*
              El ocultamiento va explícito con `hidden`: un <details> cerrado no
              esconde a los hijos posicionados en absoluto, así que sin esto el
              panel queda visible todo el tiempo.
            */}
            <div className="absolute right-0 z-50 mt-2 hidden w-56 border border-line bg-surface shadow-xl group-open:block">
              {SECCIONES.map((s) => (
                <a
                  key={s.href}
                  href={s.href}
                  className="block border-b border-line px-4 py-3.5 text-xs tracking-widest text-muted uppercase transition last:border-0 hover:bg-surface2 hover:text-ink"
                >
                  {s.t}
                </a>
              ))}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}

/* -------------------------------------------------------------------------- */

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(115deg, transparent 0 38px, #fff 38px 39px)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-accent/20 blur-[110px]"
      />

      <div className="entrada-grupo relative mx-auto max-w-6xl px-5">
        <p className="mb-6 text-[0.7rem] tracking-[0.25em] text-accent uppercase">
          CrossFit · Hyrox · Deportes híbridos
        </p>

        <h1 className="display max-w-4xl text-[2.65rem] leading-[0.95] sm:text-7xl lg:text-[5.5rem]">
          Comé para <span className="text-accent">el trabajo</span> que vas a
          hacer.
        </h1>

        <p className="mt-7 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          No es una dieta genérica ni una calculadora de calorías. Es un plan
          semanal construido sobre tu rutina real —tus horarios, tus sesiones, tu
          trabajo, tu forma de comer— con{" "}
          <span className="text-ink">los gramos exactos de cada alimento</span> y
          la explicación de por qué comés eso, en ese momento y en esa cantidad.
        </p>

        <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
          <Link
            href="/evaluacion"
            className="bg-accent px-8 py-4 text-center text-sm font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft"
          >
            Empezar la evaluación
          </Link>
          <a
            href={WA}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-line px-8 py-4 text-center text-sm font-bold tracking-widest text-ink uppercase transition hover:border-ink"
          >
            Consultar por WhatsApp
          </a>
        </div>

        <p className="mt-5 text-xs text-muted">
          La evaluación toma entre 5 y 8 minutos. El plan aparece en pantalla al
          terminar y lo descargás en PDF.
        </p>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const PILARES = [
  {
    n: "Gramos exactos",
    d: "Cada alimento con su peso en gramos y su equivalencia en medida casera. Nada de «una porción» ni «un puñado»: si dice 145 g de arroz, es 145 g de arroz en seco.",
  },
  {
    n: "Periodizado por día",
    d: "Un martes de doble sesión y un domingo de descanso no pueden comer igual. Los hidratos suben y bajan siguiendo la carga real de cada día de tu semana.",
  },
  {
    n: "Con el porqué",
    d: "Cada número viene con su fundamento. La idea no es que dependas de mí para siempre: es que entiendas la lógica y puedas decidir solo cuando cambie el contexto.",
  },
];

function Pilares() {
  return (
    <section className="border-b border-line">
      <div className="revelar revelar-grupo mx-auto grid max-w-6xl grid-cols-1 md:grid-cols-3">
        {PILARES.map((p, i) => (
          <div
            key={p.n}
            className={`px-5 py-10 sm:px-8 ${
              i < 2 ? "border-b border-line md:border-r md:border-b-0" : ""
            }`}
          >
            <div className="numeric mb-4 text-xs text-accent">
              0{i + 1}
            </div>
            <h3 className="display mb-3 text-xl">{p.n}</h3>
            <p className="text-sm leading-relaxed text-muted">{p.d}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const PERFILES = [
  {
    t: "CrossFit",
    d: "Donde el límite no es la fuerza aislada sino la capacidad de repetir esfuerzos intensos con poco descanso. Eso se sostiene con glucógeno disponible.",
  },
  {
    t: "Hyrox",
    d: "8 km de carrera intercalados con 8 estaciones de fuerza, casi todo por encima del umbral. La carga previa pesa más que cualquier cosa que tomes durante la carrera.",
  },
  {
    t: "Híbrido y fuerza",
    d: "Entrenamiento concurrente, donde la fuerza y la resistencia compiten por los mismos recursos y el orden de las comidas define cuál de las dos gana.",
  },
  {
    t: "Resistencia",
    d: "Carrera, trail, ciclismo y triatlón, con estrategia de fuelling intra-esfuerzo y entrenamiento intestinal progresivo.",
  },
];

const ADAPTACIONES = [
  "Vegano",
  "Vegetariano",
  "Pescetariano",
  "Celiaquía / sin gluten",
  "Sin lactosa",
  "Sin frutos secos",
  "Sin huevo",
  "Sin soja",
  "Sin mariscos",
  "Bajo FODMAP",
  "Sin cerdo",
  "3 a 6 comidas por día",
];

function ParaQuien() {
  return (
    <section className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto max-w-6xl px-5">
        <h2 className="display mb-12 text-3xl sm:text-5xl">Para quién es</h2>

        <div className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2">
          {PERFILES.map((p) => (
            <div key={p.t} className="realce-suave bg-fondo p-7">
              <h3 className="display mb-3 text-2xl text-accent">{p.t}</h3>
              <p className="text-sm leading-relaxed text-muted">{p.d}</p>
            </div>
          ))}
        </div>

        <div className="realce mt-14 border border-line bg-surface p-7 sm:p-9">
          <h3 className="display mb-2 text-xl">
            Se adapta a cómo comés vos
          </h3>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-muted">
            Las restricciones no son un extra ni una versión recortada del plan:
            cambian qué alimentos entran y cómo se reparten los macros, y el
            sistema lo resuelve desde el primer cálculo.
          </p>
          <ul className="flex flex-wrap gap-2">
            {ADAPTACIONES.map((a) => (
              <li
                key={a}
                className="border border-line px-3 py-1.5 text-xs tracking-wide text-muted"
              >
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const PASOS = [
  {
    t: "Cargás tus datos",
    d: "Antropometría, objetivo, horarios de sueño y trabajo, y tu microciclo de entrenamiento sesión por sesión: qué tipo, a qué hora, cuánto dura y con qué intensidad. También cómo comés y qué no podés o no querés comer.",
  },
  {
    t: "Se calcula tu plan",
    d: "Se estima tu gasto real día por día, se revisa que tu disponibilidad energética sea segura, y se reparten proteína, hidratos y grasas en cada comida según la carga de ese día y el horario de tu sesión.",
  },
  {
    t: "Lo descargás en PDF",
    d: "Los siete días completos con gramos exactos, la estrategia antes / durante / después de entrenar, hidratación, suplementación priorizada por evidencia, recuperación y qué monitorear para ajustar. Queda en tu teléfono para consultarlo en el supermercado o en la cocina.",
  },
];

function ComoFunciona() {
  return (
    <section id="como-funciona" className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto max-w-6xl px-5">
        <h2 className="display mb-12 text-3xl sm:text-5xl">Cómo funciona</h2>
        <div className="space-y-px bg-line">
          {PASOS.map((p, i) => (
            <div
              key={p.t}
              className="realce-suave flex flex-col gap-4 bg-fondo px-2 py-8 sm:flex-row sm:gap-10"
            >
              <div className="numeric shrink-0 text-4xl text-accent sm:w-24 sm:text-5xl">
                0{i + 1}
              </div>
              <div className="max-w-3xl">
                <h3 className="display mb-3 text-2xl">{p.t}</h3>
                <p className="text-sm leading-relaxed text-muted sm:text-base">
                  {p.d}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const INCLUYE = [
  ["Plan de 7 días", "Cada día con sus comidas, horarios y gramos exactos por alimento."],
  ["Objetivo calórico por día", "Ajustado a la carga de entrenamiento de ese día, no un número plano semanal."],
  ["Macros en g y g/kg", "Proteína, hidratos y grasas, con el criterio de por qué ese reparto."],
  ["Antes, durante y después", "Qué comer y cuánto alrededor de cada sesión, calculado sobre tu horario real."],
  ["Hidratación y sodio", "Volumen por hora, concentración de sodio y cómo medir tu tasa de sudoración."],
  ["Suplementación graduada", "Ordenada por nivel de evidencia, con la alternativa alimentaria de cada una."],
  ["Recuperación", "Sueño, proteína nocturna, uso del frío, alcohol, descargas y manejo del estrés."],
  ["Protocolo de competencia", "Carga de hidratos, bajada de fibra, comida pre-competencia y estrategia entre heats."],
  ["Qué monitorear", "Las señales concretas que indican si hay que ajustar, y cuánto ajustar."],
  ["Alertas de seguridad", "Revisión de disponibilidad energética y señales de riesgo de RED-S."],
];

function QueIncluye() {
  return (
    <section className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto max-w-6xl px-5">
        <h2 className="display mb-12 text-3xl sm:text-5xl">
          Qué incluye el plan
        </h2>
        <div className="grid grid-cols-1 gap-x-12 gap-y-px sm:grid-cols-2">
          {INCLUYE.map(([t, d]) => (
            <div key={t} className="border-t border-line py-5">
              <div className="flex gap-3">
                <span aria-hidden className="mt-1 text-accent">
                  →
                </span>
                <div>
                  <h3 className="mb-1 text-sm font-bold tracking-wide uppercase">
                    {t}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted">{d}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const REFERENTES = [
  {
    g: "Nutrición deportiva",
    p: "Louise Burke, Asker Jeukendrup, Alan Aragón, Francis Holway, Ismael Galancho, Aitor Viribay, David Duarte, Guillermo Rodríguez Navarrete, Florencia Jenkins",
  },
  {
    g: "Entrenamiento",
    p: "Ben Bergeron, Shane Orr, Rich Froning Jr., Jami Tikkanen, Justin Cotler, Mike Chadwick, Mario Sainz, Filipe Prates",
  },
];

const IDEAS = [
  {
    t: "Combustible para el trabajo requerido",
    d: "Los hidratos no se fijan como un número plano: se ajustan a la demanda real de cada día. Días duros con alta disponibilidad de glucógeno, días fáciles con menos. Es el marco de periodización de Louise Burke, y es lo que separa un plan deportivo de una dieta.",
  },
  {
    t: "Dos azúcares, dos puertas",
    d: "El intestino absorbe como máximo unos 60 g de glucosa por hora, porque satura un solo transportador. Combinando glucosa y fructosa se usan dos vías en paralelo y el techo sube a 90-120 g/h. Es la línea de Jeukendrup, llevada al terreno por Viribay en ciclismo profesional.",
  },
  {
    t: "El total del día manda sobre el minuto",
    d: "La ventana anabólica de 30 minutos es mucho más ancha de lo que se creía. Lo que decide la adaptación es el total diario de proteína y su reparto, no correr con el batido. Aragón y Schoenfeld lo dejaron claro, y simplifica la vida enormemente.",
  },
  {
    t: "Medir antes que estimar",
    d: "Una fórmula de porcentaje de grasa construida sobre población general miente en atletas. La antropometría ISAK da masa muscular y masa ósea por segmento, y permite saber si tu masa muscular está cerca de su techo estructural. Es el enfoque de Francis Holway.",
  },
  {
    t: "Comer poco también es un riesgo",
    d: "Por debajo de 30 kcal por kg de masa libre de grasa se compromete la función hormonal, la densidad ósea y la inmunidad. El RED-S es una lesión que no se ve. Todo plan pasa por ese control antes de entregarse.",
  },
  {
    t: "El intestino se entrena",
    d: "La tolerancia a comer durante el esfuerzo no es fija: la densidad de transportadores intestinales aumenta con la exposición repetida. Por eso ninguna estrategia agresiva de fuelling se estrena el día de la competencia.",
  },
];

function Metodo() {
  return (
    <section id="metodo" className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto max-w-6xl px-5">
        <h2 className="display mb-5 text-3xl sm:text-5xl">El método</h2>
        <p className="mb-14 max-w-3xl leading-relaxed text-muted">
          Nada de lo que vas a leer en tu plan sale de una opinión. Sale de la
          literatura de nutrición deportiva y de la forma de trabajar de quienes
          la aplican en alto rendimiento.
        </p>

        <div className="grid grid-cols-1 gap-px bg-line md:grid-cols-2">
          {IDEAS.map((x) => (
            <div key={x.t} className="bg-fondo p-7">
              <h3 className="mb-3 text-sm font-bold tracking-widest text-accent uppercase">
                {x.t}
              </h3>
              <p className="text-sm leading-relaxed text-muted">{x.d}</p>
            </div>
          ))}
        </div>

        <div className="realce mt-14 border border-line bg-surface p-7 sm:p-9">
          <h3 className="display mb-6 text-lg">Referentes que guían el enfoque</h3>
          <div className="space-y-5">
            {REFERENTES.map((r) => (
              <div key={r.g}>
                <div className="mb-1.5 text-[0.7rem] tracking-[0.2em] text-accent uppercase">
                  {r.g}
                </div>
                <p className="text-sm leading-relaxed text-muted">{r.p}</p>
              </div>
            ))}
          </div>
          <p className="mt-7 border-t border-line pt-5 text-xs leading-relaxed text-muted">
            Mencionarlos señala la línea de pensamiento del método. No implica
            vínculo, aval ni participación de ninguno de ellos en este servicio.
          </p>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function SobreMi() {
  return (
    <section id="sobre-mi" className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto grid max-w-6xl grid-cols-1 gap-12 px-5 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <div
            aria-hidden
            className="flex aspect-4/5 items-end border border-line bg-linear-to-br from-surface2 to-base p-7"
          >
            <span className="display text-6xl leading-none text-accent/25 sm:text-8xl">
              MG
            </span>
          </div>
        </div>

        <div>
          <h2 className="display mb-6 text-3xl sm:text-5xl">
            {COACH.nombre}
          </h2>
          <ul className="mb-8 flex flex-wrap gap-2">
            {COACH.credenciales.map((c) => (
              <li
                key={c}
                className="border border-accent px-3 py-1.5 text-[0.7rem] tracking-widest text-accent uppercase"
              >
                {c}
              </li>
            ))}
          </ul>

          <div className="space-y-4 leading-relaxed text-muted">
            <p>
              Trabajo con deportistas que entrenan en serio y quieren que la
              comida deje de ser la parte improvisada de su preparación. El
              enfoque es el mismo que uso en el gimnasio: entender la demanda
              real del deporte y construir hacia atrás desde ahí.
            </p>
            <p>
              La mayoría de los planes fallan por la misma razón: se arman sobre
              un peso y un objetivo, ignorando que un atleta no come igual el día
              que hace dos sesiones que el día que descansa. Y llegan sin
              explicación, así que en cuanto cambia algo —un viaje, una lesión,
              una competencia— el atleta se queda sin herramientas.
            </p>
            <p className="text-ink">
              Por eso cada número de tu plan viene con su fundamento. Vas a
              terminar entendiendo tu propia nutrición, no siguiendo una lista.
            </p>
          </div>

          <div className="mt-9 space-y-2.5 border-t border-line pt-7 text-sm">
            <a
              href={`mailto:${COACH.email}`}
              className="flex items-center gap-3 text-muted transition hover:text-ink"
            >
              <span className="text-accent">✉</span> {COACH.email}
            </a>
            <a
              href={WA}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 text-muted transition hover:text-ink"
            >
              <span className="text-accent">✆</span> {COACH.telefono}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

const FAQS = [
  {
    q: "¿Esto reemplaza a un nutricionista?",
    a: "No. Es una guía de nutrición deportiva construida sobre la evidencia actual, pensada para orientar tu alimentación alrededor del entrenamiento. No es un tratamiento clínico ni un diagnóstico. Si tenés una condición médica, tomás medicación, estás embarazada o en lactancia, o tenés antecedentes de trastornos de la conducta alimentaria, el plan te va a avisar y corresponde que lo revises con un profesional que te haga seguimiento presencial.",
  },
  {
    q: "¿Por qué me pide tanta información?",
    a: "Porque un plan que no sabe a qué hora entrenás no puede decirte cuándo comer, y uno que no sabe cuánto dormís ni cuánto estrés tenés no puede interpretar por qué no estás recuperando. Cada dato que se pide entra en algún cálculo concreto. Nada se pide «por las dudas».",
  },
  {
    q: "¿Tengo que pesar todo lo que como?",
    a: "Al principio sí, y no por obsesión: porque la percepción del tamaño de las porciones es notoriamente mala y sin pesar durante unas semanas no tenés forma de calibrarla. Después de ese tiempo la mayoría estima bastante bien y puede pesar solo lo que más impacta. El plan también te da la medida casera de cada porción.",
  },
  {
    q: "¿Qué pasa si un alimento no me gusta o no lo consigo?",
    a: "El plan es un molde, no una condena. Cada alimento se puede cambiar por otro del mismo grupo respetando los gramos de macros, y el plan explica el criterio para hacerlo. En la evaluación podés excluir de entrada todo lo que no comas.",
  },
  {
    q: "¿Sirve si soy vegano o celíaco?",
    a: "Sí. El patrón alimentario y las restricciones se aplican desde el primer cálculo: cambian qué alimentos entran a la despensa y cómo se reparten los macros. En dieta vegana además se ajusta la suplementación, porque hay nutrientes —B12 sobre todo— que dejan de ser opcionales.",
  },
  {
    q: "¿Cada cuánto debería rehacer la evaluación?",
    a: "Cuando cambie algo que entra en el cálculo: tu peso más de un 3%, tu volumen de entrenamiento, tus horarios, o tu objetivo. En un bloque estable, cada 8 a 12 semanas es un intervalo razonable.",
  },
];

function Faq() {
  return (
    <section className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto max-w-4xl px-5">
        <h2 className="display mb-12 text-3xl sm:text-5xl">Preguntas</h2>
        <div className="border-t border-line">
          {FAQS.map((f) => (
            <details key={f.q} className="group border-b border-line">
              <summary className="flex items-start justify-between gap-6 py-5 text-left">
                <span className="text-sm font-bold tracking-wide sm:text-base">
                  {f.q}
                </span>
                <span
                  aria-hidden
                  className="mt-0.5 shrink-0 text-accent transition group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="pb-6 text-sm leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function CtaFinal() {
  return (
    <section className="border-b border-line py-20 sm:py-28">
      <div className="revelar mx-auto max-w-4xl px-5 text-center">
        <h2 className="display mb-6 text-3xl sm:text-6xl">
          Tu entrenamiento ya está{" "}
          <span className="text-accent">programado</span>.
          <br />
          Que tu comida también lo esté.
        </h2>
        <p className="mx-auto mb-10 max-w-xl leading-relaxed text-muted">
          Completá la evaluación y recibí tu plan de siete días con gramos
          exactos, periodizado según tu semana real de entrenamiento.
        </p>
        <Link
          href="/evaluacion"
          className="inline-block bg-accent px-10 py-4.5 text-sm font-bold tracking-widest text-fondo uppercase transition hover:bg-accent-soft"
        >
          Empezar la evaluación
        </Link>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */

function Footer() {
  return (
    <footer className="py-14">
      <div className="revelar mx-auto max-w-6xl px-5">
        <div className="flex flex-col gap-8 sm:flex-row sm:justify-between">
          <div>
            <div className="display mb-2 text-lg">{COACH.nombre}</div>
            <div className="text-sm text-muted">
              {COACH.credenciales.join(" · ")}
            </div>
          </div>

          <div className="space-y-2 text-sm">
            <a
              href={`mailto:${COACH.email}`}
              className="block text-muted transition hover:text-ink"
            >
              {COACH.email}
            </a>
            <a
              href={WA}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-muted transition hover:text-ink"
            >
              WhatsApp {COACH.telefono}
            </a>
          </div>
        </div>

        <p className="mt-10 border-t border-line pt-7 text-xs leading-relaxed text-muted">
          El contenido de este sitio y de los planes generados tiene fines
          informativos y educativos sobre nutrición deportiva. No constituye
          diagnóstico ni tratamiento médico, y no reemplaza la consulta con un
          profesional de la salud matriculado. Ante cualquier condición médica,
          medicación, embarazo, lactancia o antecedente de trastorno de la
          conducta alimentaria, consultá con tu médico antes de aplicar cualquier
          cambio en tu alimentación.
        </p>
      </div>
    </footer>
  );
}
