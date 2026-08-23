import {
  enEstacion,
  esProteinaEnPolvoApta,
  familiaDe,
  type Alimento,
  type Momento,
} from "../foods";
import type { AlimentoPorcion, Comida, Intake, Macros, Sesion } from "../types";
import { aHora, aMinutos } from "./energia";

/**
 * Contexto que condiciona qué alimento se elige, más allá de los macros:
 * en qué momento del día estamos, qué hay de estación, cuánto se puede gastar
 * y cuánto tiempo hay para cocinar.
 */
interface Contexto {
  mes: number;
  presupuesto: Intake["presupuesto"];
  tiempoCocinar: Intake["tiempoCocinar"];
  /** Lo ya elegido hoy, para no repetir avena en las tres comidas del día. */
  usadosHoy: Set<string>;
}

type Rol = "proteina" | "carbo" | "grasa" | "vegetal" | "fruta";
type Marca = "pre" | "post" | "normal";

interface Slot {
  rol: Rol;
  alimento: Alimento;
  /** gramos fijos (guarniciones); si es undefined lo resuelve el solver */
  fijo?: number;
  gramos: number;
}

const NOMBRES: Record<number, string[]> = {
  3: ["Desayuno", "Almuerzo", "Cena"],
  4: ["Desayuno", "Almuerzo", "Merienda", "Cena"],
  5: ["Desayuno", "Media mañana", "Almuerzo", "Merienda", "Cena"],
  6: ["Desayuno", "Media mañana", "Almuerzo", "Merienda", "Cena", "Colación nocturna"],
};

const NUTRIENTE: Record<"proteina" | "carbo" | "grasa", "p" | "c" | "g"> = {
  proteina: "p",
  carbo: "c",
  grasa: "g",
};

/**
 * A qué momento del día corresponde cada comida. Es lo que impide que aparezca
 * un bife con arroz en el desayuno o una taza de avena con leche como cena.
 */
const MOMENTO_POR_NOMBRE: Record<string, Momento> = {
  Desayuno: "desayuno",
  "Media mañana": "colacion",
  Almuerzo: "principal",
  Merienda: "colacion",
  Cena: "principal",
  "Colación nocturna": "colacion",
};

function topeGramos(a: Alimento): number {
  if (a.maxPorcion !== undefined) return a.maxPorcion;
  if (a.categoria === "grasa") return 90;
  if (a.categoria === "proteina") return 350;
  if (a.categoria === "fruta") return 350;
  if (a.categoria === "bebida") return 400;
  return 320;
}

// ---------------------------------------------------------------------------
// Selección de alimentos
// ---------------------------------------------------------------------------

/**
 * Elige el alimento que mejor encaja en el espacio de macros disponible.
 *
 * No basta con rotar al azar. Si en una comida con 40 g de proteína y 30 g de
 * hidratos objetivo se elige lenteja como fuente proteica, hacen falta 160 g de
 * lenteja seca, que traen 100 g de hidratos y revientan el objetivo. Encima hay
 * que respetar qué se come a cada hora, qué hay de estación, cuánto sale y
 * cuánto lleva cocinarlo.
 *
 * Todas las penalizaciones están en la misma escala (calorías desbordadas), así
 * que se pueden sumar entre sí y ninguna aplasta a las demás.
 */
