import type { PatronDieta, Restriccion } from "./types";

/**
 * Base de alimentos, orientada a la mesa argentina.
 *
 * CONVENCIÓN DE PESADO (importante para que los gramos sean reales):
 *  - Carnes, pescados y huevos: peso EN CRUDO.
 *  - Cereales, legumbres y pastas: peso EN SECO.
 *  - Verduras y frutas: peso limpio, sin cáscara ni carozo.
 *  - Cuando un alimento se pesa cocido, el nombre lo aclara.
 *
 * Los macros son por 100 g, redondeados desde tablas de composición
 * (SARA - Argentina, USDA, BEDCA). Variaciones de ±5% entre marcas son normales
 * y no cambian el resultado del plan.
 *
 * TEMPORADA: meses (1-12) en que el producto está en estación en Argentina.
 * Vacío o ausente = se consigue todo el año. Comprar en estación es más barato
 * y el producto tiene mejor sabor y densidad de nutrientes.
 */

export type Origen = "carne" | "pescado" | "huevo" | "lacteo" | "vegetal";

export type Categoria =
  | "proteina"
  | "carbo"
  | "grasa"
  | "vegetal"
  | "fruta"
  | "bebida";

/** En qué comida del día tiene sentido que aparezca este alimento. */
export type Momento = "desayuno" | "principal" | "colacion";

export interface Alimento {
  id: string;
  nombre: string;
  categoria: Categoria;
  origen: Origen;
  /** por 100 g */
  kcal: number;
  p: number;
  c: number;
  g: number;
  fibra: number;
  /** etiquetas que EXCLUYEN el alimento si el atleta las marcó */
  contiene: Restriccion[];
  /** momentos del día en los que encaja culturalmente */
  momentos: Momento[];
  /**
   * Agrupa variantes del mismo alimento. Sin esto, avena común y avena sin
   * gluten son dos ids distintos y pueden caer juntas en el mismo plato, que en
   * la mesa es la misma cosa dos veces. Por defecto cada alimento es su propia
   * familia.
   */
  familia?: string;
  /**
   * Rol del alimento en el plato. Sólo aplica a la categoría `carbo`.
   *
   * `base` es el plato principal de hidratos: arroz, fideos, polenta, quinoa,
   * avena. Entra **uno solo por comida** — cumplir los macros con arroz más
   * fideos más polenta es correcto en la planilla y absurdo en la mesa.
   *
   * `acompana` sí puede convivir con un base: pan y galletas en la mesa junto a
   * un plato son normales. Sin valor (miel, dextrosa) no tiene restricción.
   */
  plato?: "base" | "acompana";
  /** meses en estación en Argentina; vacío = todo el año */
  temporada?: number[];
  /** referencia de medida casera y su peso */
  medida: { gramos: number; texto: string };
  /**
   * Porción máxima creíble en una sola comida, en gramos.
   * Sin esto el solver alcanza los macros con cantidades que nadie sirve en un
   * plato: 60 g de lino molido, medio litro de aceite, 300 g de queso. El lino
   * y la chía son condimentos; el aceite se mide en cucharadas.
   */
  maxPorcion?: number;
  /** apto para consumo peri-entreno: digestión rápida, baja fibra y grasa */
  peri: boolean;
  /**
   * Sólo tiene sentido alrededor del entrenamiento. La dextrosa es un
   * suplemento deportivo, no un desayuno.
   */
  soloPeri?: boolean;
  /** 1 = económico, 2 = intermedio, 3 = caro */
  costo: 1 | 2 | 3;
  /** minutos de preparación aproximados */
  prep: number;
}

const TODO_EL_DIA: Momento[] = ["desayuno", "principal", "colacion"];
const PRINCIPAL: Momento[] = ["principal"];
const DESAYUNO_COLACION: Momento[] = ["desayuno", "colacion"];

// Estaciones en el hemisferio sur.
const VERANO = [12, 1, 2];
const OTONO = [3, 4, 5];
const INVIERNO = [6, 7, 8];

