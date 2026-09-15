import type { MetadataRoute } from 'next';

import { getSiteUrl } from '@/lib/site-url';

/**
 * The portfolio itself should be indexed; the CMS and its API should not. A
 * search result pointing at the login screen is noise at best.
 */
export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/admin/', '/api/', '/login', '/register'],
    },
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
