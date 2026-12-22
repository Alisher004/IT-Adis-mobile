/** Локальный идентификатор. Для одного устройства этого достаточно; для сервера замените на UUID. */
export function newId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
}

export function nowIso(): string {
  return new Date().toISOString();
}
