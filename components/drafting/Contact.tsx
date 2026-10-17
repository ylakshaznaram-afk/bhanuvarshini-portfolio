'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpRight, Check, Copy, Download, Globe, LoaderCircle, Mail, Phone } from 'lucide-react';

import type { Profile } from '@/lib/types';
import { cn } from '@/lib/utils';
import { contactSchema, type ContactInput } from '@/lib/validation';

type Status = 'idle' | 'sending' | 'sent' | 'error';

// A console row's lamp: the line's icon in a lit glass chip. Hidden on the
// narrowest phones, where the address needs the width.
function Lamp({ icon: Icon }: { icon: typeof Mail }) {
  return (
    <span
      aria-hidden
      className="absolute left-5 top-1/2 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-[10px] border border-d-cyan/25 bg-d-cyan/[0.06] text-d-cyan shadow-[0_0_18px_-6px_rgb(var(--d-cyan)/0.8)] sm:grid"
    >
      <Icon className="h-4 w-4" />
    </span>
  );
}

const ROW = 'relative border-b border-d-cyan/10 px-4 py-4 sm:pl-[4.75rem] sm:pr-5';

/**
 * The last sheet: every way to reach her, and a form that lands in the admin
 * inbox. The form is the same one the original design used - same schema,
 * same endpoint - so messages keep arriving in Admin › Messages.
 *
 * Set in the control center's look: the ways to reach her are a glass console
 * with a lamp on each line, the form is a glass panel in the scene's corner
 * brackets, and a sent message comes back as a glowing confirmation.
 */
