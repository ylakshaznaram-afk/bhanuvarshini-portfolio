import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';

import { Toaster } from '@/components/ui/toaster';
import { getDefaultPortfolio } from '@/lib/db';

import './globals.css';

const sans = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  // Next prerenders static pages such as /_not-found at build time, and this
  // layout wraps them too. The database is not guaranteed to be reachable
  // during a build, so a failed lookup must degrade to generic metadata rather
  // than take the whole build down with it.
  let portfolio: Awaited<ReturnType<typeof getDefaultPortfolio>>;
  try {
    portfolio = await getDefaultPortfolio();
  } catch {
    portfolio = undefined;
  }

  const name = portfolio?.profile.name ?? 'AI/ML Engineer Portfolio';
  const title = portfolio?.profile.title ?? 'AI/ML Engineer';
  const description =
    portfolio?.profile.summary ??
    'Interactive portfolio platform for AI/ML engineers, with a built-in CMS.';

  return {
    title: { default: `${name} — ${title}`, template: `%s — ${name}` },
    description,
    applicationName: 'Neural Portfolio',
    keywords: [
      'AI Engineer',
      'Machine Learning Engineer',
      'Agentic AI',
      'RAG',
      'LLM',
      'MLOps',
      name,
    ],
    authors: [{ name }],
    openGraph: {
      title: `${name} — ${title}`,
      description,
      type: 'profile',
      siteName: name,
    },
    twitter: { card: 'summary_large_image', title: `${name} — ${title}`, description },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: '#05060a',
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} dark`}>
      <body className="min-h-screen">
        <a
          href="#hero"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-neural-cyan focus:px-4 focus:py-2 focus:text-slate-950"
        >
          Skip to content
        </a>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
