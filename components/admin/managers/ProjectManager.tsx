'use client';

import { Controller } from 'react-hook-form';
import { Star } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { Project } from '@/lib/types';
import { projectSchema, type ProjectInput } from '@/lib/validation';
import { CollectionManager } from '../CollectionManager';
import { BulletInput, Field, TagInput, ToggleField } from '../fields';

const EMPTY: ProjectInput = {
  title: '',
  category: '',
  description: '',
  highlights: [],
  tech: [],
  link: '',
  repo: '',
  featured: false,
  context: '',
  role: '',
  problem: '',
  approach: '',
  impact: '',
};

export function ProjectManager({ items }: { items: Project[] }) {
  return (
    <CollectionManager<ProjectInput, Project>
      collection="projects"
      singular="Project"
      items={items}
      schema={projectSchema}
      emptyValues={EMPTY}
      toFormValues={(item) => ({
        title: item.title,
        category: item.category,
        description: item.description,
        highlights: item.highlights,
        tech: item.tech,
        link: item.link,
        repo: item.repo,
        featured: item.featured,
        context: item.context ?? '',
        role: item.role ?? '',
        problem: item.problem ?? '',
        approach: item.approach ?? '',
        impact: item.impact ?? '',
      })}
      renderItem={(item) => (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[15px] font-semibold text-slate-100">{item.title}</h3>
            {item.category ? <Badge variant="outline">{item.category}</Badge> : null}
            {item.featured ? (
              <Badge variant="default">
                <Star className="h-2.5 w-2.5 fill-current" />
                Featured
              </Badge>
            ) : null}
          </div>
          <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted-foreground">
            {item.description}
          </p>
          {item.tech.length ? (
            <p className="mt-2 font-mono text-[11px] text-slate-500">
              {item.tech.slice(0, 6).join(' · ')}
              {item.tech.length > 6 ? ` +${item.tech.length - 6}` : ''}
            </p>
          ) : null}
        </>
      )}
      renderFields={(form) => {
        const { register, control, formState } = form;
        const errors = formState.errors;
        return (
          <>
            <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Field label="Title" htmlFor="title" error={errors.title?.message}>
                <Input id="title" placeholder="Hybrid RAG Retrieval Platform" {...register('title')} />
              </Field>
              <Field
                label="Category"
                htmlFor="category"
                hint="Used for the filter chips."
              >
                <Input id="category" placeholder="Retrieval / RAG" {...register('category')} />
              </Field>
            </div>

            <Field label="Description" htmlFor="description" error={errors.description?.message}>
              <Textarea id="description" rows={4} {...register('description')} />
            </Field>

            <Controller
              control={control}
              name="highlights"
              render={({ field }) => (
                <Field label="Highlights" htmlFor="highlights" hint="One per line.">
                  <BulletInput
                    id="highlights"
                    value={field.value}
                    onChange={field.onChange}
                    rows={5}
                  />
                </Field>
              )}
            />

            <Controller
              control={control}
              name="tech"
              render={({ field }) => (
                <Field label="Tech stack" htmlFor="tech" hint="Press Enter or comma to add.">
                  <TagInput id="tech" value={field.value} onChange={field.onChange} />
                </Field>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Live link" htmlFor="link" error={errors.link?.message}>
                <Input id="link" placeholder="https://..." {...register('link')} />
              </Field>
              <Field label="Repository" htmlFor="repo" error={errors.repo?.message}>
                <Input id="repo" placeholder="https://github.com/..." {...register('repo')} />
              </Field>
            </div>

            <fieldset className="space-y-4 rounded-xl border border-white/10 p-4">
              <legend className="px-1 text-[13px] font-semibold text-slate-200">
                Case study
              </legend>
              <p className="text-[12px] text-slate-500">
                Optional. Each part appears on the case study only once it is filled in, so
                leave anything you cannot state accurately empty.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Where it was built"
                  htmlFor="context"
                  hint="An employer name links this project to that role."
                  error={errors.context?.message}
                >
                  <Input id="context" placeholder="NVIDIA" {...register('context')} />
                </Field>
                <Field label="Your role" htmlFor="role" error={errors.role?.message}>
                  <Input
                    id="role"
                    placeholder="Designed the retrieval layer and owned evaluation"
                    {...register('role')}
                  />
                </Field>
              </div>
              <Field label="The problem" htmlFor="problem" error={errors.problem?.message}>
                <Textarea id="problem" rows={3} {...register('problem')} />
              </Field>
              <Field label="Approach" htmlFor="approach" error={errors.approach?.message}>
                <Textarea id="approach" rows={4} {...register('approach')} />
              </Field>
              <Field label="Why it mattered" htmlFor="impact" error={errors.impact?.message}>
                <Textarea id="impact" rows={3} {...register('impact')} />
              </Field>
            </fieldset>

            <Controller
              control={control}
              name="featured"
              render={({ field }) => (
                <ToggleField
                  id="featured"
                  label="Feature this project"
                  description="Featured projects carry a highlighted badge."
                  checked={field.value}
                  onCheckedChange={field.onChange}
                />
              )}
            />
          </>
        );
      }}
    />
  );
}
