import { fail, handleRouteError } from '@/lib/api-helpers';
import { getDefaultPortfolio, getPortfolioByUsername } from '@/lib/db';
import { sortPortfolio } from '@/lib/portfolio-service';
import type { Portfolio } from '@/lib/types';
import { formatDateRange } from '@/lib/utils';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Renders the *live* CMS content as a plain-text CV so the download never drifts. */
function renderResume(portfolio: Portfolio): string {
  const { profile } = portfolio;
  const lines: string[] = [];
  const rule = '='.repeat(72);

  lines.push(profile.name.toUpperCase(), profile.title);
  lines.push(
    [profile.location, profile.phone, profile.email].filter(Boolean).join('  |  '),
  );
  if (profile.linkedin) lines.push(profile.linkedin);
  lines.push('', rule, 'SUMMARY', rule, profile.summary, '');

  if (portfolio.experiences.length) {
    lines.push(rule, 'PROFESSIONAL EXPERIENCE', rule);
    portfolio.experiences.forEach((exp) => {
      lines.push(
        `${exp.company} - ${exp.role}`,
        [exp.location, formatDateRange(exp.startDate, exp.endDate, exp.current)]
          .filter(Boolean)
          .join('  |  '),
      );
      exp.highlights.forEach((highlight) => lines.push(`  - ${highlight}`));
      if (exp.tech.length) lines.push(`  Tech: ${exp.tech.join(', ')}`);
      lines.push('');
    });
  }

  if (portfolio.projects.length) {
    lines.push(rule, 'SELECTED PROJECTS', rule);
    portfolio.projects.forEach((project) => {
      lines.push(`${project.title}${project.category ? ` (${project.category})` : ''}`);
      lines.push(`  ${project.description}`);
      project.highlights.forEach((highlight) => lines.push(`  - ${highlight}`));
      if (project.tech.length) lines.push(`  Tech: ${project.tech.join(', ')}`);
      lines.push('');
    });
  }

  if (portfolio.skillCategories.length) {
    lines.push(rule, 'TECHNICAL SKILLS', rule);
    portfolio.skillCategories.forEach((category) => {
      lines.push(`${category.name}: ${category.skills.map((s) => s.name).join(', ')}`);
    });
    lines.push('');
  }

  if (portfolio.education.length) {
    lines.push(rule, 'EDUCATION', rule);
    portfolio.education.forEach((entry) => {
      const degree = [entry.degree, entry.field].filter(Boolean).join(' in ');
      lines.push(`${degree} - ${entry.institution}`);
      const meta = [entry.location, [entry.startYear, entry.endYear].filter(Boolean).join(' - ')]
        .filter(Boolean)
        .join('  |  ');
      if (meta) lines.push(`  ${meta}`);
    });
    lines.push('');
  }

  if (portfolio.certifications.length) {
    lines.push(rule, 'CERTIFICATIONS', rule);
    portfolio.certifications.forEach((cert) => {
      lines.push(
        `${cert.title} - ${cert.issuer}${cert.issueDate ? ` (${cert.issueDate})` : ''}`,
      );
      cert.courses.forEach((course) => lines.push(`  * ${course}`));
      if (cert.credentialUrl) lines.push(`  Verify: ${cert.credentialUrl}`);
      lines.push('');
    });
  }

  return lines.join('\n');
}

export async function GET(request: Request) {
  try {
    const username = new URL(request.url).searchParams.get('u');
    const portfolio = username
      ? await getPortfolioByUsername(username)
      : await getDefaultPortfolio();

    if (!portfolio) return fail('No portfolio found.', 404);

    const body = renderResume(sortPortfolio(portfolio));
    const filename = `${portfolio.profile.name.replace(/\s+/g, '-')}-CV.txt`;

    return new Response(body, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}
