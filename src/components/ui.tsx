"use client";

import type { ReactNode } from "react";

export function Campo({
  label,
  ayuda,
  error,
  children,
  ancho = "full",
}: {
  label: string;
  ayuda?: string;
  error?: string;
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
