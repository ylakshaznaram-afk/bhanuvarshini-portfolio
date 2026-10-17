import type { Stat } from '@/lib/types';
import { cn } from '@/lib/utils';

function format(stat: Stat): string {
  return `${stat.prefix}${stat.value.toFixed(stat.decimals)}${stat.suffix}`;
}

/**
 * The headline numbers from the CMS, set as the control center's metric
 * cards: glass, a lit accent bar, the figure glowing above its label.
 *
 * Rendered as final values on the server. A count-up animation used to start
 * every figure at zero, which is what search engines, screenshots and anyone
 * with reduced motion saw - and its server/client mismatch broke hydration.
 */
export function Evidence({ stats }: { stats: Stat[] }) {
  if (stats.length === 0) return null;

  return (
    <section aria-labelledby="evidence-heading" className="relative">
      <div className="mx-auto max-w-[1440px] px-4 pb-16 pt-4 sm:px-8 lg:px-12 lg:pb-24">
        <div className="flex items-center gap-5">
          <h2 id="evidence-heading" className="d-kicker shrink-0">
            Reported results
          </h2>
          <div aria-hidden className="d-rule flex-1" />
        </div>
        <dl className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {stats.map((stat, index) => {
            const amber = index % 2 === 1;
            return (
              <div
                key={stat.id}
                // dt comes first in the markup, as a description list requires;
                // the figure is shown above its label by reversing the column.
                // The accent bar and the corner glow are pseudo-elements, so
                // the list holds nothing but its terms and figures; `isolate`
                // keeps the glow under the text and over the glass.
                className={cn(
                  'd-panel relative isolate flex min-w-0 flex-col-reverse justify-end overflow-hidden px-3.5 pb-5 pt-7 sm:px-6 sm:pb-7 sm:pt-9',
                  'before:absolute before:left-3.5 before:top-0 before:h-[3px] before:w-14 before:rounded-b-full sm:before:left-6',
                  'after:pointer-events-none after:absolute after:-right-14 after:-top-14 after:-z-10 after:h-40 after:w-40 after:rounded-full',
                  amber
                    ? 'before:bg-d-signal before:shadow-[0_0_16px_2px_rgb(var(--d-signal)/0.7)] after:bg-[radial-gradient(closest-side,rgb(var(--d-signal)/0.16),transparent)]'
                    : 'before:bg-d-cyan before:shadow-[0_0_16px_2px_rgb(var(--d-cyan)/0.7)] after:bg-[radial-gradient(closest-side,rgb(var(--d-cyan)/0.16),transparent)]',
                )}
              >
                <dt className="d-label mt-4 max-w-[26ch] !text-[12px] !tracking-[0.12em]">{stat.label}</dt>
                <dd className="d-glow text-[clamp(2rem,9vw,3.4rem)] font-semibold leading-none tracking-[-0.04em] text-d-ink lg:text-[clamp(2.6rem,4.2vw,3.8rem)]">
                  {format(stat)}
                </dd>
              </div>
            );
          })}
        </dl>
      </div>
    </section>
  );
}
