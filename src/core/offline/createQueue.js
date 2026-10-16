// created by Lakshit Desai
const { AppError } = require('../errors/AppError');
function createQueue({ storage, maxOperations = 100, now = Date.now }) {
  const handlers = new Map();
  let flight = null;
  let serial = Promise.resolve();
  let epoch = 0;
  const mutate = fn => {
    const p = serial.then(fn);
    serial = p.catch(() => {});
    return p;
  };
  const list = async () => (await storage.read('queue')) || [];
  const register = (type, handler) => {
    if (handlers.has(type)) throw new Error(`Duplicate queue handler: ${type}`);
    handlers.set(type, handler);
    return () => handlers.delete(type);
  };
  const enqueue = operation =>
    mutate(async () => {
      if (
        !operation?.id ||
        !operation.idempotencyKey ||
        !operation.type ||
        !handlers.has(operation.type) ||
        operation.safeToPersist !== true
      )
        throw new AppError(
          'UNSAFE_OPERATION',
          'Register a handler, idempotency key and explicit non-sensitive persistence policy',
        );
      const items = await list();
      if (
        items.some(
          x =>
            x.id === operation.id ||
            x.idempotencyKey === operation.idempotencyKey,
        )
      )
        return;
      if (items.length >= maxOperations)
        throw new AppError('QUEUE_FULL', 'Offline queue limit reached');
      await storage.save('queue', [
        ...items,
        { ...operation, queuedAt: now(), attempts: 0 },
      ]);
    });
  const flush = () => {
    if (flight) return flight;
    const gen = epoch;
    flight = (async () => {
      // Stop on the first failure so ordered operations are never reordered silently.
      for (const item of await mutate(list)) {
        if (gen !== epoch) break;
        const handler = handlers.get(item.type);
        if (!handler)
          throw new AppError('QUEUE_HANDLER', 'Queue handler unavailable');
        try {
          await handler(item.payload, { idempotencyKey: item.idempotencyKey });
          await mutate(async () => {
            if (gen === epoch)
              await storage.save(
                'queue',
                (await list()).filter(x => x.id !== item.id),
              );
          });
        } catch (error) {
          await mutate(async () => {
            if (gen === epoch)
              await storage.save(
                'queue',
                (await list()).map(x =>
                  x.id === item.id
                    ? {
                        ...x,
                        attempts: x.attempts + 1,
                        lastError: error.code || 'SYNC_FAILED',
                      }
                    : x,
                ),
              );
          });
          throw error;
        }
      }
    })().finally(() => {
      flight = null;
    });
    return flight;
  };
  return {
    register,
    enqueue,
    list,
    flush,
    clear: () => {
      epoch++;
      return mutate(() => storage.remove('queue'));
    },
  };
}
module.exports = { createQueue };
