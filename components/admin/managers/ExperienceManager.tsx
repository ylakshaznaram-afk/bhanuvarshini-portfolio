'use client';

import { Controller } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Experience } from '@/lib/types';
import { formatDateRange } from '@/lib/utils';
import { experienceSchema, type ExperienceInput } from '@/lib/validation';
import { CollectionManager } from '../CollectionManager';
import { BulletInput, Field, TagInput, ToggleField } from '../fields';

const EMPTY: ExperienceInput = {
  company: '',
  role: '',
  location: '',
  startDate: '',
  endDate: '',
  current: false,
  summary: '',
  highlights: [],
  tech: [],
};

export function ExperienceManager({ items }: { items: Experience[] }) {
  return (
    <CollectionManager<ExperienceInput, Experience>
      collection="experiences"
      singular="Experience"
      items={items}
      schema={experienceSchema}
      emptyValues={EMPTY}
      toFormValues={(item) => ({
        company: item.company,
        role: item.role,
        location: item.location,
        startDate: item.startDate,
        endDate: item.endDate,
        current: item.current,
        summary: item.summary,
        highlights: item.highlights,
        tech: item.tech,
      })}
      renderItem={(item) => (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-slate-100">{item.role}</h3>
            <span className="text-[13px] text-neural-cyan">@ {item.company}</span>
            {item.current ? <Badge variant="success">Current</Badge> : null}
          </div>
          <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
            {formatDateRange(item.startDate, item.endDate, item.current)}
            {item.location ? ` · ${item.location}` : ''}
          </p>
          <p className="mt-2 text-[13px] text-muted-foreground">
            {item.highlights.length} highlight{item.highlights.length === 1 ? '' : 's'} ·{' '}
            {item.tech.length} technolog{item.tech.length === 1 ? 'y' : 'ies'}
          </p>
        </>
      )}
      renderFields={(form) => {
        const { register, control, formState, watch } = form;
        const errors = formState.errors;
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Company" htmlFor="company" error={errors.company?.message}>
                <Input id="company" placeholder="Perplexity" {...register('company')} />
              </Field>
              <Field label="Role" htmlFor="role" error={errors.role?.message}>
                <Input id="role" placeholder="AI/ML Engineer" {...register('role')} />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Location" htmlFor="location">
                <Input id="location" placeholder="San Francisco, CA" {...register('location')} />
              </Field>
              <Field
                label="Start date"
                htmlFor="startDate"
                error={errors.startDate?.message}
                hint="e.g. Jul 2025"
              >
                <Input id="startDate" placeholder="Jul 2025" {...register('startDate')} />
              </Field>
              <Field label="End date" htmlFor="endDate" hint="Leave blank if current">
                <Input
                  id="endDate"
                  placeholder="Jun 2026"
                  disabled={watch('current')}
                  {...register('endDate')}
                />
              </Field>
            </div>

            <Controller
              control={control}
              name="current"
              render={({ field }) => (
                <ToggleField
                  id="current"
                  label="This is my current role"
                  description="Shows a live pulse badge on the timeline."
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />

            <Field label="Short summary" htmlFor="summary" hint="One or two sentences of context.">
              <Textarea id="summary" rows={3} {...register('summary')} />
            </Field>

            <Controller
              control={control}
              name="highlights"
              render={({ field }) => (
                <Field
                  label="Key achievements"
                  htmlFor="highlights"
                  hint="One achievement per line."
                >
                  <BulletInput
                    id="highlights"
                    value={field.value}
                    onChange={field.onChange}
                    rows={7}
                    placeholder={'Built RAG pipelines improving accuracy by 24%\nDesigned multi-agent planning systems'}
                  />
                </Field>
              )}
            />

            <Controller
              control={control}
              name="tech"
              render={({ field }) => (
                <Field label="Technologies" htmlFor="tech" hint="Press Enter or comma to add.">
                  <TagInput id="tech" value={field.value} onChange={field.onChange} />
                </Field>
              )}
            />
          </>
        );
      }}
    />
  );
}
