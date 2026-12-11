import {
  isStorageError,
  type StorageDeleteResult,
  type StorageListResult,
  type StorageObjectRef,
  type StorageUploadResult,
} from '@microsoft/rayfin-storage';

import { getRayfinClient } from '@/lib/rayfin-client';

export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024; // 10 MB — matches Attachment.ts @blob({ maxSize: mb(10) })

export type AttachmentItem = StorageObjectRef & {
  readonly status: 'Active' | 'Deleting';
};

const UUID_PREFIX_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(.+)$/i;

/**
 * Sanitizes a browser-provided file name so it stays at the Attachment folder
 * root with no path separators, traversal segments, or user-ID segments.
 * Access control is enforced server-side via the folder's owner `@role()` policy.
 */
export function buildAttachmentPath(fileName: string): string {
  const leaf = fileName
    .replace(/\\/g, '/')
    .split('/')
    .pop()
    ?.trim();

  const cleaned =
    leaf && leaf !== '.' && leaf !== '..'
      ? leaf.replace(/^\.+/, '') || 'attachment'
      : 'attachment';

  return `${crypto.randomUUID()}-${cleaned}`;
}

/**
 * Extracts a human-readable file name by removing the generated UUID prefix
 * when present while leaving legacy or custom root names intact.
 */
export function getDisplayFileName(objectPath: string): string {
  const leaf = objectPath.split('/').pop() ?? objectPath;
  const match = UUID_PREFIX_RE.exec(leaf);
  return match ? match[1] : leaf;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export async function listAttachments(options?: {
  limit?: number;
  continuation?: string;
  signal?: AbortSignal;
}): Promise<StorageListResult<StorageObjectRef>> {
  const client = await getRayfinClient();
  return client.storage.Attachment.list({
    limit: options?.limit ?? 50,
    continuation: options?.continuation,
    signal: options?.signal,
  });
}

export async function uploadAttachment(
  file: File,
  signal?: AbortSignal
): Promise<StorageUploadResult<StorageObjectRef>> {
  if (file.size > MAX_ATTACHMENT_BYTES) {
    throw new Error(
      `"${file.name}" exceeds the 10 MB folder limit (${formatFileSize(file.size)}).`
    );
  }

  const client = await getRayfinClient();
  const objectPath = buildAttachmentPath(file.name);

  return client.storage.Attachment.upload(objectPath, file, {
    contentType: file.type || 'application/octet-stream',
    signal,
  });
}

export async function downloadAttachment(
  item: Pick<StorageObjectRef, 'path' | 'contentType'>,
  signal?: AbortSignal
): Promise<void> {
  const client = await getRayfinClient();
  const result = await client.storage.Attachment.download(item.path, {
    signal,
  });

  const contentType =
    result.contentType || item.contentType || 'application/octet-stream';
  const blob = await new Response(result.stream, {
    headers: { 'Content-Type': contentType },
  }).blob();

  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = getDisplayFileName(item.path);
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function deleteAttachment(
  objectPath: string,
  signal?: AbortSignal
): Promise<StorageDeleteResult> {
  const client = await getRayfinClient();
  return client.storage.Attachment.delete(objectPath, { signal });
}

export function formatStorageError(error: unknown): string {
  if (isStorageError(error)) {
    switch (error.code) {
      case 'Conflict':
        return 'A file with that name already exists. Please try uploading again.';
      case 'TooLarge':
        return 'This file exceeds the 10 MB limit configured for Attachments.';
      case 'UnsupportedContentType':
        return 'This file type is not allowed by the Attachment folder policy.';
      case 'PermissionDenied':
      case 'Unauthenticated':
        return 'Your current session does not have permission for this file operation. Refresh and sign in again.';
      case 'NotFound':
        return 'The storage folder or file could not be found. Confirm storage is deployed in this Fabric environment.';
      case 'Aborted':
        return 'The file operation was cancelled.';
      default:
        return error.retryable
          ? 'Storage is temporarily unavailable. Please try again.'
          : 'The storage request could not be completed. Please try again.';
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return 'An unexpected storage error occurred.';
}
