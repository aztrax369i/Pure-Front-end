// Reglas de formato y longitud
export const PATTERNS = Object.freeze({
  name: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,100}$/,
  email: /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/,
  phone: /^\d{10}$/,
  postalCode: /^\d{5}$/,
  orderNumber: /^[A-Za-z0-9-]{3,20}$/,
});

// BCrypt solo procesa 72 bytes
const byteLength = (value) => new TextEncoder().encode(value).length;

export const rules = {
  required: (v) => (String(v ?? "").trim() ? "" : "Este campo es obligatorio."),
  name: (v) => (PATTERNS.name.test(String(v).trim()) ? "" : "Usa de 2 a 100 letras."),
  email: (v) => (PATTERNS.email.test(String(v).trim()) && String(v).length <= 150 ? "" : "Escribe un correo válido."),
  phoneOptional: (v) => (!v || PATTERNS.phone.test(v) ? "" : "Escribe 10 dígitos sin espacios."),
  phone: (v) => (PATTERNS.phone.test(v) ? "" : "Escribe 10 dígitos sin espacios."),
  postalCode: (v) => (PATTERNS.postalCode.test(v) ? "" : "El código postal tiene 5 dígitos."),
  password: (v) => {
    if (String(v).length < 8) return "Usa al menos 8 caracteres.";
    if (byteLength(v) > 72) return "La contraseña es demasiado larga.";
    if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Incluye al menos una letra y un número.";
    return "";
  },
  length: (min, max) => (v) => {
    const n = String(v ?? "").trim().length;
    return n >= min && n <= max ? "" : `Usa entre ${min} y ${max} caracteres.`;
  },
  checked: (v) => (v ? "" : "Debes aceptar para continuar."),
};

// Mensaje para validaciones nativas
export function nativeMessage(field) {
  const v = field.validity;
  if (v.valid) return "";
  if (v.valueMissing) return field.type === "checkbox" ? rules.checked(false) : rules.required("");
  if (v.typeMismatch) return "El formato no es válido.";
  if (v.tooShort || v.tooLong) return `Usa entre ${field.minLength} y ${field.maxLength} caracteres.`;
  if (v.rangeUnderflow || v.rangeOverflow) return `Usa un valor entre ${field.min} y ${field.max}.`;
  if (v.patternMismatch) return field.title || "El formato no es válido.";
  return field.validationMessage;
}
