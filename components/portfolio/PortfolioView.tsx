import { DraftingView } from '@/components/drafting/DraftingView';
import { resolveLayout } from '@/lib/layout';
import type { Portfolio } from '@/lib/types';
import { AgentOrchestrator } from './AgentOrchestrator';
import { AgentPipelineBridge } from './AgentPipelineBridge';
import { ClosingStatement } from './ClosingStatement';
import { CursorHalo } from './CursorHalo';
import { ContactSection } from './ContactSection';
import { Credentials } from './Credentials';
import { ExperienceIndex } from './ExperienceIndex';
import { Hero } from './Hero';
import { InferenceRace } from './InferenceRace';
import { IntroStatement } from './IntroStatement';
import { Navbar } from './Navbar';
import { PageBackground } from './PageBackground';
import { PortfolioThemeProvider } from './theme';
import { RetrievalDemo } from './RetrievalDemo';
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

  // The redesign is chosen per portfolio, so one client's new design never
  // reaches another client's site. Everything below is the original design.
  if (resolveLayout(portfolio) === 'exploded') {
    return <DraftingView portfolio={portfolio} isAuthenticated={isAuthenticated} />;
  }

  return (
    <PortfolioThemeProvider theme={theme}>
      <>
        {/*
          One background for the whole page rather than one per section: the
          points are re-targeted as you scroll, so it reads as a single field
          rearranging itself, and the page holds a single WebGL context.
        */}
        <PageBackground />

        <CursorHalo />
        <Navbar
          name={profile.name}
          title={profile.title}
          isAuthenticated={isAuthenticated}
        />

        <main>
          <Hero profile={profile} />
          <AgentPipelineBridge />
          <IntroStatement
            profile={profile}
            username={username}
            experiences={portfolio.experiences}
          />
          <StatsBand stats={portfolio.stats} />
          <AgentOrchestrator />
          <TechMarquee categories={portfolio.skillCategories} />
          <SelectedProjects projects={portfolio.projects} />
          <InferenceRace />
          <RetrievalDemo />
          <ExperienceIndex experiences={portfolio.experiences} />
          <SkillsMatrix categories={portfolio.skillCategories} />
          <Credentials
            certifications={portfolio.certifications}
            education={portfolio.education}
          />
          <ContactSection profile={profile} username={username} />
        </main>

        <ClosingStatement profile={profile} />
      </>
    </PortfolioThemeProvider>
  );
}
