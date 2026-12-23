'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import type { ProjectDetail } from '@scriptflow/shared-types';
import { createProjectSchema, type CreateProjectInput } from '@scriptflow/validation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { apiRequest, ApiClientError } from '@/lib/api';

interface CreateProjectModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateProjectModal({ open, onClose }: CreateProjectModalProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateProjectInput>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      title: '',
      description: '',
      projectType: 'feature_film',
      language: 'ml',
      formatId: 'malayalam-film-v1',
    },
  });

  const mutation = useMutation({
    mutationFn: (data: CreateProjectInput) =>
      apiRequest<ProjectDetail>('/projects', {
        method: 'POST',
        body: JSON.stringify(data),
      }),
    onSuccess: (project) => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      reset();
      setServerError(null);
      onClose();
      const firstScript = project.scripts[0];
      if (firstScript) {
        router.push(`/projects/${project.id}/scripts/${firstScript.id}`);
      }
    },
    onError: (err) => {
      if (err instanceof ApiClientError) {
        setServerError(err.message);
      } else {
        setServerError('Could not create screenplay project.');
      }
    },
  });

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
          <h2 className="font-serif text-xl font-medium text-zinc-900">
            New Screenplay Project
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {serverError && (
          <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {serverError}
          </div>
        )}

        <form
          onSubmit={handleSubmit((data) => {
            setServerError(null);
            mutation.mutate(data);
          })}
          className="mt-5 space-y-4"
        >
          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Screenplay Title
            </label>
            <input
              type="text"
              {...register('title')}
              placeholder="e.g., കടൽത്തീരം or Monsoon Letters"
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 font-malayalam text-sm focus:border-zinc-900 focus:outline-none"
            />
            {errors.title && (
              <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-zinc-700">
                Language
              </label>
              <select
                {...register('language')}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
              >
                <option value="ml">Malayalam (മലയാളം)</option>
                <option value="ml-en">Malayalam + English</option>
                <option value="en">English</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-700">
                Project Type
              </label>
              <select
                {...register('projectType')}
                className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
              >
                <option value="feature_film">Feature Film</option>
                <option value="short_film">Short Film</option>
                <option value="web_series">Web Series</option>
                <option value="documentary">Documentary</option>
                <option value="stage_play">Stage Play</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Template
            </label>
            <select
              {...register('formatId')}
              className="mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            >
              <option value="malayalam-film-v1">Malayalam Film Screenplay</option>
              <option value="standard-feature-v1">Standard Feature Screenplay</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Logline / Description (Optional)
            </label>
            <textarea
              rows={2}
              {...register('description')}
              placeholder="A brief one-line premise for your story..."
              className="mt-1 w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || mutation.isPending}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
            >
              {mutation.isPending ? 'Creating...' : 'Create Screenplay'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
