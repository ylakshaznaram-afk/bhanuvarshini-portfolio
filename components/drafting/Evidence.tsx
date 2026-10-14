import type { Stat } from '@/lib/types';

function format(stat: Stat): string {
  return `${stat.prefix}${stat.value.toFixed(stat.decimals)}${stat.suffix}`;
}

/**
 * The headline numbers from the CMS, set as a results table.
 *
 * Rendered as final values on the server. A count-up animation used to start
 * every figure at zero, which is what search engines, screenshots and anyone
 * with reduced motion saw - and its server/client mismatch broke hydration.
 */
export function Evidence({ stats }: { stats: Stat[] }) {
  if (stats.length === 0) return null;

  return (
    <section aria-labelledby="evidence-heading" className="border-y border-d-ink/60 bg-d-film-2/60">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
        <h2 id="evidence-heading" className="d-label pt-5">
          Reported results
        </h2>
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <div
              key={stat.id}
              // dt comes first in the markup, as a description list requires;
              // the figure is shown above its label by reversing the column.
              className={[
                'flex min-w-0 flex-col-reverse justify-end py-6 pr-4 sm:py-8',
                index % 2 === 1 ? 'border-l border-d-ink/20 pl-4 sm:pl-6' : '',
                index >= 2 ? 'border-t border-d-ink/20 lg:border-t-0' : '',
                index >= 1 ? 'lg:border-l lg:border-d-ink/20 lg:pl-6' : '',
              ].join(' ')}
            >
              <dt className="mt-3 max-w-[22ch] text-[15px] leading-snug text-d-ink-2">{stat.label}</dt>
              <dd className="d-tech text-[clamp(2.1rem,4.6vw,3.6rem)] font-medium leading-none tracking-[-0.04em]">
                {format(stat)}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
