import type {
  ExecutiveNoteCategory,
  ExecutiveNoteRecord,
} from '@rayfin-app/shared';

import { getRayfinClient } from '@/lib/rayfin-client';

export const NOTE_CATEGORIES: readonly ExecutiveNoteCategory[] = [
  'Sales',
  'Operations',
  'Forecast',
  'Risk',
] as const;

export interface NormalizedExecutiveNote {
  id: string;
  title: string;
  category: string;
  body: string | null;
  resolved: boolean;
  createdAt: string;
}

export function normalizeBoolean(value: boolean | 'true' | 'false' | undefined): boolean {
  return value === true || value === 'true';
}

function normalizeDate(value: Date | string | undefined): string {
  if (!value) return new Date().toISOString();
  if (value instanceof Date) return value.toISOString();
  return value;
}

function toNormalizedNote(
  row: Partial<
    Omit<ExecutiveNoteRecord, 'resolved'> & {
      resolved?: boolean | 'true' | 'false';
    }
  >
): NormalizedExecutiveNote {
  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    category: String(row.category ?? 'Sales'),
    body: row.body ?? null,
    resolved: normalizeBoolean(row.resolved),
    createdAt: normalizeDate(row.createdAt),
  };
}

export async function listExecutiveNotes(): Promise<NormalizedExecutiveNote[]> {
  const client = await getRayfinClient();
  const rows = await client.data.ExecutiveNote.select([
    'id',
    'title',
    'category',
    'body',
    'resolved',
    'createdAt',
  ])
    .orderBy({ createdAt: 'desc' })
    .first(100)
    .execute();

  return rows.map((row) => toNormalizedNote(row));
}

export async function createExecutiveNote(input: {
  title: string;
  category: ExecutiveNoteCategory;
  body?: string;
}): Promise<NormalizedExecutiveNote> {
  const title = input.title.trim();
  if (!title) {
    throw new Error('Title is required.');
  }

  const client = await getRayfinClient();
  const session = client.auth.getSession();
  if (!session.isAuthenticated || !session.user?.id) {
    throw new Error('Sign in with your Microsoft account to save notes.');
  }

  const now = new Date();
  const body = input.body?.trim() ? input.body.trim() : null;

  const created = await client.data.ExecutiveNote.create({
    id: crypto.randomUUID(),
    title,
    category: input.category,
    body,
    resolved: false,
    createdAt: now,
    owner_id: session.user.id,
  });

  return toNormalizedNote({
    id: created.id,
    title: created.title ?? title,
    category: created.category ?? input.category,
    body: created.body ?? body,
    resolved: created.resolved ?? false,
    createdAt: created.createdAt ?? now,
  });
}

export async function toggleExecutiveNoteResolved(
  id: string,
  resolved: boolean
): Promise<void> {
  const client = await getRayfinClient();
  await client.data.ExecutiveNote.update({ id }, { resolved });
}

export async function deleteExecutiveNote(id: string): Promise<void> {
  const client = await getRayfinClient();
  await client.data.ExecutiveNote.delete({ id });
}
