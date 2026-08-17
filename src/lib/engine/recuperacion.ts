import type { Intake } from "../types";

export function construirRecuperacion(
  i: Intake
): { titulo: string; detalle: string; porque: string }[] {
  const out: { titulo: string; detalle: string; porque: string }[] = [];
  const sesionesSemana = i.sesiones.filter((s) => s.tipo !== "descanso").length;
  const proteinaNoche = Math.round(0.4 * i.peso);

  out.push({
    titulo: "Sueño: la única variable no negociable",
    detalle:
      i.horasSueno < 7
        ? `Estás durmiendo ${i.horasSueno} h y necesitás llegar a 8. Adelantá la hora de acostarte 20 minutos por semana hasta lograrlo, en lugar de intentar un cambio de golpe. Horario fijo también los fines de semana (±1 h).`
        : `Sostené tus ${i.horasSueno} h con horario consistente. Si entrenás dos veces por día o estás en bloque de competencia, apuntá a 9 h o sumá una siesta de 20-30 min.`,
    porque:
      "La hormona de crecimiento se libera mayoritariamente en las fases profundas del sueño, y es cuando ocurre la mayor parte de la reparación tisular. Dormir menos de 6 horas reduce la fuerza máxima, empeora la tolerancia a la glucosa, aumenta el hambre por vía de la grelina y multiplica el riesgo de lesión. Ningún suplemento ni ninguna comida compensa dormir mal: es la intervención de recuperación con mejor relación costo-beneficio que existe.",
  });

  out.push({
    titulo: `Proteína antes de dormir: ${proteinaNoche} g`,
    detalle:
      i.patronDieta === "vegano"
        ? `${proteinaNoche} g de proteína de digestión lenta 30-60 min antes de acostarte: tofu, tempeh, legumbres, o proteína vegetal con bebida de soja.`
        : `${proteinaNoche} g de caseína o queso cottage / ricota 30-60 min antes de acostarte.`,
    porque:
      "El sueño es el ayuno más largo del día: entre 7 y 9 horas sin aminoácidos circulantes. Una dosis de proteína de digestión lenta antes de dormir mantiene la aminoacidemia durante la noche y sostiene la síntesis proteica muscular en ese período. No engorda ni 'se acumula': a igualdad de calorías totales del día, es simplemente una mejor ubicación de la proteína que ya ibas a comer.",
  });

  out.push({
    titulo: "Frío: cuándo sí y cuándo no",
    detalle:
      "Nada de inmersión en frío ni ducha helada en las 4-6 h posteriores a una sesión de fuerza o hipertrofia. Sí es útil entre rondas de un mismo día de competencia, o cuando el objetivo es rendir de nuevo en pocas horas.",
    porque:
      "El frío reduce la inflamación, y ahí está el problema: esa señal inflamatoria es parte del mensaje que le dice al músculo que se adapte. Aplicado sistemáticamente después de la fuerza, el agua fría amortigua la ganancia de masa muscular y de fuerza a lo largo de las semanas. En competencia, donde no buscás adaptarte sino volver a rendir en cuatro horas, la ecuación se invierte y el frío pasa a ser útil.",
  });

  out.push({
    titulo: "Alcohol",
    detalle:
      "Idealmente cero en semanas de carga o competencia. Si tomás, que sea lejos de una sesión de fuerza (más de 8 h después) y acompañado de comida e hidratación adicional.",
    porque:
      "El alcohol suprime directamente la síntesis proteica muscular post-entrenamiento, incluso cuando comés bien: en los estudios el efecto persiste aunque se ingiera proteína junto con el alcohol. Además fragmenta la arquitectura del sueño, deshidrata y frena la resíntesis de glucógeno. Una noche fuerte puede costarte dos o tres días de adaptación.",
  });

  if (sesionesSemana >= 6) {
    out.push({
      titulo: "Descarga cada 4-6 semanas",
      detalle:
        `Entrenás ${sesionesSemana} sesiones por semana. Programá una semana de descarga cada 4 a 6: bajá el volumen 40-50% manteniendo algo de intensidad. Las calorías NO bajan en proporción: se recortan como mucho un 10%.`,
      porque:
        "La adaptación ocurre durante la recuperación, no durante el estímulo. Con volúmenes altos y sostenidos la fatiga se acumula por encima de la capacidad de recuperar y el rendimiento se estanca o cae. En la semana de descarga las calorías se mantienen altas a propósito: es justamente cuando el cuerpo tiene el margen energético para completar las reparaciones que venía posponiendo.",
    });
  }

  if (i.nivelEstres >= 4) {
    out.push({
      titulo: "Carga de estrés elevada",
      detalle:
        "Marcaste estrés alto. Sumá 10 minutos de respiración diafragmática (inhalar 4 s, exhalar 6-8 s) antes de dormir y 15-20 min de caminata al aire libre. Si el estrés sube, la primera variable que se recorta es el volumen de entrenamiento, no las horas de sueño ni las calorías.",
      porque:
        "El cuerpo no distingue entre estrés laboral y estrés de entrenamiento: ambos consumen el mismo presupuesto de recuperación vía eje hipotálamo-hipófiso-adrenal. Con cortisol crónicamente elevado, la misma sesión produce más fatiga y menos adaptación. Sumar entrenamiento a un contexto de estrés alto no acelera nada: profundiza el pozo.",
    });
  }

  if (i.calidadSueno <= 2) {
    out.push({
      titulo: "Higiene del sueño",
      detalle:
        "Sin pantallas 60 min antes de dormir, habitación fría (18-19 °C) y oscura, sin cafeína después de las 14:00, y última comida pesada al menos 2 h antes de acostarte.",
      porque:
        "Calificaste tu calidad de sueño como baja. La luz azul en las horas previas retrasa la secreción de melatonina y desplaza el inicio del sueño profundo. La cafeína tiene una vida media de 5 a 6 horas: un café a las 17:00 deja un cuarto de la dosis circulando a medianoche, y aunque te duermas, reduce el sueño de ondas lentas, que es la fase donde ocurre la reparación.",
    });
  }

  out.push({
    titulo: "Movilidad y trabajo aeróbico regenerativo",
    detalle:
      "20-30 min de trabajo aeróbico muy suave (Zona 1, poder conversar sin esfuerzo) en los días de descanso, más 10 min diarios de movilidad de cadera, tobillo y hombro.",
    porque:
      "El trabajo aeróbico ligero aumenta el flujo sanguíneo hacia el músculo dañado sin agregar estímulo de fatiga, acelerando el aclarado de metabolitos y el aporte de nutrientes. En CrossFit y Hyrox además construye base aeróbica, que es la que determina cuán rápido recuperás entre esfuerzos dentro de una misma sesión. La movilidad de tobillo y hombro es la que más limita técnica en sentadilla, wall ball y trabajo por encima de la cabeza.",
  });

  return out;
}

