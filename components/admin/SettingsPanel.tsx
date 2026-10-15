'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, KeyRound, Link2, Save } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/lib/store/toast-store';
import {
  passwordChangeSchema,
  settingsSchema,
  type PasswordChangeInput,
  type SettingsInput,
} from '@/lib/validation';
import type { PortfolioLayout } from '@/lib/types';
import { Field, SelectField, ToggleField } from './fields';

const LAYOUT_OPTIONS: Array<{ value: PortfolioLayout; label: string }> = [
  { value: 'exploded', label: 'Exploded View - engineering-drawing design' },
  { value: 'classic', label: 'Classic - the original design' },
];

export function SettingsPanel({
  username,
  published,
  layout,
  email,
}: {
  username: string;
  published: boolean;
  layout: PortfolioLayout;
  email: string;
}) {
  const router = useRouter();
  const [origin, setOrigin] = React.useState('');

  React.useEffect(() => setOrigin(window.location.origin), []);

  const settingsForm = useForm<SettingsInput>({
    resolver: zodResolver(settingsSchema),
    defaultValues: { username, published, layout },
  });

  const passwordForm = useForm<PasswordChangeInput>({
    resolver: zodResolver(passwordChangeSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const liveUrl = `${origin}/portfolio/${settingsForm.watch('username') || username}`;

  const saveSettings = async (values: SettingsInput) => {
    const response = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      toast.error('Could not save settings', payload?.error ?? 'Please try again.');
      return;
    }
    toast.success('Settings saved', `Your portfolio now lives at /portfolio/${values.username}`);
    settingsForm.reset(values);
    router.refresh();
  };

  const changePassword = async (values: PasswordChangeInput) => {
    const response = await fetch('/api/admin/password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      toast.error('Could not change password', payload?.error ?? 'Please try again.');
      return;
    }
    toast.success('Password updated');
    passwordForm.reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(liveUrl);
      toast.success('Link copied', liveUrl);
    } catch {
      toast.error('Could not copy', 'Copy the link manually from the field above.');
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={settingsForm.handleSubmit(saveSettings)} className="glass p-6" noValidate>
        <h2 className="text-[15px] font-semibold text-slate-100">Portfolio address</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Signed in as {email}. Changing the username changes your public URL.
        </p>

        <div className="mt-6 space-y-4">
          <Field
            label="Username"
            htmlFor="username"
            error={settingsForm.formState.errors.username?.message}
          >
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] pl-3.5">
              <Link2 className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden />
              <span className="shrink-0 font-mono text-[12px] text-slate-500">/portfolio/</span>
              <Input
                id="username"
                className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                {...settingsForm.register('username')}
              />
            </div>
          </Field>

          <div className="flex items-center gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3.5 py-2.5">
            <span className="min-w-0 flex-1 truncate font-mono text-[12px] text-slate-400">
              {liveUrl}
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={copyLink}>
              <Copy className="h-3.5 w-3.5" />
              Copy
            </Button>
          </div>

          <Controller
            control={settingsForm.control}
            name="layout"
            render={({ field }) => (
              <Field
                label="Page design"
                htmlFor="layout"
                hint="Switches the public page between designs. Your content is the same in both."
              >
                <SelectField
                  id="layout"
                  value={field.value ?? layout}
                  onChange={(next) => field.onChange(next as PortfolioLayout)}
                  options={LAYOUT_OPTIONS}
                />
              </Field>
            )}
          />

          <Controller
            control={settingsForm.control}
            name="published"
            render={({ field }) => (
              <ToggleField
                id="published"
                label="Publish portfolio"
                description="When off, only you can see the page while signed in."
                checked={field.value}
                onCheckedChange={field.onChange}
              />
            )}
          />
        </div>

        <div className="mt-6 flex justify-end">
          <Button type="submit" loading={settingsForm.formState.isSubmitting}>
            <Save className="h-4 w-4" />
            Save settings
          </Button>
        </div>
      </form>

      <form onSubmit={passwordForm.handleSubmit(changePassword)} className="glass p-6" noValidate>
        <h2 className="text-[15px] font-semibold text-slate-100">Password</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">
          Use at least 8 characters. You stay signed in after changing it.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <Field
            label="Current password"
            htmlFor="currentPassword"
            error={passwordForm.formState.errors.currentPassword?.message}
          >
            <Input
              id="currentPassword"
              type="password"
              autoComplete="current-password"
              {...passwordForm.register('currentPassword')}
            />
          </Field>
          <Field
            label="New password"
            htmlFor="newPassword"
            error={passwordForm.formState.errors.newPassword?.message}
          >
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              {...passwordForm.register('newPassword')}
            />
          </Field>
          <Field
            label="Confirm password"
            htmlFor="confirmPassword"
            error={passwordForm.formState.errors.confirmPassword?.message}
          >
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              {...passwordForm.register('confirmPassword')}
            />
          </Field>
        </div>

        <div className="mt-6 flex justify-end">
          <Button
            type="submit"
            variant="secondary"
            loading={passwordForm.formState.isSubmitting}
          >
            <KeyRound className="h-4 w-4" />
            Update password
          </Button>
        </div>
      </form>
    </div>
  );
}