export function Contact({
  profile,
  username,
  resumeHref,
}: {
  profile: Profile;
  username: string;
  resumeHref: string;
}) {
  const [status, setStatus] = React.useState<Status>('idle');
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [copied, setCopied] = React.useState(false);
  const emailRef = React.useRef<HTMLAnchorElement>(null);
  const sentRef = React.useRef<HTMLDivElement>(null);
  // Set by "Write another", so the form takes focus when it comes back but not
  // when the page first loads.
  const writingAnother = React.useRef(false);

  const {
    register,
    handleSubmit,
    reset,
    setFocus,
    formState: { errors },
  } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { username, name: '', email: '', subject: '', message: '' },
  });

  // The form and the confirmation replace each other, which would drop focus
  // to the page itself. Focus moves to whichever has just appeared.
  React.useEffect(() => {
    if (status === 'sent') sentRef.current?.focus();
    if (status === 'idle' && writingAnother.current) {
      writingAnother.current = false;
      setFocus('name');
    }
  }, [status, setFocus]);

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
        throw new Error(payload?.error ?? 'The message could not be delivered. Please try again.');
      }
      setStatus('sent');
      reset({ username, name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setStatus('error');
      setServerError(error instanceof Error ? error.message : 'Something went wrong. Please try again.');
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      // Clipboard refused: select the address so it can be copied by hand.
      const node = emailRef.current;
      if (node) {
        const range = document.createRange();
        range.selectNodeContents(node);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
      }
    }
  };

  const phoneHref = profile.phone ? `tel:${profile.phone.replace(/[^\d+]/g, '')}` : '';
  const links = [
    profile.linkedin && { label: 'LinkedIn', href: profile.linkedin },
    profile.github && { label: 'GitHub', href: profile.github },
    profile.website && { label: 'Website', href: profile.website },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  const fieldError = (message?: string, id?: string) =>
    message ? (
      <p id={id} className="mt-2 flex items-center gap-2 text-[14px] font-medium text-d-signal">
        <span
          aria-hidden
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-d-signal shadow-[0_0_8px_1px_rgb(var(--d-signal)/0.7)]"
        />
        {message}
      </p>
    ) : null;

  const label = 'd-label mb-2 block !tracking-[0.14em]';

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="d-defer relative"
      style={{ '--d-defer-height': '1100px' } as React.CSSProperties}
    >
      {/* Where the sections hand over: a cyan horizon, as at the top of the
          page, and the room's light pooling under the form. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent,rgb(var(--d-cyan)/0.4)_30%,rgb(var(--d-cyan)/0.4)_70%,transparent)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] bg-[radial-gradient(55%_60%_at_75%_100%,rgb(var(--d-cyan)/0.07),transparent)]"
      />
      <div className="relative mx-auto grid max-w-[1440px] gap-14 px-4 py-16 sm:px-8 sm:py-28 lg:grid-cols-12 lg:px-12">
        <div className="min-w-0 lg:col-span-5">
          <p className="d-kicker motion-safe:before:animate-pulse">Contact</p>
          <h2 id="contact-heading" className="d-display d-glow mt-5 text-[clamp(2.4rem,5vw,4.2rem)]">
            {profile.availability || 'Get in touch'}
          </h2>
          <div aria-hidden className="d-rule mt-7 w-full max-w-[24rem]" />

          <div className="d-panel d-ticks relative mt-10">
            {/* The console's head: its name and three status lamps. */}
            <div
              aria-hidden
              className="flex items-center justify-between gap-4 rounded-t-[17px] border-b border-d-cyan/15 bg-d-cyan/[0.03] px-4 py-3 sm:px-5"
            >
              <span className="d-kicker">Direct lines</span>
              <span className="flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-d-cyan shadow-[0_0_6px_1px_rgb(var(--d-cyan)/0.8)]" />
                <span className="h-1.5 w-1.5 rounded-full bg-d-cyan/50" />
                <span className="h-1.5 w-1.5 rounded-full bg-d-signal shadow-[0_0_6px_1px_rgb(var(--d-signal)/0.8)]" />
              </span>
            </div>

            <dl>
              {profile.email ? (
                <div className={ROW}>
                  <dt className="d-label">
                    <Lamp icon={Mail} />
                    Email
                  </dt>
                  <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
                    <a ref={emailRef} href={`mailto:${profile.email}`} className="d-link break-all text-[18px] font-medium">
                      {profile.email}
                    </a>
                    {/* A glass pill that lights cyan once the address is copied.
                        The pseudo-element widens the touch target to 44px. */}
                    <button
                      type="button"
                      onClick={copyEmail}
                      className={cn(
                        'd-tech relative inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] uppercase tracking-[0.12em] transition-[color,border-color,background-color,box-shadow] before:absolute before:-inset-1',
                        copied
                          ? 'border-d-cyan/70 bg-d-cyan/10 text-d-cyan shadow-[0_0_16px_-4px_rgb(var(--d-cyan)/0.8)]'
                          : 'border-d-cyan/25 bg-d-film-2/60 text-d-ink hover:border-d-cyan/60 hover:text-d-cyan',
                      )}
                    >
                      {copied ? <Check aria-hidden className="h-3.5 w-3.5" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                    <span className="sr-only" aria-live="polite">
                      {copied ? 'Email address copied' : ''}
                    </span>
                  </dd>
                </div>
              ) : null}
              {profile.phone ? (
                <div className={ROW}>
                  <dt className="d-label">
                    <Lamp icon={Phone} />
                    Phone
                  </dt>
                  <dd className="mt-1">
                    <a href={phoneHref} className="d-link text-[18px] font-medium">
                      {profile.phone}
                    </a>
                  </dd>
                </div>
              ) : null}
              {links.length ? (
                <div className={ROW}>
                  <dt className="d-label">
                    <Lamp icon={Globe} />
                    Elsewhere
                  </dt>
                  <dd className="mt-1 flex flex-wrap gap-x-6 gap-y-2">
                    {links.map((link) => (
                      <a
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="d-link inline-flex items-center gap-1 text-[18px] font-medium"
                      >
                        {link.label}
                        <ArrowUpRight aria-hidden className="h-4 w-4 text-d-cyan" />
                      </a>
                    ))}
                  </dd>
                </div>
              ) : null}
            </dl>

            <div className="px-4 py-4 sm:px-5">
              <a href={resumeHref} download className="d-btn is-outline">
                <Download aria-hidden className="h-4 w-4" />
                Download CV
              </a>
            </div>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6 lg:col-start-7">
          {/* Always in the page, so screen readers announce it when it changes;
              once sent, it shows too, as the console's status line. */}
          <p role="status" className={status === 'sent' ? 'd-kicker d-glow mb-4' : 'sr-only'}>
            {status === 'sent' ? 'Your message has been sent.' : ''}
          </p>
          {status === 'sent' ? (
            <div ref={sentRef} tabIndex={-1} className="d-panel d-ticks relative isolate p-6 sm:p-10">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 -z-10 rounded-[18px] bg-[radial-gradient(70%_60%_at_0%_0%,rgb(var(--d-cyan)/0.14),transparent)]"
              />
              {/* A lit check, its ring sent out twice where motion is welcome. */}
              <span
                aria-hidden
                className="relative grid h-14 w-14 place-items-center rounded-full border border-d-cyan/60 bg-d-cyan/10 text-d-cyan shadow-[0_0_32px_-4px_rgb(var(--d-cyan)/0.75)]"
              >
                <span className="absolute -inset-px rounded-full border border-d-cyan/70 opacity-0 motion-safe:animate-[pulse-ring_1.6s_cubic-bezier(0.24,0,0.38,1)_2]" />
                <Check className="h-6 w-6" />
              </span>
              <p className="d-glow mt-6 text-[clamp(1.6rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-[-0.02em]">
                Message received
              </p>
              <p className="mt-2 text-[16px] text-d-ink-2">Thank you for writing. You will hear back soon.</p>
              <button
                type="button"
                className="d-btn is-outline mt-7"
                onClick={() => {
                  writingAnother.current = true;
                  setStatus('idle');
                }}
              >
                Write another
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit(onSubmit)}
              noValidate
              aria-labelledby="contact-form-heading"
              className="d-panel d-ticks relative p-5 sm:p-8"
            >
              <div className="flex items-start justify-between gap-6">
                <div className="min-w-0">
                  <h3
                    id="contact-form-heading"
                    className="d-glow text-[clamp(1.4rem,2.2vw,1.75rem)] font-semibold leading-tight tracking-[-0.02em]"
                  >
                    Send a message
                  </h3>
                  <p className="mt-1.5 text-[15px] text-d-ink-2">
                    It goes straight to {profile.name.split(/\s+/)[0]}&apos;s inbox.
                  </p>
                </div>
                {/* The channel's lamp, as on the console. */}
                <span aria-hidden className="d-label hidden shrink-0 items-center gap-2 pt-1.5 !tracking-[0.18em] sm:inline-flex">
                  <span className="h-1.5 w-1.5 rounded-full bg-d-cyan shadow-[0_0_6px_1px_rgb(var(--d-cyan)/0.8)] motion-safe:animate-pulse" />
                  Inbox
                </span>
              </div>
              <div aria-hidden className="d-rule mt-6 w-full" />

              <div className="mt-7 grid gap-x-5 gap-y-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className={label}>
                    Name
                  </label>
                  <input
                    id="contact-name"
                    autoComplete="name"
                    className="d-field"
                    aria-invalid={errors.name ? true : undefined}
                    aria-describedby={errors.name ? 'contact-name-error' : undefined}
                    {...register('name')}
                  />
                  {fieldError(errors.name?.message, 'contact-name-error')}
                </div>
                <div>
                  <label htmlFor="contact-email" className={label}>
                    Email
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    autoComplete="email"
                    className="d-field"
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? 'contact-email-error' : undefined}
                    {...register('email')}
                  />
                  {fieldError(errors.email?.message, 'contact-email-error')}
                </div>
              </div>

              <div className="mt-6">
                <label htmlFor="contact-subject" className={label}>
                  Subject <span className="!normal-case !tracking-normal">(optional)</span>
                </label>
                <input id="contact-subject" className="d-field" {...register('subject')} />
              </div>

              <div className="mt-6">
                <label htmlFor="contact-message" className={label}>
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={5}
                  className="d-field resize-y"
                  aria-invalid={errors.message ? true : undefined}
                  aria-describedby={errors.message ? 'contact-message-error' : undefined}
                  {...register('message')}
                />
                {fieldError(errors.message?.message, 'contact-message-error')}
              </div>

              {status === 'error' && serverError ? (
                <p
                  role="alert"
                  className="mt-6 rounded-[12px] border border-d-signal/40 bg-d-signal/[0.06] px-4 py-3 text-[15px] font-medium text-d-signal"
                >
                  {serverError}
                </p>
              ) : null}

              <button type="submit" disabled={status === 'sending'} className="d-btn mt-8">
                {status === 'sending' ? 'Sending…' : 'Send message'}
                {status === 'sending' ? (
                  <LoaderCircle aria-hidden className="h-4 w-4 motion-safe:animate-spin" />
                ) : (
                  <ArrowUpRight aria-hidden className="h-4 w-4" />
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
