'use client';

import type { ScriptDetail, ScriptVersionSummary } from '@scriptflow/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { History, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '@/lib/api';

interface VersionHistoryModalProps {
  open: boolean;
  scriptId: string;
  onClose: () => void;
  onRestored: (script: ScriptDetail) => void;
}

export function VersionHistoryModal({
  open,
  scriptId,
  onClose,
  onRestored,
}: VersionHistoryModalProps) {
  const queryClient = useQueryClient();
  const [description, setDescription] = useState('');
  const [confirmVersion, setConfirmVersion] =
    useState<ScriptVersionSummary | null>(null);

  const { data: versions = [], isLoading } = useQuery({
    queryKey: ['scripts', scriptId, 'versions'],
    queryFn: () =>
      apiRequest<ScriptVersionSummary[]>(`/scripts/${scriptId}/versions`),
    enabled: open,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiRequest<ScriptVersionSummary>(`/scripts/${scriptId}/versions`, {
        method: 'POST',
        body: JSON.stringify({
          description: description.trim() || undefined,
        }),
      }),
    onSuccess: () => {
      setDescription('');
      queryClient.invalidateQueries({
        queryKey: ['scripts', scriptId, 'versions'],
      });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (versionId: string) =>
      apiRequest<ScriptDetail>(`/versions/${versionId}/restore`, {
        method: 'POST',
      }),
    onSuccess: (restored) => {
      setConfirmVersion(null);
      queryClient.invalidateQueries({
        queryKey: ['scripts', scriptId, 'versions'],
      });
      onRestored(restored);
      onClose();
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[85vh] w-full max-w-xl flex-col rounded-xl border border-zinc-200 bg-white shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-200 px-6 py-4">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-zinc-700" />
            <h2 className="font-serif text-lg font-medium text-zinc-900">
              Version History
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

        {/* Save Point Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="flex gap-2 border-b border-zinc-100 px-6 py-3"
        >
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Milestone note (e.g., First Act Complete)..."
            className="flex-1 rounded-md border border-zinc-300 px-3 py-1.5 text-xs focus:border-zinc-900 focus:outline-none"
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
          >
            {createMutation.isPending ? 'Saving...' : 'Save Snapshot'}
          </button>
        </form>

        {/* Version List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {confirmVersion ? (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm">
              <p className="font-medium text-zinc-900">
                Restore Version {confirmVersion.versionNumber}?
              </p>
              <p className="mt-1 text-xs text-zinc-600">
                Your current draft will be automatically preserved as a new
                snapshot before restoring.
              </p>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  onClick={() => restoreMutation.mutate(confirmVersion.id)}
                  disabled={restoreMutation.isPending}
                  className="rounded bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                >
                  {restoreMutation.isPending ? 'Restoring...' : 'Confirm Restore'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmVersion(null)}
                  className="rounded border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : isLoading ? (
            <p className="text-xs text-zinc-500">Loading snapshots...</p>
          ) : versions.length === 0 ? (
            <p className="text-xs text-zinc-500">
              No version snapshots yet. Save a milestone above or keep writing—snapshots
              are captured periodically.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {versions.map((v) => (
                <li
                  key={v.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-paper px-4 py-3"
                >
                  <div>
                    <p className="text-xs font-semibold text-zinc-900">
                      v{v.versionNumber} · {v.description ?? 'Snapshot'}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {new Date(v.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setConfirmVersion(v)}
                    className="inline-flex items-center gap-1 rounded border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
