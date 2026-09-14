'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Education } from '@/lib/types';
import { educationSchema, type EducationInput } from '@/lib/validation';
import { CollectionManager } from '../CollectionManager';
import { Field } from '../fields';

const EMPTY: EducationInput = {
  degree: '',
  field: '',
  institution: '',
  location: '',
  startYear: '',
  endYear: '',
  details: '',
};

export function EducationManager({ items }: { items: Education[] }) {
  return (
    <CollectionManager<EducationInput, Education>
      collection="education"
      singular="Education entry"
      items={items}
      schema={educationSchema}
      emptyValues={EMPTY}
      toFormValues={(item) => ({
        degree: item.degree,
        field: item.field,
        institution: item.institution,
        location: item.location,
        startYear: item.startYear,
        endYear: item.endYear,
        details: item.details,
      })}
      renderItem={(item) => (
        <>
          <h3 className="text-[15px] font-semibold text-slate-100">
            {[item.degree, item.field].filter(Boolean).join(' in ')}
          </h3>
          <p className="mt-1 text-[13px] text-neural-cyan">{item.institution}</p>
          <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
            {[item.location, [item.startYear, item.endYear].filter(Boolean).join(' – ')]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </>
      )}
      renderFields={(form) => {
        const { register, formState } = form;
        const errors = formState.errors;
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Degree" htmlFor="degree" error={errors.degree?.message}>
                <Input id="degree" placeholder="Master's" {...register('degree')} />
              </Field>
              <Field label="Field of study" htmlFor="field">
                <Input
                  id="field"
                  placeholder="Advanced Data Analytics"
                  {...register('field')}
                />
              </Field>
            </div>

            <Field
              label="Institution"
              htmlFor="institution"
              error={errors.institution?.message}
            >
              <Input
                id="institution"
                placeholder="University of North Texas"
                {...register('institution')}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Location" htmlFor="location">
                <Input id="location" placeholder="Denton, TX" {...register('location')} />
              </Field>
              <Field label="Start year" htmlFor="startYear">
                <Input id="startYear" placeholder="2018" {...register('startYear')} />
              </Field>
              <Field label="End year" htmlFor="endYear">
                <Input id="endYear" placeholder="2020" {...register('endYear')} />
              </Field>
            </div>

            <Field label="Details" htmlFor="details" hint="Optional coursework or focus areas.">
              <Textarea id="details" rows={3} {...register('details')} />
            </Field>
          </>
        );
      }}
    />
  );
}
