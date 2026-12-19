// The session is bigger than SecureStore's ~2 KB per value, so it is split.
export type KeyValue = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<void>;
  removeItem: (key: string) => Promise<void>;
};

const SIZE = 1800;

export function chunked(store: KeyValue): KeyValue {
  const count = async (key: string) => Number(await store.getItem(`${key}.n`)) || 0;
  const removeFrom = async (key: string, start: number, end: number) => {
    for (let i = start; i < end; i++) await store.removeItem(`${key}.${i}`);
  };
  return {
    async getItem(key) {
      const n = await count(key);
      if (!n) return null;
      const parts: string[] = [];
      for (let i = 0; i < n; i++) {
        const part = await store.getItem(`${key}.${i}`);
        if (part === null) return null;
        parts.push(part);
      }
      return parts.join('');
    },
    async setItem(key, value) {
      const before = await count(key);
      const n = Math.ceil(value.length / SIZE);
      for (let i = 0; i < n; i++) await store.setItem(`${key}.${i}`, value.slice(i * SIZE, (i + 1) * SIZE));
      await store.setItem(`${key}.n`, String(n));
      await removeFrom(key, n, before);
    },
    async removeItem(key) {
      const n = await count(key);
      await store.removeItem(`${key}.n`);
      await removeFrom(key, 0, n);
    },
  };
}
