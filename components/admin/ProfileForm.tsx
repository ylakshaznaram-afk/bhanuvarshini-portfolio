'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/lib/store/toast-store';
import type { Profile } from '@/lib/types';
import { profileSchema, type ProfileInput } from '@/lib/validation';
import { BulletInput, Field } from './fields';

export function ProfileForm({ profile }: { profile: Profile }) {
  const router = useRouter();

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: profile,
  });

  const onSubmit = async (values: ProfileInput) => {
    const response = await fetch('/api/admin/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      toast.error('Could not save profile', payload?.error ?? 'Please try again.');
      return;
    }

    toast.success('Profile saved', 'Your live portfolio has been updated.');
    reset(values);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
      <section className="glass p-6">
        <h2 className="text-[15px] font-semibold text-slate-100">Identity</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Shown in the hero, the navigation bar and your page metadata.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="name" error={errors.name?.message}>
            <Input id="name" {...register('name')} />
          </Field>
          <Field label="Professional title" htmlFor="title" error={errors.title?.message}>
            <Input id="title" placeholder="AI/ML Engineer" {...register('title')} />
          </Field>
          <Field label="Location" htmlFor="location">
            <Input id="location" placeholder="San Francisco, CA" {...register('location')} />
          </Field>
          <Field
            label="Availability"
            htmlFor="availability"
            hint="Appears as a glass badge in the hero."
          >
            <Input
              id="availability"
              placeholder="Open to senior AI/ML roles"
              {...register('availability')}
            />
          </Field>
        </div>

        <div className="mt-4">
          <Field label="Summary" htmlFor="summary" error={errors.summary?.message}>
            <Textarea id="summary" rows={5} {...register('summary')} />
          </Field>
        </div>

        <div className="mt-4">
          <Controller
            control={control}
            name="heroTaglines"
            render={({ field }) => (
              <Field
                label="Hero taglines"
                htmlFor="heroTaglines"
                hint="One per line — the first few are shown under your title."
              >
                <BulletInput
                  id="heroTaglines"
                  value={field.value}
                  onChange={field.onChange}
                  rows={4}
                />
              </Field>
            )}
          />
        </div>
      </section>

      <section className="glass p-6">
        <h2 className="text-[15px] font-semibold text-slate-100">Contact & links</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Powers the hero social buttons and the contact section.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Field label="Email" htmlFor="email" error={errors.email?.message}>
            <Input id="email" type="email" {...register('email')} />
          </Field>
          <Field label="Phone" htmlFor="phone">
            <Input id="phone" placeholder="(608) 580-3307" {...register('phone')} />
          </Field>
          <Field label="LinkedIn" htmlFor="linkedin" error={errors.linkedin?.message}>
            <Input id="linkedin" placeholder="https://linkedin.com/in/..." {...register('linkedin')} />
          </Field>
          <Field label="GitHub" htmlFor="github" error={errors.github?.message}>
            <Input id="github" placeholder="https://github.com/..." {...register('github')} />
          </Field>
          <Field label="Website" htmlFor="website" error={errors.website?.message}>
            <Input id="website" placeholder="https://..." {...register('website')} />
          </Field>
          <Field
            label="CV / resume URL"
            htmlFor="resumeUrl"
            error={errors.resumeUrl?.message}
            hint="Leave blank to auto-generate a CV from this content."
          >
            <Input id="resumeUrl" placeholder="/api/resume" {...register('resumeUrl')} />
          </Field>
        </div>
      </section>

      <div className="sticky bottom-4 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-slate-950/85 px-5 py-3.5 backdrop-blur-xl">
        <p className="text-[13px] text-muted-foreground">
          {isDirty ? 'You have unsaved changes.' : 'Everything is saved.'}
        </p>
        <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
          <Save className="h-4 w-4" />
          Save profile
        </Button>
      </div>
    </form>
  );
}
