/**
 * Datos del coach. Punto único de edición: cambiar acá se refleja en la
 * landing, en el formulario y en el email del plan.
 */
export const COACH = {
  nombre: "Matías A. González",
  credenciales: ["Coach Nutricional", "CrossFit Trainer Level 1"],
  email: "matiasgonzalez308@gmail.com",
  telefono: "11 6155 8274",
  /** Formato internacional para wa.me: sin +, sin espacios. */
  whatsapp: "5491161558274",
  marca: "Nutrición de Rendimiento",
} as const;

export const whatsappUrl = (mensaje: string) =>
  `https://wa.me/${COACH.whatsapp}?text=${encodeURIComponent(mensaje)}`;
