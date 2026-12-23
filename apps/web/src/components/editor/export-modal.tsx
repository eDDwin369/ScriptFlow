'use client';

import type { ExportRecord } from '@scriptflow/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, FileDown, X } from 'lucide-react';
import { useState } from 'react';
import { apiRequest, ApiClientError } from '@/lib/api';

interface ExportModalProps {
  open: boolean;
  scriptId: string;
  onClose: () => void;
}

export function ExportModal({ open, scriptId, onClose }: ExportModalProps) {
  const queryClient = useQueryClient();
  const [pageSize, setPageSize] = useState<'A4' | 'LETTER'>('A4');
  const [fontFamily, setFontFamily] = useState<
    'Noto Sans Malayalam' | 'Manjari' | 'Noto Serif Malayalam'
  >('Noto Sans Malayalam');
  const [fontSizePt, setFontSizePt] = useState(12);
  const [includeTitlePage, setIncludeTitlePage] = useState(true);
  const [includePageNumbers, setIncludePageNumbers] = useState(true);
  const [includeSceneNumbers, setIncludeSceneNumbers] = useState(true);
  const [includeNotes, setIncludeNotes] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: history = [] } = useQuery({
    queryKey: ['scripts', scriptId, 'exports'],
    queryFn: () => apiRequest<ExportRecord[]>(`/scripts/${scriptId}/exports`),
    enabled: open,
  });

  const exportMutation = useMutation({
    mutationFn: () =>
      apiRequest<ExportRecord>(`/scripts/${scriptId}/export/pdf`, {
        method: 'POST',
        body: JSON.stringify({
          pageSize,
          fontFamily,
          fontSizePt,
          includeTitlePage,
          includePageNumbers,
          includeSceneNumbers,
          includeNotes,
        }),
      }),
    onSuccess: async (record) => {
      setErrorMessage(null);
      queryClient.invalidateQueries({
        queryKey: ['scripts', scriptId, 'exports'],
      });
      const { url } = await apiRequest<{ url: string }>(
        `/exports/${record.id}/download`,
      );
      window.open(url, '_blank', 'noopener,noreferrer');
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to export PDF.');
      }
    },
  });

  async function handleDownload(exportId: string) {
    try {
      const { url } = await apiRequest<{ url: string }>(
        `/exports/${exportId}/download`,
      );
      window.open(url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setErrorMessage(
        err instanceof ApiClientError
          ? err.message
          : 'Could not get download URL.',
      );
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <div className="flex items-center gap-2">
            <FileDown className="h-4 w-4 text-zinc-700" />
            <h2 className="font-serif text-lg font-medium text-zinc-900">
              Export Screenplay PDF
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-zinc-500 hover:bg-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">
            {errorMessage}
          </div>
        )}

        <div className="mt-4 space-y-4 text-sm">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Page Size
              </label>
              <select
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as 'A4' | 'LETTER')}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs"
              >
                <option value="A4">A4 (Default)</option>
                <option value="LETTER">US Letter</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700">
                Font Size (pt)
              </label>
              <input
                type="number"
                min={10}
                max={16}
                value={fontSizePt}
                onChange={(e) => setFontSizePt(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-1.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700">
              Malayalam Font
            </label>
            <select
              value={fontFamily}
              onChange={(e) =>
                setFontFamily(
                  e.target.value as
                    | 'Noto Sans Malayalam'
                    | 'Manjari'
                    | 'Noto Serif Malayalam',
                )
              }
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs"
            >
              <option value="Noto Sans Malayalam">Noto Sans Malayalam</option>
              <option value="Manjari">Manjari</option>
              <option value="Noto Serif Malayalam">Noto Serif Malayalam</option>
            </select>
          </div>

          <div className="space-y-2 pt-1 text-xs text-zinc-700">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeTitlePage}
                onChange={(e) => setIncludeTitlePage(e.target.checked)}
              />
              Include Title Page
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includePageNumbers}
                onChange={(e) => setIncludePageNumbers(e.target.checked)}
              />
              Include Page Numbers
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeSceneNumbers}
                onChange={(e) => setIncludeSceneNumbers(e.target.checked)}
              />
              Include Scene Numbers
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeNotes}
                onChange={(e) => setIncludeNotes(e.target.checked)}
              />
              Include Writer Notes (excluded by default)
            </label>
          </div>

          <button
            type="button"
            onClick={() => exportMutation.mutate()}
            disabled={exportMutation.isPending}
            className="w-full rounded-md bg-zinc-900 py-2 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {exportMutation.isPending
              ? 'Generating PDF with Chromium...'
              : 'Generate & Download PDF'}
          </button>
        </div>

        {history.length > 0 && (
          <div className="mt-6 border-t border-zinc-100 pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Recent Exports
            </h3>
            <ul className="mt-2 max-h-36 space-y-2 overflow-y-auto">
              {history.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between rounded border border-zinc-200 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-medium uppercase">{item.fileType}</span>{' '}
                    · Rev {item.revision} ·{' '}
                    <span className="capitalize text-zinc-500">{item.status}</span>
                  </div>
                  {item.status === 'completed' && (
                    <button
                      type="button"
                      onClick={() => handleDownload(item.id)}
                      className="inline-flex items-center gap-1 text-zinc-900 hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Download
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
