'use client';

import { Controller } from 'react-hook-form';

import { Input } from '@/components/ui/input';
import type { SkillCategory } from '@/lib/types';
import { skillCategorySchema, type SkillCategoryInput } from '@/lib/validation';
import { CollectionManager } from '../CollectionManager';
import { Field, SelectField, SkillRowsInput } from '../fields';

const EMPTY: SkillCategoryInput = {
  name: '',
  icon: 'Sparkles',
  accent: 'cyan',
  skills: [{ name: '', level: 80 }],
};

const ICON_OPTIONS = [
  { value: 'Sparkles', label: 'Sparkles (GenAI)' },
  { value: 'Boxes', label: 'Boxes (Frameworks)' },
  { value: 'BrainCircuit', label: 'Brain Circuit (ML/DL)' },
  { value: 'Database', label: 'Database (Vector DBs)' },
  { value: 'Workflow', label: 'Workflow (MLOps)' },
  { value: 'Server', label: 'Server (Infrastructure)' },
  { value: 'Cpu', label: 'CPU (General)' },
];

const ACCENT_OPTIONS = [
  { value: 'cyan', label: 'Cyan' },
  { value: 'violet', label: 'Violet' },
  { value: 'fuchsia', label: 'Fuchsia' },
  { value: 'mint', label: 'Mint' },
];

const ACCENT_DOTS: Record<string, string> = {
  cyan: 'bg-neural-cyan',
  violet: 'bg-neural-violet',
  fuchsia: 'bg-neural-fuchsia',
  mint: 'bg-neural-mint',
};

export function SkillsManager({ items }: { items: SkillCategory[] }) {
  return (
    <CollectionManager<SkillCategoryInput, SkillCategory>
      collection="skillCategories"
      singular="Skill category"
      items={items}
      schema={skillCategorySchema}
      emptyValues={EMPTY}
      toFormValues={(item) => ({
        name: item.name,
        icon: item.icon,
        accent: item.accent,
        skills: item.skills,
      })}
      renderItem={(item) => (
        <>
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden
              className={`h-2 w-2 rounded-full ${ACCENT_DOTS[item.accent] ?? ACCENT_DOTS.cyan}`}
            />
            <h3 className="text-[15px] font-semibold text-slate-100">{item.name}</h3>
            <span className="text-[12px] text-slate-500">({item.skills.length})</span>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            {item.skills.map((skill) => skill.name).join(' · ')}
          </p>
        </>
      )}
      renderFields={(form) => {
        const { register, control, formState } = form;
        return (
          <>
            <Field
              label="Category name"
              htmlFor="name"
              error={formState.errors.name?.message}
            >
              <Input id="name" placeholder="Generative AI & LLMs" {...register('name')} />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Controller
                control={control}
                name="icon"
                render={({ field }) => (
                  <Field label="Icon" htmlFor="icon">
                    <SelectField
                      id="icon"
                      value={field.value}
                      onChange={field.onChange}
                      options={ICON_OPTIONS}
                    />
                  </Field>
                )}
              />
              <Controller
                control={control}
                name="accent"
                render={({ field }) => (
                  <Field label="Accent colour" htmlFor="accent">
                    <SelectField
                      id="accent"
                      value={field.value}
                      onChange={field.onChange}
                      options={ACCENT_OPTIONS}
                    />
                  </Field>
                )}
              />
            </div>

            <Controller
              control={control}
              name="skills"
              render={({ field }) => (
                <Field
                  label="Skills"
                  hint="The slider sets the proficiency bar shown on the portfolio."
                >
                  <SkillRowsInput value={field.value} onChange={field.onChange} />
                </Field>
              )}
            />
          </>
        );
      }}
    />
  );
}