function elegirAlimento(
  candidatos: Alimento[],
  rol: "proteina" | "carbo" | "grasa",
  objetivo: Macros,
  semilla: number,
  ctx: Contexto
): Alimento | undefined {
  if (candidatos.length === 0) return undefined;
  const clave = NUTRIENTE[rol];
  const objetivoRol =
    rol === "proteina" ? objetivo.proteina : rol === "carbo" ? objetivo.carbos : objetivo.grasas;

  const puntuados = candidatos
    .filter((a) => a[clave] > 0)
    .map((a) => {
      const gramos = Math.min(topeGramos(a), (objetivoRol * 100) / a[clave]);
      const excesoP = Math.max(0, (a.p * gramos) / 100 - objetivo.proteina);
      const excesoC = Math.max(0, (a.c * gramos) / 100 - objetivo.carbos);
      const excesoG = Math.max(0, (a.g * gramos) / 100 - objetivo.grasas);
      // Se pondera en calorías: el desborde de grasa cuesta más que el de hidratos.
      const desborde =
        (rol === "proteina" ? 0 : excesoP * 4) +
        (rol === "carbo" ? 0 : excesoC * 4) +
        (rol === "grasa" ? 0 : excesoG * 9);

      // Un alimento demasiado diluido no llega al objetivo por más que se sirva
      // en porción máxima: 500 ml de bebida de soja aportan 16 g de proteína
      // cuando hacen falta 40. Quedarse corto pesa más que pasarse, porque el
      // faltante no lo cubre nadie.
      const alcanzado = (a[clave] * gramos) / 100;
      const faltante = Math.max(0, objetivoRol - alcanzado);
      const penalFalta = faltante * (rol === "grasa" ? 9 : 4) * 2;

      // Fuera de estación se paga más caro y el producto viene peor.
      const penalEstacion = enEstacion(a, ctx.mes) ? 0 : 160;

      const penalCosto =
        ctx.presupuesto === "ajustado"
          ? (a.costo - 1) * 190
          : ctx.presupuesto === "medio"
            ? (a.costo - 1) * 70
            : 0;

      const penalPrep =
        ctx.tiempoCocinar === "poco"
          ? Math.max(0, a.prep - 15) * 14
          : ctx.tiempoCocinar === "medio"
            ? Math.max(0, a.prep - 30) * 8
            : 0;

      // Repetir el mismo alimento en varias comidas del día es correcto en
      // macros y horrible en la mesa.
      const penalRepetido = ctx.usadosHoy.has(familiaDe(a)) ? 140 : 0;

      return {
        a,
        penalidad:
          desborde + penalFalta + penalEstacion + penalCosto + penalPrep + penalRepetido,
      };
    })
    .sort((x, y) => x.penalidad - y.penalidad);

  if (puntuados.length === 0) return candidatos[Math.abs(semilla) % candidatos.length];

  // Entre los que encajan bien, se rota para dar variedad entre días.
  const tolerancia = puntuados[0].penalidad + 70;
  const viables = puntuados.filter((p) => p.penalidad <= tolerancia);
  return viables[Math.abs(semilla) % viables.length].a;
}

// ---------------------------------------------------------------------------
// Solver
// ---------------------------------------------------------------------------

/**
 * Ajusta los gramos de los slots para alcanzar los macros objetivo de la comida.
 * Cada alimento aporta los tres macros a la vez, así que se recalcula cada rol
 * descontando lo que ya aportan los demás. Converge en pocas pasadas.
 */
function resolver(slots: Slot[], objetivo: Macros): void {
  for (const s of slots) s.gramos = s.fijo ?? 0;

  const objetivoDe = (rol: "proteina" | "carbo" | "grasa") =>
    rol === "proteina" ? objetivo.proteina : rol === "carbo" ? objetivo.carbos : objetivo.grasas;

  for (let iter = 0; iter < 6; iter++) {
    for (const rol of ["proteina", "carbo", "grasa"] as const) {
      const clave = NUTRIENTE[rol];
      const propios = slots.filter((s) => s.rol === rol && s.fijo === undefined && s.alimento[clave] > 0);
      if (propios.length === 0) continue;

      const ajenos = slots
        .filter((s) => !propios.includes(s))
        .reduce((acc, s) => acc + (s.alimento[clave] * s.gramos) / 100, 0);

      let restante = objetivoDe(rol) - ajenos;
      for (const s of propios) {
        const necesario = (restante * 100) / s.alimento[clave];
        const g = Math.max(0, Math.min(topeGramos(s.alimento), necesario));
        s.gramos = g;
        restante -= (s.alimento[clave] * g) / 100;
      }
    }
  }
}

