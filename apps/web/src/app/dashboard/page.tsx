'use client';

import type { ProjectDetail, ProjectSummary, UserProfile } from '@scriptflow/shared-types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Film, Plus, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { CreateProjectModal } from '@/components/create-project-modal';
import { apiRequest } from '@/lib/api';

export default function DashboardPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [openingId, setOpeningId] = useState<string | null>(null);

  async function openProjectScript(projectId: string) {
    if (openingId) return;
    setOpeningId(projectId);
    try {
      const detail = await apiRequest<ProjectDetail>(`/projects/${projectId}`);
      const firstScript = detail.scripts[0];
      if (firstScript) {
        router.push(`/projects/${projectId}/scripts/${firstScript.id}`);
      }
    } finally {
      setOpeningId(null);
    }
  }

  const { data: user } = useQuery({
    queryKey: ['users', 'me'],
    queryFn: () => apiRequest<UserProfile>('/users/me'),
  });

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', 'active'],
    queryFn: () => apiRequest<ProjectSummary[]>('/projects'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiRequest(`/projects/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
    },
  });

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-zinc-900">
            Welcome back, {user?.name ?? 'Writer'}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Pick up where you left off or start a new screenplay.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
        >
          <Plus className="h-4 w-4" />
          Create Screenplay
        </button>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Active Projects
          </span>
          <p className="mt-2 font-serif text-3xl font-medium text-zinc-900">
            {projects.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Total Scripts
          </span>
          <p className="mt-2 font-serif text-3xl font-medium text-zinc-900">
            {projects.reduce((acc, p) => acc + p.scriptCount, 0)}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Subscription
          </span>
          <p className="mt-2 font-serif text-3xl font-medium capitalize text-zinc-900">
            {user?.plan ?? 'free'}
          </p>
        </div>
      </div>

      {/* Recent Projects (3-column grid on lg) */}
      <div>
        <h2 className="font-serif text-xl font-medium text-zinc-900">
          Recent Projects
        </h2>

        {isLoading ? (
          <p className="mt-4 text-sm text-zinc-500">Loading projects...</p>
        ) : projects.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-zinc-300 bg-white p-12 text-center">
            <Film className="mx-auto h-8 w-8 text-zinc-400" />
            <h3 className="mt-3 font-medium text-zinc-900">No projects yet</h3>
            <p className="mt-1 text-sm text-zinc-600">
              Create your first Malayalam or bilingual screenplay project.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-5 inline-flex items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              Create Screenplay
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project.id}
                role="button"
                tabIndex={0}
                onClick={() => openProjectScript(project.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    void openProjectScript(project.id);
                  }
                }}
                className="flex cursor-pointer flex-col justify-between rounded-xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-400 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded bg-zinc-100 px-2 py-0.5 text-xs font-medium capitalize text-zinc-700">
                      <FileText className="h-3 w-3" />
                      {project.projectType.replace('_', ' ')}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMutation.mutate(project.id);
                      }}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-600"
                      title="Move to Trash"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <h3 className="mt-3 font-malayalam text-lg font-medium text-zinc-900">
                    {project.title}
                    {openingId === project.id && (
                      <span className="ml-2 text-xs font-normal text-zinc-400">
                        Opening...
                      </span>
                    )}
                  </h3>
                  {project.description && (
                    <p className="mt-1 line-clamp-2 text-sm text-zinc-600">
                      {project.description}
                    </p>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                  <span>{project.scriptCount} script(s)</span>
                  <span>
                    Updated {new Date(project.updatedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <CreateProjectModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
