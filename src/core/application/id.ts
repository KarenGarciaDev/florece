export type GenerarId = () => string;

/** UUID v4 compatible con columnas uuid de PostgreSQL (no criptográfico). */
export const generarUuid: GenerarId = () =>
  'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === 'x' ? r : (r % 4) + 8).toString(16);
  });
