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

**Verificá el WhatsApp antes de publicar.** El valor actual (`5491161558274`) se
derivó del celular 11 6155 8274 asumiendo Argentina (54) y móvil (9). Si el
número real es otro, el botón de WhatsApp lleva a la nada. Se usa en un solo
lugar, así que se corrige una vez.

### Lo que deliberadamente no está

No hay testimonios, cantidad de alumnos, años de experiencia ni resultados de
clientes. Serían afirmaciones falsas publicadas con tu nombre. Cuando tengas
testimonios reales, se agregan como sección nueva en
[`src/app/page.tsx`](src/app/page.tsx).

---

## Configurar el envío por email

Sin esto la app funciona igual: el plan se muestra en pantalla y se puede
descargar con **Imprimir / PDF**. El botón de email avisa que no está
configurado en lugar de fallar en silencio.

1. Crear cuenta en [resend.com](https://resend.com) (gratis hasta 3.000 emails/mes).
2. Generar una API key.
3. `cp .env.example .env.local` y completar `RESEND_API_KEY`.
4. Para enviar a cualquier destinatario hay que **verificar un dominio propio** en
   Resend y poner esa dirección en `MAIL_FROM`. Con `onboarding@resend.dev`
   solamente vas a poder enviarte emails a vos mismo — sirve para probar.

Cada plan enviado te llega en copia oculta a `matiasgonzalez308@gmail.com`, y las
respuestas del atleta van a esa misma dirección.

---

## Cómo está armado

```
src/
  app/
    page.tsx              Landing
    evaluacion/page.tsx   Formulario de 7 pasos
    plan/page.tsx         Vista del plan generado
    api/enviar/route.ts   Envío por email
  lib/
    coach.ts              Tus datos de contacto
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
scripts/smoke.ts          Prueba del motor
```

El plan se calcula en el navegador (es cálculo puro, sin datos externos) y se
recalcula en el servidor al enviarlo por email. Lo que viaja al servidor es el
cuestionario, nunca el resultado.

---

## Probar el motor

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

---

## Aviso legal

Los planes tienen fines informativos y educativos sobre nutrición deportiva. No
constituyen diagnóstico ni tratamiento médico. El motor emite alertas críticas y
frena la recomendación ante embarazo, lactancia, menores de 18 años, medicación
declarada o condiciones médicas, derivando a consulta profesional.

---

## Publicar

Es una app Next.js: se despliega en Vercel conectando el repositorio o con
`vercel`. Acordate de cargar `RESEND_API_KEY` y `MAIL_FROM` como variables de
entorno del proyecto — no se toman de `.env.local` en producción.
