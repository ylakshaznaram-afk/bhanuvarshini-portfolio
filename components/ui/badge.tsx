import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors',
  {
    variants: {
      variant: {
        default: 'border-neural-cyan/30 bg-neural-cyan/10 text-neural-cyan',
        violet: 'border-neural-violet/30 bg-neural-violet/10 text-violet-300',
        fuchsia: 'border-neural-fuchsia/30 bg-neural-fuchsia/10 text-fuchsia-300',
        mint: 'border-neural-mint/30 bg-neural-mint/10 text-teal-200',
        outline: 'border-white/12 bg-white/[0.04] text-slate-300',
        success: 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
