import type { Portfolio } from '@/lib/types';
import { ClosingStatement } from './ClosingStatement';
import { CursorHalo } from './CursorHalo';
import { ContactSection } from './ContactSection';
import { Credentials } from './Credentials';
import { ExperienceIndex } from './ExperienceIndex';
import { Hero } from './Hero';
import { IntroStatement } from './IntroStatement';
import { Navbar } from './Navbar';
import { SelectedProjects } from './SelectedProjects';
import { SkillsMatrix } from './SkillsMatrix';
import { StatsBand } from './StatsBand';
import { TechMarquee } from './TechMarquee';

/**
 * The `editorial` class scopes the light theme to the public portfolio. The
 * admin dashboard keeps the dark tokens declared at the top of globals.css.
 */
export function PortfolioView({
  portfolio,
  isAuthenticated,
}: {
  portfolio: Portfolio;
  isAuthenticated: boolean;
}) {
  const { profile, username } = portfolio;

  return (
    <div className="editorial min-h-screen">
      <CursorHalo />
      <Navbar name={profile.name} title={profile.title} isAuthenticated={isAuthenticated} />

      <main>
        <Hero profile={profile} />
        <IntroStatement
          profile={profile}
          username={username}
          experiences={portfolio.experiences}
        />
        <StatsBand stats={portfolio.stats} />
        <TechMarquee categories={portfolio.skillCategories} />
        <SelectedProjects projects={portfolio.projects} />
        <ExperienceIndex experiences={portfolio.experiences} />
        <SkillsMatrix categories={portfolio.skillCategories} />
        <Credentials
          certifications={portfolio.certifications}
          education={portfolio.education}
        />
        <ContactSection profile={profile} username={username} />
      </main>

      <ClosingStatement profile={profile} />
    </div>
  );
}
