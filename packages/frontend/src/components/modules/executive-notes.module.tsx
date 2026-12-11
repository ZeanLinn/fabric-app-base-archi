import type { ExecutiveNoteCategory } from '@rayfin-app/shared';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';

import { cn } from '@/lib/utils';
import {
  createExecutiveNote,
  deleteExecutiveNote,
  listExecutiveNotes,
  NOTE_CATEGORIES,
  toggleExecutiveNoteResolved,
  type NormalizedExecutiveNote,
} from '@/services/executive-notes.service';

function formatTimestamp(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}

export function ExecutiveNotesModule() {
  const [notes, setNotes] = useState<NormalizedExecutiveNote[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExecutiveNoteCategory>('Sales');
  const [body, setBody] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [busyId, setBusyId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const next = await listExecutiveNotes();
      setNotes(next);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to load executive notes.'
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const next = await listExecutiveNotes();
        if (cancelled) return;
        setNotes(next);
        setLoadError(null);
      } catch (err) {
        if (cancelled) return;
        setLoadError(
          err instanceof Error ? err.message : 'Unable to load executive notes.'
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      const created = await createExecutiveNote({
        title,
        category,
        body,
      });
      setNotes((prev) => [created, ...prev]);
      setTitle('');
      setBody('');
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not save executive note.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleResolved = async (note: NormalizedExecutiveNote) => {
    if (busyId) return;
    setBusyId(note.id);
    setActionError(null);
    const nextResolved = !note.resolved;
    try {
      await toggleExecutiveNoteResolved(note.id, nextResolved);
      setNotes((prev) =>
        prev.map((item) =>
          item.id === note.id ? { ...item, resolved: nextResolved } : item
        )
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not update note status.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (note: NormalizedExecutiveNote) => {
    if (busyId) return;
    setBusyId(note.id);
    setActionError(null);
    try {
      await deleteExecutiveNote(note.id);
      setNotes((prev) => prev.filter((item) => item.id !== note.id));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Could not delete note.'
      );
    } finally {
      setBusyId(null);
    }
  };

  const filteredNotes = useMemo(() => {
    if (filterCategory === 'All') return notes;
    return notes.filter((n) => n.category === filterCategory);
  }, [notes, filterCategory]);

  const openCount = useMemo(
    () => notes.filter((n) => !n.resolved).length,
    [notes]
  );

  return (
    <div className="flex flex-col gap-500">
      <section className="grid grid-cols-1 gap-400 lg:grid-cols-3">
        <form
          onSubmit={(event) => void handleSubmit(event)}
          className="lg:col-span-2 flex flex-col gap-400 rounded-2xl border border-border bg-card p-500"
        >
          <div>
            <h2 className="font-heading text-400 font-semibold text-card-foreground">
              Add executive note (Write-back)
            </h2>
            <p className="mt-100 text-300 text-muted-foreground">
              Persisted to the managed SQL Database in Fabric with server-side
              owner RLS (<code className="font-monospace">claims.sub</code>).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-300 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label
                htmlFor="note-title"
                className="mb-100 block text-200 font-medium text-foreground"
              >
                Title
              </label>
              <input
                id="note-title"
                type="text"
                required
                maxLength={200}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Review Europe Bike margin trend"
                className="w-full rounded-lg border border-input bg-background px-300 py-200 text-300 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>

            <div>
              <label
                htmlFor="note-category"
                className="mb-100 block text-200 font-medium text-foreground"
              >
                Category
              </label>
              <select
                id="note-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as ExecutiveNoteCategory)
                }
                className="w-full rounded-lg border border-input bg-background px-300 py-200 text-300 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {NOTE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="note-body"
              className="mb-100 block text-200 font-medium text-foreground"
            >
              Details (optional)
            </label>
            <textarea
              id="note-body"
              rows={2}
              maxLength={2000}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Action items, assumptions, or follow-up owners…"
              className="w-full rounded-lg border border-input bg-background px-300 py-200 text-300 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={isSubmitting || !title.trim()}
              className="inline-flex items-center gap-200 rounded-lg bg-primary px-400 py-200 text-300 font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="icon-size-200 animate-spin"
                    aria-hidden="true"
                  />
                  Saving…
                </>
              ) : (
                <>
                  <MessageSquarePlus
                    className="icon-size-200"
                    aria-hidden="true"
                  />
                  Save note
                </>
              )}
            </button>
          </div>
        </form>

        <aside className="flex flex-col justify-between gap-300 rounded-2xl border border-border bg-card p-500">
          <div className="flex items-center justify-between">
            <p className="text-200 font-medium uppercase tracking-wider text-muted-foreground">
              Write-back status
            </p>
            <button
              type="button"
              onClick={() => void reload()}
              disabled={isLoading}
              aria-label="Refresh notes"
              className="rounded-lg border border-border bg-background p-200 text-foreground hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
            >
              <RefreshCw
                className={cn('icon-size-200', isLoading && 'animate-spin')}
                aria-hidden="true"
              />
            </button>
          </div>

          <dl className="grid grid-cols-2 gap-300">
            <div className="rounded-xl bg-secondary p-300">
              <dt className="text-200 text-muted-foreground">Open</dt>
              <dd className="mt-100 font-numeric text-600 font-semibold text-foreground">
                {isLoading ? '—' : openCount}
              </dd>
            </div>
            <div className="rounded-xl bg-secondary p-300">
              <dt className="text-200 text-muted-foreground">Total</dt>
              <dd className="mt-100 font-numeric text-600 font-semibold text-foreground">
                {isLoading ? '—' : notes.length}
              </dd>
            </div>
          </dl>

          <p className="font-monospace text-200 text-muted-foreground">
            Entity: ExecutiveNote · Policy: owner-only
          </p>
        </aside>
      </section>

      {actionError ? (
        <div
          role="alert"
          className="flex items-center gap-200 rounded-xl border border-destructive/40 bg-destructive/10 px-400 py-300 text-300 text-destructive"
        >
          <AlertCircle className="icon-size-200 shrink-0" aria-hidden="true" />
          <span>{actionError}</span>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-300 border-b border-border px-500 py-400">
          <h2 className="font-heading text-400 font-semibold text-card-foreground">
            Your saved notes
          </h2>
          <div className="flex flex-wrap items-center gap-200">
            {(['All', ...NOTE_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={cn(
                  'rounded-lg px-300 py-100 text-200 font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  filterCategory === cat
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary text-secondary-foreground hover:bg-muted'
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-300 p-500" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : loadError ? (
          <div
            role="alert"
            className="flex flex-col items-center gap-300 px-500 py-800 text-center"
          >
            <AlertCircle
              className="icon-size-500 text-destructive"
              aria-hidden="true"
            />
            <p className="text-300 text-muted-foreground">{loadError}</p>
            <button
              type="button"
              onClick={() => void reload()}
              className="inline-flex items-center gap-200 rounded-lg border border-border bg-secondary px-400 py-200 text-300 font-medium text-secondary-foreground hover:bg-muted"
            >
              Try again
            </button>
          </div>
        ) : filteredNotes.length === 0 ? (
          <div className="px-500 py-800 text-center text-300 text-muted-foreground">
            No notes yet. Create one above to test owner-scoped SQL Database
            write-back in Fabric.
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredNotes.map((note) => {
              const isBusy = busyId === note.id;
              return (
                <div
                  key={note.id}
                  className="flex flex-wrap items-start justify-between gap-300 px-500 py-400"
                >
                  <div className="flex min-w-0 flex-1 items-start gap-300">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleResolved(note)}
                      aria-label={
                        note.resolved
                          ? `Mark "${note.title}" open`
                          : `Mark "${note.title}" resolved`
                      }
                      className="mt-100-nudge text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                    >
                      {note.resolved ? (
                        <CheckCircle2
                          className="icon-size-300"
                          aria-hidden="true"
                        />
                      ) : (
                        <Circle
                          className="icon-size-300 text-muted-foreground"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-200">
                        <p
                          className={cn(
                            'text-300 font-semibold',
                            note.resolved
                              ? 'line-through text-muted-foreground'
                              : 'text-foreground'
                          )}
                        >
                          {note.title}
                        </p>
                        <span className="rounded-full bg-accent px-200 py-100-nudge text-200 font-medium text-accent-foreground">
                          {note.category}
                        </span>
                      </div>
                      {note.body ? (
                        <p className="mt-100 text-300 text-muted-foreground">
                          {note.body}
                        </p>
                      ) : null}
                      <p className="mt-100 font-monospace text-200 text-muted-foreground">
                        {formatTimestamp(note.createdAt)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDelete(note)}
                    aria-label={`Delete "${note.title}"`}
                    className="inline-flex items-center gap-200 rounded-lg border border-border bg-background px-300 py-200-nudge text-200 font-medium text-destructive hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                  >
                    <Trash2 className="icon-size-200" aria-hidden="true" />
                    Delete
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
