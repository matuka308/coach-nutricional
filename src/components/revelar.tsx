"use client";

import { useEffect } from "react";

/**
 * Destapa las secciones marcadas con `.revelar` a medida que entran en pantalla.
 *
 * Es un único observador para toda la página en lugar de un componente que
 * envuelva cada sección: así las secciones siguen siendo server components y
 * marcarlas cuesta una clase, no un wrapper.
 *
 * El estado oculto lo pone el CSS (globals.css) y sólo cuando el visitante no
 * pidió menos movimiento. Acá únicamente se agrega `visible`.
 */
export function RevelarTodo() {
  useEffect(() => {
    const elementos = Array.from(document.querySelectorAll<HTMLElement>(".revelar"));
    if (elementos.length === 0) return;

    const mostrarTodo = () => {
      for (const el of elementos) el.classList.add("visible");
    };

    // Quien pidió menos movimiento ve todo de una, sin esperar al scroll.
    const menosMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (menosMovimiento.matches || typeof IntersectionObserver === "undefined") {
      mostrarTodo();
      return;
    }

    const io = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("visible");
          io.unobserve(e.target); // Se anima una vez, no en cada scroll.
        }
      },
      // Se dispara un poco antes de que la sección toque el borde inferior,
      // así la animación termina cuando el visitante ya la está mirando.
      { rootMargin: "0px 0px -10% 0px", threshold: 0.05 },
    );

    for (const el of elementos) io.observe(el);

    /*
     * Red de seguridad. El estado oculto lo pone el CSS, así que si el observer
     * no llegara a disparar —bug del navegador, pestaña que nunca compone
     * frames, extensión que lo rompe— la página se quedaría en blanco para
     * siempre. Pasado este plazo se destapa todo: en el peor caso se pierde la
     * animación, que es infinitamente mejor que perder el contenido.
     */
    const reseguro = setTimeout(mostrarTodo, 3000);

    // Si alguien activa "reducir movimiento" con la página abierta, se destapa
    // lo que quede pendiente en vez de dejarlo invisible para siempre.
    const alCambiar = (e: MediaQueryListEvent) => {
      if (e.matches) {
        io.disconnect();
        mostrarTodo();
      }
    };
    menosMovimiento.addEventListener("change", alCambiar);

    return () => {
      clearTimeout(reseguro);
      io.disconnect();
      menosMovimiento.removeEventListener("change", alCambiar);
    };
  }, []);

  return null;
}
