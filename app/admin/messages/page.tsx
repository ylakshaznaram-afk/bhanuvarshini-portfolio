import { Mail, MailOpen } from 'lucide-react';

import { AdminHeader } from '@/components/admin/AdminShell';
import { requireAdminContext } from '@/lib/admin-data';
import { listMessagesFor } from '@/lib/db';

export const dynamic = 'force-dynamic';

export default async function AdminMessagesPage() {
  const { portfolio } = await requireAdminContext();
  const messages = await listMessagesFor(portfolio.username);

  return (
    <>
      <AdminHeader
        title="Messages"
        description="Everything submitted through the contact form on your live portfolio."
      />

      {messages.length === 0 ? (
        <div className="glass p-10 text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.04]">
            <MailOpen className="h-5 w-5 text-slate-500" aria-hidden />
          </span>
          <p className="mt-5 text-[15px] font-medium text-slate-200">No messages yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
            When someone submits the contact form on your portfolio, it lands here.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {messages.map((message) => (
            <li key={message.id} className="glass p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-neural-cyan" aria-hidden />
                    <h3 className="text-[15px] font-semibold text-slate-100">
                      {message.subject}
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[13px] text-muted-foreground">
                    {message.name} ·{' '}
                    <a
                      href={`mailto:${message.email}`}
                      className="text-neural-cyan hover:underline"
                    >
                      {message.email}
                    </a>
                  </p>
                </div>
                <time
                  dateTime={message.createdAt}
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500"
                >
                  {new Date(message.createdAt).toLocaleString()}
                </time>
              </div>
              <p className="mt-4 whitespace-pre-wrap text-pretty text-[13.5px] leading-relaxed text-slate-300">
                {message.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
