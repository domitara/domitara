import defaultComponents, { createRelativeLink } from 'fumadocs-ui/mdx';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/page';
import { notFound } from 'next/navigation';
import { OpenAPIPage } from '@/components/openapi-page';
import { source } from '@/lib/source';
import { basePath } from '@/site.config.mjs';

export const dynamicParams = false;

export function generateStaticParams() {
  return source.generateParams();
}

type Props = { params: Promise<{ slug?: string[] }> };

export async function generateMetadata({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();

  return { title: page.data.title, description: page.data.description };
}

export default async function Page({ params }: Props) {
  const page = source.getPage((await params).slug);
  if (!page) notFound();

  if (page.type === 'openapi') {
    return (
      <DocsPage full>
        <DocsTitle>{page.data.title}</DocsTitle>
        <DocsBody>
          <OpenAPIPage {...page.data.getOpenAPIPageProps()} />
        </DocsBody>
      </DocsPage>
    );
  }

  const Content = page.data.body;
  return (
    <DocsPage toc={page.data.toc}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription>{page.data.description}</DocsDescription>
      <DocsBody>
        <Content
          components={{
            ...defaultComponents,
            a: createRelativeLink(source, page),
            img: ({ src, alt, ...props }) => (
              <img
                {...props}
                src={typeof src === 'string' && src.startsWith('/img/') ? basePath + src : src}
                alt={alt ?? ''}
              />
            ),
          }}
        />
      </DocsBody>
    </DocsPage>
  );
}
