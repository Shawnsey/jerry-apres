// localStorage, or memory where the browser refuses it.
const memory = new Map<string, string>();

export default {
  getItem: async (key: string) => {
    try { return localStorage.getItem(key); } catch { return memory.get(key) ?? null; }
  },
  setItem: async (key: string, value: string) => {
    try { localStorage.setItem(key, value); } catch { memory.set(key, value); }
  },
  removeItem: async (key: string) => {
    memory.delete(key);
    try { localStorage.removeItem(key); } catch { /* memory only */ }
  },
};
