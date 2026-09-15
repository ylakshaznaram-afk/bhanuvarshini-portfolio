import type { MetadataRoute } from 'next';

import { getDefaultPortfolio } from '@/lib/db';
import { getSiteUrl } from '@/lib/site-url';

/**
 * The landing page, plus the canonical URL of each published portfolio. The
 * database read is guarded for the same reason as the social image: this route
 * is generated during the build, before a database is guaranteed to answer.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = getSiteUrl();
  const entries: MetadataRoute.Sitemap = [
    {
      url: site,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 1,
    },
  ];

  try {
    const portfolio = await getDefaultPortfolio();
    if (portfolio) {
      entries.push({
        url: `${site}/portfolio/${portfolio.username}`,
        lastModified: portfolio.updatedAt ? new Date(portfolio.updatedAt) : new Date(),
        changeFrequency: 'monthly',
        priority: 0.8,
      });
    }
  } catch {
    // The landing page alone is still a valid sitemap.
  }

  return entries;
}
