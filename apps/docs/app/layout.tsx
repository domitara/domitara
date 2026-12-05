import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DocsProvider } from '@/components/docs-provider';
import './global.css';

export const metadata: Metadata = {
  title: { default: 'Domitara', template: '%s | Domitara' },
  description: 'Documentation for Domitara, a self-hosted home inventory and management app.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="flex min-h-screen flex-col font-sans">
        <DocsProvider>{children}</DocsProvider>
      </body>
    </html>
  );
}
