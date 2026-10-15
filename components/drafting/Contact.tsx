'use client';

import * as React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowUpRight, Check, Copy, Download } from 'lucide-react';

import type { Profile } from '@/lib/types';
import { contactSchema, type ContactInput } from '@/lib/validation';

type Status = 'idle' | 'sending' | 'sent' | 'error';

/**
 * The last sheet: every way to reach her, and a form that lands in the admin
 * inbox. The form is the same one the original design used - same schema,
 * same endpoint - so messages keep arriving in Admin › Messages.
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
      <p id={id} className="mt-1.5 text-[14px] font-medium text-d-signal">
        {message}
      </p>
    ) : null;

  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      className="d-defer border-t border-d-ink/60 bg-d-film-2/50"
      style={{ '--d-defer-height': '1100px' } as React.CSSProperties}
    >
      <div className="mx-auto grid max-w-[1440px] gap-14 px-4 py-16 sm:px-8 sm:py-28 lg:grid-cols-12 lg:px-12">
        <div className="min-w-0 lg:col-span-5">
          <p className="d-label">Contact</p>
          <h2 id="contact-heading" className="d-display mt-4 text-[clamp(2.4rem,5vw,4.2rem)]">
            {profile.availability || 'Get in touch'}
          </h2>

          <dl className="mt-10 border-t border-d-ink/60">
            {profile.email ? (
              <div className="border-b border-d-ink/20 py-4">
                <dt className="d-label">Email</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <a ref={emailRef} href={`mailto:${profile.email}`} className="d-link break-all text-[18px] font-medium">
                    {profile.email}
                  </a>
                  <button
                    type="button"
                    onClick={copyEmail}
                    className="d-tech inline-flex min-h-9 items-center gap-1.5 border border-d-ink/40 px-2.5 text-[12px] uppercase tracking-[0.06em] hover:text-d-signal"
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
              <div className="border-b border-d-ink/20 py-4">
                <dt className="d-label">Phone</dt>
                <dd className="mt-1">
                  <a href={phoneHref} className="d-link text-[18px] font-medium">
                    {profile.phone}
                  </a>
                </dd>
              </div>
            ) : null}
            {links.length ? (
              <div className="border-b border-d-ink/20 py-4">
                <dt className="d-label">Elsewhere</dt>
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
                      <ArrowUpRight aria-hidden className="h-4 w-4" />
                    </a>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>

          <a href={resumeHref} download className="d-btn mt-8">
            <Download aria-hidden className="h-4 w-4" />
            Download CV
          </a>
        </div>

        <div className="min-w-0 lg:col-span-6 lg:col-start-7">
          {/* Always in the page, so screen readers announce it when it changes. */}
          <p role="status" className="sr-only">
            {status === 'sent' ? 'Your message has been sent.' : ''}
          </p>
          {status === 'sent' ? (
            <div ref={sentRef} tabIndex={-1} className="border border-d-ink/60 bg-d-film p-8">
              <span className="grid h-11 w-11 place-items-center bg-d-signal text-d-film">
                <Check aria-hidden className="h-5 w-5" />
              </span>
              <p className="mt-5 text-[24px] font-semibold tracking-[-0.02em]">Message received</p>
              <p className="mt-2 text-[16px] text-d-ink-2">Thank you for writing. You will hear back soon.</p>
              <button
                type="button"
                className="d-btn is-outline mt-6"
                onClick={() => {
                  writingAnother.current = true;
                  setStatus('idle');
                }}
              >
                Write another
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} noValidate aria-labelledby="contact-form-heading">
              <h3 id="contact-form-heading" className="text-[22px] font-semibold tracking-[-0.02em]">
                Send a message
              </h3>
              <p className="mt-1 text-[15px] text-d-ink-2">
                It goes straight to {profile.name.split(/\s+/)[0]}&apos;s inbox.
              </p>

              <div className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                <div>
                  <label htmlFor="contact-name" className="d-label">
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
                  <label htmlFor="contact-email" className="d-label">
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
                <label htmlFor="contact-subject" className="d-label">
                  Subject <span className="!normal-case !tracking-normal">(optional)</span>
                </label>
                <input id="contact-subject" className="d-field" {...register('subject')} />
              </div>

              <div className="mt-6">
                <label htmlFor="contact-message" className="d-label">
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
                <p role="alert" className="mt-5 text-[15px] font-medium text-d-signal">
                  {serverError}
                </p>
              ) : null}

              <button type="submit" disabled={status === 'sending'} className="d-btn mt-8">
                {status === 'sending' ? 'Sending…' : 'Send message'}
                <ArrowUpRight aria-hidden className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
