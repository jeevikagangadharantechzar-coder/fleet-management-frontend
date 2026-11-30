import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, File as FileIcon, FileSpreadsheet, FileText, Loader2, Upload, X } from 'lucide-react';
import toast from 'react-hot-toast';

/*
 * Attachments for any record: pick several files (or drag & drop), see image
 * thumbnails / file tiles, click to view, and remove with the × on each tile.
 *
 *   existing      saved attachments [{ _id, originalName, mimeType, size }]
 *   files         new File objects not uploaded yet
 *   fetchBlob     (att) => Promise<Blob>   – loads a saved file through the authenticated API
 *   readOnly      view only (no add / remove)
 *
 * Use useAttachmentDraft() to collect changes and apply them when the form is saved.
 */

export const DOCUMENT_ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,application/pdf,.doc,.docx,.xls,.xlsx,.csv,.txt';
export const DOCUMENT_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
];
export const RECEIPT_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';
export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
export const MAX_DOCUMENT_MB = 10;
export const MAX_ATTACHMENTS = 20;

const isImage = (type) => /^image\//.test(type || '');
const isPdf = (type) => type === 'application/pdf';
const fileSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round((n || 0) / 1024))} KB`);
const extOf = (name) => (name?.split('.').pop() || 'file').slice(0, 4).toUpperCase();
const keyOf = (f) => `${f.name}:${f.size}:${f.lastModified}`;

function TypeIcon({ type, className }) {
  if (isPdf(type)) return <FileText className={className} />;
  if (/sheet|excel|csv/.test(type || '')) return <FileSpreadsheet className={className} />;
  return <FileIcon className={className} />;
}

// Collects new files and removed attachments until the form is saved.
export function useAttachmentDraft(existing) {
  const [files, setFiles] = useState([]);
  const [removed, setRemoved] = useState([]);
  const visible = useMemo(() => (existing || []).filter((a) => !removed.includes(a._id)), [existing, removed]);
  const reset = useCallback(() => {
    setFiles([]);
    setRemoved([]);
  }, []);
  const removeExisting = useCallback((att) => setRemoved((r) => [...r, att._id]), []);

  // Delete the removed files, then upload the new ones. Returns { removed, uploaded }.
  // `service` must provide removeAttachment(id, attId) and uploadAttachments(id, files).
  const commit = useCallback(
    async (id, service) => {
      if (typeof service?.removeAttachment !== 'function' || typeof service?.uploadAttachments !== 'function') {
        throw new Error('Attachment service is missing removeAttachment / uploadAttachments');
      }
      for (const attId of removed) await service.removeAttachment(id, attId);
      if (files.length) await service.uploadAttachments(id, files);
      return { removed: removed.length, uploaded: files.length };
    },
    [files, removed],
  );

  return { files, setFiles, removed, visible, removeExisting, reset, commit, dirty: files.length > 0 || removed.length > 0 };
}

export default function AttachmentManager({
  existing = [],
  files = [],
  onFilesChange,
  onRemoveExisting,
  fetchBlob,
  readOnly = false,
  accept = DOCUMENT_ACCEPT,
  allowedTypes = DOCUMENT_TYPES,
  maxMb = MAX_DOCUMENT_MB,
  maxFiles = MAX_ATTACHMENTS,
  capture,
  title = 'Attachments',
  hint,
  emptyText = 'No files attached.',
  id = 'attachments',
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [viewing, setViewing] = useState(null); // { name, type, file?, att? }
  const count = existing.length + files.length;

  const addFiles = (list) => {
    const picked = Array.from(list || []);
    if (!picked.length) return;
    const next = [...files];
    const seen = new Set(next.map(keyOf));
    for (const f of picked) {
      if (allowedTypes && f.type && !allowedTypes.includes(f.type)) {
        toast.error(`${f.name}: this file type is not allowed`);
        continue;
      }
      if (allowedTypes && !f.type && !accept.split(',').some((a) => a.startsWith('.') && f.name.toLowerCase().endsWith(a))) {
        toast.error(`${f.name}: this file type is not allowed`);
        continue;
      }
      if (f.size > maxMb * 1024 * 1024) {
        toast.error(`${f.name} is larger than ${maxMb} MB`);
        continue;
      }
      if (seen.has(keyOf(f))) continue;
      if (existing.length + next.length >= maxFiles) {
        toast.error(`At most ${maxFiles} files can be attached`);
        break;
      }
      seen.add(keyOf(f));
      next.push(f);
    }
    onFilesChange?.(next);
  };

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (!readOnly) addFiles(e.dataTransfer.files);
  };

  return (
    <div className="rounded-2xl border border-line bg-white/[0.02] p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-ink">
            {title} {count > 0 && <span className="font-normal text-muted">({count})</span>}
          </p>
          {hint && !readOnly && <p className="mt-0.5 text-xs text-faint">{hint}</p>}
        </div>
      </div>

      {!readOnly && (
        <label
          htmlFor={`${id}-input`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`relative mb-3 flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed px-4 py-5 text-center text-sm transition-colors ${
            dragging ? 'border-accent bg-accent/10 text-ink' : 'border-line-strong text-muted hover:border-accent/50 hover:text-ink'
          }`}
        >
          <Upload className="h-5 w-5 text-accent" />
          <span>
            <span className="font-medium text-accent">Choose files</span> or drag them here
          </span>
          <span className="text-xs text-faint">You can select several files · up to {maxMb} MB each</span>
          <input
            ref={inputRef}
            id={`${id}-input`}
            type="file"
            multiple
            accept={accept}
            capture={capture}
            className="sr-only"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = ''; // allow picking the same file again after removing it
            }}
          />
        </label>
      )}

      {count === 0 ? (
        <p className="text-xs text-muted">{emptyText}</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {existing.map((att) => (
            <Tile
              key={att._id}
              name={att.originalName}
              type={att.mimeType}
              size={att.size}
              loadUrl={fetchBlob ? () => fetchBlob(att) : null}
              onOpen={() => setViewing({ name: att.originalName, type: att.mimeType, att })}
              onRemove={readOnly || !onRemoveExisting ? null : () => onRemoveExisting(att)}
            />
          ))}
          {files.map((f) => (
            <Tile
              key={keyOf(f)}
              isNew
              name={f.name}
              type={f.type}
              size={f.size}
              file={f}
              onOpen={() => setViewing({ name: f.name, type: f.type, file: f })}
              onRemove={readOnly ? null : () => onFilesChange?.(files.filter((x) => x !== f))}
            />
          ))}
        </ul>
      )}

      {viewing && <Viewer item={viewing} fetchBlob={fetchBlob} onClose={() => setViewing(null)} />}
    </div>
  );
}

// One file tile: thumbnail for images, icon for everything else, × to remove.
function Tile({ name, type, size, file, loadUrl, isNew, onOpen, onRemove }) {
  const [url, setUrl] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!isImage(type)) return undefined;
    let objectUrl;
    let alive = true;
    if (file) {
      objectUrl = URL.createObjectURL(file);
      setUrl(objectUrl);
    } else if (loadUrl) {
      loadUrl()
        .then((blob) => {
          if (!alive) return;
          objectUrl = URL.createObjectURL(blob);
          setUrl(objectUrl);
        })
        .catch(() => alive && setFailed(true));
    }
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [file, type]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <li className="group relative overflow-hidden rounded-xl border border-line bg-deep/60 transition-colors hover:border-line-strong">
      <button type="button" onClick={onOpen} className="block w-full text-left" title={`View ${name}`}>
        <div className="flex aspect-[4/3] items-center justify-center overflow-hidden bg-black/20">
          {isImage(type) && url ? (
            <img src={url} alt={name} className="h-full w-full object-cover" />
          ) : isImage(type) && !failed ? (
            <Loader2 className="h-5 w-5 animate-spin text-faint" />
          ) : (
            <div className="flex flex-col items-center gap-1 text-muted">
              <TypeIcon type={type} className={`h-8 w-8 ${isPdf(type) ? 'text-red-300' : 'text-accent'}`} />
              <span className="text-[10px] font-semibold tracking-wider">{extOf(name)}</span>
            </div>
          )}
        </div>
        <div className="px-2.5 py-2">
          <p className="truncate text-xs font-medium text-ink">{name}</p>
          <p className="text-[11px] text-faint">
            {fileSize(size)}
            {isNew && <span className="ml-1.5 rounded bg-accent/15 px-1.5 py-0.5 text-[10px] font-semibold text-sky-200">New</span>}
          </p>
        </div>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${name}`}
          title="Remove"
          className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-black/70 text-white/80 backdrop-blur-sm transition-colors hover:bg-red-500/90 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </li>
  );
}

