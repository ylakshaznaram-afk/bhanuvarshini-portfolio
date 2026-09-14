'use client';

import { Controller } from 'react-hook-form';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import type { Certification } from '@/lib/types';
import { certificationSchema, type CertificationInput } from '@/lib/validation';
import { CollectionManager } from '../CollectionManager';
import { BulletInput, Field } from '../fields';

const EMPTY: CertificationInput = {
  title: '',
  issuer: '',
  issueDate: '',
  credentialId: '',
  credentialUrl: '',
  courses: [],
};

export function CertificationManager({ items }: { items: Certification[] }) {
  return (
    <CollectionManager<CertificationInput, Certification>
      collection="certifications"
      singular="Certification"
      items={items}
      schema={certificationSchema}
      emptyValues={EMPTY}
      toFormValues={(item) => ({
        title: item.title,
        issuer: item.issuer,
        issueDate: item.issueDate,
        credentialId: item.credentialId,
        credentialUrl: item.credentialUrl,
        courses: item.courses,
      })}
      renderItem={(item) => (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-slate-100">{item.title}</h3>
            <Badge variant="violet">{item.courses.length} courses</Badge>
          </div>
          <p className="mt-1 text-[13px] text-neural-cyan">{item.issuer}</p>
          {item.issueDate ? (
            <p className="mt-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">
              Completed {item.issueDate}
            </p>
          ) : null}
        </>
      )}
      renderFields={(form) => {
        const { register, control, formState } = form;
        const errors = formState.errors;
        return (
          <>
            <Field label="Title" htmlFor="title" error={errors.title?.message}>
              <Input
                id="title"
                placeholder="Deep Learning Specialization"
                {...register('title')}
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Issuer" htmlFor="issuer" error={errors.issuer?.message}>
                <Input id="issuer" placeholder="DeepLearning.AI" {...register('issuer')} />
              </Field>
              <Field label="Completion date" htmlFor="issueDate" hint="e.g. Sept 6, 2026">
                <Input id="issueDate" placeholder="Sept 6, 2026" {...register('issueDate')} />
              </Field>
            </div>

            <Controller
              control={control}
              name="courses"
              render={({ field }) => (
                <Field
                  label="Courses in this track"
                  htmlFor="courses"
                  hint="One course per line — these appear on the back of the flip card."
                >
                  <BulletInput
                    id="courses"
                    value={field.value}
                    onChange={field.onChange}
                    rows={6}
                    placeholder={'Neural Networks and Deep Learning\nImproving Deep Neural Networks'}
                  />
                </Field>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Credential ID" htmlFor="credentialId">
                <Input id="credentialId" placeholder="Optional" {...register('credentialId')} />
              </Field>
              <Field
                label="Credential URL"
                htmlFor="credentialUrl"
                error={errors.credentialUrl?.message}
              >
                <Input
                  id="credentialUrl"
                  placeholder="https://coursera.org/verify/..."
                  {...register('credentialUrl')}
                />
              </Field>
            </div>
          </>
        );
      }}
    />
  );
}
