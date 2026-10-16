// created by Lakshit Desai
import { AppError } from '../core/errors/AppError';
export function createRepository(client, { path, schema, listSchema }) {
  if (!path?.startsWith('/'))
    throw new AppError(
      'REPOSITORY_CONFIG',
      'Repository requires a relative resource path',
    );
  const idPath = id => `${path}/${encodeURIComponent(String(id))}`;
  return {
    list: ({ page = 1, pageSize = 20, signal } = {}) =>
      client.get(path, {
        params: { page, pageSize },
        signal,
        schema: listSchema,
      }),
    get: (id, { signal } = {}) => client.get(idPath(id), { signal, schema }),
    create: (data, options) => client.post(path, data, { ...options, schema }),
    update: (id, data, options) =>
      client.patch(idPath(id), data, { ...options, schema }),
    remove: (id, options) => client.delete(idPath(id), options),
  };
}
