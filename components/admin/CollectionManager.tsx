'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { useForm, type DefaultValues, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowDown, ArrowUp, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import type { ZodType } from 'zod';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from '@/lib/store/toast-store';
import type { CollectionName } from '@/lib/types';

interface WithId {
  id: string;
  order: number;
}

export interface CollectionManagerProps<TValues extends FieldValues, TItem extends WithId> {
  collection: CollectionName;
  items: TItem[];
  singular: string;
  schema: ZodType<TValues>;
  emptyValues: DefaultValues<TValues>;
  toFormValues: (item: TItem) => DefaultValues<TValues>;
  renderItem: (item: TItem) => React.ReactNode;
  renderFields: (form: UseFormReturn<TValues>) => React.ReactNode;
  emptyState?: React.ReactNode;
}

export function CollectionManager<TValues extends FieldValues, TItem extends WithId>({
  collection,
  items,
  singular,
  schema,
  emptyValues,
  toFormValues,
  renderItem,
  renderFields,
  emptyState,
}: CollectionManagerProps<TValues, TItem>) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [editing, setEditing] = React.useState<TItem | null>(null);
  const [pendingId, setPendingId] = React.useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = React.useState<TItem | null>(null);

  const form = useForm<TValues>({
    resolver: zodResolver(schema as never),
    defaultValues: emptyValues,
  });

  const openCreate = () => {
    setEditing(null);
    form.reset(emptyValues);
    setOpen(true);
  };

  const openEdit = (item: TItem) => {
    setEditing(item);
    form.reset(toFormValues(item));
    setOpen(true);
  };

  const request = React.useCallback(
    async (url: string, init: RequestInit) => {
      const response = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...init,
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? 'The change could not be saved.');
      }
      return response.json();
    },
    [],
  );

  const onSubmit = async (values: TValues) => {
    try {
      if (editing) {
        await request(`/api/admin/${collection}/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify({ ...values, order: editing.order }),
        });
        toast.success(`${singular} updated`, 'Your live portfolio has been refreshed.');
      } else {
        await request(`/api/admin/${collection}`, {
          method: 'POST',
          body: JSON.stringify(values),
        });
        toast.success(`${singular} added`, 'Your live portfolio has been refreshed.');
      }
      setOpen(false);
      setEditing(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Could not save',
        error instanceof Error ? error.message : 'Unexpected error.',
      );
    }
  };

  const remove = async (item: TItem) => {
    setPendingId(item.id);
    try {
      await request(`/api/admin/${collection}/${item.id}`, { method: 'DELETE' });
      toast.success(`${singular} deleted`);
      setConfirmDelete(null);
      router.refresh();
    } catch (error) {
      toast.error(
        'Could not delete',
        error instanceof Error ? error.message : 'Unexpected error.',
      );
    } finally {
      setPendingId(null);
    }
  };

  /** Swaps a record with its neighbour so the public ordering is editable. */
  const move = async (item: TItem, direction: -1 | 1) => {
    const index = items.findIndex((entry) => entry.id === item.id);
    const neighbour = items[index + direction];
    if (!neighbour) return;

    setPendingId(item.id);
    try {
      const itemValues = toFormValues(item) as Record<string, unknown>;
      const neighbourValues = toFormValues(neighbour) as Record<string, unknown>;
      await request(`/api/admin/${collection}/${item.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...itemValues, order: neighbour.order }),
      });
      await request(`/api/admin/${collection}/${neighbour.id}`, {
        method: 'PUT',
        body: JSON.stringify({ ...neighbourValues, order: item.order }),
      });
      router.refresh();
    } catch (error) {
      toast.error(
        'Could not reorder',
        error instanceof Error ? error.message : 'Unexpected error.',
      );
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add {singular.toLowerCase()}
        </Button>
      </div>

      {items.length === 0 ? (
        <div className="glass p-10 text-center">
          <p className="text-[15px] font-medium text-slate-200">No {singular.toLowerCase()} yet</p>
          <p className="mx-auto mt-2 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
            {emptyState ?? `Add your first ${singular.toLowerCase()} — it appears on your live portfolio immediately.`}
          </p>
          <Button onClick={openCreate} className="mt-6">
            <Plus className="h-4 w-4" />
            Add {singular.toLowerCase()}
          </Button>
        </div>
      ) : (
        <motion.ul layout className="space-y-3">
          <AnimatePresence initial={false}>
            {items.map((item, index) => (
              <motion.li
                key={item.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.25 }}
                className="glass group flex items-start justify-between gap-4 p-5"
              >
                <div className="min-w-0 flex-1">{renderItem(item)}</div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => move(item, -1)}
                    disabled={index === 0 || pendingId === item.id}
                    aria-label="Move up"
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-slate-200 disabled:opacity-25"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(item, 1)}
                    disabled={index === items.length - 1 || pendingId === item.id}
                    aria-label="Move down"
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-white/[0.06] hover:text-slate-200 disabled:opacity-25"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={`Edit ${singular.toLowerCase()}`}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-neural-cyan/10 hover:text-neural-cyan"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(item)}
                    aria-label={`Delete ${singular.toLowerCase()}`}
                    className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition-colors hover:bg-red-400/10 hover:text-red-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}

      {/* Create / edit dialog */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? `Edit ${singular.toLowerCase()}` : `Add ${singular.toLowerCase()}`}
            </DialogTitle>
            <DialogDescription>
              Saving publishes the change to your live portfolio straight away.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {renderFields(form)}
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={form.formState.isSubmitting}>
                <Save className="h-4 w-4" />
                {editing ? 'Save changes' : `Add ${singular.toLowerCase()}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation */}
      <Dialog
        open={Boolean(confirmDelete)}
        onOpenChange={(next) => !next && setConfirmDelete(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this {singular.toLowerCase()}?</DialogTitle>
            <DialogDescription>
              This removes it from your live portfolio immediately and cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmDelete(null)}>
              Keep it
            </Button>
            <Button
              variant="destructive"
              loading={pendingId === confirmDelete?.id}
              onClick={() => confirmDelete && remove(confirmDelete)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
