import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockExecute = vi.fn();
const mockFirst = vi.fn(() => ({ execute: mockExecute }));
const mockOrderBy = vi.fn(() => ({ first: mockFirst }));
const mockSelect = vi.fn(() => ({ orderBy: mockOrderBy }));
const mockCreate = vi.fn();
const mockUpdate = vi.fn();
const mockDelete = vi.fn();
const mockGetSession = vi.fn();

vi.mock('@/lib/rayfin-client', () => ({
  getRayfinClient: vi.fn(async () => ({
    auth: {
      getSession: mockGetSession,
    },
    data: {
      ExecutiveNote: {
        select: mockSelect,
        create: mockCreate,
        update: mockUpdate,
        delete: mockDelete,
      },
    },
  })),
}));

import {
  createExecutiveNote,
  deleteExecutiveNote,
  listExecutiveNotes,
  normalizeBoolean,
  toggleExecutiveNoteResolved,
} from './executive-notes.service';

describe('executive-notes.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('normalizes wire boolean values safely', () => {
    expect(normalizeBoolean(true)).toBe(true);
    expect(normalizeBoolean('true')).toBe(true);
    expect(normalizeBoolean(false)).toBe(false);
    expect(normalizeBoolean('false')).toBe(false);
    expect(normalizeBoolean(undefined)).toBe(false);
  });

  it('lists notes with explicit field selection and normalizes wire booleans', async () => {
    mockExecute.mockResolvedValueOnce([
      {
        id: 'n-1',
        title: 'Q3 Bike margin review',
        category: 'Sales',
        body: 'Follow up with Europe territory lead',
        resolved: 'true',
        createdAt: '2026-12-11T08:00:00.000Z',
      },
    ]);

    const result = await listExecutiveNotes();
    expect(mockSelect).toHaveBeenCalledWith([
      'id',
      'title',
      'category',
      'body',
      'resolved',
      'createdAt',
    ]);
    expect(result).toEqual([
      {
        id: 'n-1',
        title: 'Q3 Bike margin review',
        category: 'Sales',
        body: 'Follow up with Europe territory lead',
        resolved: true,
        createdAt: '2026-12-11T08:00:00.000Z',
      },
    ]);
  });

  it('stamps owner_id from the authenticated session on create', async () => {
    mockGetSession.mockReturnValueOnce({
      isAuthenticated: true,
      user: { id: 'entra-sub-123' },
    });
    mockCreate.mockResolvedValueOnce({
      id: 'created-1',
      title: 'Increase Pacific stock',
      category: 'Operations',
      body: null,
      resolved: false,
      createdAt: '2026-12-11T08:15:00.000Z',
    });

    const created = await createExecutiveNote({
      title: 'Increase Pacific stock',
      category: 'Operations',
    });

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Increase Pacific stock',
        category: 'Operations',
        owner_id: 'entra-sub-123',
        resolved: false,
      })
    );
    expect(created.title).toBe('Increase Pacific stock');
  });

  it('rejects create when no authenticated session is present', async () => {
    mockGetSession.mockReturnValueOnce({
      isAuthenticated: false,
      user: null,
    });

    await expect(
      createExecutiveNote({ title: 'Blocked note', category: 'Risk' })
    ).rejects.toThrow(/Sign in/i);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('updates resolved status and deletes by key object', async () => {
    await toggleExecutiveNoteResolved('n-1', true);
    expect(mockUpdate).toHaveBeenCalledWith({ id: 'n-1' }, { resolved: true });

    await deleteExecutiveNote('n-1');
    expect(mockDelete).toHaveBeenCalledWith({ id: 'n-1' });
  });
});
