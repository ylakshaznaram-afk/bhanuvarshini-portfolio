import type { Metadata, Viewport } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';

import { Toaster } from '@/components/ui/toaster';
import { getDefaultPortfolio } from '@/lib/db';
import { getSiteUrl } from '@/lib/site-url';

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
    // Without this, the generated social image resolves against localhost and
    // the shared link previews as a broken card.
    metadataBase: new URL(getSiteUrl()),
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

/**
 * Tuned for the public portfolio, which is the light editorial theme. A dark
 * theme-color tinted the phone browser bar near-black above a cream page, and
 * `color-scheme: dark` made the contact form's native inputs render dark on it.
 * The admin, login and register routes export their own dark viewport.
 */
export const viewport: Viewport = {
  themeColor: '#f2f1ec',
  width: 'device-width',
  initialScale: 1,
  colorScheme: 'light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} dark`}>
      <body className="min-h-screen">
        <a
          // Targets the wrapper below rather than a section id, so the link
          // works on every route. It previously pointed at "#hero", which no
          // page defines - the skip link went nowhere.
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-lg focus:bg-neural-cyan focus:px-4 focus:py-2 focus:text-slate-950"
        >
          Skip to content
        </a>
        <div id="main-content">{children}</div>
        <Toaster />
      </body>
    </html>
  );
}
