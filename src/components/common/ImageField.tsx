import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Trash2, Upload } from 'lucide-react';
import { compressImageToDataUrl, formatBytesKB } from '../../lib/imageUtils';
import { sanitizeImageSrc } from '../../lib/storeHelpers';

interface ImageFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  helperText?: string;
  maxDimension?: number;
  previewAspect?: 'square' | 'wide' | 'portrait';
}

export function ImageField({
  id,
  label,
  value,
  onChange,
  helperText,
  maxDimension = 480,
  previewAspect = 'square',
}: ImageFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);

  const safeSrc = sanitizeImageSrc(value);
  const aspectClass =
    previewAspect === 'wide'
      ? 'h-32 w-full max-w-xs'
      : previewAspect === 'portrait'
        ? 'h-32 w-24'
        : 'h-24 w-24';

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setInfo(null);
    setUploading(true);
    try {
      const result = await compressImageToDataUrl(file, { maxDimension });
      onChange(result.dataUrl);
      setPreviewBroken(false);
      setInfo(`Compressed to ${formatBytesKB(result.byteLength)} (${result.width}×${result.height}px) for fast loading.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to compress image.');
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-slate-800">
        {label}
      </label>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div
          className={`${aspectClass} flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50`}
        >
          {safeSrc && !previewBroken ? (
            <img
              src={safeSrc}
              alt={`${label} preview`}
              onError={() => setPreviewBroken(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <ImageIcon className="h-7 w-7 text-slate-300" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <input
            id={id}
            type="text"
            value={value.startsWith('data:image/') ? '' : value}
            onChange={(e) => {
              setError(null);
              setInfo(null);
              setPreviewBroken(false);
              onChange(e.target.value);
            }}
            placeholder={
              value.startsWith('data:image/')
                ? 'Small compressed image embedded (paste https:// URL to replace)'
                : 'https://example.com/image.jpg'
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20 focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => inputRef.current?.click()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              {uploading ? 'Compressing...' : 'Upload Small Image'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfo(null);
                  setPreviewBroken(false);
                  onChange('');
                }}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            )}
          </div>

          {helperText && <p className="text-xs text-slate-500">{helperText}</p>}
          {info && <p className="text-xs font-medium text-emerald-700">{info}</p>}
          {error && <p className="text-xs font-medium text-red-700">{error}</p>}
          {safeSrc && previewBroken && (
            <p className="text-xs font-medium text-amber-700">
              Preview could not load. Check that the image URL is public and reachable.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
