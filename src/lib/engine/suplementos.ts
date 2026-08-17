import type { Intake, Suplemento } from "../types";

/**
 * Suplementación graduada por nivel de evidencia.
 *
 *  A = respaldo sólido y consistente en atletas, efecto ergogénico demostrado.
 *  B = evidencia razonable pero dependiente del contexto o del déficit previo.
 *  C = plausible, seguro, con evidencia limitada o mixta.
 *
 * Criterio de fondo: primero comida, después suplemento. Un suplemento sólo se
 * justifica cuando cubre algo que la dieta no puede cubrir, o cuando la dosis
 * ergogénica es imposible de alcanzar comiendo.
 */
export function construirSuplementos(i: Intake): Suplemento[] {
  const out: Suplemento[] = [];
  const alta = i.deporte === "crossfit" || i.deporte === "hyrox" || i.deporte === "hibrido";
  const vegano = i.patronDieta === "vegano";
  const vegetariano = vegano || i.patronDieta === "vegetariano";

  if (!i.aperturaSuplementos) {
    return [
      {
        nombre: "Enfoque 100% alimentario",
        dosis: "—",
        momento: "—",
        evidencia: "A",
        porque:
          "Indicaste que preferís no suplementar. Es una decisión perfectamente válida: ningún suplemento compensa una dieta mal armada, y el 90% del resultado viene del total calórico, los macros y la consistencia. Abajo tenés las versiones alimentarias de cada estrategia.",
        alternativaNatural:
          "Creatina: 500 g de carne roja o salmón aportan ~2 g. Cafeína: café de filtro. Nitratos: jugo de remolacha. Buffering: no tiene equivalente alimentario, se compensa con acondicionamiento.",
      },
    ];
  }

  // --------------------------------------------------------------- EVIDENCIA A
  out.push({
    nombre: "Creatina monohidrato",
    dosis: `${Math.max(3, Math.round(0.08 * i.peso))} g por día, todos los días`,
    momento: "A cualquier hora, con una comida. La constancia importa más que el horario.",
    evidencia: "A",
    porque:
      "Es el suplemento con más evidencia que existe. Recarga el sistema de fosfocreatina, que es la vía energética dominante en los primeros 10 segundos de esfuerzo máximo: sprints, levantamientos, los primeros muscle-ups de un set. Aumenta el trabajo total tolerado por sesión, y ese trabajo acumulado es lo que produce la adaptación. No hace falta fase de carga: con dosis diaria constante saturás el músculo en 3-4 semanas igual.",
    alternativaNatural: vegetariano
      ? "No hay fuente vegetal de creatina. Si sos vegetariano o vegano, tus reservas musculares parten más bajas, y por eso este es el suplemento donde más respuesta vas a notar."
      : "Carne roja y pescado azul aportan ~1-2 g cada 500 g, muy por debajo de la dosis efectiva.",
  });

  out.push({
    nombre: "Cafeína",
    dosis: `${Math.round(3 * i.peso)}-${Math.round(6 * i.peso)} mg (${Math.round((3 * i.peso) / 90)}-${Math.round((6 * i.peso) / 90)} cafés fuertes)`,
    momento: "45-60 min antes de la sesión clave o de competir.",
    evidencia: "A",
    porque:
      "Bloquea los receptores de adenosina, que es la molécula que le avisa al cerebro que estás cansado. El resultado medible es una menor percepción de esfuerzo al mismo trabajo real: podés sostener más intensidad antes de bajar el ritmo. Empezá por la dosis baja: por encima de 6 mg/kg no hay más beneficio y sí más temblor, taquicardia y sueño arruinado.",
    alternativaNatural: "Café de filtro o espresso doble. Evitar después de las 15:00 si entrenás a la mañana: la vida media es de 5-6 horas y arruina el sueño, que es tu principal herramienta de recuperación.",
  });

  if (alta) {
    out.push({
      nombre: "Beta-alanina",
      dosis: "3.2-6.4 g por día, repartidos en 2 tomas",
      momento: "Con las comidas, todos los días durante al menos 8-10 semanas.",
      evidencia: "A",
      porque:
        "Aumenta la carnosina muscular, que actúa como amortiguador de los protones que se acumulan cuando el músculo trabaja en glucólisis a tope. Su ventana de efecto son los esfuerzos de 1 a 4 minutos sostenidos: exactamente el perfil de un metcon o de una estación de Hyrox con el reloj corriendo. No funciona de un día para el otro, hay que saturar durante semanas. El hormigueo en la piel es inofensivo; se evita repartiendo la dosis.",
      alternativaNatural: "Carne y pescado aportan beta-alanina pero en cantidades muy inferiores a la dosis de saturación.",
    });
  }

  if (i.deporte === "hyrox" || i.deporte === "crossfit" || i.deporte === "hibrido") {
    out.push({
      nombre: "Bicarbonato de sodio",
      dosis: `0.2-0.3 g/kg (${Math.round(0.2 * i.peso)}-${Math.round(0.3 * i.peso)} g)`,
      momento: "60-150 min antes de competir. Sólo en competencia y sólo si lo probaste antes.",
      evidencia: "A",
      porque:
        "Es un amortiguador extracelular: aumenta la capacidad de la sangre de retirar protones del músculo, retrasando la caída de pH que te frena. El efecto sobre el rendimiento es real en esfuerzos de 1-7 minutos. La contra es seria: provoca malestar gastrointestinal en una parte importante de quienes lo usan. Nunca se estrena el día de la competencia. Probalo en entrenamiento al menos tres veces, en dosis fraccionadas y con comida rica en hidratos.",
      alternativaNatural: "No tiene equivalente alimentario.",
    });

    out.push({
      nombre: "Nitrato dietético (jugo de remolacha)",
      dosis: "6-8 mmol de nitrato (≈ 140 ml de concentrado, o 500 ml de jugo)",
      momento: "2-3 h antes de la sesión o competencia. Protocolo de 3-6 días para efecto máximo.",
      evidencia: "B",
      porque:
        "El nitrato se convierte en óxido nítrico, que mejora la eficiencia mitocondrial: producís la misma potencia consumiendo algo menos de oxígeno. El efecto es más marcado en atletas amateur y de nivel intermedio que en élite ya muy adaptada. Importante: no uses enjuague bucal antibacteriano durante el protocolo, porque las bacterias de la boca son las que hacen la primera conversión del nitrato.",
      alternativaNatural: "Remolacha entera, rúcula, espinaca y acelga son fuentes ricas en nitrato. Es la vía alimentaria directa y funciona.",
    });
  }

  const proteinaPolvo = vegano
    ? "Proteína vegetal (aislado de arveja + arroz)"
    : "Proteína de suero (whey)";
  out.push({
    nombre: proteinaPolvo,
    dosis: "20-40 g por toma, según lo que falte para llegar al total del día",
    momento: "Cuando la comida real no llegue: post-entreno, viajes, días largos.",
    evidencia: "A",
    porque:
      "No es mágica: es comida en polvo, cómoda y barata por gramo de proteína. Su única ventaja real es logística. Si con comida llegás a tu total diario, no la necesitás." +
      (vegano
        ? " En tu caso la combinación arveja + arroz es importante: por separado ninguna de las dos tiene un perfil completo de aminoácidos, juntas sí, y cubren la leucina necesaria para disparar la síntesis proteica."
        : ""),
    alternativaNatural: vegano
      ? "Tofu, tempeh, edamame, legumbres combinadas con cereales."
      : "Yogur griego, queso cottage, huevos, atún al natural.",
  });

  // --------------------------------------------------------------- EVIDENCIA B
  if (vegano) {
    out.push({
      nombre: "Vitamina B12",
      dosis: "2000 µg una vez por semana, o 250 µg por día",
      momento: "Indistinto.",
      evidencia: "A",
      porque:
        "No es opcional ni negociable en una dieta vegana: la B12 no existe en alimentos vegetales sin fortificar. Su déficit produce anemia y daño neurológico, y tarda años en manifestarse porque el hígado tiene reservas. Es el único suplemento verdaderamente obligatorio de tu patrón alimentario.",
    });
    out.push({
      nombre: "Omega-3 de algas (EPA + DHA)",
      dosis: "1-2 g de EPA+DHA por día",
      momento: "Con una comida que tenga grasa.",
      evidencia: "B",
      porque:
        "El ALA de chía y lino se convierte a EPA y DHA con una eficiencia muy baja (menos del 10%). El aceite de algas aporta la forma ya activa, y es la misma fuente de la que la obtienen los pescados. Interviene en la respuesta inflamatoria y en la salud cardiovascular.",
      alternativaNatural: "Chía, lino molido y nueces aportan ALA, pero no reemplazan al EPA/DHA directo.",
    });
    out.push({
      nombre: "Hierro y zinc (evaluar con análisis)",
      dosis: "Según analítica. No suplementar a ciegas.",
      momento: "Hierro lejos del café, el té y el calcio; con vitamina C mejora la absorción.",
      evidencia: "B",
      porque:
        "El hierro de origen vegetal (no hemo) se absorbe bastante peor que el de la carne, y el entrenamiento intenso aumenta las pérdidas. Un hierro bajo se siente exactamente como estar sobreentrenado: fatiga, rendimiento estancado, frecuencia cardíaca alta en trabajo fácil. Pero el exceso de hierro es tóxico, así que se suplementa con ferritina en mano, nunca por las dudas.",
      alternativaNatural: "Legumbres y verduras de hoja combinadas con cítricos o morrón en la misma comida.",
    });
  }

  if (i.sexo === "femenino" && !vegano) {
    out.push({
      nombre: "Hierro (evaluar con análisis)",
      dosis: "Según ferritina y hemograma.",
      momento: "En ayunas con vitamina C, lejos del café y los lácteos.",
      evidencia: "B",
      porque:
        "Las atletas mujeres tienen una prevalencia de déficit de hierro muy superior por las pérdidas menstruales sumadas a las del entrenamiento. Un déficit de hierro sin anemia todavía deteriora el rendimiento aeróbico. Pedí ferritina, no sólo hemoglobina: la ferritina cae mucho antes.",
      alternativaNatural: "Carne roja magra, morcilla, legumbres con cítricos.",
    });
  }

  out.push({
    nombre: "Vitamina D3",
    dosis: "1000-2000 UI por día en otoño e invierno (ajustar según analítica)",
    momento: "Con una comida con grasa.",
    evidencia: "B",
    porque:
      "Interviene en la función muscular, la salud ósea y la inmunidad. El déficit es extremadamente común en quienes entrenan bajo techo, que es la mayoría en CrossFit y Hyrox. Es de los pocos casos donde suplementar a ciegas en dosis bajas tiene más sentido que no hacer nada, aunque lo correcto es medir.",
    alternativaNatural: "Exposición solar de 15-20 min en brazos y piernas, pescado azul, yema de huevo, hongos expuestos al sol.",
  });

  // A quien sigue dieta vegana ya se le indicó el omega-3 de algas más arriba:
  // repetirlo con aceite de pescado sería contradictorio.
  if (!vegano) {
    out.push({
    nombre: "Omega-3 (EPA + DHA)",
    dosis: "1-2 g de EPA+DHA por día",
    momento: "Con una comida.",
    evidencia: "B",
    porque:
      "Sólo tiene sentido si no comés pescado azul al menos dos veces por semana. Modula la respuesta inflamatoria post-entrenamiento, que es útil cuando el volumen es alto, aunque conviene no abusar: la inflamación post-ejercicio es parte de la señal de adaptación, no un enemigo a eliminar.",
      alternativaNatural: "Salmón, caballa, sardinas o atún fresco dos o tres veces por semana.",
    });
  }

  // --------------------------------------------------------------- EVIDENCIA C
  out.push({
    nombre: "Colágeno + vitamina C",
    dosis: "15 g de colágeno o gelatina + 50 mg de vitamina C",
    momento: "60 min antes del entrenamiento de fuerza o del trabajo de saltos.",
    evidencia: "C",
    porque:
      "La idea es aportar los aminoácidos de la matriz de colágeno justo antes de cargar el tendón, momento en que el flujo sanguíneo hacia tejido conectivo es máximo. La evidencia es prometedora pero todavía limitada. Es barato y seguro, y en deportes con mucho impacto y trabajo de muñeca, hombro y rodilla el costo-beneficio se justifica.",
    alternativaNatural: "Gelatina sin sabor con jugo de naranja o kiwi. Caldo de huesos.",
  });

  out.push({
    nombre: "Magnesio (bisglicinato)",
    dosis: "200-400 mg de magnesio elemental",
    momento: "Por la noche, 1 h antes de dormir.",
    evidencia: "C",
    porque:
      "No es ergogénico por sí mismo, pero el entrenamiento intenso aumenta las pérdidas por sudor y orina, y el déficit se asocia a calambres y sueño de peor calidad. La forma bisglicinato se absorbe mejor y no tiene el efecto laxante del óxido de magnesio, que es el que suele venderse más barato.",
    alternativaNatural: "Semillas de zapallo, almendras, espinaca, chocolate 85%, legumbres.",
  });

  out.push({
    nombre: "Jugo concentrado de cereza ácida (tart cherry)",
    dosis: "30 ml de concentrado, 2 veces por día",
    momento: "4-5 días alrededor de una competencia o de un bloque de mucho volumen.",
    evidencia: "C",
    porque:
      "Rico en antocianinas, con evidencia moderada sobre reducción del dolor muscular tardío y mejora del sueño por su aporte de melatonina. Reservalo para competencias y semanas de choque: usarlo todo el año puede amortiguar parte de la señal inflamatoria que dispara la adaptación al entrenamiento.",
    alternativaNatural: "Cerezas, arándanos, frutos rojos en general.",
  });

  if (i.problemasGI) {
    out.push({
      nombre: "Protocolo de entrenamiento intestinal",
      dosis: "Progresión de 30 → 60 → 90 g/h de hidratos durante 4-6 semanas",
      momento: "En sesiones largas de intensidad moderada, nunca en competencia.",
      evidencia: "B",
      porque:
        "Marcaste molestias digestivas. El intestino se entrena igual que el músculo: la densidad de transportadores SGLT1 y GLUT5 aumenta con la exposición repetida a hidratos durante el ejercicio. Empezá con 30 g/h en tus rodajes suaves y subí 10-15 g por semana. Es el mismo principio que Viribay aplica en ciclismo profesional para llegar a tolerar 120 g/h. Sin este trabajo previo, cualquier estrategia de fuelling agresiva termina en náuseas.",
      alternativaNatural: "Reducir fibra, FODMAPs y grasa en las 24 h previas a sesiones clave.",
    });
  }

  return out;
}
