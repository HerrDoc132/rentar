import { badRequest } from './errores';

/** Convierte un parámetro de ruta en un id numérico positivo o responde 400. */
export function idPositivo(valor: string): number {
  const id = Number(valor);
  if (!Number.isSafeInteger(id) || id <= 0) throw badRequest('ID inválido.');
  return id;
}
