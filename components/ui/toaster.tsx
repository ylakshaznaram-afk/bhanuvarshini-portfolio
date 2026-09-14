'use client';

import * as React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  X,
  type LucideIcon,
} from 'lucide-react';

import { useToastStore, type Toast } from '@/lib/store/toast-store';
import { cn } from '@/lib/utils';

const toneStyles: Record<Toast['tone'], { ring: string; icon: LucideIcon; color: string }> = {
  success: { ring: 'border-emerald-400/35', icon: CheckCircle2, color: 'text-emerald-300' },
  error: { ring: 'border-red-400/40', icon: AlertTriangle, color: 'text-red-300' },
  info: { ring: 'border-neural-cyan/40', icon: Info, color: 'text-neural-cyan' },
};

function ToastCard({ toast }: { toast: Toast }) {
  const dismiss = useToastStore((state) => state.dismiss);
  const tone = toneStyles[toast.tone];
  const Icon = tone.icon;

  React.useEffect(() => {
    const timer = window.setTimeout(() => dismiss(toast.id), toast.duration);
    return () => window.clearTimeout(timer);
  }, [dismiss, toast.duration, toast.id]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.96 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={cn(
        'pointer-events-auto flex w-full items-start gap-3 rounded-2xl border bg-slate-950/92 p-4 shadow-2xl backdrop-blur-2xl',
        tone.ring,
      )}
      role="status"
      aria-live="polite"
    >
      <Icon className={cn('mt-0.5 h-5 w-5 shrink-0', tone.color)} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-100">{toast.title}</p>
        {toast.description ? (
          <p className="mt-1 text-[13px] leading-relaxed text-slate-400">{toast.description}</p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        className="rounded-md p-1 text-slate-500 transition-colors hover:bg-white/10 hover:text-slate-200"
        aria-label="Dismiss notification"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </motion.div>
  );
}

export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-2.5">
      <AnimatePresence initial={false}>
        {toasts.map((item) => (
          <ToastCard key={item.id} toast={item} />
        ))}
      </AnimatePresence>
    </div>
  );
}
