'use client';

import type { ProjectSummary } from '@scriptflow/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { RotateCcw, Trash2 } from 'lucide-react';
import { apiRequest } from '@/lib/api';

export default function TrashPage() {
  const queryClient = useQueryClient();

  const { data: trashed = [], isLoading } = useQuery({
    queryKey: ['projects', 'trash'],
    queryFn: () => apiRequest<ProjectSummary[]>('/projects?includeDeleted=true'),
  });

  const restoreMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/projects/${id}/restore`, { method: 'POST' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium text-zinc-900">Trash</h1>
        <p className="mt-1 text-sm text-zinc-600">
          Restore soft-deleted screenplay projects back to your workspace.
        </p>
      </div>

      {isLoading ? (
        <p className="text-sm text-zinc-500">Loading trash...</p>
      ) : trashed.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500">
          <Trash2 className="mx-auto mb-2 h-6 w-6 text-zinc-400" />
          Trash is empty.
        </div>
      ) : (
        <div className="space-y-3">
          {trashed.map((project) => (
            <div
              key={project.id}
              className="flex items-center justify-between rounded-xl border border-zinc-200 bg-white px-5 py-4"
            >
              <div>
                <h3 className="font-malayalam font-medium text-zinc-900">
                  {project.title}
                </h3>
                <p className="text-xs text-zinc-500">
                  Deleted{' '}
                  {project.deletedAt
                    ? new Date(project.deletedAt).toLocaleDateString()
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => restoreMutation.mutate(project.id)}
                disabled={restoreMutation.isPending}
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
