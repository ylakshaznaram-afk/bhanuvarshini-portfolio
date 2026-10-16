import { PortfolioThemeProvider } from '@/components/portfolio/theme';
import { DrawingRuntime } from '@/components/drawing/runtime';
import { controlCenterFor } from '@/lib/control-center';
import type { Portfolio } from '@/lib/types';
import { AnchorAlign } from './AnchorAlign';
import { CapabilitySchedule } from './CapabilitySchedule';
import { ControlCenterHero } from './ControlCenterHero';
import { Contact } from './Contact';
import { Credentials } from './Credentials';
import { Evidence } from './Evidence';
import { draftingFontVariables, techFont } from './fonts';
import { Hero } from './Hero';
import { RevisionHistory } from './RevisionHistory';
import { SheetFooter } from './SheetFooter';
import { SheetHeader } from './SheetHeader';
import { Work } from './Work';

/**
 * The exploded-view portfolio: the page drawn as a set of engineering sheets.
 *
 * Order follows what a hiring manager needs, fastest first: who this is and how
 * to reach her, the results, the systems themselves, then history, tools,
 * credentials and contact. Every section reads from the CMS record.
 */
export function DraftingView({
  portfolio,
  isAuthenticated,
}: {
  portfolio: Portfolio;
  isAuthenticated: boolean;
}) {
  const { profile, username } = portfolio;
  const resumeHref = profile.resumeUrl || `/api/resume?u=${encodeURIComponent(username)}`;
  // The month a current role runs to. Read once here, on the server, so the
  // visitor's own clock cannot disagree with the page it hydrates.
  const now = new Date();
  const currentMonth = now.getUTCFullYear() * 12 + now.getUTCMonth();

  // When this portfolio has a 3D control center, the page opens on it. Her
  // name, current role and CV come from the record, so the scene follows it.
  const controlCenter = controlCenterFor(username);
  const current = portfolio.experiences.find((experience) => experience.current) ?? portfolio.experiences[0];
  const controlCenterSrc = controlCenter
    ? `${controlCenter}?${new URLSearchParams({
        embed: '1',
        name: profile.name,
        role: current ? `${current.role} · ${current.company}` : profile.title,
        place: profile.location,
        cv: resumeHref,
      })}`
    : null;

  return (
    <PortfolioThemeProvider
      theme={portfolio.theme ?? 'editorial'}
      layout="exploded"
      className={draftingFontVariables}
    >
      <DrawingRuntime techFamily={techFont.style.fontFamily} after={controlCenterSrc ? 'control-center' : undefined}>
        <SheetHeader
          name={profile.name}
          resumeHref={resumeHref}
          isAuthenticated={isAuthenticated}
          hasProjects={portfolio.projects.length > 0}
          hasExperience={portfolio.experiences.length > 0}
          hasSkills={portfolio.skillCategories.length > 0}
          hasCredentials={portfolio.certifications.length + portfolio.education.length > 0}
          darkOver={controlCenterSrc ? 'control-center' : undefined}
        />
        <main id="drafting-main">
          {controlCenterSrc ? <ControlCenterHero src={controlCenterSrc} name={profile.name} /> : null}
          <Hero
            profile={profile}
            projects={portfolio.projects}
            experiences={portfolio.experiences}
            resumeHref={resumeHref}
          />
          <Evidence stats={portfolio.stats} />
          <Work projects={portfolio.projects} experiences={portfolio.experiences} />
          <RevisionHistory
            experiences={portfolio.experiences}
            projects={portfolio.projects}
            currentMonth={currentMonth}
          />
          <CapabilitySchedule
            categories={portfolio.skillCategories}
            projects={portfolio.projects}
            experiences={portfolio.experiences}
          />
          <Credentials
            certifications={portfolio.certifications}
            education={portfolio.education}
          />
          <Contact profile={profile} username={username} resumeHref={resumeHref} />
        </main>
        <SheetFooter profile={profile} isAuthenticated={isAuthenticated} />
        <AnchorAlign />
      </DrawingRuntime>
    </PortfolioThemeProvider>
  );
}
