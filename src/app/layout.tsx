import type { Metadata } from "next";
import { Archivo_Black, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { COACH } from "@/lib/coach";

const display = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const body = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: `${COACH.nombre} — Nutrición para rendimiento deportivo`,
  description:
    "Planes de alimentación periodizados para CrossFit, Hyrox y deportes híbridos. Gramos exactos, adaptados a tu semana de entrenamiento y con el porqué de cada número.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <head>
        {/*
         * Las secciones con `.revelar` arrancan invisibles y las destapa un
         * IntersectionObserver. Sin JS ese observer no corre nunca, así que acá
         * se anula el estado oculto y la página se lee igual.
         */}
        <noscript>
          <style>{".revelar,.revelar-grupo>*{opacity:1!important;transform:none!important}"}</style>
        </noscript>
      </head>
      <body className={`${display.variable} ${body.variable} ${mono.variable}`}>
        {children}
      </body>
    </html>
  );
}