export function construirMonitoreo(i: Intake): string[] {
  const base = [
    "Peso corporal en ayunas, después de orinar, 3-4 mañanas por semana. Lo que importa es el promedio semanal, nunca el dato de un día suelto.",
    "Perímetro de cintura a la altura del ombligo, 1 vez por semana, misma hora y mismas condiciones.",
    "Rendimiento en dos o tres movimientos de referencia (por ejemplo: 500 m de remo, 2 km de carrera, un levantamiento). Si el peso baja y el rendimiento se sostiene, la composición corporal va bien.",
    "Calidad de sueño y nivel de energía en escala del 1 al 5, todas las mañanas.",
    "Frecuencia cardíaca en reposo al despertar. Un aumento sostenido de más de 5-7 latidos indica fatiga acumulada o infección.",
    "Color de la orina al despertar: amarillo pálido es el objetivo. Oscuro y concentrado indica que llegaste deshidratado al día siguiente.",
  ];
  if (i.sexo === "femenino") {
    base.push(
      "Registro del ciclo menstrual. La pérdida o irregularidad del ciclo es la señal de alarma más importante de disponibilidad energética baja y exige revisar el plan de inmediato."
    );
  }
  base.push(
    "Revisión de los números cada 2-3 semanas: si el ritmo de cambio de peso se aleja del previsto, se ajustan las calorías entre 150 y 250 kcal, nunca de golpe."
  );
  return base;
}
