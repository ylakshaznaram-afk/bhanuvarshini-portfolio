'use client';

import * as React from 'react';
import { Plus, X } from 'lucide-react';

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

export function Field({
  label,
  htmlFor,
  error,
  hint,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? (
        <p className="text-[12px] text-red-300">{error}</p>
      ) : hint ? (
        <p className="text-[12px] text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

/** Comma / Enter separated chips, stored as a string[]. */
export function TagInput({
  value,
  onChange,
  placeholder = 'Type and press Enter',
  id,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  id?: string;
}) {
  const [draft, setDraft] = React.useState('');

  const commit = (raw: string) => {
    const parts = raw
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean);
    if (!parts.length) return;
    const next = [...value];
    parts.forEach((part) => {
      if (!next.some((entry) => entry.toLowerCase() === part.toLowerCase())) next.push(part);
    });
    onChange(next);
    setDraft('');
  };

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-2">
      {value.length ? (
        <ul className="mb-2 flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <li
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-md border border-neural-cyan/25 bg-neural-cyan/10 py-1 pl-2.5 pr-1 font-mono text-[11px] text-neural-cyan"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(value.filter((entry) => entry !== tag))}
                aria-label={`Remove ${tag}`}
                className="grid h-4 w-4 place-items-center rounded transition-colors hover:bg-neural-cyan/20"
              >
                <X className="h-2.5 w-2.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        id={id}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ',') {
            event.preventDefault();
            commit(draft);
          } else if (event.key === 'Backspace' && !draft && value.length) {
            onChange(value.slice(0, -1));
          }
        }}
        onBlur={() => commit(draft)}
        placeholder={placeholder}
        className="w-full bg-transparent px-1.5 py-1 text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
      />
    </div>
  );
}

/** One bullet per line, stored as a string[]. */
export function BulletInput({
  value,
  onChange,
  rows = 6,
  placeholder,
  id,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  rows?: number;
  placeholder?: string;
  id?: string;
}) {
  // Seeded once per mount. The edit dialog unmounts its content when it closes,
  // so opening a different record mounts a freshly initialised editor. Keeping
  // the raw text local is what lets a trailing blank line survive while typing.
  const [text, setText] = React.useState(() => value.join('\n'));

  return (
    <Textarea
      id={id}
      rows={rows}
      value={text}
      placeholder={placeholder}
      onChange={(event) => {
        setText(event.target.value);
        onChange(
          event.target.value
            .split('\n')
            .map((line) => line.replace(/^[-•*]\s*/, '').trim())
            .filter(Boolean),
        );
      }}
    />
  );
}

/** Name + 0-100 proficiency rows for a skill category. */
export function SkillRowsInput({
  value,
  onChange,
}: {
  value: Array<{ name: string; level: number }>;
  onChange: (next: Array<{ name: string; level: number }>) => void;
}) {
  const update = (index: number, patch: Partial<{ name: string; level: number }>) => {
    onChange(value.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  };

  return (
    <div className="space-y-2">
      {value.map((row, index) => (
        <div key={index} className="flex items-center gap-2">
          <Input
            value={row.name}
            onChange={(event) => update(index, { name: event.target.value })}
            placeholder="Skill name"
            aria-label={`Skill ${index + 1} name`}
            className="flex-1"
          />
          <div className="flex w-40 items-center gap-2">
            <input
              type="range"
              min={0}
              max={100}
              value={row.level}
              onChange={(event) => update(index, { level: Number(event.target.value) })}
              aria-label={`Skill ${index + 1} level`}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full bg-white/10 accent-cyan-400"
            />
            <span className="w-8 text-right font-mono text-[11px] text-slate-400">
              {row.level}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onChange(value.filter((_, i) => i !== index))}
            aria-label={`Remove skill ${index + 1}`}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-red-400/10 hover:text-red-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...value, { name: '', level: 80 }])}
        className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-white/15 px-3 py-2 text-[13px] text-slate-400 transition-colors hover:border-neural-cyan/40 hover:text-neural-cyan"
      >
        <Plus className="h-3.5 w-3.5" />
        Add skill
      </button>
    </div>
  );
}

export function ToggleField({
  label,
  description,
  checked,
  onCheckedChange,
  id,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  id: string;
}) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <div>
        <Label htmlFor={id}>{label}</Label>
        {description ? (
          <p className="mt-0.5 text-[12px] text-slate-500">{description}</p>
        ) : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </div>
  );
}

export function SelectField({
  id,
  value,
  onChange,
  options,
}: {
  id?: string;
  value: string;
  onChange: (next: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="h-10 w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 text-sm text-foreground outline-none transition-colors focus-visible:border-neural-cyan/50 focus-visible:ring-2 focus-visible:ring-neural-cyan/25"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value} className="bg-slate-950">
          {option.label}
        </option>
      ))}
    </select>
  );
}
