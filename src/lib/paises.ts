/**
 * Países con su prefijo telefónico, para que el teléfono que carga el atleta
 * quede en formato internacional y sin ambigüedad.
 *
 * Antes País era texto libre ("Argentina", "arg", "AR") y el teléfono otro texto
 * libre en formato local. Con esos dos datos no se puede armar un link de
 * WhatsApp: falta el prefijo y sobran los dígitos de discado nacional.
 */

export type Pais = {
  /** ISO 3166-1 alpha-2. Es lo que se guarda en el cuestionario. */
  iso: string;
  nombre: string;
  /** Código telefónico, sin el "+". */
  prefijo: string;
  /**
   * Dígito que va entre el prefijo y el número para móviles.
   *
   * Argentina es el caso: un celular de Buenos Aires es 11 6155 8274, pero
   * WhatsApp lo quiere como 54 **9** 11 6155 8274. Sin ese 9 el link abre un
   * chat vacío con un número inexistente.
   */
  movil?: string;
  /**
   * Largos válidos del número nacional (característico + abonado).
   *
   * Cumple dos funciones. Rechaza números incompletos, y —más importante—
   * decide si una cadena que empieza con el prefijo del país es realmente un
   * número internacional o un número nacional que casualmente arranca igual.
   * Brasil es el caso vivo: Santa Maria tiene DDD 55 y el código de Brasil
   * también es 55, así que "55 99123 4567" es un celular nacional completo y no
   * un número con prefijo. Pelarle el 55 le comía el característico y producía
   * un link de WhatsApp a un número que no existe.
   */
  largoNacional: number[];
  /** Ejemplo en formato local, para el placeholder. */
  ejemplo: string;
};

/** Argentina primero por ser el mercado principal; el resto alfabético. */
export const PAISES: Pais[] = [
  { iso: "AR", nombre: "Argentina", prefijo: "54", movil: "9", largoNacional: [10], ejemplo: "11 6155 8274" },
  { iso: "BO", nombre: "Bolivia", prefijo: "591", largoNacional: [8], ejemplo: "7123 4567" },
  { iso: "BR", nombre: "Brasil", prefijo: "55", largoNacional: [10, 11], ejemplo: "11 91234 5678" },
  { iso: "CA", nombre: "Canadá", prefijo: "1", largoNacional: [10], ejemplo: "416 123 4567" },
  { iso: "CL", nombre: "Chile", prefijo: "56", largoNacional: [9], ejemplo: "9 1234 5678" },
  { iso: "CO", nombre: "Colombia", prefijo: "57", largoNacional: [10], ejemplo: "301 234 5678" },
  { iso: "CR", nombre: "Costa Rica", prefijo: "506", largoNacional: [8], ejemplo: "8312 3456" },
  { iso: "CU", nombre: "Cuba", prefijo: "53", largoNacional: [8], ejemplo: "5123 4567" },
  { iso: "EC", nombre: "Ecuador", prefijo: "593", largoNacional: [9], ejemplo: "99 123 4567" },
  { iso: "SV", nombre: "El Salvador", prefijo: "503", largoNacional: [8], ejemplo: "7123 4567" },
  { iso: "ES", nombre: "España", prefijo: "34", largoNacional: [9], ejemplo: "612 34 56 78" },
  { iso: "US", nombre: "Estados Unidos", prefijo: "1", largoNacional: [10], ejemplo: "305 123 4567" },
  { iso: "GT", nombre: "Guatemala", prefijo: "502", largoNacional: [8], ejemplo: "5123 4567" },
  { iso: "HN", nombre: "Honduras", prefijo: "504", largoNacional: [8], ejemplo: "9123 4567" },
  { iso: "IT", nombre: "Italia", prefijo: "39", largoNacional: [9, 10], ejemplo: "312 345 6789" },
  { iso: "MX", nombre: "México", prefijo: "52", largoNacional: [10], ejemplo: "55 1234 5678" },
  { iso: "NI", nombre: "Nicaragua", prefijo: "505", largoNacional: [8], ejemplo: "8123 4567" },
  { iso: "PA", nombre: "Panamá", prefijo: "507", largoNacional: [8], ejemplo: "6123 4567" },
  { iso: "PY", nombre: "Paraguay", prefijo: "595", largoNacional: [9], ejemplo: "981 123456" },
  { iso: "PE", nombre: "Perú", prefijo: "51", largoNacional: [9], ejemplo: "912 345 678" },
  { iso: "PT", nombre: "Portugal", prefijo: "351", largoNacional: [9], ejemplo: "912 345 678" },
  { iso: "PR", nombre: "Puerto Rico", prefijo: "1", largoNacional: [10], ejemplo: "787 123 4567" },
  { iso: "GB", nombre: "Reino Unido", prefijo: "44", largoNacional: [10], ejemplo: "7400 123456" },
  { iso: "DO", nombre: "República Dominicana", prefijo: "1", largoNacional: [10], ejemplo: "809 123 4567" },
  { iso: "UY", nombre: "Uruguay", prefijo: "598", largoNacional: [8], ejemplo: "94 123 456" },
  { iso: "VE", nombre: "Venezuela", prefijo: "58", largoNacional: [10], ejemplo: "412 123 4567" },
];

