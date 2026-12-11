/** Zona horaria obligatoria de VentaDía: America/Lima (UTC-5). */
export const LIMA_TIME_ZONE = 'America/Lima';

/**
 * Devuelve la fecha de hoy (o de `date`) como YYYY-MM-DD calculada
 * en America/Lima, nunca en la zona local del navegador.
 * Intl 'en-CA' produce exactamente YYYY-MM-DD.
 */
export function todayInLima(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: LIMA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

/** Formatea una fecha/hora ISO (soldAt, en UTC) en America/Lima. */
export function formatDateTimeInLima(value: string | Date): string {
  return new Intl.DateTimeFormat('es-PE', {
    timeZone: LIMA_TIME_ZONE,
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

/** Formatea un monto en soles (PEN). */
export function formatMoney(value: number): string {
  return new Intl.NumberFormat('es-PE', {
    style: 'currency',
    currency: 'PEN',
  }).format(value ?? 0);
}