// ---------------------------------------------------------------------------
// Reparto del día
// ---------------------------------------------------------------------------

interface RepartoComida {
  nombre: string;
  hora: string;
  proposito: string;
  objetivo: Macros;
  marca: Marca;
  porque: string;
}

function repartir(i: Intake, total: Macros, sesion: Sesion | undefined): RepartoComida[] {
  const n = Math.min(6, Math.max(3, i.comidasPorDia));
  const inicioVentana = aMinutos(i.horaDespertar) + 30;
  let finVentana = aMinutos(i.horaDormir) - 60;
  if (finVentana <= inicioVentana) finVentana = inicioVentana + 720;

  const paso = (finVentana - inicioVentana) / (n - 1);
  const puntos: { min: number; marca: Marca }[] = Array.from({ length: n }, (_, k) => ({
    min: Math.round(inicioVentana + paso * k),
    marca: "normal" as Marca,
  }));

  // Anclar comidas alrededor del entrenamiento. Las marcas viajan con el punto,
  // así que reordenar por hora después no las desalinea.
  if (sesion) {
    const ini = aMinutos(sesion.hora);
    const fin = ini + sesion.duracion;

    const iPre = masCercano(puntos, ini - 120);
    if (puntos[iPre].min < ini && Math.abs(puntos[iPre].min - (ini - 120)) < 165) {
      puntos[iPre].min = Math.max(inicioVentana, ini - 120);
      puntos[iPre].marca = "pre";
    }

    const candidatosPost = puntos.filter((p) => p.marca !== "pre");
    if (candidatosPost.length > 0) {
      const iPost = masCercano(candidatosPost, fin + 45);
      const p = candidatosPost[iPost];
      if (Math.abs(p.min - (fin + 45)) < 240) {
        p.min = fin + 45;
        p.marca = "post";
      }
    }
  }

  puntos.sort((a, b) => a.min - b.min);
  const nombres = NOMBRES[n];

  const pesoCarbo: number[] = [];
  const pesoGrasa: number[] = [];
  const pesoProt: number[] = [];
  puntos.forEach((p, k) => {
    const ultima = k === n - 1;
    // Los hidratos se concentran alrededor del entrenamiento, que es donde el
    // músculo los capta mejor y donde de verdad hacen falta como combustible.
    pesoCarbo.push(p.marca === "post" ? 1.7 : p.marca === "pre" ? 1.45 : ultima ? 0.7 : 1);
    // La grasa se aleja del entreno porque enlentece el vaciado gástrico.
    pesoGrasa.push(p.marca === "post" ? 0.35 : p.marca === "pre" ? 0.25 : ultima ? 1.5 : 1.1);
    pesoProt.push(ultima ? 1.2 : 1);
  });

  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const sc = sum(pesoCarbo);
  const sg = sum(pesoGrasa);
  const sp = sum(pesoProt);

  return puntos.map((p, k) => {
    const objetivo: Macros = {
      kcal: 0,
      proteina: Math.round((total.proteina * pesoProt[k]) / sp),
      carbos: Math.round((total.carbos * pesoCarbo[k]) / sc),
      grasas: Math.round((total.grasas * pesoGrasa[k]) / sg),
    };
    objetivo.kcal = objetivo.proteina * 4 + objetivo.carbos * 4 + objetivo.grasas * 9;

    let proposito = "Aporte base de energía y proteína.";
    let porque =
      "Reparto de proteína en dosis de 0.3 a 0.4 g/kg por comida: es la cantidad que satura la síntesis proteica muscular en cada estímulo. Concentrar toda la proteína del día en una o dos tomas desperdicia parte de ese potencial.";

    if (p.marca === "pre") {
      proposito = "Cargar combustible para la sesión.";
      porque =
        "Esta es la comida que va a rendir en el entrenamiento de hoy. Carga alta de hidratos, proteína moderada y grasa baja para que el estómago se vacíe a tiempo. La fibra también se mantiene contenida, por la misma razón.";
    } else if (p.marca === "post") {
      proposito = "Reponer glucógeno y arrancar la reparación muscular.";
      porque =
        "Después de entrenar, el músculo tiene la sensibilidad a la insulina y la actividad de la glucógeno sintasa elevadas: es cuando los hidratos se almacenan más rápido. Se acompaña con proteína para frenar la degradación y disparar la síntesis.";
    } else if (k === n - 1) {
      proposito = "Recuperación nocturna.";
      porque =
        "La última comida lleva algo más de proteína y de grasa. Entre 30 y 40 g de proteína de digestión lenta antes de dormir sostienen la síntesis proteica durante las 7-8 horas de ayuno del sueño, que es el bloque más largo del día sin aminoácidos.";
    }

    return { nombre: nombres[k], hora: aHora(p.min), proposito, objetivo, marca: p.marca, porque };
  });
}