const POR_ISO = new Map(PAISES.map((p) => [p.iso, p]));

export const buscarPais = (iso: string | undefined): Pais | undefined =>
  iso ? POR_ISO.get(iso) : undefined;

/** País por defecto: el mercado principal del coach. */
export const PAIS_POR_DEFECTO = "AR";

export type TelefonoNormalizado =
  | { ok: true; e164: string; wa: string }
  | { ok: false; motivo: string };

/** Largo de número nacional válido, con o sin el dígito de móvil adelante. */
function largoPlausible(pais: Pais, n: number): boolean {
  const extra = pais.movil?.length ?? 0;
  return pais.largoNacional.some((l) => n === l || n === l + extra);
}

/**
 * Pasa un teléfono escrito en formato local a formato internacional.
 *
 * Saca lo que sobra al discar desde afuera del país:
 * - separadores (espacios, guiones, paréntesis, "+")
 * - los ceros de discado nacional (011) o internacional (0054) del principio
 * - el prefijo del país, si la persona ya lo escribió
 * - el 15 argentino de celular, que va DESPUÉS del característico
 *   (11 15 6155 8274) y sólo existe discando dentro del área
 *
 * Devuelve un resultado explícito en lugar de tirar excepción o string vacío:
 * quien lo llame decide si muestra el error o se queda callado.
 */
export function normalizarTelefono(iso: string | undefined, local: string): TelefonoNormalizado {
  const pais = buscarPais(iso);
  if (!pais) return { ok: false, motivo: "Elegí un país." };

  let d = local.replace(/\D/g, "");
  if (d === "") return { ok: false, motivo: "Escribí el número." };

  // Ceros del principio: el 0 de discado nacional (011...) y el 00 de discado
  // internacional (0054...). Se sacan antes de mirar el prefijo del país.
  d = d.replace(/^0+/, "");

  // El prefijo se pela SÓLO si lo que queda tiene largo de número nacional y lo
  // que hay no lo tiene ya. Sin esa condición, un número nacional que empieza
  // igual que su código de país (Brasil DDD 55) perdía el característico en
  // silencio y el link de WhatsApp apuntaba a un número inexistente.
  if (
    d.startsWith(pais.prefijo) &&
    !largoPlausible(pais, d.length) &&
    largoPlausible(pais, d.length - pais.prefijo.length)
  ) {
    d = d.slice(pais.prefijo.length);
  }

  // El dígito de móvil puede venir ya puesto (54 9 11...). Misma lógica: se saca
  // sólo si lo que queda sigue teniendo largo de número nacional.
  if (pais.movil && d.startsWith(pais.movil)) {
    const sinMovil = d.slice(pais.movil.length);
    if (pais.largoNacional.includes(sinMovil.length)) d = sinMovil;
  }

  if (pais.iso === "AR") {
    // El 15 se intercala entre el característico (2 a 4 dígitos) y el abonado.
    // Se saca sólo si al hacerlo el número queda con el largo correcto, así un
    // "15" que sea parte del número real no se toca.
    if (!pais.largoNacional.includes(d.length)) {
      for (const corte of [2, 3, 4]) {
        if (d.slice(corte, corte + 2) === "15" && pais.largoNacional.includes(d.length - 2)) {
          d = d.slice(0, corte) + d.slice(corte + 2);
          break;
        }
      }
    }
    // Ningún característico argentino empieza con 15: si quedó así, lo que
    // falta es el característico y no hay forma de adivinarlo.
    if (d.startsWith("15")) {
      return { ok: false, motivo: "Falta el característico. Ejemplo: 11 6155 8274." };
    }
  }

  if (!pais.largoNacional.includes(d.length)) {
    const esperado = pais.largoNacional.join(" o ");
    return {
      ok: false,
      motivo:
        d.length < Math.min(...pais.largoNacional)
          ? `Faltan dígitos. En ${pais.nombre} son ${esperado} con el característico.`
          : `Revisá el número. En ${pais.nombre} son ${esperado} dígitos con el característico.`,
    };
  }

  const wa = `${pais.prefijo}${pais.movil ?? ""}${d}`;
  return { ok: true, e164: `+${wa}`, wa };
}
