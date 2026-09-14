'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Check } from 'lucide-react';

import type { Profile } from '@/lib/types';
import { contactSchema, type ContactInput } from '@/lib/validation';
import { Reveal } from './motion-primitives';

type Status = 'idle' | 'sending' | 'sent' | 'error';

export function ContactSection({
  profile,
  username,
}: {
  profile: Profile;
  username: string;
}) {
  const [status, setStatus] = React.useState<Status>('idle');
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { username, name: '', email: '', subject: '', message: '' },
  });

  const onSubmit = async (values: ContactInput) => {
    setStatus('sending');
    setServerError(null);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, username }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? 'Message could not be delivered.');
      }
      setStatus('sent');
      reset({ username, name: '', email: '', subject: '', message: '' });
      window.setTimeout(() => setStatus('idle'), 7000);
    } catch (error) {
      setStatus('error');
      setServerError(error instanceof Error ? error.message : 'Something went wrong.');
    }
  };

  const links = [
    profile.linkedin && { label: 'LinkedIn', href: profile.linkedin },
    profile.github && { label: 'GitHub', href: profile.github },
    profile.website && { label: 'Website', href: profile.website },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  return (
    <section id="contact" className="scroll-mt-24 pt-20 sm:pt-28" aria-labelledby="contact-heading">
      <div className="mx-auto max-w-[1600px] px-6 sm:px-10">
        <div className="grid gap-14 md:grid-cols-12">
          <Reveal className="md:col-span-5">
            <p className="kicker">Get in touch</p>
            <h2
              id="contact-heading"
              className="mt-3 text-[clamp(1.6rem,3.4vw,2.6rem)] font-medium tracking-tight"
            >
              {profile.availability || `Let us talk`}
            </h2>

            <dl className="mt-10 space-y-6">
              {profile.email ? (
                <div>
                  <dt className="kicker">Email</dt>
                  <dd className="mt-2 text-[16px]">
                    <a href={`mailto:${profile.email}`} className="link-wipe">
                      {profile.email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {profile.phone ? (
                <div>
                  <dt className="kicker">Phone</dt>
                  <dd className="mt-2 text-[16px]">{profile.phone}</dd>
                </div>
              ) : null}
              {links.length ? (
                <div>
                  <dt className="kicker">Elsewhere</dt>
                  <dd className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                    {links.map((link) => (
                      <a
                        key={link.label}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="link-wipe inline-flex items-center gap-1 text-[16px]"
                      >
                        {link.label}
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>
          </Reveal>

          <Reveal delay={0.1} className="md:col-span-6 md:col-start-7">
            <form onSubmit={handleSubmit(onSubmit)} className="relative" noValidate>
              <AnimatePresence>
                {status === 'sent' ? (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="absolute inset-0 z-10 flex flex-col items-start justify-center bg-[var(--paper)]"
                  >
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-[var(--highlight)]">
                      <Check className="h-5 w-5" />
                    </span>
                    <p className="mt-5 text-[20px] font-medium tracking-tight">Message received</p>
                    <p className="mt-2 text-[14px] text-[var(--ink-soft)]">
                      Thanks for reaching out — I&apos;ll reply shortly.
                    </p>
                  </motion.div>
                ) : null}
              </AnimatePresence>

              <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="kicker">
                    Name
                  </label>
                  <input id="contact-name" className="w-full" {...register('name')} />
                  {errors.name ? (
                    <p className="mt-1 text-[12px] text-red-700">{errors.name.message}</p>
                  ) : null}
                </div>
                <div>
                  <label htmlFor="contact-email" className="kicker">
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    className="w-full"
                    {...register('email')}
                  />
                  {errors.email ? (
                    <p className="mt-1 text-[12px] text-red-700">{errors.email.message}</p>
                  ) : null}
                </div>
              </div>

              <div className="mt-6">
                <label htmlFor="contact-subject" className="kicker">
                  Subject
                </label>
                <input id="contact-subject" className="w-full" {...register('subject')} />
              </div>

              <div className="mt-6">
                <label htmlFor="contact-message" className="kicker">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  className="w-full resize-none"
                  {...register('message')}
                />
                {errors.message ? (
                  <p className="mt-1 text-[12px] text-red-700">{errors.message.message}</p>
                ) : null}
              </div>

              {status === 'error' && serverError ? (
                <p role="alert" className="mt-5 text-[13px] text-red-700">
                  {serverError}
                </p>
              ) : null}

              <button type="submit" disabled={status === 'sending'} className="btn-ink mt-8">
                {status === 'sending' ? 'Sending…' : 'Send message'}
                <ArrowUpRight className="h-4 w-4" />
              </button>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