function masCercano<T extends { min: number }>(arr: T[], v: number): number {
  let mejor = 0;
  for (let k = 1; k < arr.length; k++) {
    if (Math.abs(arr[k].min - v) < Math.abs(arr[mejor].min - v)) mejor = k;
  }
  return mejor;
}

// ---------------------------------------------------------------------------
// Construcción
// ---------------------------------------------------------------------------

export function construirComidas(
  i: Intake,
  despensa: Alimento[],
  total: Macros,
  sesion: Sesion | undefined,
  semillaDia: number
): Comida[] {
  const reparto = repartir(i, total, sesion);

  const ctx: Contexto = {
    mes: new Date().getMonth() + 1,
    presupuesto: i.presupuesto,
    tiempoCocinar: i.tiempoCocinar,
    usadosHoy: new Set<string>(),
  };

  const seguro = (lista: Alimento[], fallback: Alimento[]) => (lista.length > 0 ? lista : fallback);
  const idPolvo = esProteinaEnPolvoApta(i.patronDieta);
  const polvo = despensa.find((a) => a.id === idPolvo);

  /** Filtra por momento del día. Es lo que evita el arroz con pollo al desayuno. */
  const delMomento = (lista: Alimento[], m: Momento, peri: boolean) =>
    seguro(
      lista.filter((a) => a.momentos.includes(m) && (peri || !a.soloPeri)),
      lista.filter((a) => peri || !a.soloPeri)
    );

  const base = {
    proteina: despensa.filter((a) => a.categoria === "proteina"),
    carbo: despensa.filter((a) => a.categoria === "carbo"),
    grasa: despensa.filter((a) => a.categoria === "grasa"),
    vegetal: despensa.filter((a) => a.categoria === "vegetal"),
    fruta: despensa.filter((a) => a.categoria === "fruta"),
    // La leche y las bebidas vegetales cuentan como proteína del desayuno.
    bebida: despensa.filter((a) => a.categoria === "bebida"),
  };

  // ---- 1. Armar los slots de cada comida y resolver localmente
  const armadas = reparto.map((r, k) => {
    const semilla = semillaDia * 11 + k * 3;
    const slots: Slot[] = [];
    const esPeri = r.marca !== "normal";
    const momento = MOMENTO_POR_NOMBRE[r.nombre] ?? "principal";
    const esPrincipal = momento === "principal";

    // --- Proteína
    let poolProt = delMomento([...base.proteina, ...base.bebida], momento, esPeri);
    if (esPeri) {
      // Alrededor del entreno manda la digestibilidad por sobre la costumbre.
      poolProt = seguro(poolProt.filter((a) => a.peri), poolProt);
    }
    const prot = elegirAlimento(poolProt, "proteina", r.objetivo, semilla, ctx) ?? polvo ?? despensa[0];
    slots.push({ rol: "proteina", alimento: prot, gramos: 0 });
    if (r.objetivo.proteina > 55) {
      const otra = poolProt.filter((a) => familiaDe(a) !== familiaDe(prot));
      const prot2 = elegirAlimento(otra, "proteina", r.objetivo, semilla + 7, ctx);
      if (prot2) slots.push({ rol: "proteina", alimento: prot2, gramos: 0 });
    }

    /*
     * Hidratos: una fuente cada ~110 g de objetivo, hasta tres.
     *
     * Con un solo plato base no alcanza: 150 g de arroz en seco son el tope de
     * porción y aportan unos 118 g de hidratos, así que una comida de 220 g
     * necesita sí o sí una segunda fuente. Lo que no puede pasar es que la
     * segunda sea otro plato base — arroz con fideos y polenta cierra los macros
     * y no lo come nadie. Después del primer `base`, sólo entran acompañamientos
     * (pan, galletas) y libres (miel, dextrosa).
     */
    let poolCarbo = delMomento(base.carbo, momento, esPeri);
    if (esPeri) poolCarbo = seguro(poolCarbo.filter((a) => a.peri), poolCarbo);
    const nCarbo = Math.min(3, Math.max(1, Math.ceil(r.objetivo.carbos / 110)));
    // Se descarta por familia, no por id: avena común y avena sin gluten en el
    // mismo plato son la misma cosa servida dos veces.
    const usados = new Set<string>();
    let yaHayBase = false;
    for (let c = 0; c < nCarbo; c++) {
      const disponibles = poolCarbo.filter(
        (a) => !usados.has(familiaDe(a)) && !(yaHayBase && a.plato === "base")
      );
      const el = elegirAlimento(disponibles, "carbo", r.objetivo, semilla + 1 + c * 5, ctx);
      if (!el) break;
      usados.add(familiaDe(el));
      if (el.plato === "base") yaHayBase = true;
      slots.push({ rol: "carbo", alimento: el, gramos: 0 });
    }

    // --- Grasa: nunca en las comidas peri-entreno. Si la dosis es grande se
    // parte en dos fuentes: 80 g de almendras en un solo plato no es un plato.
    if (!esPeri && r.objetivo.grasas > 3) {
      const poolGrasa = delMomento(base.grasa, momento, esPeri);
      const grasa = elegirAlimento(poolGrasa, "grasa", r.objetivo, semilla + 2, ctx);
      if (grasa) {
        slots.push({ rol: "grasa", alimento: grasa, gramos: 0 });
        // Con los topes de porción realistas, una sola fuente no alcanza cuando
        // el objetivo de grasa es alto: 60 g de grasa no salen de un puñado.
        const extras = r.objetivo.grasas > 60 ? 2 : r.objetivo.grasas > 25 ? 1 : 0;
        const yaUsadas = new Set([familiaDe(grasa)]);
        for (let x = 0; x < extras; x++) {
          const otra = poolGrasa.filter((a) => !yaUsadas.has(familiaDe(a)));
          const extra = elegirAlimento(otra, "grasa", r.objetivo, semilla + 9 + x * 4, ctx);
          if (!extra) break;
          yaUsadas.add(familiaDe(extra));
          slots.push({ rol: "grasa", alimento: extra, gramos: 0 });
        }
      }
    }

    // --- Verdura: en almuerzo y cena siempre, y de estación. Si la comida cae
    // pegada al entrenamiento se reduce la porción y se eligen las de menos
    // fibra, pero no se saca: un plato principal sin verdura no es un plato.
    if (esPrincipal) {
      let verduras = seguro(
        base.vegetal.filter((a) => enEstacion(a, ctx.mes)),
        base.vegetal
      );
      if (esPeri) verduras = seguro(verduras.filter((a) => a.fibra <= 2), verduras);
      verduras = seguro(verduras.filter((a) => !ctx.usadosHoy.has(familiaDe(a))), verduras);
      const veg = verduras[Math.abs(semilla + 4) % Math.max(1, verduras.length)];
      if (veg) {
        const porcion = esPeri ? 120 : 200;
        slots.push({ rol: "vegetal", alimento: veg, fijo: porcion, gramos: porcion });
      }
    }

    // --- Fruta: en desayuno, colaciones y comidas peri. De estación.
    if (!esPrincipal || esPeri) {
      let frutas = seguro(
        base.fruta.filter((a) => enEstacion(a, ctx.mes)),
        base.fruta
      );
      if (esPeri) frutas = seguro(frutas.filter((f) => f.peri), frutas);
      frutas = seguro(frutas.filter((a) => !ctx.usadosHoy.has(familiaDe(a))), frutas);
      const fruta = frutas[Math.abs(semilla + 5) % Math.max(1, frutas.length)];
      if (fruta)
        slots.push({
          rol: "fruta",
          alimento: fruta,
          fijo: fruta.medida.gramos,
          gramos: fruta.medida.gramos,
        });
    }

    for (const s of slots) ctx.usadosHoy.add(familiaDe(s.alimento));

    resolver(slots, r.objetivo);
    return { r, slots };
  });

  // ---- 2. Ajustar contra el total del día, sacar las migajas que queden, y
  // volver a ajustar: lo que se descartó tiene que reabsorberlo el resto, si no
  // el día termina por debajo del objetivo. Un slot en cero se queda en cero,
  // porque el reparto es proporcional a lo que cada uno ya aporta.
  const porComida = armadas.map((a) => a.slots);
  reconciliar(porComida, total);
  for (const slots of porComida) limpiarMigajas(slots);
  reconciliar(porComida, total);

  // ---- 3. Materializar
  return armadas.map(({ r, slots }) => {
    const alimentos: AlimentoPorcion[] = [];
    for (const s of slots) {
      const g = redondear(s.alimento, s.gramos);
      if (g < 5) continue;
      alimentos.push({
        nombre: s.alimento.nombre,
        gramos: g,
        medidaCasera: medidaCasera(s.alimento, g),
        kcal: Math.round((s.alimento.kcal * g) / 100),
        proteina: Math.round((s.alimento.p * g) / 10) / 10,
        carbos: Math.round((s.alimento.c * g) / 10) / 10,
        grasas: Math.round((s.alimento.g * g) / 10) / 10,
      });
    }

    const macros: Macros = {
      kcal: alimentos.reduce((a, x) => a + x.kcal, 0),
      proteina: Math.round(alimentos.reduce((a, x) => a + x.proteina, 0)),
      carbos: Math.round(alimentos.reduce((a, x) => a + x.carbos, 0)),
      grasas: Math.round(alimentos.reduce((a, x) => a + x.grasas, 0)),
    };

    return {
      nombre: r.nombre,
      hora: r.hora,
      proposito: r.proposito,
      alimentos,
      macros,
      porque: r.porque,
    };
  });
}

