import { docs } from '@/.source/server';
import { loader } from 'fumadocs-core/source';
import type { OperationOutput, WebhookOutput } from 'fumadocs-openapi';
import { createOpenAPI } from 'fumadocs-openapi/server';

const openapi = createOpenAPI({ input: ['./.generated/openapi.json'] });

export const source = loader(
  {
    docs: docs.toFumadocsSource(),
    openapi: await openapi.staticSource({
      baseDir: 'api/reference',
      groupBy: (entry) =>
        (entry.type === 'operation' ? entry.item.path.split('/')[3] : null) ?? 'system',
      name(entry: Omit<OperationOutput, 'path'> | Omit<WebhookOutput, 'path'>) {
        if (entry.type === 'webhook') return entry.item.name;
        const route = entry.item.path.replace(/^\/api\/v1\//, '');
        const slug = this.routePathToFilePath(route).replaceAll('/', '-');
        return entry.item.method.toLowerCase() + '-' + slug;
      },
    }),
  },
  { baseUrl: '/', plugins: [openapi.loaderPlugin()] }
);
