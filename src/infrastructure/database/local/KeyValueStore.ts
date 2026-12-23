export interface KeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export function memoriaStore(): KeyValueStore {
  const datos = new Map<string, string>();
  return {
    getItem: async (k) => datos.get(k) ?? null,
    setItem: async (k, v) => void datos.set(k, v),
    removeItem: async (k) => void datos.delete(k),
  };
}
