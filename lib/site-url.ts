/**
 * The public origin of this deployment.
 *
 * Social previews, robots.txt and the sitemap all need absolute URLs, and a
 * relative one silently resolves against localhost during a build. Vercel
 * exposes the production domain as an environment variable, so the common case
 * needs no configuration; the explicit override exists for custom domains.
 */
export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;

  return 'https://bhanuvarshini-portfolio.vercel.app';
}