// Full-screen viewer: images and PDFs inline, other files offered for download.
function Viewer({ item, fetchBlob, onClose }) {
  const [url, setUrl] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let objectUrl;
    let alive = true;
    const load = item.file ? Promise.resolve(item.file) : fetchBlob ? fetchBlob(item.att) : Promise.reject(new Error('Cannot open this file'));
    load
      .then((blob) => {
        if (!alive) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => alive && setError('Could not load this file.'));
    // Escape closes only the viewer, not the form underneath
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      alive = false;
      window.removeEventListener('keydown', onKey, true);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item]); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div className="fixed inset-0 z-[70] flex flex-col bg-black/85 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={item.name} onClick={onClose}>
      <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3" onClick={(e) => e.stopPropagation()}>
        <p className="min-w-0 flex-1 truncate text-sm font-medium text-white">{item.name}</p>
        {url && (
          <>
            <a href={url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
              <ExternalLink className="h-4 w-4" /> Open in new tab
            </a>
            <a href={url} download={item.name} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-white/80 hover:bg-white/10 hover:text-white">
              <Download className="h-4 w-4" /> Download
            </a>
          </>
        )}
        <button type="button" onClick={onClose} aria-label="Close viewer" className="rounded-lg p-1.5 text-white/80 hover:bg-white/10 hover:text-white">
          <X className="h-5 w-5" />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center p-4" onClick={(e) => e.stopPropagation()}>
        {error ? (
          <p className="text-sm text-red-300">{error}</p>
        ) : !url ? (
          <Loader2 className="h-8 w-8 animate-spin text-white/70" />
        ) : isImage(item.type) ? (
          <img src={url} alt={item.name} className="max-h-full max-w-full rounded-lg object-contain shadow-2xl" />
        ) : isPdf(item.type) ? (
          <iframe src={url} title={item.name} className="h-full w-full max-w-5xl rounded-lg bg-white" />
        ) : (
          <div className="flex flex-col items-center gap-3 text-center text-white/80">
            <TypeIcon type={item.type} className="h-14 w-14 text-accent" />
            <p className="text-sm">This file type can't be previewed here.</p>
            <a href={url} download={item.name} className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-sky-300">
              <Download className="h-4 w-4" /> Download {extOf(item.name)}
            </a>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
