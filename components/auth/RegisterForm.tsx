'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { UserPlus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from '@/lib/store/toast-store';
import { slugify } from '@/lib/utils';
import { registerSchema, type RegisterInput } from '@/lib/validation';

export function RegisterForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [usernameTouched, setUsernameTouched] = React.useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', username: '', email: '', password: '' },
  });

  const name = watch('name');
  const username = watch('username');

  // Suggest a username from the name until the user edits the field themselves.
  React.useEffect(() => {
    if (!usernameTouched) setValue('username', slugify(name));
  }, [name, setValue, usernameTouched]);

  const onSubmit = async (values: RegisterInput) => {
    setServerError(null);
    const response = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });

    if (!response.ok) {
      const payload = (await response.json().catch(() => null)) as { error?: string } | null;
      setServerError(payload?.error ?? 'Unable to create that account.');
      return;
    }

    toast.success('Account created', 'Your portfolio workspace is ready.');
    router.replace('/admin');
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="name">Full name</Label>
        <Input id="name" autoComplete="name" placeholder="Ada Lovelace" {...register('name')} />
        {errors.name ? <p className="text-[12px] text-red-300">{errors.name.message}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="username">Portfolio username</Label>
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] pl-3.5">
          <span className="shrink-0 font-mono text-[12px] text-slate-500">/portfolio/</span>
          <Input
            id="username"
            autoComplete="off"
            placeholder="ada-lovelace"
            className="border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            {...register('username', { onChange: () => setUsernameTouched(true) })}
          />
        </div>
        {errors.username ? (
          <p className="text-[12px] text-red-300">{errors.username.message}</p>
        ) : (
          <p className="text-[12px] text-slate-500">
            Your live portfolio will be at /portfolio/{username || 'your-name'}
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          {...register('email')}
        />
        {errors.email ? <p className="text-[12px] text-red-300">{errors.email.message}</p> : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          {...register('password')}
        />
        {errors.password ? (
          <p className="text-[12px] text-red-300">{errors.password.message}</p>
        ) : null}
      </div>

      {serverError ? (
        <p
          role="alert"
          className="rounded-xl border border-red-400/30 bg-red-400/10 px-3.5 py-2.5 text-[13px] text-red-200"
        >
          {serverError}
        </p>
      ) : null}

      <Button type="submit" className="w-full" size="lg" loading={isSubmitting}>
        <UserPlus className="h-4 w-4" />
        Create account
      </Button>
    </form>
  );
}
