import {
  AlertCircle,
  CheckCircle2,
  Download,
  File,
  FileArchive,
  FileCode2,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderLock,
  Loader2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';

import { cn } from '@/lib/utils';
import {
  deleteAttachment,
  downloadAttachment,
  formatFileSize,
  formatStorageError,
  getDisplayFileName,
  listAttachments,
  uploadAttachment,
  type AttachmentItem,
} from '@/services/attachment-storage.service';

function formatTimestamp(iso?: string): string {
  if (!iso) return '—';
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

function FileTypeIcon({ contentType }: { contentType?: string }) {
  const mime = (contentType ?? '').toLowerCase();
  if (mime.startsWith('image/')) {
    return <FileImage className="icon-size-300 text-primary shrink-0" />;
  }
  if (
    mime.includes('spreadsheet') ||
    mime.includes('csv') ||
    mime.includes('excel')
  ) {
    return <FileSpreadsheet className="icon-size-300 text-primary shrink-0" />;
  }
  if (mime.includes('zip') || mime.includes('tar') || mime.includes('gzip')) {
    return <FileArchive className="icon-size-300 text-primary shrink-0" />;
  }
  if (
    mime.includes('json') ||
    mime.includes('javascript') ||
    mime.includes('typescript') ||
    mime.includes('xml')
  ) {
    return <FileCode2 className="icon-size-300 text-primary shrink-0" />;
  }
  if (mime.includes('pdf') || mime.startsWith('text/')) {
    return <FileText className="icon-size-300 text-primary shrink-0" />;
  }
  return <File className="icon-size-300 text-muted-foreground shrink-0" />;
}

export function AttachmentsVaultModule() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [items, setItems] = useState<AttachmentItem[]>([]);
  const [continuation, setContinuation] = useState<string | undefined>(
    undefined
  );
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyByPath, setBusyByPath] = useState<
    Record<string, 'download' | 'delete'>
  >({});
  const [searchQuery, setSearchQuery] = useState('');

  const fetchFiles = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const result = await listAttachments({ limit: 50 });
      setItems(result.items);
      setContinuation(result.continuation);
    } catch (error) {
      setLoadError(formatStorageError(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void (async () => {
      try {
        const result = await listAttachments({
          limit: 50,
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;
        setItems(result.items);
        setContinuation(result.continuation);
        setLoadError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(formatStorageError(error));
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    })();
    return () => controller.abort();
  }, []);

  const handleLoadMore = async () => {
    if (!continuation || isLoadingMore) return;
    setIsLoadingMore(true);
    setActionError(null);
    try {
      const result = await listAttachments({ limit: 50, continuation });
      setItems((prev) => [...prev, ...result.items]);
      setContinuation(result.continuation);
    } catch (error) {
      setActionError(formatStorageError(error));
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0 || isUploading) return;

    setIsUploading(true);
    setActionError(null);
    setNotice(null);

    let uploadedCount = 0;
    const errors: string[] = [];

    for (const file of files) {
      try {
        await uploadAttachment(file);
        uploadedCount += 1;
      } catch (error) {
        errors.push(formatStorageError(error));
      }
    }

    setIsUploading(false);

    if (uploadedCount > 0) {
      setNotice(
        uploadedCount === 1
          ? `Uploaded "${files[0].name}" to Attachment storage.`
          : `Uploaded ${uploadedCount} files to Attachment storage.`
      );
      await fetchFiles();
    }

    if (errors.length > 0) {
      setActionError(errors.join(' '));
    }
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files) {
      void handleUploadFiles(event.target.files);
      event.target.value = '';
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragOver(false);
    if (event.dataTransfer.files?.length) {
      void handleUploadFiles(event.dataTransfer.files);
    }
  };

  const handleDownload = async (item: AttachmentItem) => {
    if (item.status === 'Deleting' || busyByPath[item.path]) return;
    setActionError(null);
    setBusyByPath((prev) => ({ ...prev, [item.path]: 'download' }));
    try {
      await downloadAttachment(item);
    } catch (error) {
      setActionError(formatStorageError(error));
    } finally {
      setBusyByPath((prev) => {
        const next = { ...prev };
        delete next[item.path];
        return next;
      });
    }
  };

  const handleDelete = async (item: AttachmentItem) => {
    if (busyByPath[item.path]) return;
    const displayName = getDisplayFileName(item.path);
    setActionError(null);
    setNotice(null);
    setBusyByPath((prev) => ({ ...prev, [item.path]: 'delete' }));
    try {
      await deleteAttachment(item.path);
      setItems((prev) => prev.filter((entry) => entry.path !== item.path));
      setNotice(`Deleted "${displayName}".`);
    } catch (error) {
      setActionError(formatStorageError(error));
    } finally {
      setBusyByPath((prev) => {
        const next = { ...prev };
        delete next[item.path];
        return next;
      });
    }
  };

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return items;
    return items.filter((item) => {
      const name = getDisplayFileName(item.path).toLowerCase();
      const mime = (item.contentType ?? '').toLowerCase();
      return name.includes(query) || mime.includes(query);
    });
  }, [items, searchQuery]);

  const totalBytes = useMemo(
    () => items.reduce((sum, item) => sum + (item.size ?? 0), 0),
    [items]
  );

  return (
    <div className="flex flex-col gap-500">
      <section className="grid grid-cols-1 gap-400 lg:grid-cols-3">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={cn(
            'lg:col-span-2 flex flex-col justify-between gap-400 rounded-2xl border border-dashed bg-card p-500 transition',
            isDragOver
              ? 'border-primary bg-accent/50'
              : 'border-border hover:border-primary/60'
          )}
        >
          <div className="flex items-start gap-300">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              {isUploading ? (
                <Loader2
                  className="icon-size-300 animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Upload className="icon-size-300" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="font-heading text-400 leading-400 font-semibold text-card-foreground">
                Upload to Attachment folder
              </h2>
              <p className="mt-100 text-300 leading-300 text-muted-foreground">
                Drop files here or choose from your device. Each upload gets a
                unique object name and is restricted to your Microsoft account.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-300">
            <span className="font-monospace text-200 leading-200 text-muted-foreground">
              Policy: authenticated owner · onConflict: error · ≤ 10 MB
            </span>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={handleFileInputChange}
                className="sr-only"
                aria-label="Choose files to upload"
              />
              <button
                type="button"
                disabled={isUploading}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-200 rounded-lg bg-primary px-400 py-200 text-300 font-semibold text-primary-foreground transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <Loader2
                      className="icon-size-200 animate-spin"
                      aria-hidden="true"
                    />
                    Uploading…
                  </>
                ) : (
                  <>
                    <Upload className="icon-size-200" aria-hidden="true" />
                    Choose files
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        <aside className="flex flex-col justify-between gap-300 rounded-2xl border border-border bg-card p-500">
          <div className="flex items-center justify-between">
            <p className="text-200 leading-200 font-medium uppercase tracking-wider text-muted-foreground">
              OneLake Storage
            </p>
            <button
              type="button"
              onClick={() => void fetchFiles()}
              disabled={isLoading}
              aria-label="Refresh files"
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
              <dt className="text-200 leading-200 text-muted-foreground">
                Files
              </dt>
              <dd className="mt-100 font-numeric text-600 leading-600 font-semibold text-foreground">
                {isLoading ? '—' : items.length}
              </dd>
            </div>
            <div className="rounded-xl bg-secondary p-300">
              <dt className="text-200 leading-200 text-muted-foreground">
                Loaded size
              </dt>
              <dd className="mt-100 font-numeric text-400 leading-500 font-semibold text-foreground">
                {isLoading ? '—' : formatFileSize(totalBytes)}
              </dd>
            </div>
          </dl>
          <p className="text-200 leading-200 text-muted-foreground">
            Folder:{' '}
            <code className="font-monospace text-foreground">Attachment</code>
          </p>
        </aside>
      </section>

      {actionError ? (
        <div
          role="alert"
          className="flex items-start justify-between gap-300 rounded-xl border border-destructive/40 bg-destructive/10 px-400 py-300 text-300 text-destructive"
        >
          <div className="flex items-start gap-200">
            <AlertCircle
              className="icon-size-200 mt-100-nudge shrink-0"
              aria-hidden="true"
            />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            aria-label="Dismiss error"
            className="rounded-md p-100 hover:bg-destructive/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="icon-size-200" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      {notice ? (
        <div
          role="status"
          className="flex items-start justify-between gap-300 rounded-xl border border-primary/30 bg-accent px-400 py-300 text-300 text-accent-foreground"
        >
          <div className="flex items-start gap-200">
            <CheckCircle2
              className="icon-size-200 mt-100-nudge shrink-0"
              aria-hidden="true"
            />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="rounded-md p-100 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="icon-size-200" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex flex-wrap items-center justify-between gap-300 border-b border-border px-500 py-400">
          <div>
            <h2 className="font-heading text-400 leading-400 font-semibold text-card-foreground">
              Your stored files
            </h2>
            <p className="mt-100-nudge text-200 leading-200 text-muted-foreground">
              Only objects owned by your authenticated Fabric identity appear
              here.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="icon-size-200 pointer-events-none absolute top-1/2 left-300 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Filter by name or type…"
              aria-label="Filter stored files"
              className="w-full rounded-lg border border-input bg-background py-200 pr-300 pl-800 text-300 text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>
        </div>

        {isLoading ? (
          <div className="flex flex-col gap-300 p-500" aria-busy="true">
            {[0, 1, 2].map((row) => (
              <div
                key={row}
                className="h-12 animate-pulse rounded-xl bg-muted"
              />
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
            <div className="max-w-md">
              <p className="font-heading text-400 font-semibold text-foreground">
                Couldn&apos;t load your files
              </p>
              <p className="mt-100 text-300 text-muted-foreground">
                {loadError}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchFiles()}
              className="inline-flex items-center gap-200 rounded-lg border border-border bg-secondary px-400 py-200 text-300 font-medium text-secondary-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <RefreshCw className="icon-size-200" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center gap-200 px-500 py-800 text-center">
            <FolderLock
              className="icon-size-500 text-muted-foreground"
              aria-hidden="true"
            />
            <p className="font-heading text-400 font-semibold text-foreground">
              {items.length === 0
                ? 'No files uploaded yet'
                : 'No files match your filter'}
            </p>
            <p className="max-w-sm text-300 text-muted-foreground">
              {items.length === 0
                ? 'Upload your first file above to store it privately in OneLake-backed Rayfin Storage.'
                : 'Try clearing your filter to view all uploaded files.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredItems.map((item) => {
              const displayName = getDisplayFileName(item.path);
              const isDeletingState = item.status === 'Deleting';
              const busyAction = busyByPath[item.path];

              return (
                <div
                  key={item.id || item.path}
                  className="flex flex-wrap items-center justify-between gap-300 px-500 py-300 transition hover:bg-secondary/60"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-300">
                    <FileTypeIcon contentType={item.contentType} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-200">
                        <p className="truncate text-300 leading-300 font-medium text-foreground">
                          {displayName}
                        </p>
                        {isDeletingState ? (
                          <span className="rounded-full bg-destructive/15 px-200 py-100-nudge text-200 font-medium text-destructive">
                            Deleting
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-100-nudge flex flex-wrap items-center gap-200 font-monospace text-200 leading-200 text-muted-foreground">
                        <span>{formatFileSize(item.size)}</span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {item.contentType || 'application/octet-stream'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {formatTimestamp(item.updatedAt || item.createdAt)}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-200">
                    <button
                      type="button"
                      disabled={isDeletingState || Boolean(busyAction)}
                      onClick={() => void handleDownload(item)}
                      aria-label={`Download ${displayName}`}
                      className="inline-flex items-center gap-200 rounded-lg border border-border bg-background px-300 py-200-nudge text-200 font-medium text-foreground transition hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busyAction === 'download' ? (
                        <Loader2
                          className="icon-size-200 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Download
                          className="icon-size-200"
                          aria-hidden="true"
                        />
                      )}
                      Download
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyAction)}
                      onClick={() => void handleDelete(item)}
                      aria-label={`Delete ${displayName}`}
                      className="inline-flex items-center gap-200 rounded-lg border border-border bg-background px-300 py-200-nudge text-200 font-medium text-destructive transition hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {busyAction === 'delete' ? (
                        <Loader2
                          className="icon-size-200 animate-spin"
                          aria-hidden="true"
                        />
                      ) : (
                        <Trash2 className="icon-size-200" aria-hidden="true" />
                      )}
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {continuation ? (
          <div className="border-t border-border px-500 py-300 text-center">
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={() => void handleLoadMore()}
              className="inline-flex items-center gap-200 rounded-lg border border-border bg-secondary px-400 py-200 text-300 font-medium text-secondary-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoadingMore ? (
                <>
                  <Loader2
                    className="icon-size-200 animate-spin"
                    aria-hidden="true"
                  />
                  Loading more…
                </>
              ) : (
                'Load more files'
              )}
            </button>
          </div>
        ) : null}
      </section>
    </div>
  );
}
