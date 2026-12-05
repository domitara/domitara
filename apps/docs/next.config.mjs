import { createMDX } from 'fumadocs-mdx/next';
import { basePath } from './site.config.mjs';

export default createMDX()({
  basePath,
  output: 'export',
  trailingSlash: true,
  reactStrictMode: true,
  images: { unoptimized: true },
});
