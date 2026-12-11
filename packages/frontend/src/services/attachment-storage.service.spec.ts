import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockAttachmentFolder = {
  list: vi.fn(),
  upload: vi.fn(),
  download: vi.fn(),
  delete: vi.fn(),
};

vi.mock('@/lib/rayfin-client', () => ({
  getRayfinClient: vi.fn(async () => ({
    storage: {
      Attachment: mockAttachmentFolder,
    },
  })),
}));

import {
  buildAttachmentPath,
  deleteAttachment,
  formatFileSize,
  formatStorageError,
  getDisplayFileName,
  listAttachments,
  MAX_ATTACHMENT_BYTES,
  uploadAttachment,
} from './attachment-storage.service';

describe('attachment-storage.service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('builds a root-level UUID-prefixed object path and strips traversal segments', () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(
      '11111111-2222-3333-4444-555555555555'
    );

    expect(buildAttachmentPath('..\\secret/report.pdf')).toBe(
      '11111111-2222-3333-4444-555555555555-report.pdf'
    );
    expect(buildAttachmentPath('..')).toBe(
      '11111111-2222-3333-4444-555555555555-attachment'
    );
  });

  it('extracts human-readable file names from UUID-prefixed paths', () => {
    expect(
      getDisplayFileName('11111111-2222-3333-4444-555555555555-budget.xlsx')
    ).toBe('budget.xlsx');
    expect(getDisplayFileName('plain-file.txt')).toBe('plain-file.txt');
  });

  it('formats byte sizes cleanly', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2.0 KB');
    expect(formatFileSize(2 * 1024 * 1024)).toBe('2.00 MB');
  });

  it('lists attachments through the shared Rayfin client', async () => {
    const response = {
      items: [],
      continuation: undefined,
      correlationId: 'corr-1',
    };
    mockAttachmentFolder.list.mockResolvedValueOnce(response);

    const result = await listAttachments({ limit: 25 });

    expect(mockAttachmentFolder.list).toHaveBeenCalledWith({
      limit: 25,
      continuation: undefined,
      signal: undefined,
    });
    expect(result).toBe(response);
  });

  it('rejects files larger than 10 MB before uploading', async () => {
    const oversized = new File(['x'], 'huge.bin', {
      type: 'application/octet-stream',
    });
    Object.defineProperty(oversized, 'size', {
      value: MAX_ATTACHMENT_BYTES + 1,
    });

    await expect(uploadAttachment(oversized)).rejects.toThrow(/10 MB/);
    expect(mockAttachmentFolder.upload).not.toHaveBeenCalled();
  });

  it('uploads and deletes attachments using the generated object path', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValue(
      'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'
    );
    const file = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    mockAttachmentFolder.upload.mockResolvedValueOnce({
      object: {
        id: '1',
        folder: 'Attachment',
        path: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-notes.txt',
        name: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-notes.txt',
        size: 5,
      },
      correlationId: 'corr-2',
    });

    await uploadAttachment(file);
    expect(mockAttachmentFolder.upload).toHaveBeenCalledWith(
      'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-notes.txt',
      file,
      { contentType: 'text/plain', signal: undefined }
    );

    mockAttachmentFolder.delete.mockResolvedValueOnce({
      success: true,
      deleted: 1,
      correlationId: 'corr-3',
    });

    await deleteAttachment('aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-notes.txt');
    expect(mockAttachmentFolder.delete).toHaveBeenCalledWith(
      'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee-notes.txt',
      { signal: undefined }
    );
  });

  it('maps StorageError codes to sanitized user-facing messages', () => {
    const permissionError = Object.assign(new Error('raw backend details'), {
      code: 'PermissionDenied',
      status: 403,
      correlationId: 'corr-4',
      retryable: false,
    });
    expect(formatStorageError(permissionError)).toMatch(/permission/i);
  });
});
