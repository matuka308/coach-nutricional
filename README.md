# Coach Nutricional — Matías A. González

Aplicación web que toma los datos completos de un deportista y genera un plan de
alimentación semanal periodizado, con gramos exactos por alimento y la
justificación de cada número. Enfocada en CrossFit, Hyrox y deportes híbridos.

**En producción:** https://coach-nutricional-matuka.vercel.app

Cada `git push` a `main` redespliega automáticamente.

---

## Cómo correrla

```bash
npm install
```

```bash
npm run dev
```

Queda en `http://localhost:3000`.

Para producción:

```bash
npm run build
```

---

## Qué cambiar antes de publicar

| Qué | Dónde |
|---|---|
| **Número de WhatsApp** | [`src/lib/coach.ts`](src/lib/coach.ts) → campo `whatsapp` |
| Nombre, credenciales, email, teléfono | [`src/lib/coach.ts`](src/lib/coach.ts) |
| Clave de email | `.env.local` (copiar de `.env.example`) |

El WhatsApp del coach (`5491161558274`, derivado de 11 6155 8274) está
confirmado como correcto. Se usa en un solo lugar, así que se corrige una vez.

### El teléfono del atleta

El formulario pide país y teléfono. **País es un selector** con prefijo
telefónico ([`src/lib/paises.ts`](src/lib/paises.ts)), no texto libre, y el
teléfono se normaliza a formato internacional en vivo: debajo del campo se ve
exactamente cómo va a quedar el número.

Eso resuelve las tres formas de escribir mal un celular argentino —el 0 de
discado nacional, el 15 de celular y el 9 que exige WhatsApp— y rechaza con un
mensaje concreto lo que no se puede reparar, como un número sin característico.

Para agregar un país, copiá una entrada de `PAISES`. Los campos que importan son
`prefijo`, `movil` (sólo Argentina lo usa hoy) y `largoNacional`, la lista de
largos válidos del número nacional.

`largoNacional` no es opcional, y hace más que rechazar números incompletos:
decide si una cadena que arranca con el prefijo del país es un número
internacional o uno nacional que casualmente empieza igual. Brasil es el caso
vivo — Santa Maria tiene DDD 55 y Brasil es +55, así que `55 99123 4567` es un
celular nacional entero. Sin el largo, el normalizador le pelaba el 55 y armaba
un link de WhatsApp a un número inexistente.

### Lo que deliberadamente no está

No hay testimonios, cantidad de alumnos, años de experiencia ni resultados de
clientes. Serían afirmaciones falsas publicadas con tu nombre. Cuando tengas
testimonios reales, se agregan como sección nueva en
[`src/app/page.tsx`](src/app/page.tsx).

---

## Configurar el envío por email

Sin esto la app funciona igual: el plan se muestra en pantalla y se puede
descargar con **Imprimir / PDF**. El botón de email directamente no aparece si
el servidor no tiene credenciales cargadas — lo consulta a `/api/estado`. Un
botón que falla es peor que un botón ausente.

1. Crear cuenta en [resend.com](https://resend.com) (gratis hasta 3.000 emails/mes).
2. Generar una API key.
3. En local: `cp .env.example .env.local` y completar `RESEND_API_KEY`.
   En producción: cargar `RESEND_API_KEY` y `MAIL_FROM` como variables de
   entorno del proyecto en Vercel. `.env.local` no se lee en producción.

### A quién le llega el email

**Al coach, no al atleta.** El atleta se lleva su plan en PDF, que es la vía de
entrega principal; el coach recibe un aviso con el nombre, el email, el teléfono
ya en formato internacional y un enlace de WhatsApp listo para escribirle, con
el plan completo abajo. Respondiendo ese email se le escribe directo al atleta,
porque va con `reply_to` apuntado a su dirección.

Esa dirección es deliberada y no es un detalle de implementación. Sin un dominio
propio verificado, **Resend sólo acepta como destinatario al dueño de la
cuenta**. Mandarle el plan al atleta fallaría en todos los casos reales, y con
`onboarding@resend.dev` no hay forma de evitarlo. Mandárselo al coach funciona
sin dominio, y además es más útil: el dato que se perdía era el contacto del
lead, no el plan.

Si en algún momento verificás un dominio propio en Resend, poné esa dirección en
`MAIL_FROM` y ahí sí se le puede sumar el envío al atleta — hay que agregarlo en
[`src/app/api/enviar/route.ts`](src/app/api/enviar/route.ts).

---

## Cómo está armado

```
src/
  app/
    page.tsx              Landing
    evaluacion/page.tsx   Formulario de 7 pasos
    plan/page.tsx         Vista del plan generado
    api/enviar/route.ts   Envío por email
  components/
    ui.tsx                Campos del formulario
    revelar.tsx           Observador que anima las secciones al entrar en pantalla
  lib/
    coach.ts              Tus datos de contacto
    paises.ts             Países, prefijos telefónicos y normalización a internacional
    types.ts              Tipos del sistema
    foods.ts              Base de alimentos con macros y etiquetas
    engine/
      energia.ts          TMB, NEAT, gasto por sesión, disponibilidad energética
      macros.ts           Proteína, grasas e hidratos periodizados por día
      timing.ts           Antes / durante / después de entrenar
      comidas.ts          Traduce macros a gramos de alimentos concretos
      suplementos.ts      Suplementación graduada por evidencia
      recuperacion.ts     Recuperación y monitoreo
      index.ts            Orquesta todo y emite alertas
    render/planHtml.ts    Render del plan a HTML para email
    render/avisoLead.ts   Aviso al coach: contacto del atleta arriba del plan
scripts/smoke.ts          Prueba del motor
scripts/telefonos.ts      Prueba de la normalización de teléfonos
scripts/politica.ts       Prueba de la política ante alertas críticas
```

### Animaciones

Las secciones entran con un fade suave al aparecer en pantalla. El estado oculto
lo define el CSS y sólo dentro de `@media (prefers-reduced-motion: no-preference)`;
`RevelarTodo` únicamente agrega la clase `visible` cuando el
`IntersectionObserver` avisa.

Ese orden importa: como lo que oculta es el CSS, si el observador no llegara a
correr el contenido quedaría invisible. Por eso hay tres redes:

1. Quien pidió menos movimiento nunca llega a tener el contenido oculto.
2. Sin JavaScript, un `<noscript>` en el layout anula el estado oculto.
3. Si el observador no dispara en 3 segundos, se destapa todo igual.

Para animar una sección nueva alcanza con ponerle la clase `revelar`. Con
`revelar-grupo` los hijos entran escalonados.

El plan se calcula en el navegador (es cálculo puro, sin datos externos) y se
recalcula en el servidor al enviarlo por email. Lo que viaja al servidor es el
cuestionario, nunca el resultado.

---

## Probar

```bash
npm test
```

Corre lint, el motor de planes, la normalización de teléfonos y la política ante
alertas críticas. Es lo mismo que corre CI en cada push y en cada PR
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), más el `build`. Como
Vercel despliega `main` solo, CI es lo único que separa un motor roto de
producción.