export const ALIMENTOS: Alimento[] = [
  // ------------------------------------------------------ PROTEÍNAS · CARNES
  { id: "pollo", nombre: "Pechuga de pollo (cruda)", categoria: "proteina", origen: "carne", kcal: 120, p: 22.5, c: 0, g: 2.6, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 pechuga chica" }, peri: false, costo: 2, prep: 15 },
  { id: "pollo-muslo", nombre: "Pata muslo de pollo sin piel (cruda)", categoria: "proteina", origen: "carne", kcal: 134, p: 19.8, c: 0, g: 5.9, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 160, texto: "1 pata muslo" }, peri: false, costo: 1, prep: 35 },
  { id: "nalga", nombre: "Nalga o cuadrada para milanesa (cruda)", categoria: "proteina", origen: "carne", kcal: 135, p: 21.5, c: 0, g: 5.0, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "2 milanesas" }, peri: false, costo: 2, prep: 20 },
  { id: "picada", nombre: "Carne picada magra (cruda)", categoria: "proteina", origen: "carne", kcal: 137, p: 21.4, c: 0, g: 5.4, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 porción" }, peri: false, costo: 1, prep: 12 },
  { id: "roast-beef", nombre: "Roast beef o paleta (cruda)", categoria: "proteina", origen: "carne", kcal: 143, p: 21.0, c: 0, g: 6.2, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 bife" }, peri: false, costo: 2, prep: 15 },
  { id: "higado", nombre: "Hígado de vaca (crudo)", categoria: "proteina", origen: "carne", kcal: 135, p: 20.4, c: 3.9, g: 3.6, fibra: 0, contiene: [], momentos: PRINCIPAL, maxPorcion: 180, medida: { gramos: 120, texto: "1 bife chico" }, peri: false, costo: 1, prep: 12 },
  { id: "pavo", nombre: "Pechuga de pavo (cruda)", categoria: "proteina", origen: "carne", kcal: 111, p: 24.6, c: 0, g: 1.0, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 filete" }, peri: false, costo: 3, prep: 15 },
  { id: "cerdo", nombre: "Lomo o carré de cerdo (crudo)", categoria: "proteina", origen: "carne", kcal: 143, p: 21.5, c: 0, g: 5.9, fibra: 0, contiene: ["cerdo"], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 medallón grande" }, peri: false, costo: 2, prep: 18 },

  // ---------------------------------------------------- PROTEÍNAS · PESCADOS
  { id: "merluza", nombre: "Merluza (cruda)", categoria: "proteina", origen: "pescado", kcal: 90, p: 18.0, c: 0, g: 1.8, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 filet" }, peri: false, costo: 2, prep: 12 },
  { id: "caballa", nombre: "Caballa en lata al natural (escurrida)", categoria: "proteina", origen: "pescado", kcal: 155, p: 23.9, c: 0, g: 6.3, fibra: 0, contiene: [], momentos: PRINCIPAL, maxPorcion: 180, medida: { gramos: 120, texto: "1 lata escurrida" }, peri: false, costo: 1, prep: 1 },
  { id: "atun", nombre: "Atún en lata al natural (escurrido)", categoria: "proteina", origen: "pescado", kcal: 116, p: 25.5, c: 0, g: 1.0, fibra: 0, contiene: [], momentos: ["principal", "colacion"], maxPorcion: 180, medida: { gramos: 120, texto: "1 lata escurrida" }, peri: false, costo: 2, prep: 1 },
  { id: "salmon", nombre: "Salmón rosado (crudo)", categoria: "proteina", origen: "pescado", kcal: 208, p: 20.4, c: 0, g: 13.4, fibra: 0, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 porción" }, peri: false, costo: 3, prep: 15 },
  { id: "langostinos", nombre: "Langostinos (crudos)", categoria: "proteina", origen: "pescado", kcal: 85, p: 20.1, c: 0, g: 0.5, fibra: 0, contiene: ["mariscos"], momentos: PRINCIPAL, medida: { gramos: 120, texto: "1 porción" }, peri: false, costo: 3, prep: 8 },

  // ------------------------------------------------- PROTEÍNAS · HUEVO Y LÁCTEOS
  { id: "huevo", nombre: "Huevo entero", categoria: "proteina", origen: "huevo", kcal: 143, p: 12.6, c: 0.7, g: 9.5, fibra: 0, contiene: ["huevo"], momentos: ["desayuno", "principal"], maxPorcion: 220, medida: { gramos: 55, texto: "1 huevo mediano" }, peri: false, costo: 1, prep: 8 },
  { id: "clara", nombre: "Clara de huevo", categoria: "proteina", origen: "huevo", kcal: 52, p: 10.9, c: 0.7, g: 0.2, fibra: 0, contiene: ["huevo"], momentos: ["desayuno"], maxPorcion: 200, medida: { gramos: 33, texto: "1 clara" }, peri: true, costo: 1, prep: 6 },
  { id: "yogur-griego", nombre: "Yogur griego natural sin azúcar", categoria: "proteina", origen: "lacteo", kcal: 59, p: 10.0, c: 3.6, g: 0.4, fibra: 0, contiene: ["lactosa"], momentos: DESAYUNO_COLACION, maxPorcion: 350, familia: "yogur", medida: { gramos: 170, texto: "1 pote" }, peri: true, costo: 2, prep: 0 },
  { id: "yogur-natural", nombre: "Yogur natural entero", categoria: "proteina", origen: "lacteo", kcal: 61, p: 3.5, c: 4.7, g: 3.3, fibra: 0, contiene: ["lactosa"], momentos: DESAYUNO_COLACION, maxPorcion: 350, familia: "yogur", medida: { gramos: 190, texto: "1 pote" }, peri: false, costo: 1, prep: 0 },
  { id: "ricota", nombre: "Ricota descremada", categoria: "proteina", origen: "lacteo", kcal: 98, p: 11.1, c: 3.4, g: 4.3, fibra: 0, contiene: ["lactosa"], momentos: TODO_EL_DIA, maxPorcion: 200, medida: { gramos: 100, texto: "4 cucharadas" }, peri: false, costo: 1, prep: 0 },
  { id: "queso-untable", nombre: "Queso untable descremado", categoria: "proteina", origen: "lacteo", kcal: 130, p: 11.0, c: 4.0, g: 7.5, fibra: 0, contiene: ["lactosa"], momentos: DESAYUNO_COLACION, maxPorcion: 60, medida: { gramos: 30, texto: "2 cucharadas" }, peri: false, costo: 1, prep: 0 },
  { id: "queso-cremoso", nombre: "Queso cremoso o port salut light", categoria: "proteina", origen: "lacteo", kcal: 250, p: 24.0, c: 2.0, g: 16.0, fibra: 0, contiene: ["lactosa"], momentos: TODO_EL_DIA, maxPorcion: 80, medida: { gramos: 30, texto: "1 feta gruesa" }, peri: false, costo: 2, prep: 0 },
  { id: "leche-desc", nombre: "Leche descremada", categoria: "bebida", origen: "lacteo", kcal: 35, p: 3.4, c: 5.0, g: 0.1, fibra: 0, contiene: ["lactosa"], momentos: DESAYUNO_COLACION, maxPorcion: 400, medida: { gramos: 200, texto: "1 taza" }, peri: true, costo: 1, prep: 0 },
  { id: "whey", nombre: "Proteína de suero (whey)", categoria: "proteina", origen: "lacteo", kcal: 380, p: 78.0, c: 8.0, g: 5.0, fibra: 0, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 60, familia: "polvo", medida: { gramos: 30, texto: "1 scoop" }, peri: true, costo: 2, prep: 1 },

  // ------------------------------------------------- PROTEÍNAS · VEGETALES
  { id: "prot-vegetal", nombre: "Proteína vegetal (arveja + arroz)", categoria: "proteina", origen: "vegetal", kcal: 370, p: 75.0, c: 8.0, g: 4.0, fibra: 2.0, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 60, familia: "polvo", medida: { gramos: 30, texto: "1 scoop" }, peri: true, costo: 2, prep: 1 },
  { id: "lentejas", nombre: "Lentejas (secas)", categoria: "proteina", origen: "vegetal", kcal: 352, p: 24.6, c: 63.4, g: 1.1, fibra: 10.7, contiene: ["alto-fodmap"], momentos: PRINCIPAL, temporada: [...OTONO, ...INVIERNO], medida: { gramos: 80, texto: "1/2 taza seca" }, peri: false, costo: 1, prep: 35 },
  { id: "porotos", nombre: "Porotos (secos)", categoria: "proteina", origen: "vegetal", kcal: 341, p: 21.6, c: 62.4, g: 1.4, fibra: 15.5, contiene: ["alto-fodmap"], momentos: PRINCIPAL, temporada: [...OTONO, ...INVIERNO], medida: { gramos: 80, texto: "1/2 taza seca" }, peri: false, costo: 1, prep: 45 },
  { id: "garbanzos", nombre: "Garbanzos (secos)", categoria: "proteina", origen: "vegetal", kcal: 364, p: 19.3, c: 60.7, g: 6.0, fibra: 10.6, contiene: ["alto-fodmap"], momentos: PRINCIPAL, medida: { gramos: 80, texto: "1/2 taza seca" }, peri: false, costo: 1, prep: 45 },
  { id: "arvejas-secas", nombre: "Arvejas partidas (secas)", categoria: "proteina", origen: "vegetal", kcal: 341, p: 24.6, c: 60.0, g: 1.2, fibra: 25.5, contiene: ["alto-fodmap"], momentos: PRINCIPAL, temporada: INVIERNO, medida: { gramos: 80, texto: "1/2 taza seca" }, peri: false, costo: 1, prep: 40 },
  { id: "soja-text", nombre: "Soja texturizada (seca)", categoria: "proteina", origen: "vegetal", kcal: 330, p: 50.0, c: 30.0, g: 1.5, fibra: 13.0, contiene: ["soja"], momentos: PRINCIPAL, maxPorcion: 90, medida: { gramos: 40, texto: "1 taza seca" }, peri: false, costo: 1, prep: 15 },
  { id: "tofu", nombre: "Tofu firme", categoria: "proteina", origen: "vegetal", kcal: 144, p: 15.8, c: 3.9, g: 8.7, fibra: 2.3, contiene: ["soja"], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 bloque chico" }, peri: false, costo: 2, prep: 12 },
  { id: "seitan", nombre: "Seitán", categoria: "proteina", origen: "vegetal", kcal: 141, p: 25.0, c: 14.0, g: 1.9, fibra: 0.6, contiene: ["gluten"], momentos: PRINCIPAL, medida: { gramos: 120, texto: "1 porción" }, peri: false, costo: 2, prep: 10 },

  // -------------------------------------------------------- CARBOHIDRATOS
  { id: "arroz-blanco", plato: "base", nombre: "Arroz blanco (seco)", categoria: "carbo", origen: "vegetal", kcal: 360, p: 6.6, c: 79.3, g: 0.6, fibra: 1.3, contiene: [], momentos: PRINCIPAL, maxPorcion: 150, familia: "arroz", medida: { gramos: 70, texto: "1/3 taza seca" }, peri: true, costo: 1, prep: 18 },
  { id: "arroz-integral", plato: "base", nombre: "Arroz integral (seco)", categoria: "carbo", origen: "vegetal", kcal: 362, p: 7.5, c: 76.2, g: 2.7, fibra: 3.5, contiene: [], momentos: PRINCIPAL, maxPorcion: 150, familia: "arroz", medida: { gramos: 70, texto: "1/3 taza seca" }, peri: false, costo: 1, prep: 35 },
  { id: "fideos", plato: "base", nombre: "Fideos secos", categoria: "carbo", origen: "vegetal", kcal: 371, p: 13.0, c: 74.7, g: 1.5, fibra: 3.2, contiene: ["gluten", "alto-fodmap"], momentos: PRINCIPAL, maxPorcion: 150, familia: "fideos", medida: { gramos: 80, texto: "1 plato seco" }, peri: true, costo: 1, prep: 12 },
  { id: "fideos-sg", plato: "base", nombre: "Fideos de arroz o maíz sin gluten (secos)", categoria: "carbo", origen: "vegetal", kcal: 364, p: 6.0, c: 80.0, g: 1.4, fibra: 1.8, contiene: [], momentos: PRINCIPAL, maxPorcion: 150, familia: "fideos", medida: { gramos: 80, texto: "1 plato seco" }, peri: true, costo: 2, prep: 10 },
  { id: "papa", plato: "base", nombre: "Papa (cruda, pelada)", categoria: "carbo", origen: "vegetal", kcal: 77, p: 2.0, c: 17.5, g: 0.1, fibra: 2.2, contiene: [], momentos: PRINCIPAL, medida: { gramos: 180, texto: "1 papa mediana" }, peri: true, costo: 1, prep: 25 },
  { id: "batata", plato: "base", nombre: "Batata (cruda, pelada)", categoria: "carbo", origen: "vegetal", kcal: 86, p: 1.6, c: 20.1, g: 0.1, fibra: 3.0, contiene: [], momentos: PRINCIPAL, temporada: [...OTONO, ...INVIERNO], medida: { gramos: 180, texto: "1 batata mediana" }, peri: true, costo: 1, prep: 30 },
  { id: "polenta", plato: "base", nombre: "Polenta (seca)", categoria: "carbo", origen: "vegetal", kcal: 362, p: 8.1, c: 79.0, g: 1.6, fibra: 3.9, contiene: [], momentos: PRINCIPAL, temporada: [...OTONO, ...INVIERNO], maxPorcion: 120, medida: { gramos: 60, texto: "1/2 taza seca" }, peri: true, costo: 1, prep: 8 },
  { id: "avena", plato: "base", nombre: "Avena arrollada (cruda)", categoria: "carbo", origen: "vegetal", kcal: 389, p: 16.9, c: 66.3, g: 6.9, fibra: 10.6, contiene: ["gluten"], momentos: DESAYUNO_COLACION, maxPorcion: 100, familia: "avena", medida: { gramos: 40, texto: "4 cucharadas" }, peri: false, costo: 1, prep: 5 },
  { id: "avena-sg", plato: "base", nombre: "Avena arrollada sin gluten certificada (cruda)", categoria: "carbo", origen: "vegetal", kcal: 389, p: 16.9, c: 66.3, g: 6.9, fibra: 10.6, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 100, familia: "avena", medida: { gramos: 40, texto: "4 cucharadas" }, peri: false, costo: 2, prep: 5 },
  { id: "pan-frances", plato: "acompana", nombre: "Pan francés o flauta", categoria: "carbo", origen: "vegetal", kcal: 277, p: 8.5, c: 55.0, g: 2.2, fibra: 2.5, contiene: ["gluten", "alto-fodmap"], momentos: DESAYUNO_COLACION, maxPorcion: 120, familia: "pan", medida: { gramos: 50, texto: "1 rodaja gruesa" }, peri: true, costo: 1, prep: 0 },
  { id: "pan-integral", plato: "acompana", nombre: "Pan integral", categoria: "carbo", origen: "vegetal", kcal: 247, p: 13.0, c: 41.3, g: 3.4, fibra: 7.0, contiene: ["gluten", "alto-fodmap"], momentos: DESAYUNO_COLACION, maxPorcion: 120, familia: "pan", medida: { gramos: 30, texto: "1 rebanada" }, peri: false, costo: 2, prep: 0 },
  { id: "pan-sg", plato: "acompana", nombre: "Pan sin gluten", categoria: "carbo", origen: "vegetal", kcal: 265, p: 5.0, c: 47.0, g: 5.5, fibra: 3.5, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 120, familia: "pan", medida: { gramos: 30, texto: "1 rebanada" }, peri: false, costo: 3, prep: 0 },
  { id: "galletas-agua", plato: "acompana", nombre: "Galletitas de agua", categoria: "carbo", origen: "vegetal", kcal: 411, p: 10.0, c: 72.0, g: 9.0, fibra: 2.8, contiene: ["gluten"], momentos: DESAYUNO_COLACION, maxPorcion: 60, familia: "galletas", medida: { gramos: 8, texto: "1 galletita" }, peri: false, costo: 1, prep: 0 },
  { id: "galletas-arroz", plato: "acompana", nombre: "Galletas de arroz", categoria: "carbo", origen: "vegetal", kcal: 387, p: 8.0, c: 81.5, g: 3.0, fibra: 3.0, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 60, familia: "galletas", medida: { gramos: 9, texto: "1 galleta" }, peri: true, costo: 2, prep: 0 },
  { id: "quinoa", plato: "base", nombre: "Quinoa (seca)", categoria: "carbo", origen: "vegetal", kcal: 368, p: 14.1, c: 64.2, g: 6.1, fibra: 7.0, contiene: [], momentos: PRINCIPAL, maxPorcion: 120, medida: { gramos: 70, texto: "1/3 taza seca" }, peri: false, costo: 3, prep: 18 },
  { id: "miel", nombre: "Miel", categoria: "carbo", origen: "vegetal", kcal: 304, p: 0.3, c: 82.4, g: 0, fibra: 0, contiene: ["alto-fodmap"], momentos: DESAYUNO_COLACION, maxPorcion: 40, medida: { gramos: 21, texto: "1 cucharada" }, peri: true, costo: 2, prep: 0 },
  { id: "dextrosa", nombre: "Dextrosa o maltodextrina", categoria: "carbo", origen: "vegetal", kcal: 385, p: 0, c: 96.0, g: 0, fibra: 0, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 60, medida: { gramos: 30, texto: "3 cucharadas" }, peri: true, soloPeri: true, costo: 1, prep: 0 },

  // ---------------------------------------------------------------- FRUTAS
  { id: "banana", nombre: "Banana", categoria: "fruta", origen: "vegetal", kcal: 89, p: 1.1, c: 22.8, g: 0.3, fibra: 2.6, contiene: [], momentos: TODO_EL_DIA, medida: { gramos: 110, texto: "1 banana mediana" }, peri: true, costo: 1, prep: 0 },
  { id: "manzana", nombre: "Manzana", categoria: "fruta", origen: "vegetal", kcal: 52, p: 0.3, c: 13.8, g: 0.2, fibra: 2.4, contiene: ["alto-fodmap"], momentos: TODO_EL_DIA, temporada: [2, 3, 4, 5, 6, 7, 8], medida: { gramos: 150, texto: "1 manzana mediana" }, peri: false, costo: 1, prep: 0 },
  { id: "pera", nombre: "Pera", categoria: "fruta", origen: "vegetal", kcal: 57, p: 0.4, c: 15.2, g: 0.1, fibra: 3.1, contiene: ["alto-fodmap"], momentos: TODO_EL_DIA, temporada: [1, 2, 3, 4, 5, 6], medida: { gramos: 160, texto: "1 pera" }, peri: false, costo: 1, prep: 0 },
  { id: "naranja", nombre: "Naranja", categoria: "fruta", origen: "vegetal", kcal: 47, p: 0.9, c: 11.8, g: 0.1, fibra: 2.4, contiene: [], momentos: TODO_EL_DIA, temporada: [5, 6, 7, 8, 9, 10], medida: { gramos: 150, texto: "1 naranja" }, peri: false, costo: 1, prep: 0 },
  { id: "mandarina", nombre: "Mandarina", categoria: "fruta", origen: "vegetal", kcal: 53, p: 0.8, c: 13.3, g: 0.3, fibra: 1.8, contiene: [], momentos: TODO_EL_DIA, temporada: [4, 5, 6, 7, 8, 9], medida: { gramos: 100, texto: "1 mandarina" }, peri: false, costo: 1, prep: 0 },
  { id: "durazno", nombre: "Durazno", categoria: "fruta", origen: "vegetal", kcal: 39, p: 0.9, c: 9.5, g: 0.3, fibra: 1.5, contiene: [], momentos: TODO_EL_DIA, temporada: [11, 12, 1, 2, 3], medida: { gramos: 140, texto: "1 durazno" }, peri: false, costo: 1, prep: 0 },
  { id: "ciruela", nombre: "Ciruela", categoria: "fruta", origen: "vegetal", kcal: 46, p: 0.7, c: 11.4, g: 0.3, fibra: 1.4, contiene: ["alto-fodmap"], momentos: TODO_EL_DIA, temporada: [12, 1, 2, 3], medida: { gramos: 70, texto: "1 ciruela" }, peri: false, costo: 1, prep: 0 },
  { id: "uva", nombre: "Uva", categoria: "fruta", origen: "vegetal", kcal: 69, p: 0.7, c: 18.1, g: 0.2, fibra: 0.9, contiene: [], momentos: TODO_EL_DIA, temporada: [1, 2, 3, 4], medida: { gramos: 150, texto: "1 racimo chico" }, peri: true, costo: 2, prep: 0 },
  { id: "frutillas", nombre: "Frutillas", categoria: "fruta", origen: "vegetal", kcal: 32, p: 0.7, c: 7.7, g: 0.3, fibra: 2.0, contiene: [], momentos: TODO_EL_DIA, temporada: [8, 9, 10, 11, 12], medida: { gramos: 150, texto: "1 taza" }, peri: false, costo: 2, prep: 2 },
  { id: "sandia", nombre: "Sandía", categoria: "fruta", origen: "vegetal", kcal: 30, p: 0.6, c: 7.6, g: 0.2, fibra: 0.4, contiene: ["alto-fodmap"], momentos: TODO_EL_DIA, temporada: VERANO, medida: { gramos: 200, texto: "1 rodaja" }, peri: true, costo: 1, prep: 2 },
  { id: "melon", nombre: "Melón", categoria: "fruta", origen: "vegetal", kcal: 34, p: 0.8, c: 8.2, g: 0.2, fibra: 0.9, contiene: [], momentos: TODO_EL_DIA, temporada: VERANO, medida: { gramos: 200, texto: "2 rodajas" }, peri: true, costo: 1, prep: 2 },
  { id: "kiwi", nombre: "Kiwi", categoria: "fruta", origen: "vegetal", kcal: 61, p: 1.1, c: 14.7, g: 0.5, fibra: 3.0, contiene: [], momentos: TODO_EL_DIA, temporada: [4, 5, 6, 7, 8], medida: { gramos: 75, texto: "1 kiwi" }, peri: false, costo: 2, prep: 0 },
  { id: "pasas", nombre: "Pasas de uva", categoria: "fruta", origen: "vegetal", kcal: 299, p: 3.1, c: 79.2, g: 0.5, fibra: 3.7, contiene: ["alto-fodmap"], momentos: DESAYUNO_COLACION, maxPorcion: 60, medida: { gramos: 30, texto: "1 puñado" }, peri: true, costo: 2, prep: 0 },

  // -------------------------------------------------------------- VEGETALES
  { id: "lechuga", nombre: "Lechuga", categoria: "vegetal", origen: "vegetal", kcal: 15, p: 1.4, c: 2.9, g: 0.2, fibra: 1.3, contiene: [], momentos: PRINCIPAL, medida: { gramos: 80, texto: "2 tazas" }, peri: false, costo: 1, prep: 3 },
  { id: "tomate", nombre: "Tomate", categoria: "vegetal", origen: "vegetal", kcal: 18, p: 0.9, c: 3.9, g: 0.2, fibra: 1.2, contiene: [], momentos: PRINCIPAL, temporada: [11, 12, 1, 2, 3, 4], medida: { gramos: 120, texto: "1 tomate" }, peri: false, costo: 1, prep: 2 },
  { id: "zanahoria", nombre: "Zanahoria", categoria: "vegetal", origen: "vegetal", kcal: 41, p: 0.9, c: 9.6, g: 0.2, fibra: 2.8, contiene: [], momentos: PRINCIPAL, medida: { gramos: 120, texto: "1 zanahoria" }, peri: false, costo: 1, prep: 5 },
  { id: "zapallo", nombre: "Zapallo o calabaza", categoria: "vegetal", origen: "vegetal", kcal: 26, p: 1.0, c: 6.5, g: 0.1, fibra: 0.5, contiene: [], momentos: PRINCIPAL, temporada: [...OTONO, ...INVIERNO], medida: { gramos: 200, texto: "1 taza" }, peri: false, costo: 1, prep: 25 },
  { id: "zapallito", nombre: "Zapallito", categoria: "vegetal", origen: "vegetal", kcal: 17, p: 1.2, c: 3.1, g: 0.3, fibra: 1.0, contiene: [], momentos: PRINCIPAL, temporada: [10, 11, 12, 1, 2, 3], medida: { gramos: 150, texto: "2 zapallitos" }, peri: false, costo: 1, prep: 12 },
  { id: "acelga", nombre: "Acelga", categoria: "vegetal", origen: "vegetal", kcal: 19, p: 1.8, c: 3.7, g: 0.2, fibra: 1.6, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 atado chico" }, peri: false, costo: 1, prep: 10 },
  { id: "espinaca", nombre: "Espinaca", categoria: "vegetal", origen: "vegetal", kcal: 23, p: 2.9, c: 3.6, g: 0.4, fibra: 2.2, contiene: [], momentos: PRINCIPAL, temporada: [4, 5, 6, 7, 8, 9], medida: { gramos: 100, texto: "2 tazas crudas" }, peri: false, costo: 2, prep: 5 },
  { id: "brocoli", nombre: "Brócoli", categoria: "vegetal", origen: "vegetal", kcal: 34, p: 2.8, c: 6.6, g: 0.4, fibra: 2.6, contiene: [], momentos: PRINCIPAL, temporada: [4, 5, 6, 7, 8, 9], medida: { gramos: 150, texto: "1 taza" }, peri: false, costo: 2, prep: 10 },
  { id: "repollo", nombre: "Repollo", categoria: "vegetal", origen: "vegetal", kcal: 25, p: 1.3, c: 5.8, g: 0.1, fibra: 2.5, contiene: [], momentos: PRINCIPAL, temporada: [...OTONO, ...INVIERNO], medida: { gramos: 120, texto: "2 tazas" }, peri: false, costo: 1, prep: 5 },
  { id: "berenjena", nombre: "Berenjena", categoria: "vegetal", origen: "vegetal", kcal: 25, p: 1.0, c: 5.9, g: 0.2, fibra: 3.0, contiene: [], momentos: PRINCIPAL, temporada: [12, 1, 2, 3, 4], medida: { gramos: 150, texto: "1 berenjena chica" }, peri: false, costo: 1, prep: 20 },
  { id: "morron", nombre: "Morrón", categoria: "vegetal", origen: "vegetal", kcal: 31, p: 1.0, c: 6.0, g: 0.3, fibra: 2.1, contiene: [], momentos: PRINCIPAL, temporada: [11, 12, 1, 2, 3], medida: { gramos: 120, texto: "1 morrón" }, peri: false, costo: 2, prep: 5 },
  { id: "choclo", nombre: "Choclo (grano)", categoria: "vegetal", origen: "vegetal", kcal: 86, p: 3.3, c: 19.0, g: 1.2, fibra: 2.7, contiene: [], momentos: PRINCIPAL, temporada: VERANO, medida: { gramos: 150, texto: "1 choclo" }, peri: false, costo: 1, prep: 15 },
  { id: "chaucha", nombre: "Chauchas", categoria: "vegetal", origen: "vegetal", kcal: 31, p: 1.8, c: 7.0, g: 0.2, fibra: 3.4, contiene: [], momentos: PRINCIPAL, temporada: [11, 12, 1, 2, 3], medida: { gramos: 150, texto: "2 tazas" }, peri: false, costo: 1, prep: 12 },
  { id: "remolacha", nombre: "Remolacha", categoria: "vegetal", origen: "vegetal", kcal: 43, p: 1.6, c: 9.6, g: 0.2, fibra: 2.8, contiene: [], momentos: PRINCIPAL, medida: { gramos: 150, texto: "1 remolacha" }, peri: false, costo: 1, prep: 30 },
  { id: "pepino", nombre: "Pepino", categoria: "vegetal", origen: "vegetal", kcal: 15, p: 0.7, c: 3.6, g: 0.1, fibra: 0.5, contiene: [], momentos: PRINCIPAL, temporada: [11, 12, 1, 2, 3], medida: { gramos: 120, texto: "1/2 pepino" }, peri: false, costo: 1, prep: 2 },
  { id: "champinones", nombre: "Champiñones", categoria: "vegetal", origen: "vegetal", kcal: 22, p: 3.1, c: 3.3, g: 0.3, fibra: 1.0, contiene: ["alto-fodmap"], momentos: PRINCIPAL, medida: { gramos: 100, texto: "1 taza" }, peri: false, costo: 2, prep: 8 },

  // ----------------------------------------------------------------- GRASAS
  { id: "aceite-oliva", nombre: "Aceite de oliva", categoria: "grasa", origen: "vegetal", kcal: 884, p: 0, c: 0, g: 100, fibra: 0, contiene: [], momentos: PRINCIPAL, maxPorcion: 25, familia: "aceite", medida: { gramos: 10, texto: "1 cucharada" }, peri: false, costo: 2, prep: 0 },
  { id: "aceite-girasol", nombre: "Aceite de girasol alto oleico", categoria: "grasa", origen: "vegetal", kcal: 884, p: 0, c: 0, g: 100, fibra: 0, contiene: [], momentos: PRINCIPAL, maxPorcion: 25, familia: "aceite", medida: { gramos: 10, texto: "1 cucharada" }, peri: false, costo: 1, prep: 0 },
  { id: "palta", nombre: "Palta", categoria: "grasa", origen: "vegetal", kcal: 160, p: 2.0, c: 8.5, g: 14.7, fibra: 6.7, contiene: ["alto-fodmap"], momentos: ["desayuno", "principal"], temporada: [...OTONO, ...INVIERNO], maxPorcion: 150, medida: { gramos: 100, texto: "1/2 palta" }, peri: false, costo: 2, prep: 2 },
  { id: "aceitunas", nombre: "Aceitunas", categoria: "grasa", origen: "vegetal", kcal: 145, p: 1.0, c: 3.8, g: 15.3, fibra: 3.3, contiene: [], momentos: PRINCIPAL, maxPorcion: 60, medida: { gramos: 30, texto: "8 unidades" }, peri: false, costo: 2, prep: 0 },
  { id: "mani", nombre: "Maní tostado sin sal", categoria: "grasa", origen: "vegetal", kcal: 567, p: 25.8, c: 16.1, g: 49.2, fibra: 8.5, contiene: ["frutos-secos"], momentos: DESAYUNO_COLACION, maxPorcion: 50, familia: "mani", medida: { gramos: 25, texto: "1 puñado chico" }, peri: false, costo: 1, prep: 0 },
  { id: "manteca-mani", nombre: "Manteca de maní (100% maní)", categoria: "grasa", origen: "vegetal", kcal: 588, p: 25.1, c: 20.0, g: 50.4, fibra: 6.0, contiene: ["frutos-secos"], momentos: DESAYUNO_COLACION, maxPorcion: 45, familia: "mani", medida: { gramos: 16, texto: "1 cucharada" }, peri: false, costo: 2, prep: 0 },
  { id: "nueces", nombre: "Nueces", categoria: "grasa", origen: "vegetal", kcal: 654, p: 15.2, c: 13.7, g: 65.2, fibra: 6.7, contiene: ["frutos-secos"], momentos: DESAYUNO_COLACION, temporada: [...OTONO, ...INVIERNO], maxPorcion: 50, medida: { gramos: 25, texto: "1 puñado chico" }, peri: false, costo: 2, prep: 0 },
  { id: "almendras", nombre: "Almendras", categoria: "grasa", origen: "vegetal", kcal: 579, p: 21.2, c: 21.6, g: 49.9, fibra: 12.5, contiene: ["frutos-secos"], momentos: DESAYUNO_COLACION, maxPorcion: 50, medida: { gramos: 25, texto: "20 unidades" }, peri: false, costo: 3, prep: 0 },
  { id: "sem-girasol", nombre: "Semillas de girasol peladas", categoria: "grasa", origen: "vegetal", kcal: 584, p: 20.8, c: 20.0, g: 51.5, fibra: 8.6, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 40, medida: { gramos: 20, texto: "1 puñado chico" }, peri: false, costo: 1, prep: 0 },
  { id: "lino", nombre: "Semillas de lino molidas", categoria: "grasa", origen: "vegetal", kcal: 534, p: 18.3, c: 28.9, g: 42.2, fibra: 27.3, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 20, medida: { gramos: 10, texto: "1 cucharada" }, peri: false, costo: 1, prep: 0 },
  { id: "chia", nombre: "Semillas de chía", categoria: "grasa", origen: "vegetal", kcal: 486, p: 16.5, c: 42.1, g: 30.7, fibra: 34.4, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 20, medida: { gramos: 12, texto: "1 cucharada" }, peri: false, costo: 2, prep: 0 },
  { id: "choco70", nombre: "Chocolate 70% cacao", categoria: "grasa", origen: "vegetal", kcal: 579, p: 7.8, c: 45.9, g: 42.6, fibra: 11.0, contiene: [], momentos: DESAYUNO_COLACION, maxPorcion: 30, medida: { gramos: 20, texto: "2 cuadraditos" }, peri: false, costo: 3, prep: 0 },

  // ---------------------------------------------------------------- BEBIDAS
  { id: "beb-soja", nombre: "Bebida de soja sin azúcar", categoria: "bebida", origen: "vegetal", kcal: 33, p: 3.3, c: 1.8, g: 1.8, fibra: 0.5, contiene: ["soja"], momentos: DESAYUNO_COLACION, maxPorcion: 400, familia: "bebida-vegetal", medida: { gramos: 200, texto: "1 taza" }, peri: true, costo: 2, prep: 0 },
  { id: "beb-almendra", nombre: "Bebida de almendras sin azúcar", categoria: "bebida", origen: "vegetal", kcal: 15, p: 0.5, c: 0.3, g: 1.2, fibra: 0.3, contiene: ["frutos-secos"], momentos: DESAYUNO_COLACION, maxPorcion: 400, familia: "bebida-vegetal", medida: { gramos: 200, texto: "1 taza" }, peri: true, costo: 2, prep: 0 },
];

const ORIGENES_PERMITIDOS: Record<PatronDieta, Origen[]> = {
  omnivoro: ["carne", "pescado", "huevo", "lacteo", "vegetal"],
  pescetariano: ["pescado", "huevo", "lacteo", "vegetal"],
  vegetariano: ["huevo", "lacteo", "vegetal"],
  vegano: ["vegetal"],
};

/** Suplementos en polvo: no son comida, y sólo entran si el atleta los usa. */
const EN_POLVO = ["whey", "prot-vegetal", "dextrosa"];

/** Filtra la despensa según patrón de dieta, restricciones y gustos. */
export function filtrarAlimentos(
  patron: PatronDieta,
  restricciones: Restriccion[],
  excluidos: string[] = [],
  permitirPolvos = true
): Alimento[] {
  const permitidos = ORIGENES_PERMITIDOS[patron];
  const excl = excluidos
    .map((e) => e.trim().toLowerCase())
    .filter((e) => e.length > 2);

  return ALIMENTOS.filter((a) => {
    if (!permitidos.includes(a.origen)) return false;
    if (a.contiene.some((c) => restricciones.includes(c))) return false;
    if (!permitirPolvos && EN_POLVO.includes(a.id)) return false;
    if (excl.some((e) => a.nombre.toLowerCase().includes(e) || a.id === e)) return false;
    return true;
  });
}

/** El whey es lácteo en origen; el aislado no aporta lactosa relevante. */
export function esProteinaEnPolvoApta(patron: PatronDieta): "whey" | "prot-vegetal" {
  return patron === "vegano" ? "prot-vegetal" : "whey";
}

/** Familia del alimento; por defecto, él mismo. */
export function familiaDe(a: Alimento): string {
  return a.familia ?? a.id;
}

/** ¿Está en estación este mes? Sin dato de temporada, se consigue todo el año. */
export function enEstacion(a: Alimento, mes: number): boolean {
  if (!a.temporada || a.temporada.length === 0) return true;
  return a.temporada.includes(mes);
}

export function nombreEstacion(mes: number): string {
  if (VERANO.includes(mes)) return "verano";
  if (OTONO.includes(mes)) return "otoño";
  if (INVIERNO.includes(mes)) return "invierno";
  return "primavera";
}
