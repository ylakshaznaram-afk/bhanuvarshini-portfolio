'use client';

import * as React from 'react';
import type { UseFormReturn } from 'react-hook-form';

import { Input } from '@/components/ui/input';
import {
  METRIC_EXAMPLES,
  formatMetricDisplay,
  parseMetricDisplay,
} from '@/lib/metric-format';
import type { Stat } from '@/lib/types';
import { statSchema, type StatInput } from '@/lib/validation';
import { CollectionManager } from '../CollectionManager';
import { Field } from '../fields';

const EMPTY: StatInput = {
  label: '',
  value: 0,
  prefix: '',
  suffix: '',
  decimals: 0,
};

/**
 * One plain-language field instead of value / prefix / suffix / decimals. The
 * editor types the number exactly as it should appear on the portfolio and sees
 * a live preview; the four stored fields are derived behind the scenes.
 */
function MetricFields({ form }: { form: UseFormReturn<StatInput> }) {
  const { register, formState, setValue, getValues, watch } = form;

  // Seeded once per mount. The dialog unmounts when it closes, so editing a
  // different metric always starts from that record's own values.
  const [display, setDisplay] = React.useState(() => {
    const current = getValues();
    return current.label || current.value
      ? formatMetricDisplay({
          value: current.value ?? 0,
          prefix: current.prefix ?? '',
          suffix: current.suffix ?? '',
          decimals: current.decimals ?? 0,
        })
      : '';
  });

  const label = watch('label');
  const parsed = parseMetricDisplay(display);

  const applyDisplay = (next: string) => {
    setDisplay(next);
    const parts = parseMetricDisplay(next);
    if (!parts) return;
    setValue('value', parts.value, { shouldDirty: true });
    setValue('prefix', parts.prefix, { shouldDirty: true });
    setValue('suffix', parts.suffix, { shouldDirty: true });
    setValue('decimals', parts.decimals, { shouldDirty: true });
  };

  return (
    <>
      <Field
        label="What are you measuring?"
        htmlFor="label"
        error={formState.errors.label?.message}
        hint="This is the caption that sits under the number."
      >
        <Input id="label" placeholder="Years of Experience" {...register('label')} />
      </Field>

      <Field
        label="What should the number show?"
        htmlFor="metric-display"
        error={
          display && !parsed
            ? 'Include a number, for example 12.5k+ or 35%'
            : formState.errors.value?.message
        }
        hint={
          display && parsed
            ? 'Type it exactly as you want it to appear on your portfolio.'
            : undefined
        }
      >
        <Input
          id="metric-display"
          placeholder="12.5k+"
          value={display}
          onChange={(event) => applyDisplay(event.target.value)}
          autoComplete="off"
          inputMode="text"
          className="font-mono text-base"
        />
      </Field>

      <div className="space-y-2">
        <p className="text-[12px] text-slate-500">
          Tap an example to use its format:
        </p>
        <div className="flex flex-wrap gap-1.5">
          {METRIC_EXAMPLES.map((example) => (
            <button
              key={example.display}
              type="button"
              onClick={() => {
                applyDisplay(example.display);
                if (!getValues('label')) {
                  setValue('label', example.label, { shouldDirty: true });
                }
              }}
              className="rounded-lg border border-white/12 bg-white/[0.04] px-2.5 py-1 font-mono text-[12px] text-slate-300 transition-colors hover:border-neural-cyan/45 hover:text-neural-cyan"
            >
              {example.display}
            </button>
          ))}
        </div>
      </div>

      {/* Live preview, styled the same way the hero renders it. */}
      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-slate-500">
          Preview on your portfolio
        </p>
        <p className="mt-3 text-4xl font-semibold tracking-tight">
          {parsed ? (
            <span className="gradient-text">{formatMetricDisplay(parsed)}</span>
          ) : (
            <span className="text-slate-700">0.0k+</span>
          )}
        </p>
        <p className="mt-1.5 text-[13px] text-muted-foreground">
          {label || 'Your caption appears here'}
        </p>
      </div>

    </>
  );
}

export function StatManager({ items }: { items: Stat[] }) {
  return (
    <CollectionManager<StatInput, Stat>
      collection="stats"
      singular="Metric"
      items={items}
      schema={statSchema}
      emptyValues={EMPTY}
      toFormValues={(item) => ({
        label: item.label,
        value: item.value,
        prefix: item.prefix,
        suffix: item.suffix,
        decimals: item.decimals,
      })}
      emptyState="Add a headline number - years of experience, users supported, a percentage you improved."
      renderItem={(item) => (
        <>
          <p className="text-xl font-semibold tracking-tight text-slate-100">
            {formatMetricDisplay(item)}
          </p>
          <p className="mt-1 text-[13px] text-muted-foreground">{item.label}</p>
        </>
      )}
      renderFields={(form) => <MetricFields form={form} />}
    />
  );
}
