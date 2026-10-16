// created by Lakshit Desai
const { AppError } = require('../errors/AppError');
function createStorage(
  driver,
  { namespace = 'app', version = 1, migrations = {}, now = Date.now } = {},
) {
  const key = k => `${namespace}:${k}`;
  const remove = k => driver.removeItem(key(k));
  const save = async (k, value, { ttlMs } = {}) => {
    await driver.setItem(
      key(k),
      JSON.stringify({
        version,
        value,
        expiresAt: ttlMs ? now() + ttlMs : null,
      }),
    );
    return value;
  };
  const read = async k => {
    const raw = await driver.getItem(key(k));
    if (raw === null) return null;
    let envelope;
    try {
      envelope = JSON.parse(raw);
      if (
        !envelope ||
        !Number.isInteger(envelope.version) ||
        !('value' in envelope)
      )
        throw new Error('Invalid envelope');
    } catch (cause) {
      await remove(k);
      throw new AppError('STORAGE_CORRUPT', `Corrupt storage entry: ${k}`, {
        cause,
      });
    }
    if (envelope.expiresAt && envelope.expiresAt <= now()) {
      await remove(k);
      return null;
    }
    if (envelope.version > version)
      throw new AppError(
        'STORAGE_VERSION',
        'Stored data is from a newer application',
      );
    if (envelope.version < version) {
      let value = envelope.value;
      for (let n = envelope.version + 1; n <= version; n++) {
        if (!migrations[n])
          throw new AppError('STORAGE_MIGRATION', `Missing migration ${n}`);
        value = await migrations[n](value);
      }
      await save(k, value, {
        ttlMs: envelope.expiresAt ? envelope.expiresAt - now() : undefined,
      });
      return value;
    }
    return envelope.value;
  };
  let queue = Promise.resolve();
  const update = (k, fn) => {
    const work = queue.then(async () => save(k, await fn(await read(k))));
    queue = work.catch(() => {});
    return work;
  };
  const clear = async () => {
    const keys = (await driver.getAllKeys()).filter(k =>
      k.startsWith(namespace + ':'),
    );
    await Promise.all(keys.map(k => driver.removeItem(k)));
  };
  return { save, read, update, remove, clear };
}
module.exports = { createStorage };