/**
 * Pasada final sobre el día completo.
 *
 * El reparto por comida es un reparto teórico: en la práctica hay comidas que no
 * pueden absorber lo que les toca (una comida peri-entreno no lleva grasa, una
 * fuente proteica vegetal arrastra hidratos de más). Esta pasada mira el total
 * del día y redistribuye las diferencias entre las comidas que sí tienen margen.
 */
function reconciliar(porComida: Slot[][], total: Macros): void {
  const todos = porComida.flat();

  for (let pasada = 0; pasada < 4; pasada++) {
    for (const rol of ["proteina", "carbo", "grasa"] as const) {
      const clave = NUTRIENTE[rol];
      const objetivo = rol === "proteina" ? total.proteina : rol === "carbo" ? total.carbos : total.grasas;
      const actual = todos.reduce((a, s) => a + (s.alimento[clave] * s.gramos) / 100, 0);
      let diff = objetivo - actual;
      if (Math.abs(diff) < 1.5) continue;

      const ajustables = todos.filter(
        (s) => s.rol === rol && s.fijo === undefined && s.alimento[clave] > 0
      );
      if (ajustables.length === 0) continue;

      // Se reparte proporcionalmente a lo que cada slot ya aporta, para no
      // deformar la comida: el que ya lleva más, absorbe más del ajuste.
      const base = ajustables.reduce((a, s) => a + s.gramos, 0);
      for (const s of ajustables) {
        if (Math.abs(diff) < 0.5) break;
        const cuota = base > 0 ? s.gramos / base : 1 / ajustables.length;
        const deltaNutriente = diff * cuota;
        const deltaGramos = (deltaNutriente * 100) / s.alimento[clave];
        const nuevo = Math.max(0, Math.min(topeGramos(s.alimento), s.gramos + deltaGramos));
        diff -= ((nuevo - s.gramos) * s.alimento[clave]) / 100;
        s.gramos = nuevo;
      }
    }
  }
}