Por separado: `npm run lint`, `npm run smoke`, `npm run telefonos`,
`npm run politica`.

### El motor

```bash
npm run smoke
```

Genera planes para cinco perfiles extremos —vegana celíaca en déficit agresivo,
élite de resistencia sin frutos secos ni soja, principiante con tres comidas,
bajo FODMAP sin huevo, CrossFit en recomposición— y verifica que las comidas
armadas cierren contra los macros objetivo de cada día.

Tolerancias: 12% en proteína e hidratos, 18% en grasas. Si algún día se pasa, el
script sale con código 1 y marca el día.

Correlo después de tocar cualquier archivo de `src/lib/engine/` o `foods.ts`.

---

## Sobre la base de alimentos

Está en [`src/lib/foods.ts`](src/lib/foods.ts), con macros por 100 g.

**Convención de pesado**, que aparece impresa en el plan:

- Carnes, pescados y huevos: **en crudo**
- Cereales, legumbres y pastas: **en seco**
- Verduras y frutas: limpias, sin cáscara ni carozo

Para agregar un alimento, copiá una entrada existente y completá los campos. Los
importantes son `contiene` (etiquetas que lo excluyen según restricciones),
`origen` (define para qué patrones alimentarios sirve) y `peri` (si es apto para
consumo cercano al entrenamiento: digestión rápida, poca fibra y poca grasa).

**Si el alimento es de categoría `carbo`, además hay que definir `plato`:**

- `base` — plato principal de hidratos: arroz, fideos, polenta, quinoa, avena,
  papa, batata. **Entra uno solo por comida.**
- `acompana` — puede convivir con un base: pan, galletas.
- sin valor — sin restricción: miel, dextrosa.

Sin ese campo, el armador cumplía los macros sirviendo arroz, fideos y polenta en
el mismo plato: correcto en la planilla, absurdo en la mesa. Salió de usar la app
de verdad. `npm run smoke` verifica que ninguna comida tenga dos platos base.

---

## Aviso legal

Los planes tienen fines informativos y educativos sobre nutrición deportiva. No
constituyen diagnóstico ni tratamiento médico.

### Qué hace el motor ante una alerta crítica

La política vive en el motor y no en las vistas, porque hay tres vías de entrega
—pantalla, PDF impreso y email al coach— y una política puesta en una de ellas la
saltearían las otras dos. Está en `clasificarRestriccion`
([`src/lib/engine/index.ts`](src/lib/engine/index.ts)) y la cubre `npm run politica`.

| Situación declarada | Qué se entrega |
|---|---|
| Embarazo o lactancia | **Nada.** Sólo la alerta y la derivación a consulta profesional. |
| Menor de 18 años | **Nada.** Ídem. |
| Medicación o condiciones médicas | El plan, **sin suplementación y sin déficit ni superávit**: el objetivo pasa a mantenimiento. |
| Todo lo demás | Plan completo. |

En los casos bloqueantes el motor devuelve el plan con `dias` y `suplementos`
vacíos, no sólo una bandera. Si alguna vía de entrega olvidara filtrar, igual no
hay nada que mostrar.

**Sobre la disponibilidad energética (RED-S):** el motor no avisa, previene.
`calcularEnergetica` fija un piso de 30 kcal/kg de masa libre de grasa y nunca
prescribe por debajo, así que la alerta crítica correspondiente es hoy
inalcanzable. Se deja como red por si alguien afloja el piso más adelante.

### Lo que el aviso legal decía antes

Hasta el 23 de agosto de 2026 este README afirmaba que el motor "frena la
recomendación" ante embarazo, lactancia, menores de 18 años, medicación
declarada o condiciones médicas, derivando a consulta profesional.

No era cierto. El motor emitía la alerta y devolvía el plan completo igual, con
gramos y dosis de suplementos, debajo de un cartel que decía que ese plan no
debía seguirse. Quedaban en la misma pantalla el aviso y aquello contra lo que
avisaba. La tabla de arriba describe lo que el código hace desde entonces.

Queda anotado acá y no borrado porque el desfase entre lo documentado y lo real
duró desde la primera versión, y el proyecto se publica bajo credenciales
profesionales.

---

## Publicar

Es una app Next.js: se despliega en Vercel conectando el repositorio o con
`vercel`. Acordate de cargar `RESEND_API_KEY` y `MAIL_FROM` como variables de
entorno del proyecto — no se toman de `.env.local` en producción.
