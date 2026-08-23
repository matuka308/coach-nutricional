/**
 * Prueba del normalizador de teléfonos.
 *
 * El caso que importa es Argentina: el 9 de WhatsApp, el 0 de discado nacional
 * y el 15 de celular conviven en la misma cadena y hay que sacar los dos
 * últimos sin comerse dígitos reales. Correlo después de tocar paises.ts.
 */
import { normalizarTelefono, PAISES } from "../src/lib/paises";

type Caso = { iso: string; entrada: string; esperado: string | null };

const CASOS: Caso[] = [
  // Argentina — el número real del coach, escrito de todas las formas posibles.
  { iso: "AR", entrada: "11 6155 8274", esperado: "5491161558274" },
  { iso: "AR", entrada: "011 6155 8274", esperado: "5491161558274" },
  { iso: "AR", entrada: "+54 9 11 6155 8274", esperado: "5491161558274" },
  { iso: "AR", entrada: "5491161558274", esperado: "5491161558274" },
  { iso: "AR", entrada: "11 15 6155 8274", esperado: "5491161558274" },
  { iso: "AR", entrada: "(011) 15-6155-8274", esperado: "5491161558274" },
  // Característico de 3 dígitos (Córdoba).
  { iso: "AR", entrada: "351 15 234 5678", esperado: "5493512345678" },
  { iso: "AR", entrada: "0351 234 5678", esperado: "5493512345678" },
  // Sin característico: no se puede reparar, tiene que fallar.
  { iso: "AR", entrada: "15 6155 8274", esperado: null },
  { iso: "AR", entrada: "6155 8274", esperado: null },
  // Discado internacional escrito con 00 adelante.
  { iso: "AR", entrada: "0054 9 11 6155 8274", esperado: "5491161558274" },

  // Números nacionales que empiezan igual que su propio código de país. Sin la
  // comprobación de largo, el normalizador les pelaba el característico y
  // producía un link de WhatsApp a un número que no existe.
  // Brasil: Santa Maria tiene DDD 55 y Brasil es +55.
  { iso: "BR", entrada: "55 99123 4567", esperado: "5555991234567" },
  { iso: "BR", entrada: "(55) 99123-4567", esperado: "5555991234567" },
  // El mismo número ya en internacional no se duplica.
  { iso: "BR", entrada: "55 55 99123 4567", esperado: "5555991234567" },

  // Resto de la región.
  { iso: "UY", entrada: "094 123 456", esperado: "59894123456" },
  { iso: "CL", entrada: "9 1234 5678", esperado: "56912345678" },
  { iso: "ES", entrada: "612 34 56 78", esperado: "34612345678" },
  { iso: "MX", entrada: "55 1234 5678", esperado: "525512345678" },
  { iso: "BR", entrada: "11 91234 5678", esperado: "5511912345678" },
  { iso: "US", entrada: "305 123 4567", esperado: "13051234567" },
  // Entradas inválidas.
  { iso: "AR", entrada: "", esperado: null },
  { iso: "AR", entrada: "abc", esperado: null },
  { iso: "XX", entrada: "11 6155 8274", esperado: null },
];

let fallos = 0;

console.log("=== Normalización de teléfonos ===\n");
for (const { iso, entrada, esperado } of CASOS) {
  const r = normalizarTelefono(iso, entrada);
  const obtenido = r.ok ? r.wa : null;
  const pasa = obtenido === esperado;
  if (!pasa) fallos++;
  const muestra = obtenido ?? `rechazado${r.ok ? "" : ` (${r.motivo})`}`;
  console.log(
    `${pasa ? "  ✓" : "  ✗"} ${iso.padEnd(3)} ${`"${entrada}"`.padEnd(24)} → ${muestra}` +
      (pasa ? "" : `   ESPERADO: ${esperado ?? "rechazado"}`),
  );
}

// Cada país tiene que producir un número válido con su propio ejemplo.
console.log("\n=== Ejemplo de cada país ===\n");
for (const p of PAISES) {
  const r = normalizarTelefono(p.iso, p.ejemplo);
  if (!r.ok) {
    fallos++;
    console.log(`  ✗ ${p.nombre}: el ejemplo "${p.ejemplo}" fue rechazado (${r.motivo})`);
  } else if (!r.wa.startsWith(p.prefijo)) {
    fallos++;
    console.log(`  ✗ ${p.nombre}: ${r.wa} no arranca con el prefijo ${p.prefijo}`);
  }
}
if (fallos === 0) console.log("  Todos los ejemplos producen un número válido.");

console.log(`\n${fallos === 0 ? "✓ Todo en orden." : `✗ ${fallos} caso(s) fallando.`}`);
process.exit(fallos === 0 ? 0 : 1);
