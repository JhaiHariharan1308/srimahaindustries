/** A list kept in localStorage and shared between components and browser tabs. */
export interface PersistentList<T> {
  get: () => T[];
  getServer: () => T[];
  set: (update: (prev: T[]) => T[]) => void;
  subscribe: (listener: () => void) => () => void;
}

export function createPersistentList<T>(key: string): PersistentList<T> {
  const empty: T[] = [];
  const listeners = new Set<() => void>();
  let value: T[] | undefined;

  const read = (): T[] => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(parsed) ? parsed : empty;
    } catch {
      return empty;
    }
  };
  const emit = () => listeners.forEach((l) => l());
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key) return;
    value = read();
    emit();
  };

  return {
    get: () => (value ??= read()),
    getServer: () => empty,
    set(update) {
      value = update((value ??= read()));
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // Storage can be full or blocked; the list still works until the page closes.
      }
      emit();
    },
    subscribe(listener) {
      if (listeners.size === 0) window.addEventListener("storage", onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
  };
}