/** Porción mínima por debajo de la cual el alimento deja de ser una porción. */
function minPorcion(a: Alimento): number {
  if (a.categoria === "grasa") return a.id.startsWith("aceite") ? 4 : 10;
  if (a.categoria === "carbo") return 25;
  if (a.categoria === "proteina") return a.p >= 50 ? 12 : 40;
  return 20;
}

/**
 * "Papa 10 g" o "polenta 20 g" no son guarniciones, son restos que el solver
 * dejó al repartir. Se eliminan pasando su aporte al alimento hermano más
 * grande del mismo rol, para no perder los macros por el camino.
 */
function limpiarMigajas(slots: Slot[]): void {
  for (const rol of ["carbo", "proteina", "grasa"] as const) {
    const clave = NUTRIENTE[rol];
    const propios = slots.filter((s) => s.rol === rol && s.fijo === undefined);

    for (const s of propios) {
      if (s.gramos <= 0 || s.gramos >= minPorcion(s.alimento)) continue;
      const aporte = (s.alimento[clave] * s.gramos) / 100;
      const otros = propios.filter((o) => o !== s && o.gramos > 0 && o.alimento[clave] > 0);

      if (otros.length === 0) {
        // No hay hermano al que pasarle el aporte. Si es marginal se descarta:
        // 5 g de arroz no son una guarnición. Si no, se deja como está.
        if (aporte < 8) s.gramos = 0;
        continue;
      }

      const destino = otros.reduce((a, b) => (b.gramos > a.gramos ? b : a));
      s.gramos = 0;
      destino.gramos = Math.min(
        topeGramos(destino.alimento),
        destino.gramos + (aporte * 100) / destino.alimento[clave]
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Presentación
// ---------------------------------------------------------------------------

function medidaCasera(a: Alimento, gramos: number): string {
  if (a.id === "huevo") {
    const u = Math.round(gramos / 55);
    return u === 1 ? "1 huevo" : `${u} huevos`;
  }
  if (a.id === "clara") {
    const u = Math.round(gramos / 33);
    return u === 1 ? "1 clara" : `${u} claras`;
  }
  const ratio = gramos / a.medida.gramos;
  const r = Math.round(ratio * 2) / 2;
  if (r <= 0) return "—";
  const txt = a.medida.texto;
  if (Math.abs(r - 1) < 0.01) return `≈ ${txt}`;
  const m = txt.match(/^([\d/.,]+)\s+(.*)$/);
  if (m) {
    const crudo = m[1].replace(",", ".");
    const base = crudo.includes("/")
      ? Number(crudo.split("/")[0]) / Number(crudo.split("/")[1])
      : parseFloat(crudo);
    if (Number.isFinite(base) && base > 0) return `≈ ${formatNum(base * r)} ${m[2]}`;
  }
  return `≈ ${formatNum(r)} × ${txt}`;
}

function formatNum(n: number): string {
  const r = Math.round(n * 2) / 2;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function redondear(a: Alimento, gramos: number): number {
  if (a.id === "huevo") return Math.max(0, Math.round(gramos / 55)) * 55;
  if (a.id === "clara") return Math.max(0, Math.round(gramos / 33)) * 33;
  if (a.categoria === "grasa") return Math.round(gramos);
  return Math.round(gramos / 5) * 5;
}
