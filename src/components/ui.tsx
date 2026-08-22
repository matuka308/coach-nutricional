"use client";

import { useState, type ReactNode } from "react";

export function Campo({
  label,
  ayuda,
  error,
  nota,
  children,
  ancho = "full",
}: {
  label: string;
  ayuda?: string;
  error?: string;
  /** Confirmación bajo el campo: lo que el sistema entendió de lo que se escribió. */
  nota?: ReactNode;
  children: ReactNode;
  ancho?: "full" | "mitad";
}) {
  return (
    <label className={`block ${ancho === "mitad" ? "sm:col-span-1" : "sm:col-span-2"}`}>
      <span className="mb-1.5 block text-xs font-bold tracking-widest text-ink uppercase">
        {label}
      </span>
      {ayuda && <span className="mb-2 block text-xs leading-relaxed text-muted">{ayuda}</span>}
      {children}
      {error && <span className="mt-1.5 block text-xs text-accent">{error}</span>}
      {!error && nota && <span className="mt-1.5 block text-xs text-muted">{nota}</span>}
    </label>
  );
}

const baseInput =
  "w-full border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-accent";

export function Texto({
  error,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & { error?: string }) {
  return (
    <input
      {...props}
      className={`${baseInput} ${error ? "border-accent" : "border-line"}`}
    />
  );
}

/**
 * Campo numérico que se puede vaciar.
 *
 * Con un input controlado por un número, borrar el contenido produce `Number("")
 * === 0`, así que el campo se rellena solo con un 0 y hay que borrarlo a mano
 * antes de escribir. Acá el estado que manda mientras se tipea es el TEXTO; el
 * número sale sólo cuando lo escrito es un número válido.
 *
 * `undefined` significa campo vacío: quien lo use decide si eso es válido o si
 * la validación tiene que reclamarlo.
 */
export function Numero({
  valor,
  onChange,
  error,
  ...props
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & {
  valor: number | undefined;
  onChange: (v: number | undefined) => void;
  error?: string;
}) {
  const comoTexto = (v: number | undefined) =>
    v === undefined || Number.isNaN(v) ? "" : String(v);

  const [texto, setTexto] = useState(() => comoTexto(valor));
  const [ultimoValor, setUltimoValor] = useState(valor);

  // Si el valor cambia desde afuera, se refleja. Se ajusta durante el render en
  // lugar de usar un efecto, que provocaría un render en cascada.
  if (valor !== ultimoValor) {
    setUltimoValor(valor);
    if (Number(texto) !== valor) setTexto(comoTexto(valor));
  }

  return (
    <input
      {...props}
      type="number"
      inputMode="decimal"
      value={texto}
      onChange={(e) => {
        const t = e.target.value;
        setTexto(t);
        if (t.trim() === "") {
          onChange(undefined);
          return;
        }
        const n = Number(t);
        if (!Number.isNaN(n)) onChange(n);
      }}
      className={`${baseInput} ${error ? "border-accent" : "border-line"}`}
    />
  );
}

export function Area({
  error,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { error?: string }) {
  return (
    <textarea
      {...props}
      className={`${baseInput} min-h-24 resize-y ${error ? "border-accent" : "border-line"}`}
    />
  );
}

export function Selector({
  error,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement> & { error?: string }) {
  return (
    <select
      {...props}
      className={`${baseInput} ${error ? "border-accent" : "border-line"}`}
    >
      {children}
    </select>
  );
}

/** Grupo de opciones tipo "chips". Reemplaza a los radios cuando hay pocas opciones. */
export function Opciones<T extends string>({
  valor,
  onChange,
  opciones,
  multiple = false,
  valores,
  onToggle,
}: {
  valor?: T;
  onChange?: (v: T) => void;
  opciones: { v: T; t: string; d?: string }[];
  multiple?: boolean;
  valores?: T[];
  onToggle?: (v: T) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {opciones.map((o) => {
        const activo = multiple ? valores?.includes(o.v) : valor === o.v;
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={activo}
            onClick={() => (multiple ? onToggle?.(o.v) : onChange?.(o.v))}
            className={`border px-3.5 py-2.5 text-left text-sm transition ${
              activo
                ? "border-accent bg-accent/10 text-ink"
                : "border-line bg-surface text-muted hover:border-muted"
            }`}
          >
            <span className="block font-medium">{o.t}</span>
            {o.d && <span className="mt-0.5 block text-xs text-muted">{o.d}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Escala({
  valor,
  onChange,
  min = 1,
  max = 5,
  etiquetas,
}: {
  valor: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  etiquetas?: [string, string];
}) {
  const items = Array.from({ length: max - min + 1 }, (_, k) => min + k);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={valor === n}
            onClick={() => onChange(n)}
            className={`numeric h-10 w-10 border text-sm transition ${
              valor === n
                ? "border-accent bg-accent text-fondo"
                : "border-line bg-surface text-muted hover:border-muted"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      {etiquetas && (
        <div className="mt-1.5 flex justify-between text-[0.7rem] text-muted">
          <span>{etiquetas[0]}</span>
          <span>{etiquetas[1]}</span>
        </div>
      )}
    </div>
  );
}

export function Aviso({
  nivel = "info",
  titulo,
  children,
}: {
  nivel?: "info" | "advertencia" | "critica";
  titulo?: string;
  children: ReactNode;
}) {
  const estilos = {
    info: "border-line bg-surface text-muted",
    advertencia: "border-amber-500/40 bg-amber-500/5 text-amber-100/80",
    critica: "border-accent/50 bg-accent/5 text-accent-soft",
  }[nivel];
  return (
    <div className={`border p-4 text-sm leading-relaxed ${estilos}`}>
      {titulo && <div className="mb-1 font-bold text-ink">{titulo}</div>}
      {children}
    </div>
  );
}
