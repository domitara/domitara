import { createSearchAPI } from 'fumadocs-core/search/server';
import { source } from '@/lib/source';

export const dynamic = 'force-static';

export const { staticGET: GET } = createSearchAPI('advanced', {
  indexes: source.getPages().map((page) => ({
    id: page.url,
    url: page.url,
    title: page.data.title ?? page.slugs.at(-1) ?? 'Introduction',
    description: page.data.description,
    structuredData: page.data.structuredData,
  })),
});
