import type { Portfolio } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ClosingStatement } from './ClosingStatement';
import { CursorHalo } from './CursorHalo';
import { ContactSection } from './ContactSection';
import { Credentials } from './Credentials';
import { ExperienceIndex } from './ExperienceIndex';
import { Hero } from './Hero';
import { IntroStatement } from './IntroStatement';
import { Navbar } from './Navbar';
import { PortfolioThemeProvider } from './theme';
import { SelectedProjects } from './SelectedProjects';
import { SkillsMatrix } from './SkillsMatrix';
import { StatsBand } from './StatsBand';
import { TechMarquee } from './TechMarquee';

/**
 * `folio` carries the shared structure; the palette rides alongside it as a
 * second class, so a client's theme is a swap rather than a separate build.
 * The admin dashboard keeps the dark tokens declared at the top of globals.css.
 */
export function PortfolioView({
  portfolio,
  isAuthenticated,
}: {
  portfolio: Portfolio;
  isAuthenticated: boolean;
}) {
  const { profile, username } = portfolio;
  // Records seeded before themes existed have no value, so default to the
  // original light palette rather than rendering them unstyled.
  const theme = portfolio.theme ?? 'editorial';

  return (
    <PortfolioThemeProvider theme={theme}>
      <div className={cn('folio min-h-screen', theme === 'nebula' && 'nebula')}>
        <CursorHalo />
        <Navbar
          name={profile.name}
          title={profile.title}
          isAuthenticated={isAuthenticated}
        />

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
    </PortfolioThemeProvider>
  );
}
