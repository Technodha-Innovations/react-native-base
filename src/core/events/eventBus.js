// created by Lakshit Desai
export function createEventBus() {
  const events = new Map();
  return {
    on(name, fn) {
      if (!events.has(name)) events.set(name, new Set());
      events.get(name).add(fn);
      return () => events.get(name)?.delete(fn);
    },
    emit(name, value) {
      events.get(name)?.forEach(fn => fn(value));
    },
    clear() {
      events.clear();
    },
  };
}
export const events = createEventBus();
